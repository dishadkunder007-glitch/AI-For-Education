import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  BadgeItem,
  BoardType,
  CalendarEvent,
  ClassLevel,
  DailyProgressPoint,
  EducationCategory,
  JackpotEvent,
  PreferredLanguage,
  PucScienceCombo,
  PucStream,
  StudentProfile,
  StudyTask,
  UserRole,
} from '../types';
import {
  ApiRequestError,
  authApi,
  BackendUnavailableError,
  getAuthToken,
  GoogleAuthResponse,
  HydratedBackendBundle,
  learningApi,
  setAuthToken,
  studentApi,
} from '../services/apiClient';

export const BADGE_CATALOG: BadgeItem[] = [
  {
    id: 'badge-first-spark',
    title: 'First Correct Spark',
    description: 'Earned your first 10-point answer reward with zero duplicate claims.',
    emoji: '✨',
    tier: 'Bronze',
    requirementLabel: 'Answer 1 question correctly',
  },
  {
    id: 'badge-star-hunter',
    title: 'Star Collector',
    description: 'Accumulated 25+ learning stars through high-accuracy attempts.',
    emoji: '🌟',
    tier: 'Silver',
    requirementLabel: 'Reach 25 Stars',
  },
  {
    id: 'badge-chapter-pioneer',
    title: 'Chapter Explorer',
    description: 'Completed 2 or more curriculum chapters across subjects.',
    emoji: '📘',
    tier: 'Silver',
    requirementLabel: 'Complete 2 Chapters',
  },
  {
    id: 'badge-accuracy-ace',
    title: 'Quiz Accuracy Ace',
    description: 'Scored 75%+ on a topic quiz to unlock roadmap milestones.',
    emoji: '🎯',
    tier: 'Gold',
    requirementLabel: 'Score 75%+ on any Chapter Quiz',
  },
  {
    id: 'badge-streak-hero',
    title: '7-Day Streak Hero',
    description: 'Consistent daily learning streak sustained across 7+ days.',
    emoji: '🔥',
    tier: 'Gold',
    requirementLabel: '7-Day Study Streak',
  },
  {
    id: 'badge-grand-scholar',
    title: 'ANVIKSHA Grand Scholar',
    description: 'Crossed 1,500 XP through persistent problem-solving and daily challenges.',
    emoji: '👑',
    tier: 'Diamond',
    requirementLabel: 'Reach 1,500 Learning Points',
  },
  {
    id: 'badge-teacher',
    title: 'Teacher',
    description: 'Completed your first Teach-Back explanation session with a mascot.',
    emoji: '🧑‍🏫',
    tier: 'Silver',
    requirementLabel: 'Complete 1 Teach-Back session',
  },
  {
    id: 'badge-master-teacher',
    title: 'Master Teacher',
    description: 'Scored 80%+ on 5 Teach-Back sessions teaching concepts clearly.',
    emoji: '🎓',
    tier: 'Diamond',
    requirementLabel: '5 Teach-Back sessions with 80%+ score',
  },
];

export interface RewardOutcome {
  awarded: boolean;
  points: number;
  stars: number;
  duplicate: boolean;
}

interface AppContextType {
  role: UserRole;
  student: StudentProfile;
  completedEarlyIds: string[];
  completedChapterIds: string[];
  passedQuizChapterIds: string[];
  quizScores: Record<string, number>;
  bookmarkedResourceIds: string[];
  studyTasks: StudyTask[];
  calendarEvents: CalendarEvent[];
  studySecondsBySubject: Record<string, number>;
  weeklyProgress: DailyProgressPoint[];
  autoGameInviteCount: number;
  rewardedIds: string[];
  passedRoadmapKeys: string[];
  earnedBadgeIds: string[];
  dailyStarsEarned: number;
  weeklyStarsEarned: number;
  latestJackpot: JackpotEvent | null;
  latestBadgeUnlock: BadgeItem | null;
  backendSynced: boolean;
  isOnlineStudent: boolean;
  refreshBackendSession: () => Promise<boolean>;
  loginAsStudent: (profile?: Partial<StudentProfile>) => void;
  registerStudent: (profile: Partial<StudentProfile>) => void;
  authenticateWithBackend: (params: {
    email: string;
    password: string;
    category?: EducationCategory;
    classLevel?: ClassLevel;
    board?: BoardType;
    stream?: PucStream;
    scienceCombo?: PucScienceCombo;
    language?: PreferredLanguage;
  }) => Promise<void>;
  registerWithBackend: (payload: {
    email: string;
    password: string;
    name: string;
    ageOrDob?: string;
    isUnder18: boolean;
    guardianAssisted: boolean;
    guardianName?: string;
    guardianRelation?: string;
    guardianContact?: string;
    guardianConsentAccepted: boolean;
    category: EducationCategory;
    classLevel: ClassLevel;
    board: BoardType;
    stream?: PucStream;
    scienceCombo?: PucScienceCombo;
    language: PreferredLanguage;
    onboarded: boolean;
  }) => Promise<void>;
  authenticateWithGoogle: (payload: {
    credential: string;
    ageOrDob?: string;
    isUnder18?: boolean;
    guardianAssisted?: boolean;
    guardianName?: string;
    guardianRelation?: string;
    guardianContact?: string;
    guardianConsentAccepted?: boolean;
    category?: EducationCategory;
    classLevel?: ClassLevel;
    board?: BoardType;
    stream?: PucStream;
    scienceCombo?: PucScienceCombo;
    language?: PreferredLanguage;
  }) => Promise<GoogleAuthResponse>;
  logout: () => void;
  updateStudentPreferences: (prefs: {
    category: EducationCategory;
    classLevel: ClassLevel;
    board: BoardType;
    stream?: PucStream;
    scienceCombo?: PucScienceCombo;
    language: PreferredLanguage;
    onboarded?: boolean;
  }) => void;
  toggleCompleteEarly: (id: string, starsEarned?: number) => void;
  toggleCompleteChapter: (id: string) => void;
  markChapterCompleted: (id: string) => void;
  recordChapterQuizResult: (
    chapterId: string,
    scorePct: number,
    roadmapKey?: string,
    wrongQuestions?: {
      questionId: string;
      prompt: string;
      selectedOption: string;
      correctOption: string;
      subject?: string;
      chapter?: string;
      topic?: string;
      attemptNumber?: number;
    }[]
  ) => Promise<string | undefined>;
  awardQuestionReward: (rewardId: string, attemptNumber?: number, label?: string) => RewardOutcome;
  awardBatchQuestionRewards: (
    items: { rewardId: string; attemptNumber?: number }[],
    label?: string
  ) => RewardOutcome;
  dismissJackpot: () => void;
  dismissBadgeUnlock: () => void;
  toggleBookmarkResource: (id: string) => void;
  addStudyTask: (title: string, subject: string, due: string) => void;
  toggleStudyTask: (id: string) => void;
  addCalendarEvent: (ev: Omit<CalendarEvent, 'id' | 'completed'>) => void;
  toggleCalendarEvent: (id: string) => void;
  recordStudySession: (subjectName: string, activeSeconds: number) => void;
  incrementAutoGameInvite: () => void;
}

const DEFAULT_STUDENT: StudentProfile = {
  name: 'Aarav Sharma',
  email: 'aarav.student@anviksha.edu.in',
  ageOrDob: '2012-06-15',
  isUnder18: true,
  guardianAssisted: true,
  guardianName: 'Meera Sharma',
  guardianRelation: 'Mother',
  guardianContact: 'meera.guardian@anviksha.edu.in',
  guardianConsentAccepted: true,
  category: 'school',
  classLevel: 'Class 8',
  board: 'CBSE',
  stream: 'Science',
  scienceCombo: 'PCMB',
  language: 'English',
  xp: 1240,
  stars: 48,
  streakDays: 7,
  onboarded: true,
};

const INITIAL_TASKS: StudyTask[] = [
  { id: 't1', title: 'Revise Linear Equations Ex 2.2', subject: 'Mathematics', due: 'Today, 5:00 PM', completed: true },
  { id: 't2', title: 'Complete Force & Pressure Quiz', subject: 'Science', due: 'Today, 7:00 PM', completed: false },
];

const todayIso = new Date().toISOString().slice(0, 10);
const addDaysIso = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

const INITIAL_CALENDAR_EVENTS: CalendarEvent[] = [
  { id: 'cal-1', date: todayIso, title: 'Complete Rational Numbers Mind Map', type: 'study', subject: 'Mathematics', completed: false },
  { id: 'cal-2', date: addDaysIso(2), title: 'Unit Test: Force & Pressure', type: 'exam', subject: 'Science', completed: false },
  { id: 'cal-3', date: addDaysIso(4), title: 'Submit English Grammar Worksheet', type: 'assignment', subject: 'English', completed: false },
  { id: 'cal-4', date: addDaysIso(5), title: 'Weekly Revision Target: 3 Chapters', type: 'goal', subject: 'All Subjects', completed: false },
  { id: 'cal-5', date: addDaysIso(1), title: 'Chapter Revision: Indian Constitution', type: 'revision', subject: 'Social Science', completed: false },
];

const INITIAL_WEEKLY: DailyProgressPoint[] = [
  { day: 'Mon', studyMinutes: 42, chaptersCompleted: 1, progressScore: 68 },
  { day: 'Tue', studyMinutes: 55, chaptersCompleted: 1, progressScore: 74 },
  { day: 'Wed', studyMinutes: 35, chaptersCompleted: 0, progressScore: 71 },
  { day: 'Thu', studyMinutes: 64, chaptersCompleted: 2, progressScore: 82 },
  { day: 'Fri', studyMinutes: 48, chaptersCompleted: 1, progressScore: 85 },
  { day: 'Sat', studyMinutes: 70, chaptersCompleted: 2, progressScore: 91 },
  { day: 'Sun', studyMinutes: 30, chaptersCompleted: 1, progressScore: 93 },
];

const STORAGE_KEY = 'anviksha_frontend_state_v2';

const AppContext = createContext<AppContextType | undefined>(undefined);

function getCurrentDayLabel(): DailyProgressPoint['day'] {
  const map: DailyProgressPoint['day'][] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return map[new Date().getDay()];
}

export function computeStarsForAttempt(attemptNumber: number): number {
  if (attemptNumber <= 1) return 3;
  if (attemptNumber === 2) return 2;
  return 1;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const loadSaved = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('anviksha_frontend_state_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };

  const saved = loadSaved();

  const [role, setRole] = useState<UserRole>(() => (saved.role === 'student' ? 'student' : null));
  const [student, setStudent] = useState<StudentProfile>(() => ({ ...DEFAULT_STUDENT, ...(saved.student || {}) }));
  const [completedEarlyIds, setCompletedEarlyIds] = useState<string[]>(() => saved.completedEarlyIds ?? ['e-nur-1']);
  const [completedChapterIds, setCompletedChapterIds] = useState<string[]>(
    () => saved.completedChapterIds ?? ['math-1']
  );
  const [passedQuizChapterIds, setPassedQuizChapterIds] = useState<string[]>(
    () => saved.passedQuizChapterIds ?? []
  );
  const [quizScores, setQuizScores] = useState<Record<string, number>>(() => saved.quizScores ?? {});
  const [bookmarkedResourceIds, setBookmarkedResourceIds] = useState<string[]>(
    () => saved.bookmarkedResourceIds ?? ['res-1', 'res-4']
  );
  const [studyTasks, setStudyTasks] = useState<StudyTask[]>(() => saved.studyTasks ?? INITIAL_TASKS);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(
    () => saved.calendarEvents ?? INITIAL_CALENDAR_EVENTS
  );
  const [studySecondsBySubject, setStudySecondsBySubject] = useState<Record<string, number>>(
    () =>
      saved.studySecondsBySubject ?? {
        Mathematics: 1620,
        Science: 1380,
        Physics: 1920,
        Chemistry: 1200,
      }
  );
  const [weeklyProgress, setWeeklyProgress] = useState<DailyProgressPoint[]>(
    () => saved.weeklyProgress ?? INITIAL_WEEKLY
  );
  const [autoGameInviteCount, setAutoGameInviteCount] = useState<number>(() => saved.autoGameInviteCount ?? 0);
  const [rewardedIds, setRewardedIds] = useState<string[]>(() => saved.rewardedIds ?? []);
  const rewardedIdsRef = useRef<Set<string>>(new Set(saved.rewardedIds ?? []));
  const [passedRoadmapKeys, setPassedRoadmapKeys] = useState<string[]>(() => saved.passedRoadmapKeys ?? []);
  const [earnedBadgeIds, setEarnedBadgeIds] = useState<string[]>(
    () => saved.earnedBadgeIds ?? ['badge-first-spark', 'badge-star-hunter', 'badge-streak-hero']
  );
  const [lastRewardDate, setLastRewardDate] = useState<string>(() => saved.lastRewardDate ?? todayIso);
  const [dailyStarsEarned, setDailyStarsEarned] = useState<number>(() =>
    saved.lastRewardDate === todayIso ? saved.dailyStarsEarned ?? 6 : 0
  );
  const [weeklyStarsEarned, setWeeklyStarsEarned] = useState<number>(() => saved.weeklyStarsEarned ?? 24);
  const [latestJackpot, setLatestJackpot] = useState<JackpotEvent | null>(null);
  const [latestBadgeUnlock, setLatestBadgeUnlock] = useState<BadgeItem | null>(null);
  const [backendSynced, setBackendSynced] = useState<boolean>(false);

  const applyHydratedBundle = (bundle: HydratedBackendBundle) => {
    setRole('student');
    setStudent(bundle.student);
    setCompletedEarlyIds(bundle.progress.completedEarlyIds);
    setCompletedChapterIds(bundle.progress.completedChapterIds);
    setPassedQuizChapterIds(bundle.progress.passedQuizChapterIds);
    setPassedRoadmapKeys(bundle.progress.passedRoadmapKeys);
    setEarnedBadgeIds(bundle.progress.earnedBadgeIds);
    setBookmarkedResourceIds(bundle.progress.bookmarkedResourceIds);
    setQuizScores(bundle.progress.quizScores);
    if (bundle.progress.weeklyProgress.length > 0) {
      setWeeklyProgress(bundle.progress.weeklyProgress);
    }
    setStudySecondsBySubject(bundle.progress.studySecondsBySubject);
    setAutoGameInviteCount(bundle.progress.autoGameInviteCount);
    rewardedIdsRef.current = new Set(bundle.progress.rewardedIds);
    setRewardedIds(bundle.progress.rewardedIds);
    setDailyStarsEarned(bundle.progress.dailyStarsEarned);
    setWeeklyStarsEarned(bundle.progress.weeklyStarsEarned);
    setLastRewardDate(bundle.progress.lastRewardDate);
    setStudyTasks(bundle.progress.studyTasks);
    setCalendarEvents(bundle.progress.calendarEvents);
    setBackendSynced(true);
  };

  const refreshBackendSession = async (): Promise<boolean> => {
    const token = getAuthToken();
    if (!token) {
      setBackendSynced(false);
      return false;
    }
    try {
      const bundle = await authApi.me();
      applyHydratedBundle(bundle);
      return true;
    } catch (err) {
      if (err instanceof ApiRequestError && (err.status === 401 || err.status === 403)) {
        setAuthToken(null);
        setRole(null);
      }
      setBackendSynced(false);
      return false;
    }
  };

  // On startup, restore authoritative student profile & progress from PostgreSQL if JWT token exists
  useEffect(() => {
    void refreshBackendSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-sync automatically when network returns or window regains focus if backend wasn't reachable at startup
  useEffect(() => {
    if (backendSynced || !getAuthToken() || typeof window === 'undefined') return;
    const onRecover = () => {
      void refreshBackendSession();
    };
    window.addEventListener('online', onRecover);
    window.addEventListener('focus', onRecover);
    return () => {
      window.removeEventListener('online', onRecover);
      window.removeEventListener('focus', onRecover);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backendSynced]);

  // Cache local UI state cleanly for instant offline resilience
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          role,
          student,
          completedEarlyIds,
          completedChapterIds,
          passedQuizChapterIds,
          quizScores,
          bookmarkedResourceIds,
          studyTasks,
          calendarEvents,
          studySecondsBySubject,
          weeklyProgress,
          autoGameInviteCount,
          rewardedIds,
          passedRoadmapKeys,
          earnedBadgeIds,
          lastRewardDate,
          dailyStarsEarned,
          weeklyStarsEarned,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [
    role,
    student,
    completedEarlyIds,
    completedChapterIds,
    passedQuizChapterIds,
    quizScores,
    bookmarkedResourceIds,
    studyTasks,
    calendarEvents,
    studySecondsBySubject,
    weeklyProgress,
    autoGameInviteCount,
    rewardedIds,
    passedRoadmapKeys,
    earnedBadgeIds,
    lastRewardDate,
    dailyStarsEarned,
    weeklyStarsEarned,
  ]);

  // Unlock achievement badges cleanly (never in Early category)
  useEffect(() => {
    const unlocked = new Set(earnedBadgeIds);
    if (rewardedIds.length > 0 || student.xp >= 10) unlocked.add('badge-first-spark');
    if (student.stars >= 25) unlocked.add('badge-star-hunter');
    if (completedChapterIds.length + completedEarlyIds.length >= 2) unlocked.add('badge-chapter-pioneer');
    if (Object.values(quizScores).some((s) => s >= 75)) unlocked.add('badge-accuracy-ace');
    if (student.streakDays >= 7) unlocked.add('badge-streak-hero');
    if (student.xp >= 1500) unlocked.add('badge-grand-scholar');

    if (unlocked.size > earnedBadgeIds.length) {
      const nextList = Array.from(unlocked);
      const newlyUnlockedId = nextList.find((id) => !earnedBadgeIds.includes(id));
      setEarnedBadgeIds(nextList);
      if (newlyUnlockedId && student.category !== 'early') {
        const badgeObj = BADGE_CATALOG.find((b) => b.id === newlyUnlockedId) || null;
        if (badgeObj) setLatestBadgeUnlock(badgeObj);
      }
    }
  }, [
    student.xp,
    student.stars,
    student.streakDays,
    student.category,
    completedChapterIds.length,
    completedEarlyIds.length,
    quizScores,
    rewardedIds.length,
    earnedBadgeIds,
  ]);

  const authenticateWithBackend = async (params: {
    email: string;
    password: string;
    category?: EducationCategory;
    classLevel?: ClassLevel;
    board?: BoardType;
    stream?: PucStream;
    scienceCombo?: PucScienceCombo;
    language?: PreferredLanguage;
  }) => {
    const res = await authApi.login(params);
    if (res.token) setAuthToken(res.token);
    applyHydratedBundle(res);
  };

  const registerWithBackend = async (payload: {
    email: string;
    password: string;
    name: string;
    ageOrDob?: string;
    isUnder18: boolean;
    guardianAssisted: boolean;
    guardianName?: string;
    guardianRelation?: string;
    guardianContact?: string;
    guardianConsentAccepted: boolean;
    category: EducationCategory;
    classLevel: ClassLevel;
    board: BoardType;
    stream?: PucStream;
    scienceCombo?: PucScienceCombo;
    language: PreferredLanguage;
    onboarded: boolean;
  }) => {
    const res = await authApi.register(payload);
    if (res.token) setAuthToken(res.token);
    applyHydratedBundle(res);
  };

  const authenticateWithGoogle = async (payload: {
    credential: string;
    ageOrDob?: string;
    isUnder18?: boolean;
    guardianAssisted?: boolean;
    guardianName?: string;
    guardianRelation?: string;
    guardianContact?: string;
    guardianConsentAccepted?: boolean;
    category?: EducationCategory;
    classLevel?: ClassLevel;
    board?: BoardType;
    stream?: PucStream;
    scienceCombo?: PucScienceCombo;
    language?: PreferredLanguage;
  }): Promise<GoogleAuthResponse> => {
    const res = await authApi.googleLogin(payload);
    if (!res.requiresOnboarding && res.token) {
      setAuthToken(res.token);
      applyHydratedBundle(res);
    }
    return res;
  };

  const loginAsStudent = (profile?: Partial<StudentProfile>) => {
    setRole('student');
    if (profile) {
      setStudent((prev) => ({ ...prev, ...profile }));
    }
  };

  const registerStudent = (profile: Partial<StudentProfile>) => {
    setRole('student');
    setAutoGameInviteCount(0);
    rewardedIdsRef.current = new Set();
    setRewardedIds([]);
    setPassedRoadmapKeys([]);
    setDailyStarsEarned(0);
    setWeeklyStarsEarned(0);
    setStudent((prev) => ({
      ...prev,
      ...profile,
      xp: 100,
      stars: 5,
      streakDays: 1,
      onboarded: profile.onboarded ?? false,
    }));
  };

  const logout = () => {
    authApi.logout().catch(() => {});
    setAuthToken(null);
    setBackendSynced(false);
    setRole(null);
  };

  const updateStudentPreferences = (prefs: {
    category: EducationCategory;
    classLevel: ClassLevel;
    board: BoardType;
    stream?: PucStream;
    scienceCombo?: PucScienceCombo;
    language: PreferredLanguage;
    onboarded?: boolean;
  }) => {
    setStudent((prev) => ({
      ...prev,
      ...prefs,
      onboarded: prefs.onboarded ?? true,
    }));
    if (getAuthToken()) {
      studentApi.updatePreferences(prefs).catch(() => {});
    }
  };

  const triggerJackpot = (points: number, stars: number, attempt: number, label: string) => {
    if (student.category === 'early') return;
    setLatestJackpot({
      id: Date.now(),
      points,
      stars,
      attempt,
      label,
    });
  };

  const dismissJackpot = () => setLatestJackpot(null);
  const dismissBadgeUnlock = () => setLatestBadgeUnlock(null);

  const awardBatchQuestionRewards = (
    items: { rewardId: string; attemptNumber?: number }[],
    label = 'Questions Solved!'
  ): RewardOutcome => {
    const fresh = items.filter((item) => !rewardedIdsRef.current.has(item.rewardId));
    if (fresh.length === 0) {
      return { awarded: false, points: 0, stars: 0, duplicate: true };
    }

    const totalPoints = fresh.length * 10;
    const totalStars = fresh.reduce((sum, item) => sum + computeStarsForAttempt(item.attemptNumber ?? 1), 0);
    const today = new Date().toISOString().slice(0, 10);

    fresh.forEach((item) => rewardedIdsRef.current.add(item.rewardId));
    setRewardedIds(Array.from(rewardedIdsRef.current));

    setStudent((prev) => ({
      ...prev,
      xp: prev.xp + totalPoints,
      stars: prev.stars + totalStars,
    }));

    if (lastRewardDate !== today) {
      setLastRewardDate(today);
      setDailyStarsEarned(totalStars);
    } else {
      setDailyStarsEarned((d) => d + totalStars);
    }
    setWeeklyStarsEarned((w) => w + totalStars);
    triggerJackpot(totalPoints, totalStars, fresh[0].attemptNumber ?? 1, label);

    if (getAuthToken()) {
      learningApi.claimRewards(fresh, label).catch(() => {});
    }

    return { awarded: true, points: totalPoints, stars: totalStars, duplicate: false };
  };

  const awardQuestionReward = (
    rewardId: string,
    attemptNumber = 1,
    label = 'Correct Answer!'
  ): RewardOutcome => {
    return awardBatchQuestionRewards([{ rewardId, attemptNumber }], label);
  };

  const toggleCompleteEarly = (id: string, starsEarned = 3) => {
    setCompletedEarlyIds((prev) => {
      if (prev.includes(id)) return prev;
      const points = 10;
      setStudent((s) => ({ ...s, stars: s.stars + starsEarned, xp: s.xp + points }));
      setDailyStarsEarned((d) => d + starsEarned);
      setWeeklyStarsEarned((w) => w + starsEarned);
      triggerJackpot(points, starsEarned, 1, 'Activity Completed!');
      if (getAuthToken()) {
        learningApi.completeEarlyActivity(id, starsEarned).catch(() => {});
      }
      return [...prev, id];
    });
  };

  const markChapterCompleted = (id: string) => {
    setCompletedChapterIds((prev) => {
      if (prev.includes(id)) return prev;
      setStudent((s) => ({ ...s, xp: s.xp + 10, stars: s.stars + 2 }));
      setDailyStarsEarned((d) => d + 2);
      setWeeklyStarsEarned((w) => w + 2);
      const today = getCurrentDayLabel();
      setWeeklyProgress((wp) =>
        wp.map((d) =>
          d.day === today
            ? {
                ...d,
                chaptersCompleted: d.chaptersCompleted + 1,
                progressScore: Math.min(100, d.progressScore + 3),
              }
            : d
        )
      );
      if (getAuthToken()) {
        learningApi.completeChapter(id).catch(() => {});
      }
      return [...prev, id];
    });
  };

  const toggleCompleteChapter = (id: string) => {
    setCompletedChapterIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      setStudent((s) => ({ ...s, xp: s.xp + 10, stars: s.stars + 2 }));
      setDailyStarsEarned((d) => d + 2);
      setWeeklyStarsEarned((w) => w + 2);
      triggerJackpot(10, 2, 1, 'Chapter Completed!');
      if (getAuthToken()) {
        learningApi.completeChapter(id).catch(() => {});
      }
      return [...prev, id];
    });
  };

  const recordChapterQuizResult = async (
    chapterId: string,
    scorePct: number,
    roadmapKey?: string,
    wrongQuestions?: {
      questionId: string;
      prompt: string;
      selectedOption: string;
      correctOption: string;
      subject?: string;
      chapter?: string;
      topic?: string;
      attemptNumber?: number;
    }[]
  ): Promise<string | undefined> => {
    setQuizScores((prev) => ({ ...prev, [chapterId]: Math.max(prev[chapterId] ?? 0, scorePct) }));
    if (scorePct >= 50) {
      if (roadmapKey) {
        setPassedRoadmapKeys((prev) => (prev.includes(roadmapKey) ? prev : [...prev, roadmapKey]));
      }
      setPassedQuizChapterIds((prev) => {
        if (prev.includes(chapterId)) return prev;
        return [...prev, chapterId];
      });
      markChapterCompleted(chapterId);
    }
    if (getAuthToken()) {
      try {
        const res = await learningApi.submitQuiz({
          chapterId,
          scorePct,
          roadmapKey,
          wrongQuestions,
        });
        return res.quizAttemptId;
      } catch {
        return undefined;
      }
    }
    return undefined;
  };

  const toggleBookmarkResource = (id: string) => {
    setBookmarkedResourceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    if (getAuthToken()) {
      learningApi.toggleBookmark(id).catch(() => {});
    }
  };

  const addStudyTask = (title: string, subject: string, due: string) => {
    const tempId = `task-${Date.now()}`;
    const newTask: StudyTask = {
      id: tempId,
      title,
      subject,
      due,
      completed: false,
    };
    setStudyTasks((prev) => [newTask, ...prev]);
    if (getAuthToken()) {
      studentApi
        .createTask({ title, subject, due })
        .then((savedTask) => {
          setStudyTasks((prev) => prev.map((t) => (t.id === tempId ? savedTask : t)));
        })
        .catch(() => {});
    }
  };

  const toggleStudyTask = (id: string) => {
    setStudyTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
    if (getAuthToken() && !id.startsWith('task-')) {
      studentApi.toggleTask(id).catch(() => {});
    }
  };

  const addCalendarEvent = (ev: Omit<CalendarEvent, 'id' | 'completed'>) => {
    const tempId = `cal-${Date.now()}`;
    setCalendarEvents((prev) => [{ ...ev, id: tempId, completed: false }, ...prev]);
    if (getAuthToken()) {
      studentApi
        .createCalendarEvent(ev)
        .then((savedEv) => {
          setCalendarEvents((prev) => prev.map((c) => (c.id === tempId ? savedEv : c)));
        })
        .catch(() => {});
    }
  };

  const toggleCalendarEvent = (id: string) => {
    setCalendarEvents((prev) =>
      prev.map((c) => (c.id === id ? { ...c, completed: !c.completed } : c))
    );
    if (getAuthToken() && !id.startsWith('cal-')) {
      studentApi.toggleCalendarEvent(id).catch(() => {});
    }
  };

  const recordStudySession = (subjectName: string, activeSeconds: number) => {
    if (activeSeconds <= 0) return;
    setStudySecondsBySubject((prev) => ({
      ...prev,
      [subjectName]: (prev[subjectName] ?? 0) + activeSeconds,
    }));
    const addedMinutes = Math.max(1, Math.round(activeSeconds / 60));
    const today = getCurrentDayLabel();
    setWeeklyProgress((wp) =>
      wp.map((d) =>
        d.day === today
          ? {
              ...d,
              studyMinutes: d.studyMinutes + addedMinutes,
              progressScore: Math.min(100, d.progressScore + 1),
            }
          : d
      )
    );
    if (getAuthToken()) {
      learningApi.recordStudySession(subjectName, activeSeconds).catch(() => {});
    }
  };

  const incrementAutoGameInvite = () => {
    setAutoGameInviteCount((c) => Math.min(3, c + 1));
  };

  const isOnlineStudent = role === 'student' && Boolean(getAuthToken());

  return (
    <AppContext.Provider
      value={{
        role,
        student,
        completedEarlyIds,
        completedChapterIds,
        passedQuizChapterIds,
        quizScores,
        bookmarkedResourceIds,
        studyTasks,
        calendarEvents,
        studySecondsBySubject,
        weeklyProgress,
        autoGameInviteCount,
        rewardedIds,
        passedRoadmapKeys,
        earnedBadgeIds,
        dailyStarsEarned,
        weeklyStarsEarned,
        latestJackpot,
        latestBadgeUnlock,
        backendSynced,
        isOnlineStudent,
        refreshBackendSession,
        loginAsStudent,
        registerStudent,
        authenticateWithBackend,
        registerWithBackend,
        authenticateWithGoogle,
        logout,
        updateStudentPreferences,
        toggleCompleteEarly,
        toggleCompleteChapter,
        markChapterCompleted,
        recordChapterQuizResult,
        awardQuestionReward,
        awardBatchQuestionRewards,
        dismissJackpot,
        dismissBadgeUnlock,
        toggleBookmarkResource,
        addStudyTask,
        toggleStudyTask,
        addCalendarEvent,
        toggleCalendarEvent,
        recordStudySession,
        incrementAutoGameInvite,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};
