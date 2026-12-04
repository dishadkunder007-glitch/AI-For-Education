import { prisma } from '../database/prismaClient.js';
import { logger } from '../config/logger.js';
import { invokeLlmWithRetry } from './llmService.js';
import { getGuardianLearningSummary } from './mistakeAutopsyService.js';
import { extractJsonFromModelText } from './teachBackService.js';
import { GuardianWeeklyLlmSchema, MistakeCategory } from '../validators/teachBackMistakeValidators.js';

type GuardianLlmCallerFn = typeof invokeLlmWithRetry;
let guardianLlmCaller: GuardianLlmCallerFn = invokeLlmWithRetry;

export function setGuardianWeeklyLlmCaller(fn?: GuardianLlmCallerFn): void {
  guardianLlmCaller = fn || invokeLlmWithRetry;
}

export interface GuardianWeeklyReportTextBlock {
  summaryText: string;
  homeTipTitle: string;
  homeTip: string;
  encouragement: string;
  topMistakeLabel: string;
}

export interface GuardianWeeklyReportDTO {
  consentAccepted: boolean;
  message?: string;
  periodStart: string;
  periodEnd: string;
  studentFirstName: string;
  classLevel: string;
  guardianName: string | null;
  chaptersStudiedCount: number;
  chaptersStudiedTitles: string[];
  studyMinutesLast7Days: number;
  quizTrend: {
    attemptsCount: number;
    averageScore: number | null;
    earliestScore: number | null;
    latestScore: number | null;
    deltaPct: number | null;
    direction: 'up' | 'down' | 'steady' | 'none';
  };
  teachBack: {
    sessionsCount: number;
    averageScore: number | null;
  };
  topMistakeCategory: MistakeCategory | null;
  topMistakeCount: number;
  totalMistakesLast7Days: number;
  usedFallback: boolean;
  localized: {
    EN: GuardianWeeklyReportTextBlock;
    KN: GuardianWeeklyReportTextBlock;
  };
}

function getCategoryLabel(cat: MistakeCategory | null, lang: 'EN' | 'KN'): string {
  const en: Record<MistakeCategory, string> = {
    CONCEPT_GAP: 'Needs a gentle concept recap',
    CARELESS_SLIP: 'Quick rushing slip',
    MISREAD_QUESTION: 'Missed clue words in question',
    TIME_PRESSURE: 'Timer rush near end of quiz',
    CALCULATION_ERROR: 'Number or +/- sign mix-up',
    OTHER: 'Mixed small errors',
  };
  const kn: Record<MistakeCategory, string> = {
    CONCEPT_GAP: 'ಮೂಲ ವಿಷಯದ ಸರಳ ಪುನರವಲೋಕನ ಬೇಕು',
    CARELESS_SLIP: 'ಆತುರದಿಂದಾದ ಚಿಕ್ಕ ತಪ್ಪು',
    MISREAD_QUESTION: 'ಪ್ರಶ್ನೆಯ ಪದಗಳನ್ನು ಓದುವಲ್ಲಿ ಗೊಂದಲ',
    TIME_PRESSURE: 'ಸಮಯ ಮುಗಿಯುವ ಆತುರ',
    CALCULATION_ERROR: 'ಸಂಖ್ಯೆ ಅಥವಾ (+ / −) ಚಿಹ್ನೆಯ ತಪ್ಪು',
    OTHER: 'ಚಿಕ್ಕಪುಟ್ಟ ಸಾಮಾನ್ಯ ತಪ್ಪುಗಳು',
  };
  if (!cat) return lang === 'KN' ? 'ಇನ್ನೂ ವಿಶೇಷ ತಪ್ಪುಗಳು ಕಂಡುಬಂದಿಲ್ಲ' : 'No problem pattern spotted yet';
  return lang === 'KN' ? kn[cat] : en[cat];
}

function buildRuleBasedHomeTip(topCategory: MistakeCategory | null, studentFirstName: string): {
  EN: { homeTipTitle: string; homeTip: string };
  KN: { homeTipTitle: string; homeTip: string };
} {
  switch (topCategory) {
    case 'TIME_PRESSURE':
      return {
        EN: {
          homeTipTitle: 'Calm 2-Minute Check Routine',
          homeTip: `Ask ${studentFirstName} before study starts: "Keep the last 2 minutes just to sit calmly and check your answers—no rushing!" You do not need to check the textbook.`,
        },
        KN: {
          homeTipTitle: 'ಕೊನೆಯ 2 ನಿಮಿಷಗಳ ಶಾಂತ ಪರಿಶೀಲನೆ',
          homeTip: `${studentFirstName}ಗೆ ಅಭ್ಯಾಸಕ್ಕೂ ಮೊದಲು ಹೇಳಿ: "ಕೊನೆಯ 2 ನಿಮಿಷ ಆತುರಪಡದೆ ಉತ್ತರಗಳನ್ನು ಒಮ್ಮೆ ನೋಡಿಕೊಳ್ಳಿ." ಪಠ್ಯಪುಸ್ತಕ ನೋಡದೆಯೇ ನೀವು ಈ ಅಭ್ಯಾಸ ಬೆಳೆಸಬಹುದು.`,
        },
      };
    case 'CARELESS_SLIP':
      return {
        EN: {
          homeTipTitle: 'Read Out Loud Once Before Clicking',
          homeTip: `Invite ${studentFirstName} to read one question aloud slowly at home before choosing an answer. Slowing down by 5 seconds avoids silly slips—no subject help needed.`,
        },
        KN: {
          homeTipTitle: 'ಒಮ್ಮೆ ಗಟ್ಟಿಯಾಗಿ ಓದುವ ಅಭ್ಯಾಸ',
          homeTip: `ಮನೆಯಲ್ಲಿ ಉತ್ತರ ಆರಿಸುವ ಮೊದಲು ಪ್ರಶ್ನೆಯನ್ನು ನಿಧಾನವಾಗಿ ಗಟ್ಟಿಯಾಗಿ ಓದಲು ${studentFirstName}ಗೆ ಹೇಳಿ. ಕೇವಲ 5 ಸೆಕೆಂಡ್ ನಿಧಾನಿಸಿದರೆ ಆತುರದ ತಪ್ಪುಗಳು ಕಡಿಮೆಯಾಗುತ್ತವೆ.`,
        },
      };
    case 'MISREAD_QUESTION':
      return {
        EN: {
          homeTipTitle: 'Finger-Point Clue Word Check',
          homeTip: `Ask ${studentFirstName} to point a finger under the question as they read it and tell you in Kannada or English what the question is actually asking.`,
        },
        KN: {
          homeTipTitle: 'ಬೆರಳಿಟ್ಟು ಪ್ರಶ್ನೆ ಓದುವ ಅಭ್ಯಾಸ',
          homeTip: `${studentFirstName} ಪ್ರಶ್ನೆ ಓದುವಾಗ ಬೆರಳಿಟ್ಟು ಓದಿ, "ಈ ಪ್ರಶ್ನೆ ಏನು ಕೇಳುತ್ತಿದೆ?" ಎಂದು ನಿಮ್ಮೊಂದಿಗೆ ಸರಳವಾಗಿ ಹೇಳಿಕೊಳ್ಳಲು ಪ್ರೋತ್ಸಾಹಿಸಿ.`,
        },
      };
    case 'CALCULATION_ERROR':
      return {
        EN: {
          homeTipTitle: 'Keep One Rough Notebook Nearby',
          homeTip: `Simply keep a small rough notebook and pencil next to ${studentFirstName} while using ANVIKSHA so number steps aren't done only in their head.`,
        },
        KN: {
          homeTipTitle: 'ಪಕ್ಕದಲ್ಲಿ ಒಂದು ರಫ್ ನೋಟ್‌ಬುಕ್ ಇಡಿ',
          homeTip: `${studentFirstName} ಅಭ್ಯಾಸ ಮಾಡುವಾಗ ಪಕ್ಕದಲ್ಲಿ ಒಂದು ರಫ್ ಪುಸ್ತಕ ಮತ್ತು ಪೆನ್ಸಿಲ್ ಇಡಲು ನೆನಪಿಸಿ—ಬರೆದು ಲೆಕ್ಕ ಮಾಡುವುದರಿಂದ ಸಂಖ್ಯೆಯ ತಪ್ಪುಗಳು ತಪ್ಪುತ್ತವೆ.`,
        },
      };
    case 'CONCEPT_GAP':
      return {
        EN: {
          homeTipTitle: '5-Minute Kitchen-Table Story Chat',
          homeTip: `Over dinner or tea, ask ${studentFirstName}: "Tell me in simple words what you taught the ANVIKSHA mascot today!" Listening warmly builds deep memory even if you never studied the topic.`,
        },
        KN: {
          homeTipTitle: '5 ನಿಮಿಷದ ಮನೆಯ ಕಥೆ ಮಾತುಕತೆ',
          homeTip: `ಊಟದ ಸಮಯದಲ್ಲಿ ${studentFirstName}ಗೆ ಕೇಳಿ: "ಇಂದು ನೀನು ಮ್ಯಾಸ್ಕಾಟ್‌ಗೆ ಏನು ಕಲಿಸಿದೆ, ನನಗೂ ಸರಳವಾಗಿ ಹೇಳು!" ಪಾಠ ಗೊತ್ತಿಲ್ಲದಿದ್ದರೂ ನೀವು ಕೇಳಿಸಿಕೊಳ್ಳುವುದೇ ದೊಡ್ಡ ಪ್ರೋತ್ಸಾಹ.`,
        },
      };
    default:
      return {
        EN: {
          homeTipTitle: 'Daily Effort Check-In (No Textbook Needed)',
          homeTip: `Praise ${studentFirstName} for showing up this week and ask: "Which lesson felt easiest today, and what took a little extra time?" Warm encouragement keeps study habits steady.`,
        },
        KN: {
          homeTipTitle: 'ದಿನನಿತ್ಯದ ಪ್ರೀತಿಯ ಮಾತುಕತೆ',
          homeTip: `ಈ ವಾರ ${studentFirstName} ಮಾಡಿದ ಪ್ರಯತ್ನವನ್ನು ಮೆಚ್ಚಿ ಹೀಗೆ ಕೇಳಿ: "ಇಂದು ಯಾವ ಪಾಠ ಸುಲಭವಾಗಿತ್ತು, ಯಾವುದು ಸ್ವಲ್ಪ ಕಷ್ಟವಾಯಿತು?" ನಿಮ್ಮ ಪ್ರೋತ್ಸಾಹವೇ ಮಗುವಿಗೆ ದೊಡ್ಡ ಶಕ್ತಿ.`,
        },
      };
  }
}

export function buildRuleBasedWeeklyBlocks(params: {
  studentFirstName: string;
  chaptersStudiedCount: number;
  studyMinutesLast7Days: number;
  quizCount: number;
  avgQuiz: number | null;
  quizDirection: 'up' | 'down' | 'steady' | 'none';
  teachBackCount: number;
  avgTeachBack: number | null;
  topMistakeCategory: MistakeCategory | null;
}): { EN: GuardianWeeklyReportTextBlock; KN: GuardianWeeklyReportTextBlock } {
  const tips = buildRuleBasedHomeTip(params.topMistakeCategory, params.studentFirstName);

  const enTrend =
    params.quizCount === 0
      ? 'No topic quizzes taken yet this week.'
      : params.quizDirection === 'up'
        ? `Quiz scores improved across ${params.quizCount} attempt(s), averaging ${params.avgQuiz}%.`
        : params.quizDirection === 'down'
          ? `${params.quizCount} quiz attempt(s) averaged ${params.avgQuiz}%—a quick calm review will help.`
          : `${params.quizCount} quiz attempt(s) stayed steady around ${params.avgQuiz}%.`;

  const knTrend =
    params.quizCount === 0
      ? 'ಈ ವಾರ ಇನ್ನೂ ಕ್ವಿಜ್ ತೆಗೆದುಕೊಂಡಿಲ್ಲ.'
      : params.quizDirection === 'up'
        ? `${params.quizCount} ಕ್ವಿಜ್‌ಗಳಲ್ಲಿ ಅಂಕಗಳು ಸುಧಾರಿಸಿವೆ (ಸರಾಸರಿ ${params.avgQuiz}%).`
        : params.quizDirection === 'down'
          ? `${params.quizCount} ಕ್ವಿಜ್‌ಗಳ ಸರಾಸರಿ ${params.avgQuiz}% ಇದೆ—ಸ್ವಲ್ಪ ಶಾಂತ ಪುನರವಲೋಕನ ಸಹಾಯ ಮಾಡುತ್ತದೆ.`
          : `${params.quizCount} ಕ್ವಿಜ್‌ಗಳ ಸರಾಸರಿ ${params.avgQuiz}% ನಲ್ಲಿ ಸ್ಥಿರವಾಗಿದೆ.`;

  const enTb =
    params.teachBackCount > 0
      ? ` ${params.studentFirstName} taught ${params.teachBackCount} topic(s) aloud (${params.avgTeachBack ?? 0}% avg clarity).`
      : '';
  const knTb =
    params.teachBackCount > 0
      ? ` ${params.teachBackCount} ವಿಷಯಗಳನ್ನು ಮ್ಯಾಸ್ಕಾಟ್‌ಗೆ ಕಲಿಸಿದ್ದಾರೆ (ಸರಾಸರಿ ${params.avgTeachBack ?? 0}%).`
      : '';

  return {
    EN: {
      summaryText: `This week ${params.studentFirstName} studied ${params.chaptersStudiedCount} chapter/lesson(s) (${params.studyMinutesLast7Days} active mins). ${enTrend}${enTb}`,
      homeTipTitle: tips.EN.homeTipTitle,
      homeTip: tips.EN.homeTip,
      encouragement: `Every small 15-minute routine at home helps ${params.studentFirstName} grow with confidence.`,
      topMistakeLabel: getCategoryLabel(params.topMistakeCategory, 'EN'),
    },
    KN: {
      summaryText: `ಈ ವಾರ ${params.studentFirstName} ${params.chaptersStudiedCount} ಅಧ್ಯಾಯ/ಪಾಠಗಳನ್ನು ಓದಿದ್ದಾರೆ (${params.studyMinutesLast7Days} ನಿಮಿಷ ಅಭ್ಯಾಸ). ${knTrend}${knTb}`,
      homeTipTitle: tips.KN.homeTipTitle,
      homeTip: tips.KN.homeTip,
      encouragement: `ಮನೆಯಲ್ಲಿ ದಿನಕ್ಕೆ 15 ನಿಮಿಷದ ನಿಮ್ಮ ಪ್ರೋತ್ಸಾಹ ${params.studentFirstName}ಗೆ ಆತ್ಮವಿಶ್ವಾಸ ತುಂಬುತ್ತದೆ.`,
      topMistakeLabel: getCategoryLabel(params.topMistakeCategory, 'KN'),
    },
  };
}

export async function getGuardianWeeklyReport(
  studentId: string,
  options: { lang?: 'EN' | 'KN'; enrich?: boolean } = {}
): Promise<GuardianWeeklyReportDTO> {
  const baseSummary = await getGuardianLearningSummary(studentId);
  const now = new Date();
  const since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const student = await prisma.student.findUniqueOrThrow({
    where: { id: studentId },
    include: { profile: true, preferences: true, guardianConsent: true },
  });

  const firstName = (student.profile?.fullName || 'Learner').trim().split(/\s+/)[0] || 'Learner';
  const classLevel = student.preferences?.classLevel || 'Class 8';
  const guardianName = student.guardianConsent?.guardianName || null;

  if (!baseSummary.consentAccepted) {
    const emptyMsgEn = 'Guardian consent is needed before sharing weekly learning reports.';
    const emptyMsgKn = 'ವಾರದ ಕಲಿಕಾ ವರದಿಯನ್ನು ನೋಡಲು ಪೋಷಕರ ಸಮ್ಮತಿ ಅಗತ್ಯವಿದೆ.';
    return {
      consentAccepted: false,
      message: baseSummary.message,
      periodStart: since.toISOString(),
      periodEnd: now.toISOString(),
      studentFirstName: firstName,
      classLevel,
      guardianName,
      chaptersStudiedCount: 0,
      chaptersStudiedTitles: [],
      studyMinutesLast7Days: 0,
      quizTrend: {
        attemptsCount: 0,
        averageScore: null,
        earliestScore: null,
        latestScore: null,
        deltaPct: null,
        direction: 'none',
      },
      teachBack: { sessionsCount: 0, averageScore: null },
      topMistakeCategory: null,
      topMistakeCount: 0,
      totalMistakesLast7Days: 0,
      usedFallback: true,
      localized: {
        EN: {
          summaryText: emptyMsgEn,
          homeTipTitle: 'Guardian Consent',
          homeTip: emptyMsgEn,
          encouragement: '',
          topMistakeLabel: '',
        },
        KN: {
          summaryText: emptyMsgKn,
          homeTipTitle: 'ಪೋಷಕರ ಸಮ್ಮತಿ',
          homeTip: emptyMsgKn,
          encouragement: '',
          topMistakeLabel: '',
        },
      },
    };
  }

  const [chapterProgressRows, earlyAttempts, quizAttempts, studySessions, tbSessions, recentMistakes] =
    await Promise.all([
      prisma.chapterProgress.findMany({
        where: { studentId, updatedAt: { gte: since } },
        include: { chapter: { select: { title: true } } },
        take: 30,
      }),
      prisma.activityAttempt.findMany({
        where: { studentId, createdAt: { gte: since } },
        include: { activity: { select: { title: true } } },
        take: 30,
      }),
      prisma.quizAttempt.findMany({
        where: { studentId, createdAt: { gte: since } },
        orderBy: { createdAt: 'asc' },
        select: { scorePct: true, subjectName: true, chapterSlug: true },
      }),
      prisma.studySession.findMany({
        where: { studentId, createdAt: { gte: since } },
        select: { activeSeconds: true },
      }),
      prisma.teachBackSession.findMany({
        where: { studentId, status: 'COMPLETED', createdAt: { gte: since } },
        select: { score: true },
      }),
      prisma.mistakeAnalysis.findMany({
        where: { studentId, createdAt: { gte: since } },
        select: { category: true },
      }),
    ]);

  const titleSet = new Set<string>();
  for (const cp of chapterProgressRows) {
    if (cp.chapter?.title) titleSet.add(cp.chapter.title);
  }
  for (const ea of earlyAttempts) {
    if (ea.activity?.title) titleSet.add(ea.activity.title);
  }
  if (titleSet.size === 0) {
    for (const qa of quizAttempts) {
      titleSet.add(qa.chapterSlug || qa.subjectName);
    }
  }
  const chaptersStudiedTitles = Array.from(titleSet).slice(0, 8);
  const chaptersStudiedCount = chaptersStudiedTitles.length;
  const studyMinutesLast7Days = Math.round(
    studySessions.reduce((sum, s) => sum + (s.activeSeconds || 0), 0) / 60
  );

  const quizCount = quizAttempts.length;
  const averageScore =
    quizCount > 0
      ? Math.round(quizAttempts.reduce((s, q) => s + q.scorePct, 0) / quizCount)
      : null;
  const earliestScore = quizCount > 0 ? quizAttempts[0].scorePct : null;
  const latestScore = quizCount > 0 ? quizAttempts[quizCount - 1].scorePct : null;
  const deltaPct =
    quizCount >= 2 && earliestScore !== null && latestScore !== null
      ? latestScore - earliestScore
      : null;
  const direction: 'up' | 'down' | 'steady' | 'none' =
    quizCount === 0
      ? 'none'
      : deltaPct === null || Math.abs(deltaPct) < 5
        ? 'steady'
        : deltaPct > 0
          ? 'up'
          : 'down';

  const tbCount = tbSessions.length;
  const tbAvg =
    tbCount > 0
      ? Math.round(tbSessions.reduce((s, x) => s + (x.score ?? 0), 0) / tbCount)
      : null;

  const catCounts = new Map<MistakeCategory, number>();
  for (const m of recentMistakes) {
    const cat = m.category as MistakeCategory;
    catCounts.set(cat, (catCounts.get(cat) || 0) + 1);
  }
  const sortedCats = Array.from(catCounts.entries()).sort((a, b) => b[1] - a[1]);
  const topMistakeCategory: MistakeCategory | null =
    sortedCats[0]?.[0] || ((baseSummary.topMistakeCategory as MistakeCategory) || null);
  const topMistakeCount = sortedCats[0]?.[1] || 0;

  const localized = buildRuleBasedWeeklyBlocks({
    studentFirstName: firstName,
    chaptersStudiedCount,
    studyMinutesLast7Days,
    quizCount,
    avgQuiz: averageScore,
    quizDirection: direction,
    teachBackCount: tbCount,
    avgTeachBack: tbAvg,
    topMistakeCategory,
  });

  let usedFallback = true;
  const reqLang = options.lang === 'KN' ? 'KN' : 'EN';
  const shouldEnrichWithLlm =
    options.enrich !== false &&
    (process.env.NODE_ENV !== 'test' || guardianLlmCaller !== invokeLlmWithRetry);

  if (shouldEnrichWithLlm) {
    try {
      const llmRes = await guardianLlmCaller({
        messages: [
          {
            role: 'system',
            content: `Write a warm, plain-language weekly progress note for a parent/guardian (who may have no formal schooling) in ${
              reqLang === 'KN' ? 'simple everyday Kannada (ಕನ್ನಡ)' : 'very simple everyday English'
            }. Give ONE "do this at home" habit needing zero subject/textbook knowledge. Return STRICT JSON ONLY: {"summaryText":"<1-2 warm sentences>","homeTipTitle":"<3-6 words>","homeTip":"<1-2 actionable sentences at home>"}`,
          },
          {
            role: 'user',
            content: `First name: ${firstName}, Class: ${classLevel}, Chapters studied (7d): ${chaptersStudiedCount}, Study mins: ${studyMinutesLast7Days}, Quizzes: ${quizCount} (avg ${averageScore ?? 'N/A'}%, trend: ${direction}), Teach-Back sessions: ${tbCount} (avg ${tbAvg ?? 'N/A'}%), Top pattern: ${topMistakeCategory || 'none'}.`,
          },
        ],
        maxTokens: 130,
        temperature: 0.3,
        timeoutMs: 4500,
      });

      const parsed = extractJsonFromModelText(llmRes.content);
      const checked = GuardianWeeklyLlmSchema.safeParse(parsed);
      if (checked.success) {
        localized[reqLang] = {
          ...localized[reqLang],
          summaryText: checked.data.summaryText,
          homeTipTitle: checked.data.homeTipTitle,
          homeTip: checked.data.homeTip,
        };
        usedFallback = false;
      }
    } catch (err) {
      logger.warn('Guardian weekly report LLM timeout/fallback used', {
        studentId,
        reason: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return {
    consentAccepted: true,
    periodStart: since.toISOString(),
    periodEnd: now.toISOString(),
    studentFirstName: firstName,
    classLevel,
    guardianName,
    chaptersStudiedCount,
    chaptersStudiedTitles,
    studyMinutesLast7Days,
    quizTrend: {
      attemptsCount: quizCount,
      averageScore,
      earliestScore,
      latestScore,
      deltaPct,
      direction,
    },
    teachBack: {
      sessionsCount: tbCount,
      averageScore: tbAvg,
    },
    topMistakeCategory,
    topMistakeCount,
    totalMistakesLast7Days: recentMistakes.length,
    usedFallback,
    localized,
  };
}
