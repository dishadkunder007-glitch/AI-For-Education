import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AdminProfile,
  BoardType,
  CalendarEvent,
  ClassLevel,
  DailyProgressPoint,
  EducationCategory,
  ParentProfile,
  PreferredLanguage,
  PucScienceCombo,
  PucStream,
  StudentProfile,
  StudyTask,
  UserRole,
} from '../types';

interface AppContextType {
  role: UserRole;
  student: StudentProfile;
  parent: ParentProfile;
  admin: AdminProfile;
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
  loginAsStudent: (profile?: Partial<StudentProfile>) => void;
  registerStudent: (profile: Partial<StudentProfile>) => void;
  loginAsParent: (profile?: Partial<ParentProfile>) => void;
  loginAsAdmin: (email?: string) => void;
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
  recordChapterQuizResult: (chapterId: string, scorePct: number) => void;
  toggleBookmarkResource: (id: string) => void;
  addStudyTask: (title: string, subject: string, due: string) => void;
  toggleStudyTask: (id: string) => void;
  addCalendarEvent: (ev: Omit<CalendarEvent, 'id' | 'completed'>) => void;
  toggleCalendarEvent: (id: string) => void;
  recordStudySession: (subjectName: string, activeSeconds: number) => void;
  incrementAutoGameInvite: () => void;
  updateParentDailyLimit: (minutes: number) => void;
}

const DEFAULT_STUDENT: StudentProfile = {
  name: 'Aarav Sharma',
  email: 'aarav.student@anviksha.edu.in',
  ageOrDob: '2012-06-15',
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

const DEFAULT_PARENT: ParentProfile = {
  name: 'Meera Sharma',
  email: 'meera.parent@anviksha.edu.in',
  contactNumber: '+91 98450 11223',
  linkedStudentName: 'Aarav Sharma',
  linkedStudentClass: 'Class 8',
  dailyLimitMinutes: 90,
};

const DEFAULT_ADMIN: AdminProfile = {
  name: 'Dr. Kavitha Rao',
  email: 'admin@anviksha.edu.in',
  roleTitle: 'Academic Platform Director',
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

  const [role, setRole] = useState<UserRole>(() => saved.role ?? null);
  const [student, setStudent] = useState<StudentProfile>(() => ({ ...DEFAULT_STUDENT, ...(saved.student || {}) }));
  const [parent, setParent] = useState<ParentProfile>(() => ({ ...DEFAULT_PARENT, ...(saved.parent || {}) }));
  const [admin, setAdmin] = useState<AdminProfile>(() => ({ ...DEFAULT_ADMIN, ...(saved.admin || {}) }));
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

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          role,
          student,
          parent,
          admin,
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
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [
    role,
    student,
    parent,
    admin,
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
  ]);

  const loginAsStudent = (profile?: Partial<StudentProfile>) => {
    setRole('student');
    if (profile) {
      setStudent((prev) => ({ ...prev, ...profile }));
    }
  };

  const registerStudent = (profile: Partial<StudentProfile>) => {
    setRole('student');
    setStudent((prev) => ({
      ...prev,
      ...profile,
      xp: 100,
      stars: 5,
      streakDays: 1,
      onboarded: profile.onboarded ?? false,
    }));
  };

  const loginAsParent = (profile?: Partial<ParentProfile>) => {
    setRole('parent');
    if (profile) {
      setParent((prev) => ({
        ...prev,
        ...profile,
        linkedStudentName: student.name,
        linkedStudentClass: student.classLevel,
      }));
    }
  };

  const loginAsAdmin = (email?: string) => {
    setRole('admin');
    if (email) {
      setAdmin((prev) => ({ ...prev, email }));
    }
  };

  const logout = () => {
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
    setParent((prev) => ({
      ...prev,
      linkedStudentClass: prefs.classLevel,
    }));
  };

  const toggleCompleteEarly = (id: string, starsEarned = 10) => {
    setCompletedEarlyIds((prev) => {
      if (prev.includes(id)) return prev;
      setStudent((s) => ({ ...s, stars: s.stars + starsEarned, xp: s.xp + starsEarned * 5 }));
      return [...prev, id];
    });
  };

  const markChapterCompleted = (id: string) => {
    setCompletedChapterIds((prev) => {
      if (prev.includes(id)) return prev;
      setStudent((s) => ({ ...s, xp: s.xp + 50 }));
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
      return [...prev, id];
    });
  };

  const toggleCompleteChapter = (id: string) => {
    setCompletedChapterIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      setStudent((s) => ({ ...s, xp: s.xp + 50 }));
      return [...prev, id];
    });
  };

  const recordChapterQuizResult = (chapterId: string, scorePct: number) => {
    setQuizScores((prev) => ({ ...prev, [chapterId]: Math.max(prev[chapterId] ?? 0, scorePct) }));
    if (scorePct >= 50) {
      setPassedQuizChapterIds((prev) => {
        if (prev.includes(chapterId)) return prev;
        setStudent((s) => ({ ...s, xp: s.xp + 75 }));
        return [...prev, chapterId];
      });
      markChapterCompleted(chapterId);
    }
  };

  const toggleBookmarkResource = (id: string) => {
    setBookmarkedResourceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const addStudyTask = (title: string, subject: string, due: string) => {
    const newTask: StudyTask = {
      id: `task-${Date.now()}`,
      title,
      subject,
      due,
      completed: false,
    };
    setStudyTasks((prev) => [newTask, ...prev]);
  };

  const toggleStudyTask = (id: string) => {
    setStudyTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const addCalendarEvent = (ev: Omit<CalendarEvent, 'id' | 'completed'>) => {
    setCalendarEvents((prev) => [{ ...ev, id: `cal-${Date.now()}`, completed: false }, ...prev]);
  };

  const toggleCalendarEvent = (id: string) => {
    setCalendarEvents((prev) =>
      prev.map((c) => (c.id === id ? { ...c, completed: !c.completed } : c))
    );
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
  };

  const incrementAutoGameInvite = () => {
    setAutoGameInviteCount((c) => Math.min(3, c + 1));
  };

  const updateParentDailyLimit = (minutes: number) => {
    setParent((prev) => ({ ...prev, dailyLimitMinutes: minutes }));
  };

  return (
    <AppContext.Provider
      value={{
        role,
        student,
        parent,
        admin,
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
        loginAsStudent,
        registerStudent,
        loginAsParent,
        loginAsAdmin,
        logout,
        updateStudentPreferences,
        toggleCompleteEarly,
        toggleCompleteChapter,
        markChapterCompleted,
        recordChapterQuizResult,
        toggleBookmarkResource,
        addStudyTask,
        toggleStudyTask,
        addCalendarEvent,
        toggleCalendarEvent,
        recordStudySession,
        incrementAutoGameInvite,
        updateParentDailyLimit,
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
