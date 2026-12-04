import { prisma } from '../database/prismaClient.js';
import { getStudentBundleById } from './authService.js';
import {
  scheduleNonBlockingMistakeAnalysis,
  WrongQuestionSignalInput,
} from './mistakeAutopsyService.js';

export function computeStarsForAttempt(attemptNumber: number): number {
  if (attemptNumber <= 1) return 3;
  if (attemptNumber === 2) return 2;
  return 1;
}

export async function claimBatchQuestionRewards(
  studentId: string,
  items: { rewardId: string; attemptNumber?: number }[],
  label = 'Questions Solved!'
) {
  const existing = await prisma.studentRewardClaim.findMany({
    where: {
      studentId,
      rewardKey: { in: items.map((i) => i.rewardId) },
    },
    select: { rewardKey: true },
  });

  const alreadySet = new Set(existing.map((e) => e.rewardKey));
  const fresh = items.filter((i) => !alreadySet.has(i.rewardId));

  if (fresh.length === 0) {
    return { awarded: false, points: 0, stars: 0, duplicate: true };
  }

  let totalPoints = 0;
  let totalStars = 0;

  for (const item of fresh) {
    const attempt = item.attemptNumber ?? 1;
    const pts = 10;
    const stars = computeStarsForAttempt(attempt);
    totalPoints += pts;
    totalStars += stars;

    await prisma.studentRewardClaim.create({
      data: {
        studentId,
        rewardKey: item.rewardId,
        attemptNumber: attempt,
        points: pts,
        stars,
        label,
      },
    });
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const profile = await prisma.studentProfile.findUniqueOrThrow({ where: { studentId } });
  const dailyStars =
    profile.lastRewardOn === todayIso ? profile.dailyStars + totalStars : totalStars;

  await prisma.studentProfile.update({
    where: { studentId },
    data: {
      xp: { increment: totalPoints },
      stars: { increment: totalStars },
      weeklyStars: { increment: totalStars },
      dailyStars,
      lastRewardOn: todayIso,
    },
  });

  return { awarded: true, points: totalPoints, stars: totalStars, duplicate: false };
}

export async function completeEarlyActivity(
  studentId: string,
  externalActivityId: string,
  starsEarned = 3
) {
  const prog = await prisma.studentProgress.findUniqueOrThrow({ where: { studentId } });
  const current = (prog.completedEarlyIds as string[]) || [];
  if (current.includes(externalActivityId)) {
    return { alreadyCompleted: true, ...(await getStudentBundleById(studentId)) };
  }

  const act = await prisma.learningActivity.findUnique({ where: { externalId: externalActivityId } });
  if (act) {
    await prisma.activityAttempt.upsert({
      where: { studentId_activityId: { studentId, activityId: act.id } },
      create: {
        studentId,
        activityId: act.id,
        completed: true,
        starsAwarded: starsEarned,
        pointsAwarded: 10,
      },
      update: {},
    });
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const profile = await prisma.studentProfile.findUniqueOrThrow({ where: { studentId } });
  const dailyStars =
    profile.lastRewardOn === todayIso ? profile.dailyStars + starsEarned : starsEarned;

  await prisma.studentProfile.update({
    where: { studentId },
    data: {
      xp: { increment: 10 },
      stars: { increment: starsEarned },
      weeklyStars: { increment: starsEarned },
      dailyStars,
      lastRewardOn: todayIso,
    },
  });

  await prisma.studentProgress.update({
    where: { studentId },
    data: { completedEarlyIds: [...current, externalActivityId] },
  });

  return { alreadyCompleted: false, ...(await getStudentBundleById(studentId)) };
}

export async function completeChapterAndRecordQuiz(
  studentId: string,
  params: {
    chapterSlug: string;
    subjectName?: string;
    scorePct?: number;
    correctCount?: number;
    totalCount?: number;
    roadmapKey?: string;
    answers?: Record<string, number>;
    wrongQuestions?: WrongQuestionSignalInput[];
    quizOnly?: boolean;
  }
) {
  const prog = await prisma.studentProgress.findUniqueOrThrow({ where: { studentId } });
  const completedSet = new Set((prog.completedChapterIds as string[]) || []);
  const passedSet = new Set((prog.passedQuizChapterIds as string[]) || []);
  const roadmapSet = new Set((prog.passedRoadmapKeys as string[]) || []);
  const scores = { ...((prog.quizScores as Record<string, number>) || {}) };

  let newlyCompleted = false;
  let createdQuizAttemptId: string | undefined;
  const chapterRow = await prisma.chapter.findUnique({
    where: { slug: params.chapterSlug },
    include: { subject: true },
  });

  if (params.scorePct !== undefined) {
    scores[params.chapterSlug] = Math.max(scores[params.chapterSlug] ?? 0, params.scorePct);
    const attempt = await prisma.quizAttempt.create({
      data: {
        studentId,
        chapterSlug: params.chapterSlug,
        subjectName: params.subjectName || chapterRow?.subject.name || 'General',
        scorePct: params.scorePct,
        correctCount: params.correctCount ?? 0,
        totalCount: params.totalCount ?? 1,
        answersJson: params.answers ?? {},
      },
    });
    createdQuizAttemptId = attempt.id;

    if (params.wrongQuestions && params.wrongQuestions.length > 0) {
      scheduleNonBlockingMistakeAnalysis(studentId, attempt.id, params.wrongQuestions);
    }
  }

  const passed = params.scorePct === undefined || params.scorePct >= 50;
  if (passed && params.scorePct !== undefined) {
    passedSet.add(params.chapterSlug);
    if (params.roadmapKey) roadmapSet.add(params.roadmapKey);
  }

  if (passed && !completedSet.has(params.chapterSlug)) {
    completedSet.add(params.chapterSlug);
    newlyCompleted = true;
    const todayIso = new Date().toISOString().slice(0, 10);
    const profile = await prisma.studentProfile.findUniqueOrThrow({ where: { studentId } });
    await prisma.studentProfile.update({
      where: { studentId },
      data: {
        xp: { increment: 10 },
        stars: { increment: 2 },
        weeklyStars: { increment: 2 },
        dailyStars: profile.lastRewardOn === todayIso ? profile.dailyStars + 2 : 2,
        lastRewardOn: todayIso,
      },
    });
  }

  if (chapterRow) {
    await prisma.chapterProgress.upsert({
      where: { studentId_chapterId: { studentId, chapterId: chapterRow.id } },
      create: {
        studentId,
        chapterId: chapterRow.id,
        completed: completedSet.has(params.chapterSlug),
        quizPassed: passedSet.has(params.chapterSlug),
        bestScore: scores[params.chapterSlug] ?? 0,
      },
      update: {
        completed: completedSet.has(params.chapterSlug),
        quizPassed: passedSet.has(params.chapterSlug),
        bestScore: scores[params.chapterSlug] ?? 0,
      },
    });
  }

  await prisma.studentProgress.update({
    where: { studentId },
    data: {
      completedChapterIds: Array.from(completedSet),
      passedQuizChapterIds: Array.from(passedSet),
      passedRoadmapKeys: Array.from(roadmapSet),
      quizScores: scores,
    },
  });

  return {
    newlyCompleted,
    quizAttemptId: createdQuizAttemptId,
    ...(await getStudentBundleById(studentId)),
  };
}

export async function submitMockTest(
  studentId: string,
  input: {
    classLabel: string;
    subjectName: string;
    answers: Record<string, number>;
    durationSec: number;
  }
) {
  const questionCodes = Object.keys(input.answers);
  const questions = await prisma.question.findMany({
    where: { externalCode: { in: questionCodes }, bankMode: 'mock' },
    include: { options: { where: { isCorrect: true } } },
  });

  const correctItems: { rewardId: string; attemptNumber: number }[] = [];
  for (const q of questions) {
    const correctOption = q.options[0]?.optionIndex;
    if (correctOption !== undefined && input.answers[q.externalCode] === correctOption) {
      correctItems.push({ rewardId: `school-mock-q-${q.externalCode}`, attemptNumber: 1 });
    }
  }

  const rewardOutcome =
    correctItems.length > 0
      ? await claimBatchQuestionRewards(studentId, correctItems, `Mock Exam (${input.subjectName})`)
      : { awarded: false, points: 0, stars: 0, duplicate: false };

  const totalCount = Math.max(questionCodes.length, 1);
  const scorePct = Math.round((correctItems.length / totalCount) * 100);

  const attempt = await prisma.mockTestAttempt.create({
    data: {
      studentId,
      classLabel: input.classLabel,
      subjectName: input.subjectName,
      correctCount: correctItems.length,
      totalCount,
      scorePct,
      answersJson: input.answers,
      durationSec: input.durationSec,
      pointsAwarded: rewardOutcome.points,
      starsAwarded: rewardOutcome.stars,
    },
  });

  return { attempt, rewardOutcome, ...(await getStudentBundleById(studentId)) };
}

export async function submitOmrExam(
  studentId: string,
  input: {
    stream: 'Science' | 'Commerce' | 'Arts / Humanities';
    scienceCombo?: 'PCMB' | 'PCMC';
    answers: Record<string, number>;
  }
) {
  const questionCodes = Object.keys(input.answers);
  const questions = await prisma.question.findMany({
    where: { externalCode: { in: questionCodes }, bankMode: 'omr' },
    include: { options: { where: { isCorrect: true } } },
  });

  let correctCount = 0;
  let wrongCount = 0;
  const rewardItems: { rewardId: string; attemptNumber: number }[] = [];

  for (const q of questions) {
    const chosen = input.answers[q.externalCode];
    if (chosen === undefined) continue;
    const correctIdx = q.options[0]?.optionIndex;
    if (chosen === correctIdx) {
      correctCount++;
      rewardItems.push({ rewardId: `puc-omr-q-${q.externalCode}`, attemptNumber: 1 });
    } else {
      wrongCount++;
    }
  }

  const rewardOutcome =
    rewardItems.length > 0
      ? await claimBatchQuestionRewards(studentId, rewardItems, `PUC ${input.stream} OMR Completed!`)
      : { awarded: false, points: 0, stars: 0, duplicate: false };

  const netScore = correctCount * 4 - wrongCount;
  const maxScore = Math.max(questions.length * 4, 4);

  const submission = await prisma.oMRSubmission.create({
    data: {
      studentId,
      stream: input.stream,
      scienceCombo: input.scienceCombo || null,
      correctCount,
      wrongCount,
      unanswered: Math.max(0, questions.length - correctCount - wrongCount),
      netScore,
      maxScore,
      answersJson: input.answers,
      pointsAwarded: rewardOutcome.points,
      starsAwarded: rewardOutcome.stars,
    },
  });

  return { submission, rewardOutcome, ...(await getStudentBundleById(studentId)) };
}

export async function recordStudySession(
  studentId: string,
  subjectName: string,
  activeSeconds: number
) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const subj = await prisma.subject.findFirst({ where: { name: subjectName } });

  await prisma.studySession.create({
    data: {
      studentId,
      subjectId: subj?.id ?? null,
      subjectName,
      activeSeconds,
      sessionDate: todayIso,
    },
  });

  const prog = await prisma.studentProgress.findUniqueOrThrow({ where: { studentId } });
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayLabel = dayNames[new Date().getDay()];
  const addedMins = Math.max(1, Math.round(activeSeconds / 60));
  const weekly = ((prog.weeklyProgress as { day: string; studyMinutes: number; chaptersCompleted: number; progressScore: number }[]) || []).map(
    (d) =>
      d.day === todayLabel
        ? {
            ...d,
            studyMinutes: d.studyMinutes + addedMins,
            progressScore: Math.min(100, d.progressScore + 1),
          }
        : d
  );

  await prisma.studentProgress.update({
    where: { studentId },
    data: {
      totalStudySeconds: { increment: activeSeconds },
      weeklyProgress: weekly,
    },
  });

  return getStudentBundleById(studentId);
}
