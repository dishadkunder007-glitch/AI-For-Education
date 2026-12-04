import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';

import { AppProvider } from '../context/AppContext';
import { getTeachBackMistakeCopy } from '../i18n/teachBackMistakeStrings';
import { TeachBackFinishProgress, TeachBackModal } from '../components/teachback/TeachBackModal';
import { MASCOTS } from '../components/kids/CartoonMascots';
import {
  AdvocateCutout,
  EngineerCutout,
  GajjuCutout,
  KavyaCutout,
  MeeraCutout,
  MithuCutout,
  RohanCutout,
  ScientistCutout,
  TinkuCutout,
} from '../components/mascots/OriginalMascotCutouts';
import { QuizMistakePanel } from '../components/mistakes/QuizMistakePanel';
import { MistakeFingerprintCard } from '../components/mistakes/MistakeFingerprintCard';
import { getStageMascot, resolveMascotName } from '../config/mascots';
import {
  buildGuardianShareText,
  GuardianWeeklyReportCard,
} from '../components/guardian/GuardianWeeklyReportCard';
import { getGuardianReportCopy } from '../i18n/guardianReportStrings';
import { StudentAuthPage } from '../pages/auth/StudentAuthPage';
import { ChapterLearningView } from '../components/ChapterLearningView';
import { ApexLearningCheckModal } from '../components/apex/ApexLearningCheckModal';
import { SCHOOL_SUBJECTS } from '../data/curriculumData';

test('1. Stage-tuned English & Kannada i18n strings differ cleanly by age stage', () => {
  const earlyEn = getTeachBackMistakeCopy('EN', 'early');
  const pucEn = getTeachBackMistakeCopy('EN', 'puc');
  const earlyKn = getTeachBackMistakeCopy('KN', 'early');

  assert.equal(earlyEn.categoryLabels.CARELESS_SLIP, 'Oops, a silly slip!');
  assert.equal(pucEn.categoryLabels.CARELESS_SLIP, 'Careless Slip (Speed/Verification)');
  assert.ok(earlyKn.teachBackTitle.includes('ಕಲಿಸಿ'));
});

test('2. TeachBackModal renders setup state, EN/KN toggles, and custom concept input cleanly', () => {
  const html = renderToStaticMarkup(
    React.createElement(
      AppProvider,
      null,
      React.createElement(TeachBackModal, {
        open: true,
        onClose: () => { },
        defaultSubject: 'Mathematics',
        defaultChapter: 'Linear Equations',
        suggestedConcepts: ['Balancing terms', 'Cross multiplication'],
      })
    )
  );
  const mascot = getStageMascot('school');
  assert.ok(html.includes('Teach-Back Mode'));
  assert.ok(html.includes(mascot.name));
  assert.ok(html.includes('Balancing terms'));
  assert.ok(html.includes('Start Teaching'));
  assert.ok(html.includes('ಕನ್ನಡ'));
  assert.equal(resolveMascotName('Doraemon'), getStageMascot('early').name);
  assert.equal(resolveMascotName('Iron Man'), getStageMascot('school').name);
  assert.equal(resolveMascotName('Researcher'), getStageMascot('puc').name);
});

test('3. QuizMistakePanel renders "Why did I get these wrong?" when mistakes exist and hides when empty', () => {
  const emptyHtml = renderToStaticMarkup(
    React.createElement(
      AppProvider,
      null,
      React.createElement(QuizMistakePanel, { wrongQuestions: [] })
    )
  );
  assert.equal(emptyHtml, '');

  const populatedHtml = renderToStaticMarkup(
    React.createElement(
      AppProvider,
      null,
      React.createElement(QuizMistakePanel, {
        wrongQuestions: [
          {
            questionId: 'q-1',
            prompt: 'Solve 2x + 5 = 15',
            selectedOption: '10',
            correctOption: '5',
            subject: 'Mathematics',
            chapter: 'Linear Equations',
          },
        ],
      })
    )
  );
  assert.ok(populatedHtml.includes('Why did I get these wrong? (1)'));
});

test('4. MistakeFingerprintCard renders accessible analytics shell without crashing SSR', () => {
  const html = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(
        AppProvider,
        null,
        React.createElement(MistakeFingerprintCard, {})
      )
    )
  );
  assert.ok(html.includes('My Mistake Fingerprint'));
});

test('5. Teach-Back & Mistake Autopsy align with AppContext online student auth state', () => {
  const originalStorage = (globalThis as { localStorage?: Storage }).localStorage;
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  } as Storage;

  try {
    (globalThis as { localStorage?: Storage }).localStorage = mockStorage;

    // Case A: Offline / stale cached Aarav role without backend JWT -> shows Sign in Online recovery
    store.set('anviksha_frontend_state_v2', JSON.stringify({ role: 'student' }));
    const offlineHtml = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(AppProvider, null, React.createElement(MistakeFingerprintCard, {}))
      )
    );
    assert.ok(offlineHtml.includes('Sign in Online'));

    // Case B: Online student session (role === 'student' + access token present) -> hides offline banner
    store.set('anviksha_access_token', 'mock-session-indicator');
    const onlineHtml = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(AppProvider, null, React.createElement(MistakeFingerprintCard, {}))
      )
    );
    assert.ok(!onlineHtml.includes('Sign in Online'));
  } finally {
    (globalThis as { localStorage?: Storage }).localStorage = originalStorage;
  }
});

test('6. GuardianWeeklyReportCard renders bilingual copy, respects auth check, and formats WhatsApp share text', () => {
  const enCopy = getGuardianReportCopy('EN');
  const knCopy = getGuardianReportCopy('KN');
  assert.ok(enCopy.homeTipBadge.includes('No Subject Knowledge Needed'));
  assert.ok(knCopy.title.includes('ಪೋಷಕರ'));

  const offlineCardHtml = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(AppProvider, null, React.createElement(GuardianWeeklyReportCard, {}))
    )
  );
  assert.ok(offlineCardHtml.includes('Parent / Guardian Weekly Report'));
  assert.ok(offlineCardHtml.includes('Sign in Online'));

  const shareText = buildGuardianShareText(
    {
      consentAccepted: true,
      periodStart: '2026-11-27T00:00:00.000Z',
      periodEnd: '2026-12-04T00:00:00.000Z',
      studentFirstName: 'Aarav',
      classLevel: 'Class 8',
      guardianName: 'Meera',
      chaptersStudiedCount: 2,
      chaptersStudiedTitles: ['Force & Pressure', 'Linear Equations'],
      studyMinutesLast7Days: 45,
      quizTrend: {
        attemptsCount: 2,
        averageScore: 80,
        earliestScore: 70,
        latestScore: 90,
        deltaPct: 20,
        direction: 'up',
      },
      teachBack: { sessionsCount: 1, averageScore: 88 },
      topMistakeCategory: 'CALCULATION_ERROR',
      topMistakeCount: 1,
      totalMistakesLast7Days: 1,
      usedFallback: true,
      localized: {
        EN: {
          summaryText: 'Aarav studied 2 chapters this week.',
          homeTipTitle: 'Rough Notebook Habit',
          homeTip: 'Keep a rough notebook nearby.',
          encouragement: 'Keep cheering!',
          topMistakeLabel: 'Number mix-up',
        },
        KN: {
          summaryText: 'ಆರವ್ ಈ ವಾರ 2 ಪಾಠಗಳನ್ನು ಓದಿದ್ದಾರೆ.',
          homeTipTitle: 'ರಫ್ ನೋಟ್‌ಬುಕ್ ಇಡಿ',
          homeTip: 'ಪಕ್ಕದಲ್ಲಿ ರಫ್ ಪುಸ್ತಕ ಇಡಿ.',
          encouragement: 'ಶುಭವಾಗಲಿ!',
          topMistakeLabel: 'ಸಂಖ್ಯೆಯ ತಪ್ಪು',
        },
      },
    },
    'KN'
  );
  assert.ok(shareText.includes('ANVIKSHA ವಾರದ ವರದಿ'));
  assert.ok(shareText.includes('ರಫ್ ನೋಟ್‌ಬುಕ್ ಇಡಿ'));
});

test('7. TeachBackFinishProgress shows visible stage labels and elapsed seconds instead of a bare spinner', () => {
  const stage1 = renderToStaticMarkup(
    React.createElement(TeachBackFinishProgress, { stageKey: 'reading', elapsedSeconds: 3 })
  );
  assert.ok(stage1.includes('Reading your explanation...'));
  assert.ok(stage1.includes('Checking the syllabus...'));
  assert.ok(stage1.includes('Preparing your report...'));
  assert.ok(stage1.includes('3s elapsed'));

  const stage2 = renderToStaticMarkup(
    React.createElement(TeachBackFinishProgress, { stageKey: 'checking', elapsedSeconds: 14 })
  );
  assert.ok(stage2.includes('Checking the syllabus...'));
  assert.ok(stage2.includes('14s elapsed'));
});

test('8. Demo accounts show explicit "Demo data" badge inside TeachBackModal and GuardianWeeklyReportCard', () => {
  const originalStorage = (globalThis as { localStorage?: Storage }).localStorage;
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
  } as Storage;

  try {
    (globalThis as { localStorage?: Storage }).localStorage = mockStorage;
    store.set(
      'anviksha_frontend_state_v2',
      JSON.stringify({
        role: 'student',
        student: {
          name: 'Diya Kulkarni (Demo data)',
          email: 'diya.school@demo.anviksha.local',
          category: 'school',
          classLevel: 'Class 8',
          board: 'CBSE',
          language: 'English',
        },
      })
    );
    store.set('anviksha_access_token', 'mock-demo-token');

    const modalHtml = renderToStaticMarkup(
      React.createElement(
        AppProvider,
        null,
        React.createElement(TeachBackModal, { open: true, onClose: () => { } })
      )
    );
    assert.ok(modalHtml.includes('Demo data'));

    const cardHtml = renderToStaticMarkup(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(AppProvider, null, React.createElement(GuardianWeeklyReportCard, {}))
      )
    );
    assert.ok(cardHtml.includes('Demo data'));
  } finally {
    (globalThis as { localStorage?: Storage }).localStorage = originalStorage;
  }
});

test('9. Expanded stage animated animals, school characters, and PUC jobs render without third-party IP leftovers', () => {
  const mascotNamesJoined = MASCOTS.map((m) => m.name).join(' ');
  assert.ok(!/Doraemon|Shinchan|Tom and jerry/i.test(mascotNamesJoined));
  assert.ok(mascotNamesJoined.includes('Gajju'));
  assert.ok(mascotNamesJoined.includes('Mithu'));
  assert.ok(mascotNamesJoined.includes('Tinku'));

  const rendered = renderToStaticMarkup(
    React.createElement(
      'div',
      null,
      React.createElement(GajjuCutout, {}),
      React.createElement(MithuCutout, {}),
      React.createElement(TinkuCutout, {}),
      React.createElement(KavyaCutout, {}),
      React.createElement(RohanCutout, {}),
      React.createElement(MeeraCutout, {}),
      React.createElement(EngineerCutout, {}),
      React.createElement(ScientistCutout, {}),
      React.createElement(AdvocateCutout, {})
    )
  );
  assert.ok(rendered.includes('Gajju the Elephant'));
  assert.ok(rendered.includes('Mithu the Parrot'));
  assert.ok(rendered.includes('Tinku the Panda'));
  assert.ok(rendered.includes('Kavya'));
  assert.ok(rendered.includes('Rohan'));
  assert.ok(rendered.includes('Meera'));
  assert.ok(rendered.includes('Engineer'));
  assert.ok(rendered.includes('Space Scientist'));
  assert.ok(rendered.includes('Advocate'));
});

test('10. StudentAuthPage renders clean manual email/password login without Google Sign-In UI', () => {
  const authHtml = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(AppProvider, null, React.createElement(StudentAuthPage, {}))
    )
  );
  assert.ok(!authHtml.includes('Continue with Google'));
  assert.ok(!authHtml.includes('Demo UI'));
  assert.ok(authHtml.includes('Email Address'));
  assert.ok(authHtml.includes('Password'));
});

test('11. ChapterLearningView includes optional APEX entry and ApexLearningCheckModal supports skip & EN/KN', () => {
  const mathSubject = SCHOOL_SUBJECTS.find((s) => s.name === 'Mathematics')!;
  const linearEqChapter = mathSubject.chapters.find((c) => c.id === 'math-2')!;

  const chapterHtml = renderToStaticMarkup(
    React.createElement(
      AppProvider,
      null,
      React.createElement(ChapterLearningView, {
        subject: mathSubject,
        chapter: linearEqChapter,
        isCompleted: false,
        onToggleComplete: () => {},
        onBack: () => {},
      })
    )
  );
  assert.ok(chapterHtml.includes('APEX – Smart Learning Check'));
  assert.ok(chapterHtml.includes('Teach it back'));
  assert.ok(chapterHtml.includes('Topic Quiz'));

  const modalHtml = renderToStaticMarkup(
    React.createElement(
      AppProvider,
      null,
      React.createElement(ApexLearningCheckModal, {
        open: true,
        onClose: () => {},
        subject: mathSubject,
        chapter: linearEqChapter,
      })
    )
  );
  assert.ok(modalHtml.includes('APEX – Smart Learning Check'));
  assert.ok(modalHtml.includes('Skip for now'));
  assert.ok(modalHtml.includes('Start Quick Diagnosis'));
  assert.ok(modalHtml.includes('ಕನ್ನಡ'));
});
