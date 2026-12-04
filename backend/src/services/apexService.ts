import { prisma } from '../database/prismaClient.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { retrieveCurriculumChunks } from '../rag/retriever.js';
import {
  clampAssistantOutput,
  resolveTurnLanguage,
  sanitizeRetrievedContext,
  validateEducationalInput,
} from '../agents/safetyGuard.js';
import { invokeLlmWithRetry } from './llmService.js';
import { getStudentAcademicContext } from './studentService.js';
import { listQuestions } from './curriculumService.js';
import { extractJsonFromModelText } from './teachBackService.js';
import { ApexRubricOutputSchema } from '../validators/apexValidators.js';
import { RetrievedChunkDTO } from '../models/types.js';
import { BadRequestError } from '../utils/errors.js';

export type ApexMasteryStatus = 'MASTERED' | 'DEVELOPING' | 'NEEDS_FOUNDATION';

export interface ApexConceptMasteryRecord {
  id: string;
  subject: string;
  chapterId: string;
  chapter: string;
  concept: string;
  language: 'EN' | 'KN';
  status: ApexMasteryStatus;
  diagnosticScorePct: number;
  diagnosticCorrect: number;
  diagnosticTotal: number;
  conceptUnderstanding: number;
  logicalReasoning: number;
  realWorldApplication: number;
  overallMasteryPct: number;
  retentionCheckPrompt: string;
  nextReviewAt: string;
  revisionRecommended: boolean;
  nextConceptSuggestion: string;
  usedFallback: boolean;
  checkedAt: string;
}

export interface ApexDiagnosticQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
}

type LlmCallerFn = typeof invokeLlmWithRetry;
let activeApexLlmCaller: LlmCallerFn = invokeLlmWithRetry;

/** Test hook for deterministic mocked-LLM verification of APEX flows. */
export function setApexLlmCaller(fn?: LlmCallerFn): void {
  activeApexLlmCaller = fn || invokeLlmWithRetry;
}

function parseMasteryHistory(raw: unknown): ApexConceptMasteryRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is ApexConceptMasteryRecord =>
      Boolean(item && typeof item === 'object' && 'concept' in item && 'chapterId' in item)
  );
}

function buildLangInstruction(lang: 'EN' | 'KN'): string {
  return lang === 'KN'
    ? 'STRICT LANGUAGE RULE: Reply strictly in simple, encouraging Kannada (ಕನ್ನಡ) with key English maths/science terms in brackets only where helpful.'
    : 'STRICT LANGUAGE RULE: Reply strictly in clear, simple, encouraging English.';
}

function tokenizeKeywords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u0C80-\u0CFF\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4);
}

function buildDeterministicExplanationFallback(params: {
  subject: string;
  chapter: string;
  concept: string;
  language: 'EN' | 'KN';
  chunks: RetrievedChunkDTO[];
  mode?: 'simpler' | 'example' | 'custom';
}): { explanation: string; example: string } {
  const snippet = params.chunks[0]?.content
    ? sanitizeRetrievedContext(params.chunks[0].content).slice(0, 260)
    : `${params.chapter}: ${params.concept}`;

  if (params.language === 'KN') {
    if (params.mode === 'example') {
      return {
        explanation: `"${params.concept}" (${params.subject}) ಅನ್ನು ದೈನಂದಿನ ಜೀವನದ ಉದಾಹರಣೆಯಿಂದ ನೋಡೋಣ: ಪಠ್ಯದ ಸಾರಾಂಶ — ${snippet}`,
        example: `ಉದಾಹರಣೆ: ಮನೆಯಲ್ಲಿ ಅಥವಾ ಶಾಲೆಯಲ್ಲಿ "${params.concept}" ಬಳಸುವ ಒಂದು ಸಣ್ಣ ಹಂತವನ್ನು ಬರೆದು ಪರಿಶೀಲಿಸಿ (ಉದಾ: ಸಮೀಕರಣ ಅಥವಾ ಪ್ರಮಾಣದ ಸಮತೋಲನ).`,
      };
    }
    return {
      explanation: `"${params.concept}" (${params.chapter}) ಕುರಿತು ಸರಳ ವಿವರಣೆ: ${snippet}`,
      example: `ಚಿಕ್ಕ ಉದಾಹರಣೆ: ಮೊದಲು ಕೊಟ್ಟಿರುವ ಮಾಹಿತಿಯನ್ನು ಬರೆಯಿರಿ, ನಂತರ ಒಂದು ಹಂತದಂತೆ ನಿಯಮವನ್ನು ಅನ್ವಯಿಸಿ.`,
    };
  }

  if (params.mode === 'example') {
    return {
      explanation: `Let us look at "${params.concept}" in ${params.chapter} with an everyday example grounded in your textbook: ${snippet}`,
      example: `Everyday Example: Write down the given values in "${params.concept}", check units or signs step by step, and verify the result against your chapter rule.`,
    };
  }

  return {
    explanation: `Simple guide to "${params.concept}" (${params.chapter}): ${snippet}`,
    example: `Step-by-step tip: Break "${params.concept}" into (1) what is given, (2) the textbook rule, and (3) a quick back-check.`,
  };
}

function computeDeterministicRubric(params: {
  studentExplanation: string;
  realWorldExample: string;
  concept: string;
  chunks: RetrievedChunkDTO[];
  diagnosticScorePct: number;
}): {
  conceptUnderstanding: number;
  logicalReasoning: number;
  realWorldApplication: number;
} {
  const combinedInput = `${params.studentExplanation} ${params.realWorldExample}`.toLowerCase();
  const syllabusKeywords = Array.from(
    new Set(
      tokenizeKeywords(
        `${params.concept} ${params.chunks.map((c) => c.content).join(' ')}`
      )
    )
  ).slice(0, 18);

  const matched = syllabusKeywords.filter((kw) => combinedInput.includes(kw));
  const keywordRatio = syllabusKeywords.length > 0 ? matched.length / Math.min(6, syllabusKeywords.length) : 0.5;
  const wordCount = params.studentExplanation.trim().split(/\s+/).filter(Boolean).length;

  const conceptUnderstanding = Math.round(
    Math.min(100, Math.max(25, keywordRatio * 65 + Math.min(25, wordCount * 1.4) + params.diagnosticScorePct * 0.15))
  );

  const hasReasoningCues =
    /\b(because|therefore|since|so|equals|leads to|if|then|step|hence|ಅಂದರೆ|ಆದ್ದರಿಂದ|ಏಕೆಂದರೆ)\b/i.test(
      combinedInput
    ) || wordCount >= 12;
  const logicalReasoning = Math.round(
    Math.min(100, Math.max(25, (hasReasoningCues ? 55 : 35) + Math.min(35, wordCount * 1.6)))
  );

  const exampleLen = params.realWorldExample.trim().length;
  const hasRealWorldCue =
    exampleLen >= 10 ||
    /\b(example|daily|home|shop|price|water|speed|train|apple|book|cricket|ಉದಾಹರಣೆ|ಮನೆ|ಅಂಗಡಿ)\b/i.test(
      combinedInput
    );
  const realWorldApplication = Math.round(
    Math.min(100, hasRealWorldCue ? Math.max(60, 58 + Math.min(35, exampleLen * 0.4)) : 40)
  );

  return { conceptUnderstanding, logicalReasoning, realWorldApplication };
}

export async function startApexCheck(
  studentId: string,
  input: {
    subject: string;
    chapterId: string;
    chapter: string;
    topic?: string;
    availableTopics: string[];
    chapterQuiz: {
      id?: string;
      prompt: string;
      options: string[];
      correctIndex: number;
      explanation?: string;
      topic?: string;
    }[];
    language: 'EN' | 'KN';
  }
) {
  const ctx = await getStudentAcademicContext(studentId, {
    subject: input.subject,
    chapter: input.chapter,
    topic: input.topic,
    language: input.language === 'KN' ? 'Kannada' : 'English',
  });

  const [progressRow, dbQuestions, ragChunks] = await Promise.all([
    prisma.studentProgress.findUnique({ where: { studentId } }),
    listQuestions({
      classLabel: ctx.classLevel,
      subjectName: input.subject,
      limit: 30,
    }),
    retrieveCurriculumChunks({
      query: `${input.subject} ${input.chapter} ${input.topic || ''}`,
      context: ctx,
      subjectOverride: input.subject,
      chapterOverride: input.chapter,
      limit: env.ragTopK,
    }),
  ]);

  const history = parseMasteryHistory(progressRow?.apexMasteryHistory).filter(
    (h) => h.subject.toLowerCase() === input.subject.toLowerCase()
  );

  const chapterHistory = history.filter(
    (h) => h.chapterId === input.chapterId || h.chapter.toLowerCase() === input.chapter.toLowerCase()
  );
  const masteredConcepts = chapterHistory
    .filter((h) => h.status === 'MASTERED')
    .map((h) => h.concept);
  const needsRevisionConcepts = chapterHistory
    .filter((h) => h.status !== 'MASTERED')
    .map((h) => h.concept);

  // Pick next unmastered topic cleanly so mastered material isn't unnecessarily repeated
  const nextUnmasteredTopic = input.availableTopics.find(
    (t) => !masteredConcepts.some((m) => m.toLowerCase() === t.toLowerCase())
  );
  const selectedConcept = input.topic?.trim() || nextUnmasteredTopic || input.availableTopics[0] || input.chapter;

  // Build up to 3 short curriculum-aligned diagnostic MCQs from existing PostgreSQL bank + chapter quiz
  const chapterTokens = tokenizeKeywords(`${input.chapter} ${selectedConcept}`);
  const rankedDb = dbQuestions
    .map((q) => {
      const hay = `${q.topicName || ''} ${q.prompt}`.toLowerCase();
      const score = chapterTokens.filter((t) => hay.includes(t)).length;
      return { q, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((entry, idx): ApexDiagnosticQuestion => {
      const correctIdx = Math.max(
        0,
        entry.q.options.findIndex((o) => o.isCorrect)
      );
      return {
        id: entry.q.externalCode || entry.q.id || `db-${idx}`,
        prompt: entry.q.prompt,
        options: entry.q.options.map((o) => o.optionText),
        correctIndex: correctIdx,
        explanation: entry.q.explanation?.text || 'Review the chapter rule and try once more.',
        topic: entry.q.topicName || selectedConcept,
      };
    });

  const fromChapter: ApexDiagnosticQuestion[] = input.chapterQuiz.slice(0, 3).map((cq, idx) => ({
    id: cq.id || `${input.chapterId}-apex-${idx}`,
    prompt: cq.prompt,
    options: cq.options,
    correctIndex: cq.correctIndex,
    explanation: cq.explanation || 'Check the textbook step for this chapter.',
    topic: cq.topic || input.availableTopics[idx % Math.max(1, input.availableTopics.length)] || selectedConcept,
  }));

  // Prefer topic-relevant chapter items + PostgreSQL questions, deduplicated to max 3
  const combined: ApexDiagnosticQuestion[] = [];
  const seenPrompts = new Set<string>();
  for (const item of [...fromChapter, ...rankedDb]) {
    const key = item.prompt.trim().toLowerCase();
    if (!seenPrompts.has(key) && item.options.length >= 2) {
      seenPrompts.add(key);
      combined.push(item);
    }
    if (combined.length >= 3) break;
  }

  return {
    subject: input.subject,
    chapterId: input.chapterId,
    chapter: input.chapter,
    selectedConcept,
    language: input.language,
    classLevel: ctx.classLevel,
    board: ctx.board,
    masteredConcepts,
    needsRevisionConcepts,
    skipAlreadyMasteredNote:
      masteredConcepts.length > 0 && !input.topic
        ? input.language === 'KN'
          ? `ನೀವು ಈಗಾಗಲೇ ಕಲಿತಿರುವ ವಿಷಯಗಳು (${masteredConcepts.join(', ')}) ಬಿಟ್ಟು ಮುಂದಿನ ವಿಷಯಕ್ಕೆ ಹೋಗಲಾಗಿದೆ.`
          : `Skipped already-mastered topics (${masteredConcepts.join(', ')}) so you focus only on what is next.`
        : null,
    questions: combined,
    citations: ragChunks.map((c) => ({
      title: c.title,
      chapter: c.chapter,
      similarity: Number(c.similarity.toFixed(3)),
    })),
    previousMastery: chapterHistory,
  };
}

export async function submitApexDiagnosis(
  studentId: string,
  input: {
    subject: string;
    chapterId: string;
    chapter: string;
    concept: string;
    language: 'EN' | 'KN';
    questions: ApexDiagnosticQuestion[];
    answers: Record<string, number>;
  }
) {
  const ctx = await getStudentAcademicContext(studentId, {
    subject: input.subject,
    chapter: input.chapter,
    topic: input.concept,
    language: input.language === 'KN' ? 'Kannada' : 'English',
  });

  // Deterministic grading of objective MCQs
  const questionResults = input.questions.map((q) => {
    const selectedIndex = input.answers[q.id];
    const isCorrect = selectedIndex === q.correctIndex;
    return {
      id: q.id,
      prompt: q.prompt,
      topic: q.topic,
      selectedIndex: selectedIndex ?? -1,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const diagnosticTotal = Math.max(1, questionResults.length);
  const diagnosticCorrect = questionResults.filter((r) => r.isCorrect).length;
  const diagnosticScorePct = Math.round((diagnosticCorrect / diagnosticTotal) * 100);

  const prerequisiteGaps = Array.from(
    new Set(questionResults.filter((r) => !r.isCorrect).map((r) => r.topic || input.concept))
  );

  const chunks = await retrieveCurriculumChunks({
    query: `${input.subject} ${input.chapter} ${input.concept} ${prerequisiteGaps.join(' ')}`,
    context: ctx,
    subjectOverride: input.subject,
    chapterOverride: input.chapter,
    limit: env.ragTopK,
  });

  const fallbackTeach = buildDeterministicExplanationFallback({
    subject: input.subject,
    chapter: input.chapter,
    concept: input.concept,
    language: input.language,
    chunks,
    mode: 'simpler',
  });

  let adaptiveExplanation = fallbackTeach.explanation;
  let simpleExample = fallbackTeach.example;
  let usedFallback = false;

  try {
    const snippets = chunks
      .slice(0, 2)
      .map((c) => sanitizeRetrievedContext(c.content.slice(0, env.ragChunkMaxChars)))
      .join('\n');

    const llmRes = await activeApexLlmCaller({
      messages: [
        {
          role: 'system',
          content: `You are ANVIKSHA APEX Adaptive Tutor (${ctx.classLevel}, ${ctx.board}, ${input.subject}).
${buildLangInstruction(input.language)}
Return valid JSON only: {"explanation":"2-3 short encouraging sentences explaining the core idea simply","example":"1 concrete Indian everyday example or worked step"}.
Rules: Encouraging, age-appropriate, grounded strictly in the CURRICULUM SNIPPETS; never invent syllabus claims.`,
        },
        {
          role: 'user',
          content: `Chapter: ${input.chapter}\nConcept: ${input.concept}\nQuick diagnosis score: ${diagnosticCorrect}/${diagnosticTotal} (${diagnosticScorePct}%)\nFocus areas: ${prerequisiteGaps.join(', ') || 'Strengthen conceptual clarity & real-world link'}\n\nCURRICULUM SNIPPETS:\n${snippets || input.chapter}`,
        },
      ],
      maxTokens: env.llmChatMaxTokens,
      temperature: 0.35,
    });

    const parsed = extractJsonFromModelText(llmRes.content) as {
      explanation?: string;
      example?: string;
    } | null;

    if (parsed?.explanation && parsed.explanation.trim().length > 8) {
      adaptiveExplanation = clampAssistantOutput(parsed.explanation);
      if (parsed.example && parsed.example.trim().length > 5) {
        simpleExample = clampAssistantOutput(parsed.example);
      }
    } else if (llmRes.content.trim().length > 12) {
      adaptiveExplanation = clampAssistantOutput(llmRes.content);
    } else {
      usedFallback = true;
    }
  } catch (err) {
    usedFallback = true;
    logger.warn('APEX adaptive explanation LLM fallback used', {
      studentId,
      reason: err instanceof Error ? err.message : String(err),
    });
  }

  const encouragingHeadline =
    input.language === 'KN'
      ? diagnosticScorePct >= 70
        ? `ಅದ್ಭುತ ಪ್ರಯತ್ನ! ನೀವು ${diagnosticCorrect}/${diagnosticTotal} ಸರಿ ಉತ್ತರಿಸಿದ್ದೀರಿ — ಈಗ ಪರಿಕಲ್ಪನೆಯನ್ನು ಇನ್ನಷ್ಟು ಬಲಪಡಿಸೋಣ.`
        : `ಒಳ್ಳೆಯ ಆರಂಭ! ನಾವು "${input.concept}" ನ ಮೂಲ ಹಂತಗಳನ್ನು ಸರಳವಾಗಿ ಪುನಃ ನೋಡೋಣ.`
      : diagnosticScorePct >= 70
        ? `Great start! You got ${diagnosticCorrect}/${diagnosticTotal} right — let's sharpen your deeper reasoning.`
        : `Nice effort! Let's walk through "${input.concept}" step by step so every building block feels clear.`;

  return {
    diagnosticScorePct,
    diagnosticCorrect,
    diagnosticTotal,
    questionResults,
    prerequisiteGaps,
    encouragingHeadline,
    adaptiveExplanation,
    simpleExample,
    usedFallback,
    language: input.language,
    citations: chunks.map((c) => ({
      title: c.title,
      chapter: c.chapter,
      similarity: Number(c.similarity.toFixed(3)),
    })),
  };
}

export async function reteachApexConcept(
  studentId: string,
  input: {
    subject: string;
    chapterId: string;
    chapter: string;
    concept: string;
    language: 'EN' | 'KN';
    mode: 'simpler' | 'example' | 'custom';
    studentMessage?: string;
    previousExplanation?: string;
  }
) {
  if (input.studentMessage && input.studentMessage.trim()) {
    const check = validateEducationalInput(input.studentMessage);
    if (!check.safe) {
      throw new BadRequestError(check.reason || 'Please ask an educational question.');
    }
  }

  const effectiveLang = resolveTurnLanguage(input.studentMessage || '', input.language);
  const ctx = await getStudentAcademicContext(studentId, {
    subject: input.subject,
    chapter: input.chapter,
    topic: input.concept,
    language: effectiveLang === 'KN' ? 'Kannada' : 'English',
  });

  const chunks = await retrieveCurriculumChunks({
    query: `${input.subject} ${input.chapter} ${input.concept} ${input.studentMessage || ''}`,
    context: ctx,
    subjectOverride: input.subject,
    chapterOverride: input.chapter,
    limit: env.ragTopK,
  });

  const fallback = buildDeterministicExplanationFallback({
    subject: input.subject,
    chapter: input.chapter,
    concept: input.concept,
    language: effectiveLang,
    chunks,
    mode: input.mode,
  });

  let explanation = fallback.explanation;
  let example = fallback.example;
  let usedFallback = false;

  try {
    const snippets = chunks
      .slice(0, 2)
      .map((c) => sanitizeRetrievedContext(c.content.slice(0, env.ragChunkMaxChars)))
      .join('\n');

    const goal =
      input.mode === 'example'
        ? 'Give an alternative, crystal-clear real-world Indian example and connect it back to the rule.'
        : input.mode === 'custom' && input.studentMessage
          ? `Answer the student's specific doubt patiently: "${input.studentMessage.trim()}"`
          : 'Re-explain the concept in much simpler everyday language without skipping logic.';

    const llmRes = await activeApexLlmCaller({
      messages: [
        {
          role: 'system',
          content: `You are ANVIKSHA APEX Adaptive Tutor (${ctx.classLevel}, ${ctx.board}).
${buildLangInstruction(effectiveLang)}
Return valid JSON only: {"explanation":"2-3 simple encouraging sentences","example":"1 alternative concrete example"}.
Never invent syllabus facts outside snippets.`,
        },
        {
          role: 'user',
          content: `Chapter: ${input.chapter}\nConcept: ${input.concept}\nRequest: ${goal}\nPrevious explanation: ${(input.previousExplanation || '').slice(0, 240)}\n\nSNIPPETS:\n${snippets || input.chapter}`,
        },
      ],
      maxTokens: env.llmChatMaxTokens,
      temperature: 0.4,
    });

    const parsed = extractJsonFromModelText(llmRes.content) as {
      explanation?: string;
      example?: string;
    } | null;

    if (parsed?.explanation && parsed.explanation.trim().length > 8) {
      explanation = clampAssistantOutput(parsed.explanation);
      if (parsed.example && parsed.example.trim().length > 5) {
        example = clampAssistantOutput(parsed.example);
      }
    } else if (llmRes.content.trim().length > 10) {
      explanation = clampAssistantOutput(llmRes.content);
    } else {
      usedFallback = true;
    }
  } catch (err) {
    usedFallback = true;
    logger.warn('APEX re-teach LLM fallback used', {
      studentId,
      reason: err instanceof Error ? err.message : String(err),
    });
  }

  return {
    language: effectiveLang,
    explanation,
    example,
    usedFallback,
  };
}

export async function evaluateApexUnderstanding(
  studentId: string,
  input: {
    subject: string;
    chapterId: string;
    chapter: string;
    concept: string;
    language: 'EN' | 'KN';
    diagnosticScorePct: number;
    diagnosticCorrect: number;
    diagnosticTotal: number;
    studentExplanation: string;
    realWorldExample: string;
    availableTopics: string[];
  }
) {
  const safeCheck = validateEducationalInput(
    `${input.studentExplanation} ${input.realWorldExample}`.trim()
  );
  if (!safeCheck.safe) {
    throw new BadRequestError(safeCheck.reason || 'Please enter an educational explanation.');
  }

  const effectiveLang = resolveTurnLanguage(input.studentExplanation, input.language);
  const ctx = await getStudentAcademicContext(studentId, {
    subject: input.subject,
    chapter: input.chapter,
    topic: input.concept,
    language: effectiveLang === 'KN' ? 'Kannada' : 'English',
  });

  const [chunks, dbQuestions, progressRow] = await Promise.all([
    retrieveCurriculumChunks({
      query: `${input.subject} ${input.chapter} ${input.concept}`,
      context: ctx,
      subjectOverride: input.subject,
      chapterOverride: input.chapter,
      limit: env.ragTopK,
    }),
    listQuestions({
      classLabel: ctx.classLevel,
      subjectName: input.subject,
      limit: 20,
    }),
    prisma.studentProgress.findUnique({ where: { studentId } }),
  ]);

  const detRubric = computeDeterministicRubric({
    studentExplanation: input.studentExplanation,
    realWorldExample: input.realWorldExample,
    concept: input.concept,
    chunks,
    diagnosticScorePct: input.diagnosticScorePct,
  });

  const existingHistory = parseMasteryHistory(progressRow?.apexMasteryHistory);
  const otherTopics = input.availableTopics.filter(
    (t) =>
      t.toLowerCase() !== input.concept.toLowerCase() &&
      !existingHistory.some(
        (h) =>
          h.chapterId === input.chapterId &&
          h.status === 'MASTERED' &&
          h.concept.toLowerCase() === t.toLowerCase()
      )
  );
  const fallbackNextConcept = otherTopics[0] || `${input.chapter} Revision Check`;

  let conceptUnderstanding = detRubric.conceptUnderstanding;
  let logicalReasoning = detRubric.logicalReasoning;
  let realWorldApplication = detRubric.realWorldApplication;
  let feedbackSummary =
    effectiveLang === 'KN'
      ? `ನೀವು "${input.concept}" ಬಗ್ಗೆ ಉತ್ತಮವಾಗಿ ಚಿಂತಿಸಿದ್ದೀರಿ! ನಿಯಮ ಮತ್ತು ದೈನಂದಿನ ಉದಾಹರಣೆಯನ್ನು ಹೀಗೆಯೇ ಅಭ್ಯಾಸ ಮಾಡಿ.`
      : `Good thinking on "${input.concept}"! Keep linking the core textbook rule to everyday examples.`;
  let nextConceptSuggestion = fallbackNextConcept;
  let usedFallback = false;

  try {
    const snippets = chunks
      .slice(0, 2)
      .map((c) => sanitizeRetrievedContext(c.content.slice(0, env.ragChunkMaxChars)))
      .join('\n');

    const llmRes = await activeApexLlmCaller({
      messages: [
        {
          role: 'system',
          content: `You are evaluating a ${ctx.classLevel} student's short explanation strictly using a 3-part rubric.
${buildLangInstruction(effectiveLang)}
Return VALID JSON ONLY matching:
{"conceptUnderstanding":0-100,"logicalReasoning":0-100,"realWorldApplication":0-100,"feedbackSummary":"encouraging, specific, non-judgmental feedback in 2 complete sentences","revisionNeeded":true/false,"revisionReason":"short reason","nextConceptSuggestion":"next concept"}`,
        },
        {
          role: 'user',
          content: `Chapter: ${input.chapter}\nConcept: ${input.concept}\nObjective Quiz Score: ${input.diagnosticScorePct}%\nStudent explanation: ${input.studentExplanation.slice(0, 700)}\nReal-world example: ${input.realWorldExample.slice(0, 300) || '(none shared)'}\n\nCURRICULUM SNIPPETS:\n${snippets || input.chapter}`,
        },
      ],
      maxTokens: env.llmEvalMaxTokens,
      temperature: 0.2,
    });

    const parsedJson = extractJsonFromModelText(llmRes.content);
    const validated = ApexRubricOutputSchema.safeParse(parsedJson);
    if (validated.success) {
      // Blend 50% LLM rubric + 50% deterministic keyword/reasoning score — never rely solely on LLM scores
      conceptUnderstanding = Math.round(
        0.5 * validated.data.conceptUnderstanding + 0.5 * detRubric.conceptUnderstanding
      );
      logicalReasoning = Math.round(
        0.5 * validated.data.logicalReasoning + 0.5 * detRubric.logicalReasoning
      );
      realWorldApplication = Math.round(
        0.5 * validated.data.realWorldApplication + 0.5 * detRubric.realWorldApplication
      );
      feedbackSummary = clampAssistantOutput(validated.data.feedbackSummary);
      if (otherTopics.length > 0) {
        nextConceptSuggestion = validated.data.nextConceptSuggestion || fallbackNextConcept;
      }
    } else {
      usedFallback = true;
    }
  } catch (err) {
    usedFallback = true;
    logger.warn('APEX rubric evaluation fallback used', {
      studentId,
      reason: err instanceof Error ? err.message : String(err),
    });
  }

  // Deterministic blend: 40% objective diagnostic quiz + 60% 3-dimension rubric average
  const rubricAvg = (conceptUnderstanding + logicalReasoning + realWorldApplication) / 3;
  const overallMasteryPct = Math.round(0.4 * input.diagnosticScorePct + 0.6 * rubricAvg);

  const status: ApexMasteryStatus =
    overallMasteryPct >= 75
      ? 'MASTERED'
      : overallMasteryPct >= 45
        ? 'DEVELOPING'
        : 'NEEDS_FOUNDATION';

  const revisionRecommended = status !== 'MASTERED';
  const reviewDays = status === 'MASTERED' ? 7 : 3;
  const nextReviewAt = new Date(Date.now() + reviewDays * 24 * 60 * 60 * 1000).toISOString();
  const retentionCheckPrompt =
    effectiveLang === 'KN'
      ? `${reviewDays} ದಿನಗಳ ನಂತರ "${input.concept}" ನ ಒಂದು ಮುಖ್ಯ ನಿಯಮ ಮತ್ತು ಉದಾಹರಣೆಯನ್ನು ನೆನಪಿಸಿಕೊಂಡು ಬರೆಯಿರಿ.`
      : `In ${reviewDays} days, recall "${input.concept}" from memory with 1 key rule and 1 real-life example.`;

  // Recommend up to 3 practice questions from real PostgreSQL bank (non-repetitive)
  const focusTokens = tokenizeKeywords(`${input.chapter} ${input.concept}`);
  const recommendedPracticeQuestions = dbQuestions
    .map((q) => {
      const hay = `${q.topicName || ''} ${q.prompt}`.toLowerCase();
      return { q, matchScore: focusTokens.filter((t) => hay.includes(t)).length };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 3)
    .map((entry) => ({
      id: entry.q.externalCode || entry.q.id,
      prompt: entry.q.prompt,
      topic: entry.q.topicName || input.concept,
      difficulty: entry.q.difficulty,
    }));

  const record: ApexConceptMasteryRecord = {
    id: `apex-${Date.now()}`,
    subject: input.subject,
    chapterId: input.chapterId,
    chapter: input.chapter,
    concept: input.concept,
    language: effectiveLang,
    status,
    diagnosticScorePct: input.diagnosticScorePct,
    diagnosticCorrect: input.diagnosticCorrect,
    diagnosticTotal: input.diagnosticTotal,
    conceptUnderstanding,
    logicalReasoning,
    realWorldApplication,
    overallMasteryPct,
    retentionCheckPrompt,
    nextReviewAt,
    revisionRecommended,
    nextConceptSuggestion:
      status === 'MASTERED' ? nextConceptSuggestion : `Quick revision: ${input.concept}`,
    usedFallback,
    checkedAt: new Date().toISOString(),
  };

  // Upsert concept entry inside StudentProgress.apexMasteryHistory without overwriting quiz/chapter fields
  const filteredPrev = existingHistory.filter(
    (h) =>
      !(
        h.chapterId === input.chapterId &&
        h.subject.toLowerCase() === input.subject.toLowerCase() &&
        h.concept.toLowerCase() === input.concept.toLowerCase()
      )
  );
  const updatedHistory = [record, ...filteredPrev].slice(0, 50);

  await prisma.studentProgress.upsert({
    where: { studentId },
    create: {
      studentId,
      apexMasteryHistory: updatedHistory as unknown as object[],
    },
    update: {
      apexMasteryHistory: updatedHistory as unknown as object[],
    },
  });

  return {
    record,
    feedbackSummary,
    revisionConcepts: revisionRecommended ? [input.concept] : [],
    recommendedPracticeQuestions,
    nextConceptSuggestion: record.nextConceptSuggestion,
    usedFallback,
  };
}

export async function getApexMasteryHistory(
  studentId: string,
  filters: { subject?: string; chapterId?: string } = {}
) {
  const row = await prisma.studentProgress.findUnique({ where: { studentId } });
  let items = parseMasteryHistory(row?.apexMasteryHistory);

  if (filters.subject) {
    const subj = filters.subject.trim().toLowerCase();
    items = items.filter((i) => i.subject.toLowerCase() === subj);
  }
  if (filters.chapterId) {
    items = items.filter((i) => i.chapterId === filters.chapterId);
  }

  const nowMs = Date.now();
  return {
    items,
    summary: {
      totalChecked: items.length,
      masteredCount: items.filter((i) => i.status === 'MASTERED').length,
      developingCount: items.filter((i) => i.status === 'DEVELOPING').length,
      needsFoundationCount: items.filter((i) => i.status === 'NEEDS_FOUNDATION').length,
      dueForRetentionCount: items.filter((i) => Date.parse(i.nextReviewAt) <= nowMs).length,
    },
  };
}
