import { pathToFileURL } from 'node:url';
import { initializeDatabase, prisma, closeDatabase } from '../src/database/prismaClient.js';
import { hashPassword } from '../src/utils/password.js';
import { getMascotForStage, EducationStageKey } from '../src/config/mascotsConfig.js';
import { env } from '../src/config/env.js';
import { logger } from '../src/config/logger.js';

interface DemoAccountSpec {
  email: string;
  fullName: string;
  stage: EducationStageKey;
  classLevel: string;
  board: string;
  stream?: string;
  scienceCombo?: string;
  preferredLanguage: 'English' | 'Kannada';
  guardianName: string;
  guardianRelation: string;
  guardianContact: string;
  xp: number;
  stars: number;
  streakDays: number;
  subject: string;
  chapter: string;
  concept: string;
  teachBackLang: 'EN' | 'KN';
  studentTurnText: string;
  mascotTurnText: string;
  teachBackScore: number;
  quizScores: number[];
  mistakeCategory: 'CONCEPT_GAP' | 'CARELESS_SLIP' | 'CALCULATION_ERROR';
  mistakeTopic: string;
  mistakeExplanation: string;
  mistakeFix: string;
}

const DEMO_ACCOUNTS: DemoAccountSpec[] = [
  {
    email: 'asha.early@demo.anviksha.local',
    fullName: 'Asha Gowda (Demo data)',
    stage: 'early',
    classLevel: 'Class 4',
    board: 'CBSE',
    preferredLanguage: 'Kannada',
    guardianName: 'Lakshmi Gowda',
    guardianRelation: 'Mother',
    guardianContact: 'lakshmi.guardian@demo.anviksha.local',
    xp: 480,
    stars: 22,
    streakDays: 5,
    subject: 'General Knowledge',
    chapter: 'Plants & Sunlight Wonders',
    concept: 'Why plants need sunlight',
    teachBackLang: 'KN',
    studentTurnText: 'ಸಸ್ಯಗಳು ಸೂರ್ಯನ ಬೆಳಕಿನಿಂದ ತಮ್ಮ ಆಹಾರವನ್ನು ತಯಾರಿಸುತ್ತವೆ.',
    mascotTurnText: 'ಚೆನ್ನಾಗಿದೆ! ಸೂರ್ಯನ ಬೆಳಕಿಲ್ಲದಿದ್ದರೆ ಎಲೆಗಳಿಗೆ ಏನಾಗುತ್ತದೆ?',
    teachBackScore: 84,
    quizScores: [60, 72, 85],
    mistakeCategory: 'CARELESS_SLIP',
    mistakeTopic: 'Plant parts & food making',
    mistakeExplanation: 'Picked root instead of leaf by rushing the options.',
    mistakeFix: 'Read every option slowly before tapping your answer.',
  },
  {
    email: 'diya.school@demo.anviksha.local',
    fullName: 'Diya Kulkarni (Demo data)',
    stage: 'school',
    classLevel: 'Class 8',
    board: 'CBSE',
    stream: 'Science',
    scienceCombo: 'PCMB',
    preferredLanguage: 'English',
    guardianName: 'Ramesh Kulkarni',
    guardianRelation: 'Father',
    guardianContact: 'ramesh.guardian@demo.anviksha.local',
    xp: 1420,
    stars: 56,
    streakDays: 7,
    subject: 'Science',
    chapter: 'Force and Pressure',
    concept: 'Force and atmospheric pressure',
    teachBackLang: 'EN',
    studentTurnText:
      'Pressure equals force divided by contact area, so a sharp knife cuts faster than a blunt one.',
    mascotTurnText:
      'Nice everyday example! What happens to atmospheric pressure when we go high up a mountain?',
    teachBackScore: 86,
    quizScores: [64, 76, 88],
    mistakeCategory: 'CONCEPT_GAP',
    mistakeTopic: 'Liquid pressure with depth',
    mistakeExplanation:
      'Assumed container width determines water pressure instead of vertical column height.',
    mistakeFix: 'Remember fluid pressure depends on depth (h), density, and gravity — not width.',
  },
  {
    email: 'karthik.puc@demo.anviksha.local',
    fullName: 'Karthik Nair (Demo data)',
    stage: 'puc',
    classLevel: '2nd PUC',
    board: 'KSEAB',
    stream: 'Science',
    scienceCombo: 'PCMB',
    preferredLanguage: 'English',
    guardianName: 'Suma Nair',
    guardianRelation: 'Mother',
    guardianContact: 'suma.guardian@demo.anviksha.local',
    xp: 2150,
    stars: 82,
    streakDays: 9,
    subject: 'Physics',
    chapter: 'Current Electricity',
    concept: 'Kirchhoff loop rule',
    teachBackLang: 'EN',
    studentTurnText:
      'The algebraic sum of potential drops and EMFs around any closed circuit loop is zero by energy conservation.',
    mascotTurnText:
      'Solid intuition! How do you choose the sign of an IR term when moving against the assumed current?',
    teachBackScore: 89,
    quizScores: [68, 79, 90],
    mistakeCategory: 'CALCULATION_ERROR',
    mistakeTopic: 'Kirchhoff loop sign convention',
    mistakeExplanation: 'Flipped the sign of potential drop across a resistor while summing loop EMF.',
    mistakeFix: 'Mark current arrows on each branch first and keep traversal direction fixed.',
  },
];

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

function dateStringDaysAgo(days: number): string {
  return daysAgo(days).toISOString().slice(0, 10);
}

export async function runDemoSeed(
  options: { closeAfter?: boolean } = {}
): Promise<{ seededEmails: string[] }> {
  await initializeDatabase();
  const demoSecret = process.env.DEMO_SEED_SECRET || 'Demo@1234';
  const passHash = await hashPassword(demoSecret);
  const retentionUntil = new Date(
    Date.now() + env.conversationRetentionDays * 24 * 60 * 60 * 1000
  );

  const seededEmails: string[] = [];

  for (const spec of DEMO_ACCOUNTS) {
    if (!spec.email.endsWith('@demo.anviksha.local')) {
      throw new Error(`Refusing to modify non-demo account: ${spec.email}`);
    }

    const mascotName = getMascotForStage(spec.stage).name;
    const student = await prisma.student.upsert({
      where: { email: spec.email },
      create: {
        email: spec.email,
        passwordHash: passHash,
        role: 'student',
        isActive: true,
      },
      update: {
        passwordHash: passHash,
        isActive: true,
      },
    });

    await prisma.studentProfile.upsert({
      where: { studentId: student.id },
      create: {
        studentId: student.id,
        fullName: spec.fullName,
        isUnder18: true,
        xp: spec.xp,
        stars: spec.stars,
        streakDays: spec.streakDays,
        dailyStars: 6,
        weeklyStars: 24,
        lastRewardOn: dateStringDaysAgo(0),
      },
      update: {
        fullName: spec.fullName,
        xp: spec.xp,
        stars: spec.stars,
        streakDays: spec.streakDays,
        lastRewardOn: dateStringDaysAgo(0),
      },
    });

    await prisma.studentPreferences.upsert({
      where: { studentId: student.id },
      create: {
        studentId: student.id,
        educationStage: spec.stage,
        classLevel: spec.classLevel,
        board: spec.board,
        stream: spec.stream ?? null,
        scienceCombo: spec.scienceCombo ?? null,
        preferredLanguage: spec.preferredLanguage,
        onboarded: true,
      },
      update: {
        educationStage: spec.stage,
        classLevel: spec.classLevel,
        board: spec.board,
        stream: spec.stream ?? null,
        scienceCombo: spec.scienceCombo ?? null,
        preferredLanguage: spec.preferredLanguage,
        onboarded: true,
      },
    });

    await prisma.guardianConsent.upsert({
      where: { studentId: student.id },
      create: {
        studentId: student.id,
        guardianAssisted: true,
        guardianName: spec.guardianName,
        guardianRelation: spec.guardianRelation,
        guardianContact: spec.guardianContact,
        consentAccepted: true,
        consentedAt: daysAgo(6),
      },
      update: {
        guardianAssisted: true,
        guardianName: spec.guardianName,
        guardianRelation: spec.guardianRelation,
        guardianContact: spec.guardianContact,
        consentAccepted: true,
        consentedAt: daysAgo(6),
      },
    });

    await prisma.studentProgress.upsert({
      where: { studentId: student.id },
      create: {
        studentId: student.id,
        completedEarlyIds: spec.stage === 'early' ? ['e-nur-1', 'e-cls1-1'] : [],
        completedChapterIds: [],
        passedQuizChapterIds: [],
        passedRoadmapKeys: [],
        earnedBadgeIds: [],
        bookmarkedResourceIds: [],
        quizScores: {},
        weeklyProgress: [35, 45, 50, 62, 74, 80, 90],
        totalStudySeconds: 7200,
      },
      update: {
        weeklyProgress: [35, 45, 50, 62, 74, 80, 90],
        totalStudySeconds: 7200,
      },
    });

    // Clear and re-insert deterministic demo activity scoped ONLY to this @demo.anviksha.local account
    await prisma.mistakeAnalysis.deleteMany({ where: { studentId: student.id } });
    await prisma.mistakeFingerprint.deleteMany({ where: { studentId: student.id } });
    await prisma.teachBackSession.deleteMany({ where: { studentId: student.id } });
    await prisma.quizAttempt.deleteMany({ where: { studentId: student.id } });
    await prisma.studySession.deleteMany({ where: { studentId: student.id } });

    const studyOffsets = [5, 3, 1];
    for (const dayOffset of studyOffsets) {
      await prisma.studySession.create({
        data: {
          studentId: student.id,
          subjectName: spec.subject,
          activeSeconds: 900 + dayOffset * 120,
          sessionDate: dateStringDaysAgo(dayOffset),
          createdAt: daysAgo(dayOffset),
        },
      });
    }

    const attemptOffsets = [5, 3, 1];
    let latestAttemptId = '';
    for (let i = 0; i < spec.quizScores.length; i++) {
      const scorePct = spec.quizScores[i];
      const totalCount = 5;
      const correctCount = Math.max(1, Math.round((scorePct / 100) * totalCount));
      const attempt = await prisma.quizAttempt.create({
        data: {
          studentId: student.id,
          subjectName: spec.subject,
          chapterSlug: `${spec.stage}-demo-ch-${i + 1}`,
          scorePct,
          correctCount,
          totalCount,
          answersJson: { demo: true, attemptIndex: i + 1 },
          pointsAwarded: correctCount * 10,
          starsAwarded: 3,
          createdAt: daysAgo(attemptOffsets[i]),
        },
      });
      if (i === 0) latestAttemptId = attempt.id;
    }

    if (latestAttemptId) {
      await prisma.mistakeAnalysis.create({
        data: {
          studentId: student.id,
          quizAttemptId: latestAttemptId,
          questionId: `demo-q-${spec.stage}-1`,
          subject: spec.subject,
          chapter: spec.chapter,
          topic: spec.mistakeTopic,
          category: spec.mistakeCategory,
          confidence: 0.85,
          explanation: spec.mistakeExplanation,
          suggestedFix: spec.mistakeFix,
          timeSpentSeconds: 18,
          answerChangeCount: 1,
          createdAt: daysAgo(2),
        },
      });

      await prisma.mistakeFingerprint.create({
        data: {
          studentId: student.id,
          subject: 'ALL',
          countsByCategory: {
            [spec.mistakeCategory]: 2,
            CARELESS_SLIP: spec.mistakeCategory === 'CARELESS_SLIP' ? 2 : 1,
          },
          topWeakTopics: [spec.mistakeTopic],
          lastComputedAt: daysAgo(1),
        },
      });
    }

    const tbSession = await prisma.teachBackSession.create({
      data: {
        studentId: student.id,
        board: spec.board,
        classLevel: spec.classLevel,
        stream: spec.stream ?? null,
        subject: spec.subject,
        chapter: spec.chapter,
        concept: spec.concept,
        language: spec.teachBackLang,
        mascot: mascotName,
        status: 'COMPLETED',
        turnCount: 1,
        score: spec.teachBackScore,
        coveredPoints: [`Explained core idea of ${spec.concept}`],
        missedPoints: ['Add one real-life daily example'],
        incorrectPoints: [],
        feedbackSummary: `${mascotName} loved your clear step-by-step explanation of ${spec.concept}!`,
        xpAwarded: 50,
        retentionUntil,
        createdAt: daysAgo(1),
        completedAt: daysAgo(1),
      },
    });

    await prisma.teachBackTurn.createMany({
      data: [
        {
          sessionId: tbSession.id,
          role: 'STUDENT',
          content: spec.studentTurnText,
          inputMode: 'TEXT',
          createdAt: daysAgo(1),
        },
        {
          sessionId: tbSession.id,
          role: 'MASCOT',
          content: spec.mascotTurnText,
          inputMode: 'TEXT',
          createdAt: daysAgo(1),
        },
      ],
    });

    // Attach optional ChapterProgress if curriculum chapters exist in DB
    const sampleChapters = await prisma.chapter.findMany({
      take: 2,
      where: {
        subject: {
          stage: { code: spec.stage },
        },
      },
      orderBy: { number: 'asc' },
    });

    for (const ch of sampleChapters) {
      await prisma.chapterProgress.upsert({
        where: {
          studentId_chapterId: { studentId: student.id, chapterId: ch.id },
        },
        create: {
          studentId: student.id,
          chapterId: ch.id,
          completed: true,
          quizPassed: true,
          bestScore: 85,
        },
        update: {
          completed: true,
          quizPassed: true,
          bestScore: 85,
        },
      });
    }

    seededEmails.push(spec.email);
  }

  logger.info(`Demo seed complete for ${seededEmails.length} @demo.anviksha.local accounts.`);
  if (options.closeAfter) {
    await closeDatabase();
  }
  return { seededEmails };
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  pathToFileURL(process.argv[1]).href === import.meta.url;

if (isDirectRun) {
  runDemoSeed({ closeAfter: true })
    .then(({ seededEmails }) => {
      console.log('Seeded @demo.anviksha.local demo accounts:');
      for (const email of seededEmails) {
        console.log(`  - ${email}`);
      }
      console.log('See docs/DEMO_SCRIPT.md for login and walkthrough steps.');
    })
    .catch(async (err) => {
      console.error('Demo seed failed:', err);
      await closeDatabase().catch(() => {});
      process.exit(1);
    });
}
