import { prisma } from '../database/prismaClient.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { buildMistakeAutopsyPrompt } from '../agents/systemPrompts.js';
import { sanitizeRetrievedContext } from '../agents/safetyGuard.js';
import { invokeLlmWithRetry } from './llmService.js';
import { getStudentAcademicContext } from './studentService.js';
import {
  LlmMistakeClassificationSchema,
  MistakeCategory,
} from '../validators/teachBackMistakeValidators.js';
import { extractJsonFromModelText } from './teachBackService.js';
import { NotFoundError } from '../utils/errors.js';
import { recordPerfTiming } from '../utils/perfTimer.js';

export interface WrongQuestionSignalInput {
  questionId: string;
  prompt: string;
  selectedOption: string;
  correctOption: string;
  subject?: string;
  chapter?: string;
  topic?: string;
  timeSpentSeconds?: number;
  answerChangeCount?: number;
  remainingTimeSec?: number;
  relatedCorrectCount?: number;
  attemptNumber?: number;
}

type LlmCallerFn = typeof invokeLlmWithRetry;
let mistakeLlmCaller: LlmCallerFn = invokeLlmWithRetry;

export function setMistakeLlmCaller(fn?: LlmCallerFn): void {
  mistakeLlmCaller = fn || invokeLlmWithRetry;
}

/**
 * Deterministic rule-based pre-classifier combining timing, attempt telemetry,
 * related correctness, and answer/prompt discrepancy cues.
 */
export function classifyMistakeHeuristic(
  sig: WrongQuestionSignalInput,
  language: 'EN' | 'KN' = 'EN',
  stage: 'early' | 'school' | 'puc' = 'school'
): {
  category: MistakeCategory;
  confidence: number;
  explanation: string;
  suggestedFix: string;
} {
  const promptLower = sig.prompt.toLowerCase();
  const sel = sig.selectedOption.trim();
  const cor = sig.correctOption.trim();

  // 1. Time pressure signal
  if (sig.remainingTimeSec !== undefined && sig.remainingTimeSec <= 25) {
    return {
      category: 'TIME_PRESSURE',
      confidence: 0.84,
      explanation:
        language === 'KN'
          ? 'ಸಮಯ ಮುಗಿಯುವ ಒತ್ತಡದಲ್ಲಿ ಆತುರದಿಂದ ಉತ್ತರವನ್ನು ಆರಿಸಿರಬಹುದು.'
          : stage === 'early'
            ? 'You answered right near the buzzer! Rushing made it tricky to double-check.'
            : 'Answered with very little timer left, creating rush pressure during verification.',
      suggestedFix:
        language === 'KN'
          ? 'ಕಷ್ಟದ ಪ್ರಶ್ನೆಗಳನ್ನು ಗುರುತಿಸಿ, ಕೊನೆಯಲ್ಲಿ 2 ನಿಮಿಷ ಮೀಸಲಿಡಿ.'
          : 'Skip tricky items briefly and leave 2 calm minutes at the end to review flagged answers.',
    };
  }

  // 2. Very fast wrong answer or toggling away -> careless slip
  if (
    (sig.timeSpentSeconds !== undefined && sig.timeSpentSeconds <= 4) ||
    ((sig.answerChangeCount ?? 0) >= 2 && (sig.relatedCorrectCount ?? 0) > 0)
  ) {
    return {
      category: 'CARELESS_SLIP',
      confidence: 0.82,
      explanation:
        language === 'KN'
          ? 'ನೀವು ಈ ವಿಷಯದ ಇತರ ಪ್ರಶ್ನೆಗಳನ್ನು ಸರಿಯಾಗಿ ಮಾಡಿರುವುದರಿಂದ ಇದು ಆತುರದ ಚಿಕ್ಕ ತಪ್ಪು (Careless Slip) ಆಗಿರಬಹುದು.'
          : stage === 'early'
            ? 'Oops, a quick silly slip! You knew similar questions cleanly—slow down just one beat!'
            : 'Quick response or multiple option switches despite getting related questions right points to an oversight.',
      suggestedFix:
        language === 'KN'
          ? 'ಆಯ್ಕೆಯನ್ನು ಕ್ಲಿಕ್ ಮಾಡುವ ಮೊದಲು 3 ಸೆಕೆಂಡ್ ಮರುಪರಿಶೀಲಿಸಿ.'
          : 'Pause 3 seconds to re-verify your highlighted option before clicking submit.',
    };
  }

  // 3. Misread negative/qualifier wording
  if (/\b(not|incorrect|except|false|never|neither|without|minimum|smallest|least)\b/i.test(promptLower)) {
    return {
      category: 'MISREAD_QUESTION',
      confidence: 0.78,
      explanation:
        language === 'KN'
          ? 'ಪ್ರಶ್ನೆಯಲ್ಲಿನ "ಇಲ್ಲದ / ಅಲ್ಲದ" (NOT/EXCEPT/Smallest) ಪದವನ್ನು ಗಮನಿಸದೆ ಬೇರೆ ಆಯ್ಕೆ ಮಾಡಲಾಗಿದೆ.'
          : stage === 'early'
            ? 'Watch out for tricky clue words like "NOT" or "smallest" inside the question!'
            : 'The prompt includes qualifier keywords ("not", "except", "smallest") that can invert the option sought.',
      suggestedFix:
        language === 'KN'
          ? 'ಪ್ರಶ್ನೆ ಓದುವಾಗ "ಅಲ್ಲ", "ಕನಿಷ್ಠ", "ಹೊರತುಪಡಿಸಿ" ಪದಗಳನ್ನು ಗುರುತಿಸಿ.'
          : 'Underline negative qualifiers or extremes (NOT, smallest, except) before scanning options.',
    };
  }

  // 4. Arithmetic / sign / magnitude calculation error
  const numRegex = /-?\d+(?:\.\d+)?/g;
  const selNums = sel.match(numRegex) || [];
  const corNums = cor.match(numRegex) || [];
  if (selNums.length > 0 && corNums.length > 0 && sel !== cor) {
    const signFlip =
      Math.abs(Number(selNums[0])) === Math.abs(Number(corNums[0])) && Number(selNums[0]) !== Number(corNums[0]);
    return {
      category: 'CALCULATION_ERROR',
      confidence: signFlip ? 0.88 : 0.79,
      explanation:
        language === 'KN'
          ? `ಗಣಿತ/ಸಂಖ್ಯಾ ಲೆಕ್ಕಾಚಾರ ಅಥವಾ ಚಿಹ್ನೆ (+/−) ವ್ಯತ್ಯಾಸದಿಂದ "${sel}" ಆಯ್ಕೆಯಾಗಿದೆ (ಸರಿಯಾದುದು: "${cor}").`
          : signFlip
            ? `Sign or step inversion flipped the value from "${cor}" to "${sel}".`
            : `Numerical arithmetic discrepancy produced "${sel}" instead of "${cor}".`,
      suggestedFix:
        language === 'KN'
          ? 'ಹಂತ-ಹಂತವಾಗಿ ಬರೆದು, ಕೊನೆಯಲ್ಲಿ (+/−) ಚಿಹ್ನೆ ಮತ್ತು ಘಟಕಗಳನ್ನು ಪರೀಕ್ಷಿಸಿ.'
          : 'Write intermediate steps cleanly on rough paper and check signs (+/−) and units.',
    };
  }

  // 5. Concept / prerequisite gap
  if ((sig.relatedCorrectCount ?? 0) === 0 || (sig.attemptNumber ?? 1) >= 2) {
    return {
      category: 'CONCEPT_GAP',
      confidence: 0.76,
      explanation:
        language === 'KN'
          ? `"${sig.topic || sig.chapter || 'ಈ ವಿಷಯ'}" ದ ಮೂಲ ನಿಯಮದ ಸ್ಪಷ್ಟತೆಯ ಅಗತ್ಯವಿದೆ.`
          : stage === 'early'
            ? `This rule in "${sig.topic || sig.chapter || 'this lesson'}" just needs one quick story-style recap!`
            : `Missing related items points to a conceptual gap in "${sig.topic || sig.chapter || 'this topic'}".`,
      suggestedFix:
        language === 'KN'
          ? 'ಅಧ್ಯಾಯದ ಸಾರಾಂಶ ಮತ್ತು ಫ್ಲ್ಯಾಶ್‌ಕಾರ್ಡ್‌ಗಳನ್ನು ಪುನರವಲೋಕನ ಮಾಡಿ.'
          : `Revise "${sig.topic || sig.chapter || 'core definitions'}" summary and try Teach-Back mode once.`,
    };
  }

  return {
    category: 'OTHER',
    confidence: 0.6,
    explanation: `Selected "${sel}" instead of "${cor}"; reviewing the solution reasoning will lock in the distinction.`,
    suggestedFix: `Compare why "${cor}" holds true over "${sel}" using chapter flashcards.`,
  };
}

export async function analyzeSingleMistakeWithLlmFallback(params: {
  sig: WrongQuestionSignalInput;
  educationStage: 'early' | 'school' | 'puc';
  classLevel: string;
  language: 'EN' | 'KN';
}) {
  const heuristic = classifyMistakeHeuristic(params.sig, params.language, params.educationStage);
  try {
    const sysPrompt = buildMistakeAutopsyPrompt({
      educationStage: params.educationStage,
      classLevel: params.classLevel,
      language: params.language,
    });
    const userMsg = `Subject: ${params.sig.subject || 'General'} | Topic: ${params.sig.topic || 'Core'}
Question: ${sanitizeRetrievedContext(params.sig.prompt.slice(0, 350))}
Student Picked: ${sanitizeRetrievedContext(params.sig.selectedOption)}
Correct Option: ${sanitizeRetrievedContext(params.sig.correctOption)}
Signals: timeSpent=${params.sig.timeSpentSeconds ?? 'unknown'}s, answerChanges=${params.sig.answerChangeCount ?? 0}, relatedCorrect=${params.sig.relatedCorrectCount ?? 0}
Heuristic hint: ${heuristic.category}`;

    const llmRes = await mistakeLlmCaller({
      messages: [
        { role: 'system', content: sysPrompt },
        { role: 'user', content: userMsg },
      ],
      maxTokens: env.llmMistakeMaxTokens,
      temperature: 0.2,
      timeoutMs: env.llmMistakeTimeoutMs,
    });
    const parsed = extractJsonFromModelText(llmRes.content);
    const checked = LlmMistakeClassificationSchema.safeParse(parsed);
    if (checked.success) {
      return checked.data;
    }
  } catch {
    // Graceful rule-based fallback
  }
  return heuristic;
}

export async function upsertMistakeFingerprint(studentId: string, subjectScope = 'ALL') {
  const analyses = await prisma.mistakeAnalysis.findMany({
    where: {
      studentId,
      ...(subjectScope !== 'ALL' ? { subject: subjectScope } : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });

  const countsByCategory: Record<string, number> = {
    CONCEPT_GAP: 0,
    CARELESS_SLIP: 0,
    MISREAD_QUESTION: 0,
    TIME_PRESSURE: 0,
    CALCULATION_ERROR: 0,
    OTHER: 0,
  };

  const topicMap = new Map<string, { subject: string; chapter: string; topic: string; count: number }>();
  for (const m of analyses) {
    countsByCategory[m.category] = (countsByCategory[m.category] || 0) + 1;
    const tName = m.topic || m.chapter;
    const k = `${m.subject}|${tName}`;
    const existing = topicMap.get(k);
    if (existing) {
      existing.count += 1;
    } else {
      topicMap.set(k, { subject: m.subject, chapter: m.chapter, topic: tName, count: 1 });
    }
  }

  const topWeakTopics = Array.from(topicMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return prisma.mistakeFingerprint.upsert({
    where: { studentId_subject: { studentId, subject: subjectScope } },
    create: {
      studentId,
      subject: subjectScope,
      countsByCategory,
      topWeakTopics,
      lastComputedAt: new Date(),
    },
    update: {
      countsByCategory,
      topWeakTopics,
      lastComputedAt: new Date(),
    },
  });
}

export async function analyzeQuizAttemptMistakes(
  studentId: string,
  input: {
    quizAttemptId: string;
    wrongQuestions: WrongQuestionSignalInput[];
    language: 'EN' | 'KN';
  },
  options: { skipLlm?: boolean } = {}
) {
  const totalStart = Date.now();
  let dbMs = 0;
  let llmMs = 0;
  const dbT0 = Date.now();
  const attempt = await prisma.quizAttempt.findUnique({
    where: { id: input.quizAttemptId },
  });
  if (!attempt || attempt.studentId !== studentId) {
    throw new NotFoundError('Quiz attempt not found for student');
  }

  const ctx = await getStudentAcademicContext(studentId, {
    subject: attempt.subjectName,
    chapter: attempt.chapterSlug || undefined,
    language: input.language === 'KN' ? 'Kannada' : 'English',
  });
  dbMs += Date.now() - dbT0;

  const touchedSubjects = new Set<string>();
  const results = [];
  const bgEnrichQueue: { analysisId: string; sig: WrongQuestionSignalInput; subject: string }[] = [];

  for (const wq of input.wrongQuestions) {
    const subj = wq.subject || attempt.subjectName;
    const chap = wq.chapter || attempt.chapterSlug || 'General Chapter';
    touchedSubjects.add(subj);

    const dbT1 = Date.now();
    // Strict idempotency check
    const existing = await prisma.mistakeAnalysis.findUnique({
      where: {
        studentId_quizAttemptId_questionId: {
          studentId,
          quizAttemptId: attempt.id,
          questionId: wq.questionId,
        },
      },
    });
    dbMs += Date.now() - dbT1;

    if (existing) {
      results.push(existing);
      continue;
    }

    // Always use instant rule-based classification synchronously so UI/quiz never blocks
    const classified = classifyMistakeHeuristic(wq, input.language, ctx.educationStage);

    const dbT2 = Date.now();
    const created = await prisma.mistakeAnalysis.create({
      data: {
        studentId,
        quizAttemptId: attempt.id,
        questionId: wq.questionId,
        subject: subj,
        chapter: chap,
        topic: wq.topic || chap,
        category: classified.category,
        confidence: classified.confidence,
        explanation: classified.explanation,
        suggestedFix: classified.suggestedFix,
        timeSpentSeconds: wq.timeSpentSeconds ?? null,
        answerChangeCount: wq.answerChangeCount ?? 0,
      },
    });
    dbMs += Date.now() - dbT2;
    results.push(created);

    if (!options.skipLlm && bgEnrichQueue.length < env.mistakeLlmMaxItems) {
      bgEnrichQueue.push({ analysisId: created.id, sig: wq, subject: subj });
    }
  }

  const dbT3 = Date.now();
  const fingerprint = await upsertMistakeFingerprint(studentId, 'ALL');
  for (const s of touchedSubjects) {
    await upsertMistakeFingerprint(studentId, s);
  }
  dbMs += Date.now() - dbT3;

  // Background LLM enrichment (non-blocking, bounded to first few items with timeout)
  if (bgEnrichQueue.length > 0 && process.env.NODE_ENV !== 'test') {
    setImmediate(() => {
      void (async () => {
        let updatedAny = false;
        const subjectsToRefresh = new Set<string>();
        for (const item of bgEnrichQueue) {
          try {
            const enriched = await analyzeSingleMistakeWithLlmFallback({
              sig: item.sig,
              educationStage: ctx.educationStage,
              classLevel: ctx.classLevel,
              language: input.language,
            });
            await prisma.mistakeAnalysis.update({
              where: { id: item.analysisId },
              data: {
                category: enriched.category,
                confidence: enriched.confidence,
                explanation: enriched.explanation,
                suggestedFix: enriched.suggestedFix,
              },
            });
            subjectsToRefresh.add(item.subject);
            updatedAny = true;
          } catch {
            // Keep fast rule-based result if LLM times out or DB closed
          }
        }
        if (updatedAny) {
          try {
            await upsertMistakeFingerprint(studentId, 'ALL');
            for (const s of subjectsToRefresh) {
              await upsertMistakeFingerprint(studentId, s);
            }
          } catch {
            // ignore background refresh error
          }
        }
      })();
    });
  }

  recordPerfTiming({
    route: 'POST /ai/mistakes/analyze',
    ragMs: 0,
    promptMs: 0,
    llmMs,
    toolMs: 0,
    dbMs,
    totalMs: Date.now() - totalStart,
    extra: { items: input.wrongQuestions.length, skipLlm: Boolean(options.skipLlm), bgQueued: bgEnrichQueue.length },
  });

  return { analyses: results, fingerprint };
}

export async function getMistakeFingerprintSummary(studentId: string, subject?: string) {
  const scope = subject || 'ALL';
  let fp = await prisma.mistakeFingerprint.findUnique({
    where: { studentId_subject: { studentId, subject: scope } },
  });
  if (!fp) {
    fp = await upsertMistakeFingerprint(studentId, scope);
  }

  const counts = (fp.countsByCategory as Record<string, number>) || {};
  const entries = Object.entries(counts).filter(([, c]) => c > 0).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, c]) => sum + c, 0);

  let summaryText =
    'No mistake patterns recorded yet. Keep practicing quizzes to map your strengths!';
  if (total > 0) {
    const [topCat, topCount] = entries[0];
    const readableCat = topCat.toLowerCase().replace(/_/g, ' ');
    summaryText = `Across ${total} analyzed mistakes, your most frequent pattern is ${readableCat} (${topCount}). Focusing targeted revision on this habit will raise your accuracy quickly.`;
  }

  const recentTrend = await prisma.mistakeAnalysis.findMany({
    where: { studentId, ...(subject ? { subject } : {}) },
    orderBy: { createdAt: 'desc' },
    take: 14,
    select: { id: true, category: true, subject: true, topic: true, createdAt: true },
  });

  return {
    fingerprint: fp,
    totalMistakes: total,
    dominantCategory: entries[0]?.[0] || null,
    summaryText,
    recentTrend,
  };
}

export async function getMistakeHistory(
  studentId: string,
  params: { page?: number; limit?: number; subject?: string }
) {
  const page = params.page ?? 1;
  const limit = params.limit ?? 15;
  const skip = (page - 1) * limit;

  const where = {
    studentId,
    ...(params.subject ? { subject: params.subject } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.mistakeAnalysis.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.mistakeAnalysis.count({ where }),
  ]);

  return {
    items,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getMistakeRevisionPlan(studentId: string) {
  const summary = await getMistakeFingerprintSummary(studentId);
  const counts = (summary.fingerprint.countsByCategory as Record<string, number>) || {};
  const weakTopics =
    (summary.fingerprint.topWeakTopics as {
      subject: string;
      chapter: string;
      topic: string;
      count: number;
    }[]) || [];

  const planSteps: {
    priority: number;
    category: string;
    count: number;
    subject: string;
    chapter: string;
    actionText: string;
    resourceType: string;
  }[] = [];

  if ((counts.CARELESS_SLIP || 0) > 0) {
    const sample = weakTopics[0];
    planSteps.push({
      priority: 1,
      category: 'CARELESS_SLIP',
      count: counts.CARELESS_SLIP,
      subject: sample?.subject || 'Mathematics',
      chapter: sample?.chapter || 'Core Practice',
      actionText: `${counts.CARELESS_SLIP} careless slip${counts.CARELESS_SLIP > 1 ? 's' : ''} in ${
        sample?.subject || 'quizzes'
      }: practise slow-reading questions and verify final option for 3s before submitting.`,
      resourceType: 'Practice Questions',
    });
  }

  if ((counts.CONCEPT_GAP || 0) > 0) {
    const sample = weakTopics[0];
    planSteps.push({
      priority: 1,
      category: 'CONCEPT_GAP',
      count: counts.CONCEPT_GAP,
      subject: sample?.subject || 'Science',
      chapter: sample?.chapter || 'Core Concepts',
      actionText: `${counts.CONCEPT_GAP} concept gap${counts.CONCEPT_GAP > 1 ? 's' : ''} in ${
        sample?.topic || 'core chapters'
      }: revise chapter summary & flashcards, then teach it back to your mascot.`,
      resourceType: 'Chapter Summary & PYQs',
    });
  }

  if ((counts.CALCULATION_ERROR || 0) > 0) {
    const sample = weakTopics[0];
    planSteps.push({
      priority: 2,
      category: 'CALCULATION_ERROR',
      count: counts.CALCULATION_ERROR,
      subject: sample?.subject || 'Mathematics',
      chapter: sample?.chapter || 'Numerical Practice',
      actionText: `${counts.CALCULATION_ERROR} calculation error${
        counts.CALCULATION_ERROR > 1 ? 's' : ''
      }: write out signs (+/−) and intermediate steps before selecting answers.`,
      resourceType: 'PYQs & Worked Examples',
    });
  }

  if ((counts.MISREAD_QUESTION || 0) > 0) {
    planSteps.push({
      priority: 2,
      category: 'MISREAD_QUESTION',
      count: counts.MISREAD_QUESTION,
      subject: weakTopics[0]?.subject || 'General',
      chapter: weakTopics[0]?.chapter || 'Exam Technique',
      actionText: `${counts.MISREAD_QUESTION} misread question${
        counts.MISREAD_QUESTION > 1 ? 's' : ''
      }: highlight negative/qualifier cues like "NOT", "except", or "smallest".`,
      resourceType: 'Topic Quiz Drill',
    });
  }

  if ((counts.TIME_PRESSURE || 0) > 0) {
    planSteps.push({
      priority: 3,
      category: 'TIME_PRESSURE',
      count: counts.TIME_PRESSURE,
      subject: weakTopics[0]?.subject || 'Mock Exams',
      chapter: weakTopics[0]?.chapter || 'Pacing Drill',
      actionText: `${counts.TIME_PRESSURE} time-pressure miss${
        counts.TIME_PRESSURE > 1 ? 'es' : ''
      }: practise timed 10-question Mock Tests to build steady pacing.`,
      resourceType: 'Timed Mock Test',
    });
  }

  const matchingResources = await prisma.learningResource.findMany({
    where:
      weakTopics.length > 0
        ? { subjectName: { in: weakTopics.map((w) => w.subject) } }
        : undefined,
    take: 4,
  });

  return {
    totalMistakes: summary.totalMistakes,
    summaryText: summary.summaryText,
    weakTopics,
    planSteps,
    recommendedResources: matchingResources,
  };
}

/**
 * Non-blocking post-quiz mistake analysis trigger. Never throws or delays quiz HTTP response.
 */
export function scheduleNonBlockingMistakeAnalysis(
  studentId: string,
  quizAttemptId: string,
  wrongQuestions: WrongQuestionSignalInput[]
): void {
  if (wrongQuestions.length === 0) return;
  setImmediate(() => {
    analyzeQuizAttemptMistakes(
      studentId,
      { quizAttemptId, wrongQuestions, language: 'EN' },
      { skipLlm: true }
    ).catch((err) => {
      logger.warn('Non-blocking post-quiz mistake analysis failed cleanly', {
        studentId,
        quizAttemptId,
        reason: err instanceof Error ? err.message : String(err),
      });
    });
  });
}

export async function getGuardianLearningSummary(studentId: string) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: { profile: true, guardianConsent: true },
  });
  if (!student) throw new NotFoundError('Student not found');
  if (student.profile?.isUnder18 && !student.guardianConsent?.consentAccepted) {
    return {
      consentAccepted: false,
      message: 'Guardian consent not recorded for this student account.',
    };
  }

  const completedTeachBacks = await prisma.teachBackSession.findMany({
    where: { studentId, status: 'COMPLETED' },
    select: { score: true },
  });
  const sessionsCompleted = completedTeachBacks.length;
  const avgTeachBackScore =
    sessionsCompleted > 0
      ? Math.round(
          completedTeachBacks.reduce((s, x) => s + (x.score ?? 0), 0) / sessionsCompleted
        )
      : null;

  const fpSummary = await getMistakeFingerprintSummary(studentId);

  return {
    consentAccepted: true,
    sessionsCompleted,
    avgTeachBackScore,
    topMistakeCategory: fpSummary.dominantCategory,
    totalMistakesAnalyzed: fpSummary.totalMistakes,
  };
}
