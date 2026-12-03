import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AdminProfile,
  BoardType,
  ClassLevel,
  EducationCategory,
  ParentProfile,
  PreferredLanguage,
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
  bookmarkedResourceIds: string[];
  studyTasks: StudyTask[];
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
    language: PreferredLanguage;
    onboarded?: boolean;
  }) => void;
  toggleCompleteEarly: (id: string, starsEarned?: number) => void;
  toggleCompleteChapter: (id: string) => void;
  toggleBookmarkResource: (id: string) => void;
  addStudyTask: (title: string, subject: string, due: string) => void;
  toggleStudyTask: (id: string) => void;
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
  { id: 't2', title: 'Complete Force & Pressure Quiz', subject: 'Science (Physics)', due: 'Today, 7:00 PM', completed: false },
  { id: 't3', title: 'Read Kannada Poem Summary', subject: 'Kannada', due: 'Tomorrow', completed: false },
  { id: 't4', title: 'Review Indian Constitution Flashcards', subject: 'Social Science', due: 'Friday', completed: false },
];

const STORAGE_KEY = 'anviksha_frontend_state_v1';

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [role, setRole] = useState<UserRole>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved).role ?? null : null;
    } catch {
      return null;
    }
  });

  const [student, setStudent] = useState<StudentProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULT_STUDENT, ...JSON.parse(saved).student } : DEFAULT_STUDENT;
    } catch {
      return DEFAULT_STUDENT;
    }
  });

  const [parent, setParent] = useState<ParentProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULT_PARENT, ...JSON.parse(saved).parent } : DEFAULT_PARENT;
    } catch {
      return DEFAULT_PARENT;
    }
  });

  const [admin, setAdmin] = useState<AdminProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULT_ADMIN, ...JSON.parse(saved).admin } : DEFAULT_ADMIN;
    } catch {
      return DEFAULT_ADMIN;
    }
  });

  const [completedEarlyIds, setCompletedEarlyIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved).completedEarlyIds ?? ['e-nur-1'] : ['e-nur-1'];
    } catch {
      return ['e-nur-1'];
    }
  });

  const [completedChapterIds, setCompletedChapterIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved).completedChapterIds ?? ['sci-1', 'math-1', 'puc-phy-1'] : ['sci-1', 'math-1', 'puc-phy-1'];
    } catch {
      return ['sci-1', 'math-1', 'puc-phy-1'];
    }
  });

  const [bookmarkedResourceIds, setBookmarkedResourceIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved).bookmarkedResourceIds ?? ['res-1', 'res-4'] : ['res-1', 'res-4'];
    } catch {
      return ['res-1', 'res-4'];
    }
  });

  const [studyTasks, setStudyTasks] = useState<StudyTask[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved).studyTasks ?? INITIAL_TASKS : INITIAL_TASKS;
    } catch {
      return INITIAL_TASKS;
    }
  });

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
          bookmarkedResourceIds,
          studyTasks,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [role, student, parent, admin, completedEarlyIds, completedChapterIds, bookmarkedResourceIds, studyTasks]);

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

  const toggleCompleteChapter = (id: string) => {
    setCompletedChapterIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      setStudent((s) => ({ ...s, xp: s.xp + 50 }));
      return [...prev, id];
    });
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
        bookmarkedResourceIds,
        studyTasks,
        loginAsStudent,
        registerStudent,
        loginAsParent,
        loginAsAdmin,
        logout,
        updateStudentPreferences,
        toggleCompleteEarly,
        toggleCompleteChapter,
        toggleBookmarkResource,
        addStudyTask,
        toggleStudyTask,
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
