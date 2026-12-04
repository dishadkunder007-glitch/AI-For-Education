import { prisma } from '../database/prismaClient.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import {
  buildTeachBackConfusedLearnerPrompt,
  buildTeachBackEvaluatorPrompt,
} from '../agents/systemPrompts.js';
import {
  clampAssistantOutput,
  containsPromptInjection,
  resolveTurnLanguage,
  sanitizeRetrievedContext,
  validateEducationalInput,
} from '../agents/safetyGuard.js';
import { retrieveCurriculumChunks } from '../rag/retriever.js';
import { RetrievedChunkDTO } from '../models/types.js';
import { invokeLlmWithRetry, LlmMessage, streamLlmChat } from './llmService.js';
import { getStudentAcademicContext } from './studentService.js';
import { TeachBackEvaluationOutputSchema } from '../validators/teachBackMistakeValidators.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors.js';
import { recordPerfTiming } from '../utils/perfTimer.js';
import { getMascotForStage, resolveMascotName } from '../config/mascotsConfig.js';

export const MAX_TEACH_BACK_TURNS = 8;

const SESSION_CHUNK_CACHE_TTL_MS = 30 * 60 * 1000;
const sessionChunkCache = new Map<string, { chunks: RetrievedChunkDTO[]; expiresAt: number }>();

function cacheSessionChunks(sessionId: string, chunks: RetrievedChunkDTO[]): void {
  if (sessionChunkCache.size > 200) {
    const oldestKey = sessionChunkCache.keys().next().value;
    if (oldestKey) sessionChunkCache.delete(oldestKey);
  }
  sessionChunkCache.set(sessionId, {
    chunks,
    expiresAt: Date.now() + SESSION_CHUNK_CACHE_TTL_MS,
  });
}

function getCachedSessionChunks(sessionId: string): RetrievedChunkDTO[] | null {
  const entry = sessionChunkCache.get(sessionId);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    sessionChunkCache.delete(sessionId);
    return null;
  }
  return entry.chunks;
}

export type TeachBackFinishStageKey = 'reading' | 'checking' | 'preparing';

export interface TeachBackStreamCallbacks {
  onMeta?: (meta: Record<string, unknown>) => void;
  onToken?: (delta: string) => void;
  onStage?: (stage: { stageKey: TeachBackFinishStageKey; label: string }) => void;
}

type LlmCallerFn = typeof invokeLlmWithRetry;
let activeLlmCaller: LlmCallerFn = invokeLlmWithRetry;

async function runTeachBackGeneration(
  params: {
    messages: LlmMessage[];
    maxTokens: number;
    temperature: number;
  },
  onToken?: (delta: string) => void
) {
  if (onToken && activeLlmCaller === invokeLlmWithRetry) {
    return streamLlmChat(params, onToken);
  }
  const res = await activeLlmCaller(params);
  if (onToken && res.content) {
    onToken(res.content);
  }
  return res;
}

export function setTeachBackLlmCaller(fn?: LlmCallerFn): void {
  activeLlmCaller = fn || invokeLlmWithRetry;
}

export function resolveMascotForStage(stage: 'early' | 'school' | 'puc'): string {
  return getMascotForStage(stage).name;
}

async function assertStudentConsentEligible(studentId: string): Promise<void> {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: { profile: true, guardianConsent: true },
  });
  if (!student) throw new NotFoundError('Student not found');
  if (student.profile?.isUnder18 && !student.guardianConsent?.consentAccepted) {
    throw new ForbiddenError('Verified guardian consent is required for under-18 AI sessions');
  }
}

export function extractJsonFromModelText(raw: string): unknown | null {
  const cleaned = raw
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export function buildDeterministicTeachBackFallback(params: {
  studentTranscript: string;
  syllabusSnippets: string[];
  concept: string;
  chapter: string;
  language: 'EN' | 'KN';
}) {
  const normalizedStudent = params.studentTranscript.toLowerCase();
  const rawCorpus = params.syllabusSnippets.join(' ');
  const keywords = Array.from(
    new Set(
      rawCorpus
        .toLowerCase()
        .split(/[^a-z0-9\u0c80-\u0cff]+/)
        .filter((w) => w.length >= 5)
    )
  ).slice(0, 10);

  const matched = keywords.filter((kw) => normalizedStudent.includes(kw));
  const missed = keywords.filter((kw) => !normalizedStudent.includes(kw));

  const wordCount = params.studentTranscript.trim().split(/\s+/).filter(Boolean).length;
  const coverageRatio = keywords.length > 0 ? matched.length / keywords.length : 0.6;
  const baseScore = wordCount >= 12 ? 55 : 35;
  const score = Math.min(96, Math.max(25, Math.round(baseScore + coverageRatio * 42)));

  const coveredPoints =
    matched.length > 0
      ? matched.slice(0, 4).map((m) => `Explained concept keyword "${m}" in context of ${params.concept}`)
      : wordCount >= 6
        ? [`Shared core idea of ${params.concept} cleanly in your own words`]
        : [];

  const missedPoints =
    missed.length > 0
      ? missed.slice(0, 3).map((m) => `Review how "${m}" connects to ${params.concept}`)
      : [`Include one concrete numerical or everyday example from ${params.chapter}`];

  const feedbackSummary =
    params.language === 'KN'
      ? `ಚೆನ್ನಾಗಿದೆ! ನೀವು "${params.concept}" ಕುರಿತು ವಿವರಿಸಿದ್ದೀರಿ. ಮುಂದಿನ ಬಾರಿ ಇನ್ನಷ್ಟು ನಿಖರ ಪದಗಳು ಮತ್ತು ಉದಾಹರಣೆಗಳನ್ನು ಸೇರಿಸಿ.`
      : `Great effort teaching ${params.concept}! You captured key reasoning clearly; adding a quick example and missed terms will boost mastery further.`;

  return TeachBackEvaluationOutputSchema.parse({
    score,
    coveredPoints,
    missedPoints,
    incorrectPoints: [],
    feedbackSummary,
    suggestedNextSection: params.chapter,
  });
}

function buildConfusedOpeningFallback(params: {
  mascot: string;
  stage: 'early' | 'school' | 'puc';
  concept: string;
  language: 'EN' | 'KN';
}): string {
  const def = getMascotForStage(params.stage);
  const name = resolveMascotName(params.mascot, params.stage);
  if (params.language === 'KN') {
    return `${def.introKn} ನನಗೆ "${params.concept}" ಸ್ವಲ್ಪ ಗೊಂದಲವಾಗಿದೆ—ಒಂದು ಸುಲಭ ಉದಾಹರಣೆಯೊಂದಿಗೆ ಕಲಿಸುತ್ತೀರಾ?`;
  }
  return `${def.introEn} Right now "${params.concept}" has me puzzled—could you teach me the main idea in simple words first? (${name})`;
}

export async function startTeachBackSession(
  studentId: string,
  input: {
    subject: string;
    chapter: string;
    concept: string;
    language: 'EN' | 'KN';
    inputMode: 'TEXT' | 'VOICE';
  },
  callbacks?: TeachBackStreamCallbacks
) {
  const totalStart = Date.now();
  let dbMs = 0;
  let promptMs = 0;
  let llmMs = 0;
  const dbT0 = Date.now();
  await assertStudentConsentEligible(studentId);
  const safeCheck = validateEducationalInput(`${input.subject} ${input.chapter} ${input.concept}`);
  if (!safeCheck.safe) {
    throw new BadRequestError(safeCheck.reason || 'Input rejected by educational safety filter');
  }
  if (containsPromptInjection(input.concept)) {
    throw new BadRequestError('Please enter a valid syllabus concept name.');
  }

  const ctx = await getStudentAcademicContext(studentId, {
    subject: input.subject,
    chapter: input.chapter,
    topic: input.concept,
    language: input.language === 'KN' ? 'Kannada' : 'English',
  });
  dbMs += Date.now() - dbT0;

  const mascot = resolveMascotForStage(ctx.educationStage);
  const ragT0 = Date.now();
  const chunks = await retrieveCurriculumChunks({
    query: `${input.subject} ${input.chapter} ${input.concept}`,
    context: ctx,
    subjectOverride: input.subject,
    chapterOverride: input.chapter,
    limit: Math.min(3, env.ragTopK),
  });
  const ragMs = Date.now() - ragT0;

  const retentionUntil = new Date(Date.now() + env.conversationRetentionDays * 24 * 60 * 60 * 1000);
  const dbT1 = Date.now();
  const session = await prisma.teachBackSession.create({
    data: {
      studentId,
      board: ctx.board,
      classLevel: ctx.classLevel,
      stream: ctx.stream ?? null,
      subject: input.subject,
      chapter: input.chapter,
      concept: input.concept,
      language: input.language,
      mascot,
      status: 'ACTIVE',
      retentionUntil,
    },
  });
  dbMs += Date.now() - dbT1;

  // Cache chunks per session so follow-up /message and /finish never re-run pgvector
  cacheSessionChunks(session.id, chunks);
  const citations = chunks.map((c) => ({ title: c.title, chapter: c.chapter, similarity: c.similarity }));
  callbacks?.onMeta?.({ session, citations });

  let usedFallback = false;
  let openingQuestion = buildConfusedOpeningFallback({
    mascot,
    stage: ctx.educationStage,
    concept: input.concept,
    language: input.language,
  });

  try {
    const promptT0 = Date.now();
    const sysPrompt = buildTeachBackConfusedLearnerPrompt({
      educationStage: ctx.educationStage,
      classLevel: ctx.classLevel,
      board: ctx.board,
      stream: ctx.stream,
      mascot,
      subject: input.subject,
      chapter: input.chapter,
      concept: input.concept,
      language: input.language,
    });
    const refText = chunks
      .map((c) => sanitizeRetrievedContext(c.content.slice(0, env.ragChunkMaxChars)))
      .join('\n');
    promptMs += Date.now() - promptT0;
    const llmT0 = Date.now();
    const llmRes = await runTeachBackGeneration(
      {
        messages: [
          { role: 'system', content: sysPrompt },
          {
            role: 'user',
            content: `SNIPPETS:\n${refText || 'Topic intro'}\nGreet student as ${mascot} and ask 1 short confused opening question about "${input.concept}".`,
          },
        ],
        maxTokens: env.llmTeachBackMaxTokens,
        temperature: 0.45,
      },
      callbacks?.onToken
    );
    llmMs += Date.now() - llmT0;
    if (llmRes.content.trim()) {
      openingQuestion = clampAssistantOutput(llmRes.content);
    } else {
      usedFallback = true;
    }
  } catch (err) {
    usedFallback = true;
    logger.warn('Teach-Back opening LLM fallback triggered', {
      sessionId: session.id,
      reason: err instanceof Error ? err.message : String(err),
    });
    callbacks?.onToken?.(openingQuestion);
  }

  const dbT2 = Date.now();
  const openingTurn = await prisma.teachBackTurn.create({
    data: {
      sessionId: session.id,
      role: 'MASCOT',
      content: openingQuestion,
      inputMode: input.inputMode,
    },
  });
  dbMs += Date.now() - dbT2;

  recordPerfTiming({
    route: 'POST /ai/teach-back/start',
    ragMs,
    promptMs,
    llmMs,
    toolMs: 0,
    dbMs,
    totalMs: Date.now() - totalStart,
    extra: { chunks: chunks.length, usedFallback },
  });

  return {
    session,
    openingTurn,
    usedFallback,
    citations,
  };
}

export async function postTeachBackMessage(
  studentId: string,
  sessionId: string,
  input: { message: string; inputMode: 'TEXT' | 'VOICE' },
  callbacks?: TeachBackStreamCallbacks
) {
  const totalStart = Date.now();
  let dbMs = 0;
  let promptMs = 0;
  let llmMs = 0;
  const dbT0 = Date.now();
  await assertStudentConsentEligible(studentId);
  const session = await prisma.teachBackSession.findUnique({
    where: { id: sessionId },
    include: { turns: { orderBy: { createdAt: 'asc' } } },
  });
  dbMs += Date.now() - dbT0;
  if (!session) throw new NotFoundError('Teach-Back session not found');
  if (session.studentId !== studentId) {
    throw new ForbiddenError('Cannot participate in another student Teach-Back session');
  }
  if (session.status !== 'ACTIVE') {
    throw new BadRequestError('Teach-Back session is already completed');
  }
  if (session.turnCount >= MAX_TEACH_BACK_TURNS) {
    throw new BadRequestError(
      `Maximum of ${MAX_TEACH_BACK_TURNS} turns reached. Please finish the session to view your evaluation report.`
    );
  }

  const safety = validateEducationalInput(input.message);
  if (!safety.safe) {
    throw new BadRequestError(safety.reason || 'Unsafe input blocked');
  }
  if (containsPromptInjection(input.message)) {
    throw new BadRequestError('Please keep explanations focused on the academic topic.');
  }

  const dbT1 = Date.now();
  const studentTurn = await prisma.teachBackTurn.create({
    data: {
      sessionId: session.id,
      role: 'STUDENT',
      content: input.message.trim(),
      inputMode: input.inputMode,
    },
  });

  const nextTurnCount = session.turnCount + 1;
  await prisma.teachBackSession.update({
    where: { id: session.id },
    data: { turnCount: nextTurnCount },
  });

  const ctx = await getStudentAcademicContext(studentId, {
    subject: session.subject,
    chapter: session.chapter,
    topic: session.concept,
    language: session.language === 'KN' ? 'Kannada' : 'English',
  });
  dbMs += Date.now() - dbT1;

  callbacks?.onMeta?.({ studentTurn, turnCount: nextTurnCount, maxTurns: MAX_TEACH_BACK_TURNS });

  // Reuse chunks cached on /start to avoid re-running pgvector on every message turn
  const ragT0 = Date.now();
  let chunks = getCachedSessionChunks(session.id);
  if (!chunks) {
    chunks = await retrieveCurriculumChunks({
      query: `${session.subject} ${session.chapter} ${session.concept}`,
      context: ctx,
      subjectOverride: session.subject,
      chapterOverride: session.chapter,
      limit: 2,
    });
    cacheSessionChunks(session.id, chunks);
  }
  const ragMs = Date.now() - ragT0;

  const turnLang = resolveTurnLanguage(input.message, session.language);
  let usedFallback = false;
  let mascotReply =
    turnLang === 'KN'
      ? `ಆಸಕ್ತಿದಾಯಕವಾಗಿದೆ! ಆದರೆ "${session.concept}" ದಲ್ಲಿ ಇದಕ್ಕೆ ಕಾರಣವೇನು ಅಥವಾ ಒಂದು ಚಿಕ್ಕ ಉದಾಹರಣೆ ಕೊಡಬಲ್ಲಿರಾ?`
      : `Ooh, that helps! Wait—why does that happen in "${session.concept}", or can you share one simple example so I don't mix it up?`;

  try {
    const promptT0 = Date.now();
    const sysPrompt = buildTeachBackConfusedLearnerPrompt({
      educationStage: ctx.educationStage,
      classLevel: session.classLevel,
      board: session.board,
      stream: session.stream,
      mascot: resolveMascotName(session.mascot, ctx.educationStage),
      subject: session.subject,
      chapter: session.chapter,
      concept: session.concept,
      language: turnLang,
    });
    const history: LlmMessage[] = session.turns.slice(-env.chatHistoryTurns).map((t: { role: string; content: any; }) => ({
      role: t.role === 'STUDENT' ? 'user' : 'assistant',
      content: t.content,
    }));
    const refSnippet = chunks
      .slice(0, 2)
      .map((c) => sanitizeRetrievedContext(c.content.slice(0, env.ragChunkMaxChars)))
      .join('\n');
    promptMs += Date.now() - promptT0;
    const llmT0 = Date.now();
    const llmRes = await runTeachBackGeneration(
      {
        messages: [
          { role: 'system', content: `${sysPrompt}\n\nSNIPPETS:\n${refSnippet}` },
          ...history,
          { role: 'user', content: input.message.trim() },
        ],
        maxTokens: env.llmTeachBackMaxTokens,
        temperature: 0.45,
      },
      callbacks?.onToken
    );
    llmMs += Date.now() - llmT0;
    if (llmRes.content.trim()) {
      mascotReply = clampAssistantOutput(llmRes.content);
    } else {
      usedFallback = true;
    }
  } catch (err) {
    usedFallback = true;
    logger.warn('Teach-Back follow-up LLM fallback triggered', {
      sessionId: session.id,
      reason: err instanceof Error ? err.message : String(err),
    });
    callbacks?.onToken?.(mascotReply);
  }

  const dbT2 = Date.now();
  const mascotTurn = await prisma.teachBackTurn.create({
    data: {
      sessionId: session.id,
      role: 'MASCOT',
      content: mascotReply,
      inputMode: 'TEXT',
    },
  });
  dbMs += Date.now() - dbT2;

  recordPerfTiming({
    route: 'POST /ai/teach-back/message',
    ragMs,
    promptMs,
    llmMs,
    toolMs: 0,
    dbMs,
    totalMs: Date.now() - totalStart,
    extra: { chunks: chunks.length, turnCount: nextTurnCount, usedFallback },
  });

  return {
    studentTurn,
    mascotTurn,
    usedFallback,
    turnCount: nextTurnCount,
    maxTurns: MAX_TEACH_BACK_TURNS,
    readyToFinish: nextTurnCount >= 2,
  };
}

export async function evaluateTeachBackExplanation(params: {
  classLevel: string;
  subject: string;
  chapter: string;
  concept: string;
  language: 'EN' | 'KN';
  studentTranscript: string;
  syllabusSnippets: string[];
}) {
  const sysPrompt = buildTeachBackEvaluatorPrompt({
    classLevel: params.classLevel,
    subject: params.subject,
    chapter: params.chapter,
    concept: params.concept,
    language: params.language,
  });

  const userPayload = `SYLLABUS:\n${params.syllabusSnippets
    .slice(0, 3)
    .map((s) => sanitizeRetrievedContext(s.slice(0, env.ragChunkMaxChars)))
    .join('\n---\n')}\n\nSTUDENT:\n${sanitizeRetrievedContext(
      params.studentTranscript.slice(0, 1400)
    )}`;

  try {
    const llmRes = await activeLlmCaller({
      messages: [
        { role: 'system', content: sysPrompt },
        { role: 'user', content: userPayload },
      ],
      maxTokens: env.llmEvalMaxTokens,
      temperature: 0.2,
    });

    const parsedJson = extractJsonFromModelText(llmRes.content);
    const checked = TeachBackEvaluationOutputSchema.safeParse(parsedJson);
    if (checked.success) {
      return { evaluation: checked.data, usedFallback: false };
    }
  } catch {
    // Graceful deterministic syllabus fallback
  }

  return {
    evaluation: buildDeterministicTeachBackFallback({
      studentTranscript: params.studentTranscript,
      syllabusSnippets: params.syllabusSnippets,
      concept: params.concept,
      chapter: params.chapter,
      language: params.language,
    }),
    usedFallback: true,
  };
}

export async function finishTeachBackSession(
  studentId: string,
  sessionId: string,
  onStage?: (stage: { stageKey: TeachBackFinishStageKey; label: string }) => void
) {
  const totalStart = Date.now();
  let dbMs = 0;
  const dbT0 = Date.now();
  await assertStudentConsentEligible(studentId);
  const session = await prisma.teachBackSession.findUnique({
    where: { id: sessionId },
    include: { turns: { orderBy: { createdAt: 'asc' } } },
  });
  dbMs += Date.now() - dbT0;
  if (!session) throw new NotFoundError('Teach-Back session not found');
  if (session.studentId !== studentId) {
    throw new ForbiddenError('Cannot complete another student Teach-Back session');
  }

  if (session.status === 'COMPLETED' && session.score !== null) {
    return {
      alreadyCompleted: true,
      session: { ...session, mascot: resolveMascotName(session.mascot) },
      newlyUnlockedBadges: [] as string[],
      xpAwarded: session.xpAwarded,
    };
  }

  const studentTurns = session.turns.filter((t: { role: string; }) => t.role === 'STUDENT');
  if (studentTurns.length === 0) {
    throw new BadRequestError('Please share at least one explanation before finishing Teach-Back mode');
  }

  onStage?.({ stageKey: 'reading', label: 'Reading your explanation...' });

  const transcript = studentTurns.map((t: { content: any; }, i: number) => `Turn ${i + 1}: ${t.content}`).join('\n');
  const dbT1 = Date.now();
  const ctx = await getStudentAcademicContext(studentId, {
    subject: session.subject,
    chapter: session.chapter,
    topic: session.concept,
    language: session.language === 'KN' ? 'Kannada' : 'English',
  });
  dbMs += Date.now() - dbT1;

  onStage?.({ stageKey: 'checking', label: 'Checking the syllabus...' });

  const ragT0 = Date.now();
  let chunks = getCachedSessionChunks(session.id);
  if (!chunks) {
    chunks = await retrieveCurriculumChunks({
      query: `${session.subject} ${session.chapter} ${session.concept}`,
      context: ctx,
      subjectOverride: session.subject,
      chapterOverride: session.chapter,
      limit: Math.min(4, env.ragTopK),
    });
  } else {
    sessionChunkCache.delete(session.id);
  }
  const ragMs = Date.now() - ragT0;

  const effectiveEvalLang = resolveTurnLanguage(transcript, session.language);
  const evalT0 = Date.now();
  const { evaluation, usedFallback } = await evaluateTeachBackExplanation({
    classLevel: session.classLevel,
    subject: session.subject,
    chapter: session.chapter,
    concept: session.concept,
    language: effectiveEvalLang,
    studentTranscript: transcript,
    syllabusSnippets: chunks.map((c) => c.content),
  });
  const llmMs = Date.now() - evalT0;

  onStage?.({ stageKey: 'preparing', label: 'Preparing your report...' });

  const cleanScore = Math.round(evaluation.score);
  const xpAwarded = 10 + Math.round((cleanScore / 100) * 40);
  const starsAwarded = cleanScore >= 80 ? 3 : cleanScore >= 50 ? 2 : 1;

  const dbT2 = Date.now();
  const updatedSession = await prisma.teachBackSession.update({
    where: { id: session.id },
    data: {
      status: 'COMPLETED',
      score: cleanScore,
      coveredPoints: evaluation.coveredPoints,
      missedPoints: evaluation.missedPoints,
      incorrectPoints: evaluation.incorrectPoints,
      feedbackSummary: evaluation.feedbackSummary,
      xpAwarded,
      completedAt: new Date(),
    },
  });

  // Update XP, stars & Teach-Back badges safely
  const todayIso = new Date().toISOString().slice(0, 10);
  const profile = await prisma.studentProfile.findUniqueOrThrow({ where: { studentId } });
  await prisma.studentProfile.update({
    where: { studentId },
    data: {
      xp: { increment: xpAwarded },
      stars: { increment: starsAwarded },
      weeklyStars: { increment: starsAwarded },
      dailyStars: profile.lastRewardOn === todayIso ? profile.dailyStars + starsAwarded : starsAwarded,
      lastRewardOn: todayIso,
    },
  });

  const completedCount = await prisma.teachBackSession.count({
    where: { studentId, status: 'COMPLETED' },
  });
  const highScoreCount = await prisma.teachBackSession.count({
    where: { studentId, status: 'COMPLETED', score: { gte: 80 } },
  });

  const prog = await prisma.studentProgress.findUniqueOrThrow({ where: { studentId } });
  const badges = new Set((prog.earnedBadgeIds as string[]) || []);
  const newlyUnlockedBadges: string[] = [];

  if (completedCount >= 1 && !badges.has('badge-teacher')) {
    badges.add('badge-teacher');
    newlyUnlockedBadges.push('badge-teacher');
  }
  if (highScoreCount >= 5 && !badges.has('badge-master-teacher')) {
    badges.add('badge-master-teacher');
    newlyUnlockedBadges.push('badge-master-teacher');
  }

  if (newlyUnlockedBadges.length > 0) {
    await prisma.studentProgress.update({
      where: { studentId },
      data: { earnedBadgeIds: Array.from(badges) },
    });
  }
  dbMs += Date.now() - dbT2;

  recordPerfTiming({
    route: 'POST /ai/teach-back/finish',
    ragMs,
    promptMs: 0,
    llmMs,
    toolMs: 0,
    dbMs,
    totalMs: Date.now() - totalStart,
    extra: { chunks: chunks.length, usedFallback },
  });

  return {
    alreadyCompleted: false,
    session: { ...updatedSession, mascot: resolveMascotName(updatedSession.mascot, ctx.educationStage) },
    evaluation,
    usedFallback,
    xpAwarded,
    starsAwarded,
    newlyUnlockedBadges,
    citations: chunks.map((c) => ({ title: c.title, chapter: c.chapter, similarity: c.similarity })),
  };
}

export async function getTeachBackHistory(studentId: string, page = 1, limit = 10) {
  await assertStudentConsentEligible(studentId);
  // Enforce retention expiry automatically
  await prisma.teachBackSession.deleteMany({
    where: { studentId, retentionUntil: { lt: new Date() } },
  });

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    prisma.teachBackSession.findMany({
      where: { studentId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.teachBackSession.count({ where: { studentId } }),
  ]);

  return {
    items: items.map((item) => ({
      ...item,
      mascot: resolveMascotName(item.mascot),
    })),
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}
