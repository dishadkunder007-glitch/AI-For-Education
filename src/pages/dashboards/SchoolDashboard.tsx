import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  FolderKanban,
  FileText,
  FileSpreadsheet,
  PenTool,
  HelpCircle,
  ClipboardCheck,
  CalendarDays,
  TrendingUp,
  GraduationCap,
  LogOut,
  Search,
  CheckCircle2,
  Flame,
  Menu,
  X,
  Atom,
  Shield,
  Eye,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CLASS10_PYQS,
  LEARNING_RESOURCES,
  SCHOOL_MOCK_TEST_BANK,
  SCHOOL_PRACTICE_BANK,
  SCHOOL_QUIZ_BANK,
  SCHOOL_ROADMAP_LEVELS,
  SCHOOL_SUBJECTS,
} from '../../data/curriculumData';
import { BoardType, ChapterItem, PreviousYearPaper, RoadmapLevelItem, SubjectItem, SubLevelItem } from '../../types';
import { ChapterLearningView } from '../../components/ChapterLearningView';
import { ThreeUniverseBackground } from '../../components/3d/ThreeUniverseBackground';
import { Roadmap3D } from '../../components/3d/Roadmap3D';
import { FloatingAiAssistant } from '../../components/FloatingAiAssistant';
import { StudyCalendar } from '../../components/StudyCalendar';
import { WeeklyProgressChart } from '../../components/WeeklyProgressChart';
import { PyqViewerModal } from '../../components/PyqViewerModal';
import { CompanionConfig, FloatingCompanionSystem } from '../../components/FloatingCompanionSystem';
import { getStageMascot } from '../../config/mascots';
import { DailyChallengeWidget, StarLeaderboard, VirtualRewardsPanel } from '../../components/GamificationHub';

type SchoolTab =
  | 'overview'
  | 'subjects'
  | 'resources'
  | 'notes'
  | 'pyqs'
  | 'practice'
  | 'quizzes'
  | 'mocks'
  | 'calendar'
  | 'progress';

const SCHOOL_MASCOT = getStageMascot('school');

const SUPERHERO_COMPANIONS: CompanionConfig[] = [
  {
    id: SCHOOL_MASCOT.id,
    name: SCHOOL_MASCOT.name,
    role: SCHOOL_MASCOT.role,
    greeting: SCHOOL_MASCOT.introEn,
    messages: [
      SCHOOL_MASCOT.personalityLine,
      SCHOOL_MASCOT.introKn,
      'Explore the 3D Mind Map and Practice/Quiz banks inside any chapter!',
    ],
    initialPos: { xPct: 87, yPct: 66 },
    bubbleColor: 'border-indigo-500',
    artType: SCHOOL_MASCOT.artType,
  },
  {
    id: 'kavya',
    name: 'Kavya',
    role: 'Astro & Coding Navigator',
    greeting: 'Hey explorer! Let us break tricky concepts into tiny logical steps!',
    messages: [
      'Use Teach-Back Mode whenever a science law feels abstract.',
      'Check Mistake Fingerprint after every quiz to spot fast slips vs concept gaps!',
    ],
    initialPos: { xPct: 84, yPct: 20 },
    bubbleColor: 'border-sky-500',
    artType: 'kavya',
  },
  {
    id: 'rohan',
    name: 'Rohan',
    role: 'Eco-Science Explorer',
    greeting: 'Ready to connect textbook Science with everyday nature around Karnataka?',
    messages: [
      'Open Chapter Mind Maps to see every topic connected visually!',
      'Try asking our AI Tutor in Kannada anytime you want simpler words.',
    ],
    initialPos: { xPct: 3, yPct: 70 },
    bubbleColor: 'border-emerald-500',
    artType: 'rohan',
  },
  {
    id: 'meera',
    name: 'Meera',
    role: 'Maths & Quiz Strategist',
    greeting: 'Hi! Double-check signs and units before submitting—you will ace every mock!',
    messages: [
      'Even one missed step gives clues in your Mistake Autopsy report.',
      'Share your Guardian Weekly Report in Kannada or English from My Progress!',
    ],
    initialPos: { xPct: 22, yPct: 76 },
    bubbleColor: 'border-pink-500',
    artType: 'meera',
  },
];

function formatHHMMSS(totalSec: number): string {
  const hrs = Math.floor(totalSec / 3600)
    .toString()
    .padStart(2, '0');
  const mins = Math.floor((totalSec % 3600) / 60)
    .toString()
    .padStart(2, '0');
  const secs = (totalSec % 60).toString().padStart(2, '0');
  return `${hrs}:${mins}:${secs}`;
}

export const SchoolDashboard: React.FC = () => {
  const {
    student,
    completedChapterIds,
    passedQuizChapterIds,
    studySecondsBySubject,
    weeklyProgress,
    toggleCompleteChapter,
    awardQuestionReward,
    awardBatchQuestionRewards,
    recordStudySession,
    logout,
  } = useApp();
  const navigate = useNavigate();

  const isClass10 = student.classLevel === 'Class 10';

  // Build navigation dynamically: Language Hub removed (Part 2 #7); Class 10 PYQs ONLY for Class 10 (Part 2 #6)
  const sidebarItems = useMemo(() => {
    const items: { id: SchoolTab; label: string; icon: React.ElementType }[] = [
      { id: 'overview', label: '3D Adventure Roadmap', icon: LayoutDashboard },
      { id: 'subjects', label: 'My Subjects', icon: BookOpen },
      { id: 'resources', label: 'Learning Resources', icon: FolderKanban },
      { id: 'notes', label: 'Chapter-wise Notes', icon: FileText },
    ];
    if (isClass10) {
      items.push({ id: 'pyqs', label: 'Class 10 PYQs', icon: FileSpreadsheet });
    }
    items.push(
      { id: 'practice', label: 'Practice Questions', icon: PenTool },
      { id: 'quizzes', label: 'Quizzes', icon: HelpCircle },
      { id: 'mocks', label: 'Mock Tests', icon: ClipboardCheck },
      { id: 'calendar', label: 'Study Panel Calendar', icon: CalendarDays },
      { id: 'progress', label: 'My Progress', icon: TrendingUp }
    );
    return items;
  }, [isClass10]);

  const [activeTab, setActiveTab] = useState<SchoolTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // If class changes away from Class 10 while on PYQs, reset tab
  useEffect(() => {
    if (!isClass10 && activeTab === 'pyqs') {
      setActiveTab('overview');
    }
  }, [isClass10, activeTab]);

  // GLOBAL VISIBLE STUDY TIMER (Part 3 #9) — single non-duplicated session timer starting at 00:00:00
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const activeSecondsRef = useRef(0);
  const flushedRef = useRef(false);
  const currentSubjectRef = useRef('Mathematics');

  // Active Level & Subject/Chapter Drilldown
  const [activeLevel, setActiveLevel] = useState<RoadmapLevelItem | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<SubjectItem | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<ChapterItem | null>(null);
  const [chapterInitialTab, setChapterInitialTab] = useState<'lesson' | 'mindmap' | 'flashcards' | 'quiz'>('lesson');
  const [scienceFilter, setScienceFilter] = useState<'All' | 'Physics' | 'Chemistry' | 'Biology'>('All');

  useEffect(() => {
    if (selectedSubject) {
      currentSubjectRef.current = selectedSubject.name;
    }
  }, [selectedSubject]);

  useEffect(() => {
    setSessionSeconds(0);
    activeSecondsRef.current = 0;
    flushedRef.current = false;

    const tick = () => {
      if (document.visibilityState === 'visible') {
        activeSecondsRef.current += 1;
        setSessionSeconds(activeSecondsRef.current);
      }
    };
    const intervalId = setInterval(tick, 1000);

    const flush = () => {
      if (!flushedRef.current && activeSecondsRef.current > 0) {
        flushedRef.current = true;
        recordStudySession(currentSubjectRef.current, activeSecondsRef.current);
      }
    };

    window.addEventListener('beforeunload', flush);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener('beforeunload', flush);
      flush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Resource Filters
  const [resSearch, setResSearch] = useState('');
  const [resSubject, setResSubject] = useState('All');
  const [resType, setResType] = useState('All');

  // Class 10 PYQ filters
  const [pyqBoard, setPyqBoard] = useState<'All' | BoardType>('All');
  const [pyqSubject, setPyqSubject] = useState('All');
  const [pyqYear, setPyqYear] = useState('All');
  const [viewingPyq, setViewingPyq] = useState<PreviousYearPaper | null>(null);

  // Separate Assessment States (Practice vs Quizzes vs Mock Tests — zero overlap!)
  const [practiceSubject, setPracticeSubject] = useState('All');
  const [practiceDifficulty, setPracticeDifficulty] = useState('All');
  const [practicePicks, setPracticePicks] = useState<Record<string, number>>({});
  const [practiceAttempts, setPracticeAttempts] = useState<Record<string, number>>({});

  const [quizSubject, setQuizSubject] = useState('All');
  const [quizPicks, setQuizPicks] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const [mockSubject, setMockSubject] = useState('All');
  const [mockPicks, setMockPicks] = useState<Record<string, number>>({});
  const [mockSubmitted, setMockSubmitted] = useState(false);
  const [mockTimerSec, setMockTimerSec] = useState(10 * 60);

  useEffect(() => {
    if (activeTab !== 'mocks' || mockSubmitted) return;
    const id = setInterval(() => setMockTimerSec((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [activeTab, mockSubmitted]);

  // Compute strict level completion & unlocking
  const { completedLevels, unlockedUpTo } = useMemo(() => {
    const done: number[] = [];
    let maxUnlocked = 1;
    for (const lvl of SCHOOL_ROADMAP_LEVELS) {
      const allReqsDone = lvl.requiredChapterIds.every(
        (id) => completedChapterIds.includes(id) && passedQuizChapterIds.includes(id)
      );
      if (allReqsDone) {
        done.push(lvl.level);
        if (lvl.level === maxUnlocked && maxUnlocked < SCHOOL_ROADMAP_LEVELS.length) {
          maxUnlocked += 1;
        }
      } else {
        break;
      }
    }
    return { completedLevels: done, unlockedUpTo: maxUnlocked };
  }, [completedChapterIds, passedQuizChapterIds]);

  const schoolResources = useMemo(() => LEARNING_RESOURCES.filter((r) => r.level === 'school'), []);
  const filteredResources = useMemo(() => {
    return schoolResources.filter((r) => {
      if (resSubject !== 'All' && r.subject !== resSubject) return false;
      if (resType !== 'All' && r.type !== resType) return false;
      if (resSearch && !`${r.title} ${r.summary} ${r.subject}`.toLowerCase().includes(resSearch.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [schoolResources, resSubject, resType, resSearch]);

  const filteredPyqs = useMemo(() => {
    return CLASS10_PYQS.filter((p) => {
      if (pyqBoard !== 'All' && p.board !== pyqBoard) return false;
      if (pyqSubject !== 'All' && p.subject !== pyqSubject) return false;
      if (pyqYear !== 'All' && String(p.year) !== pyqYear) return false;
      return true;
    });
  }, [pyqBoard, pyqSubject, pyqYear]);

  const activeSchoolClass = ['Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'].includes(student.classLevel)
    ? student.classLevel
    : 'Class 8';

  const classPracticePool = useMemo(
    () => SCHOOL_PRACTICE_BANK.filter((q) => q.classLevel === activeSchoolClass),
    [activeSchoolClass]
  );

  const classQuizPool = useMemo(
    () => SCHOOL_QUIZ_BANK.filter((q) => q.classLevel === activeSchoolClass),
    [activeSchoolClass]
  );

  const classMockPool = useMemo(
    () => SCHOOL_MOCK_TEST_BANK.filter((q) => q.classLevel === activeSchoolClass),
    [activeSchoolClass]
  );

  const filteredPractice = useMemo(
    () =>
      classPracticePool.filter(
        (q) =>
          (practiceSubject === 'All' || q.subject === practiceSubject) &&
          (practiceDifficulty === 'All' || q.difficulty === practiceDifficulty)
      ),
    [classPracticePool, practiceSubject, practiceDifficulty]
  );

  const filteredQuizzes = useMemo(
    () => classQuizPool.filter((q) => quizSubject === 'All' || q.subject === quizSubject),
    [classQuizPool, quizSubject]
  );

  const filteredMocks = useMemo(
    () => classMockPool.filter((q) => mockSubject === 'All' || q.subject === mockSubject),
    [classMockPool, mockSubject]
  );

  const totalStudySeconds =
    Object.values(studySecondsBySubject).reduce((a, b) => a + b, 0) + sessionSeconds;

  const openChapterFromAnywhere = (
    subj: SubjectItem,
    chap: ChapterItem,
    tab: 'lesson' | 'mindmap' | 'flashcards' | 'quiz' = 'lesson'
  ) => {
    setChapterInitialTab(tab);
    setSelectedSubject(subj);
    setSelectedChapter(chap);
    setActiveTab('subjects');
  };

  const handleOpenSublevel = (_lvl: RoadmapLevelItem, sub: SubLevelItem) => {
    const subj = SCHOOL_SUBJECTS.find((s) => s.id === sub.subjectId);
    const chap = subj?.chapters.find((c) => c.id === sub.chapterId);
    if (subj && chap) {
      openChapterFromAnywhere(subj, chap, sub.mode);
    }
  };

  const globalStudyFormatted = formatHHMMSS(sessionSeconds);

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-sky-50 via-white to-purple-50 flex overflow-x-hidden">
      <ThreeUniverseBackground theme="superhero" className="fixed inset-0 z-0 opacity-55" />

      {/* Light-Themed Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-68 bg-white/95 backdrop-blur-md text-slate-800 border-r border-indigo-100 flex flex-col transition-transform lg:translate-x-0 lg:static shadow-sm ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-indigo-100 bg-gradient-to-r from-sky-50 to-purple-50">
          <Link to="/" className="flex items-center gap-2.5 text-slate-900">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-sm">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-extrabold text-base block leading-none">ANVIKSHA</span>
              <span className="text-[10px] text-indigo-700 font-bold">
                {student.classLevel} • Bright World
              </span>
            </div>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setSidebarOpen(false);
            navigate('/student-dashboard/ai-tutor');
          }}
          className="mx-3 mt-3 mb-1 flex w-[calc(100%-1.5rem)] items-center gap-3 rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-3 text-left text-xs font-extrabold text-white shadow-md shadow-indigo-200/50 transition hover:brightness-110 cursor-pointer"
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>Open AI Tutor Studio</span>
        </button>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setSelectedChapter(null);
                  setActiveLevel(null);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${active
                  ? 'bg-gradient-to-r from-sky-100 via-indigo-100 to-purple-100 text-indigo-800 border border-indigo-200 shadow-sm'
                  : 'text-slate-600 hover:bg-sky-50/70 hover:text-indigo-700'
                  }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-indigo-100">
          <button
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="w-full py-2 px-3 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        {/* Top Light Header with Visible Global STUDY TIME */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-indigo-100 px-4 sm:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700">
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display font-bold text-base sm:text-lg text-slate-900">
                {sidebarItems.find((s) => s.id === activeTab)?.label}
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                {student.classLevel} • {student.board} • Superhero Learning World
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Prominent Global Study Timer */}
            <div
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-50 to-sky-50 border border-emerald-200 text-emerald-900 text-xs font-mono font-extrabold shadow-xs"
              title="Active dashboard study time (pauses automatically when tab is hidden)"
            >
              <Clock className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
              <span className="hidden sm:inline font-sans font-bold text-[11px] text-emerald-700">STUDY TIME</span>
              <span>{globalStudyFormatted}</span>
            </div>

            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-800 text-xs font-bold">
              <Shield className="w-4 h-4 text-sky-600" />
              Level {unlockedUpTo}
            </div>
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
              <Flame className="w-4 h-4 text-amber-500" />
              {student.xp} XP
            </div>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-sky-500 text-white font-bold text-xs flex items-center justify-center shadow-sm">
              {student.name.slice(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6 pb-24">
          {/* OVERVIEW: LIGHT HERO BANNER + 3D ROADMAP + LEADERBOARD */}
          {activeTab === 'overview' && (
            <>
              <div className="rounded-3xl bg-gradient-to-r from-sky-100 via-indigo-50 to-purple-100 text-slate-900 p-6 sm:p-8 shadow-sm border border-sky-200 grid lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-8 space-y-2.5">
                  <span className="inline-block px-3 py-1 rounded-full bg-white border border-indigo-200 text-indigo-700 text-xs font-bold">
                    {student.classLevel} • {student.board} • Tinker &amp; Adventure World
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                    Welcome back, {student.name}! ✨
                  </h2>
                  <p className="text-sm text-slate-700 max-w-xl">
                    Explore the bright 3D Learning Pathway below! Complete required chapters and pass each level’s quiz to unlock higher islands. Drag or tap your learning companions around the screen anytime!
                  </p>
                </div>

                <div className="lg:col-span-4 grid grid-cols-2 gap-3 text-center">
                  <div className="p-4 rounded-2xl bg-white/90 border border-sky-200 shadow-xs">
                    <div className="text-xs font-bold text-slate-500">Completed Levels</div>
                    <div className="font-display text-2xl font-extrabold text-emerald-600 mt-1">
                      {completedLevels.length}/{SCHOOL_ROADMAP_LEVELS.length}
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-white/90 border border-purple-200 shadow-xs">
                    <div className="text-xs font-bold text-slate-500">Chapters Done</div>
                    <div className="font-display text-2xl font-extrabold text-indigo-600 mt-1">
                      {completedChapterIds.length}
                    </div>
                  </div>
                </div>
              </div>

              {/* Vertical Candy Crush-Style Hierarchical 10-Level Roadmap */}
              <Roadmap3D
                levels={SCHOOL_ROADMAP_LEVELS}
                unlockedUpTo={unlockedUpTo}
                completedLevels={completedLevels}
                mode="superhero"
                onSelectLevel={(lvl) => setActiveLevel(lvl)}
                onSelectSublevel={handleOpenSublevel}
              />

              {/* Inside Selected Unlocked Level */}
              {activeLevel && (
                <div className="bg-white rounded-3xl border-2 border-sky-300 p-6 shadow-md space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-sky-700 uppercase">
                        Level {activeLevel.level} • {activeLevel.heroName}
                      </span>
                      <h3 className="font-display text-xl font-extrabold text-slate-900">{activeLevel.title}</h3>
                      <p className="text-xs text-slate-600">{activeLevel.subtitle}</p>
                    </div>
                    <button
                      onClick={() => setActiveLevel(null)}
                      className="text-xs font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Close Level View ✕
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    {SCHOOL_SUBJECTS.filter((s) => activeLevel.subjectIds.includes(s.id)).map((subj) => (
                      <div key={subj.id} className="p-4 rounded-2xl bg-sky-50/50 border border-sky-100 space-y-3">
                        <div className="font-display font-bold text-base text-slate-900">{subj.name}</div>
                        {subj.chapters
                          .filter((c) => activeLevel.requiredChapterIds.includes(c.id))
                          .map((chap) => {
                            const done = completedChapterIds.includes(chap.id);
                            const quizPassed = passedQuizChapterIds.includes(chap.id);
                            return (
                              <div
                                key={chap.id}
                                className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3"
                              >
                                <div>
                                  <div className="text-xs font-bold text-slate-900">
                                    Ch {chap.number}: {chap.title}
                                  </div>
                                  <div className="text-[11px] text-slate-500 mt-0.5">
                                    {done ? '✅ Completed' : '⏳ Incomplete'} •{' '}
                                    {quizPassed ? '🏆 Quiz Passed' : '📝 Topic Quiz Pending'}
                                  </div>
                                </div>
                                <button
                                  onClick={() => openChapterFromAnywhere(subj, chap)}
                                  className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer shrink-0"
                                >
                                  Open Mission
                                </button>
                              </div>
                            );
                          })}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <DailyChallengeWidget category="school" classLevel={student.classLevel} />
              <VirtualRewardsPanel />
              <StarLeaderboard levelTitle={student.classLevel} />
            </>
          )}

          {/* MY SUBJECTS + CHAPTER-WISE LEARNING INTERFACE */}
          {activeTab === 'subjects' && (
            <>
              {selectedSubject && selectedChapter ? (
                <ChapterLearningView
                  subject={selectedSubject}
                  chapter={selectedChapter}
                  isCompleted={completedChapterIds.includes(selectedChapter.id)}
                  onToggleComplete={() => toggleCompleteChapter(selectedChapter.id)}
                  onBack={() => setSelectedChapter(null)}
                  globalStudyTimeFormatted={globalStudyFormatted}
                  initialTab={chapterInitialTab}
                />
              ) : selectedSubject ? (
                <div className="space-y-6">
                  <button
                    onClick={() => setSelectedSubject(null)}
                    className="text-xs font-bold text-indigo-700 hover:underline cursor-pointer"
                  >
                    ← Back to All Subjects
                  </button>

                  <div className={`rounded-3xl bg-gradient-to-r ${selectedSubject.color} text-white p-7`}>
                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold">{selectedSubject.name}</h2>
                    <p className="text-sm text-white/90 mt-1">{selectedSubject.description}</p>
                  </div>

                  {selectedSubject.name === 'Science' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-600 flex items-center gap-1 mr-2">
                        <Atom className="w-4 h-4 text-emerald-600" /> Science Branch:
                      </span>
                      {(['All', 'Physics', 'Chemistry', 'Biology'] as const).map((branch) => (
                        <button
                          key={branch}
                          onClick={() => setScienceFilter(branch)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${scienceFilter === branch ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200'
                            }`}
                        >
                          {branch}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="space-y-4">
                    {selectedSubject.chapters
                      .filter(
                        (ch) =>
                          selectedSubject.name !== 'Science' ||
                          scienceFilter === 'All' ||
                          ch.subBranch === scienceFilter
                      )
                      .map((chap) => {
                        const isDone = completedChapterIds.includes(chap.id);
                        return (
                          <div
                            key={chap.id}
                            className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-indigo-300 transition"
                          >
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800 text-[11px] font-bold">
                                  Chapter {chap.number}
                                </span>
                                {chap.subBranch && chap.subBranch !== 'Core' && (
                                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                                    {chap.subBranch}
                                  </span>
                                )}
                                {isDone && (
                                  <span className="inline-flex items-center gap-1 text-emerald-600 text-xs font-bold">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                                  </span>
                                )}
                              </div>
                              <h3 className="font-display font-bold text-lg text-slate-900">{chap.title}</h3>
                              <div className="flex flex-wrap gap-1.5">
                                {chap.topics.map((t) => (
                                  <span key={t} className="text-[11px] text-slate-500 bg-slate-50 px-2 py-0.5 rounded">
                                    {t}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <button
                              onClick={() => setSelectedChapter(chap)}
                              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shrink-0 cursor-pointer"
                            >
                              Open Chapter &amp; 3D Mind Map →
                            </button>
                          </div>
                        );
                      })}
                  </div>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {SCHOOL_SUBJECTS.map((subj) => {
                    const done = subj.chapters.filter((c) => completedChapterIds.includes(c.id)).length;
                    return (
                      <div key={subj.id} className="bg-white rounded-2xl border border-indigo-100 overflow-hidden shadow-sm flex flex-col justify-between">
                        <div className={`h-24 bg-gradient-to-r ${subj.color} p-5 text-white flex items-end justify-between`}>
                          <h3 className="font-display font-extrabold text-xl">{subj.name}</h3>
                          <span className="text-xs font-bold bg-white/20 px-2.5 py-1 rounded-full">
                            {done}/{subj.chapters.length} Done
                          </span>
                        </div>
                        <div className="p-5 space-y-4">
                          <p className="text-xs text-slate-600 leading-relaxed">{subj.description}</p>
                          <button
                            onClick={() => setSelectedSubject(subj)}
                            className="w-full py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-600 text-indigo-800 hover:text-white font-bold text-xs transition cursor-pointer"
                          >
                            Explore Chapters
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* LEARNING RESOURCES */}
          {activeTab === 'resources' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-indigo-100 p-5 grid sm:grid-cols-3 gap-3">
                <div className="relative sm:col-span-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={resSearch}
                    onChange={(e) => setResSearch(e.target.value)}
                    placeholder="Search resources..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
                <select
                  value={resSubject}
                  onChange={(e) => setResSubject(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                >
                  <option value="All">All Subjects</option>
                  {Array.from(new Set(schoolResources.map((r) => r.subject))).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <select
                  value={resType}
                  onChange={(e) => setResType(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                >
                  <option value="All">All Types</option>
                  {['Notes', 'PDFs', 'Videos', 'Practice Questions', 'Quizzes', 'Flashcards'].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredResources.map((res) => (
                  <div key={res.id} className="bg-white rounded-2xl border border-indigo-100 p-5 flex flex-col justify-between space-y-4">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-bold">
                        {res.subject} • {res.type}
                      </span>
                      <h4 className="font-bold text-slate-900 text-sm mt-2">{res.title}</h4>
                      <p className="text-xs text-slate-600 mt-1">{res.summary}</p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                      <span className="text-slate-400">{res.durationOrSize}</span>
                      <button
                        onClick={() => {
                          const subj = SCHOOL_SUBJECTS.find((s) => s.name === res.subject) || SCHOOL_SUBJECTS[0];
                          openChapterFromAnywhere(subj, subj.chapters[0]);
                        }}
                        className="font-bold text-indigo-700 hover:underline cursor-pointer"
                      >
                        Open Chapter →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CHAPTER-WISE NOTES */}
          {activeTab === 'notes' && (
            <div className="grid sm:grid-cols-2 gap-5">
              {SCHOOL_SUBJECTS.flatMap((s) =>
                s.chapters.map((c) => (
                  <div key={c.id} className="bg-white rounded-2xl border border-indigo-100 p-5 space-y-3">
                    <span className="text-xs font-bold text-indigo-700">{s.name} • Ch {c.number}</span>
                    <h3 className="font-display font-bold text-base text-slate-900">{c.title}</h3>
                    <p className="text-xs text-slate-600">{c.summary}</p>
                    <button
                      onClick={() => openChapterFromAnywhere(s, c)}
                      className="text-xs font-bold text-indigo-700 hover:underline cursor-pointer"
                    >
                      Open Notes, Summary &amp; 3D Mind Map →
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* CLASS 10 PREVIOUS YEAR QUESTION PAPERS — STRICTLY ONLY FOR CLASS 10 */}
          {isClass10 && activeTab === 'pyqs' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl border border-indigo-100 p-6 space-y-4">
                <div>
                  <h2 className="font-display font-extrabold text-xl text-slate-900">
                    Class 10 Previous Year Question Papers (PYQs)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Filter by Board, Subject, and Year. Authentic board papers and official model papers are clearly labelled.
                  </p>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <select
                    value={pyqBoard}
                    onChange={(e) => setPyqBoard(e.target.value as 'All' | BoardType)}
                    className="px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value="All">All Boards</option>
                    <option value="CBSE">CBSE</option>
                    <option value="ICSE">ICSE</option>
                    <option value="Karnataka State Board">State Board (Karnataka SSLC)</option>
                    <option value="Other">Other</option>
                  </select>
                  <select
                    value={pyqSubject}
                    onChange={(e) => setPyqSubject(e.target.value)}
                    className="px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value="All">All Subjects</option>
                    <option value="Mathematics">Mathematics</option>
                    <option value="Science">Science</option>
                    <option value="English">English</option>
                  </select>
                  <select
                    value={pyqYear}
                    onChange={(e) => setPyqYear(e.target.value)}
                    className="px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value="All">All Years</option>
                    <option value="2025">2025</option>
                    <option value="2024">2024</option>
                    <option value="2023">2023</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                {filteredPyqs.map((p) => (
                  <div key={p.id} className="bg-white rounded-2xl border border-indigo-100 p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${p.paperType === 'Authentic Previous Year Paper'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-900'
                          }`}
                      >
                        {p.paperType}
                      </span>
                      <span className="text-xs font-bold text-slate-500">{p.year}</span>
                    </div>
                    <h3 className="font-display font-bold text-base text-slate-900">{p.title}</h3>
                    <div className="text-xs text-slate-500">
                      {p.board} • {p.subject} • {p.duration} • {p.maxMarks} Marks
                    </div>
                    <button
                      onClick={() => setViewingPyq(p)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> View / Download PDF Sheet
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 1. UNIQUE PRACTICE QUESTIONS BANK */}
          {activeTab === 'practice' && (
            <div className="bg-white rounded-3xl border border-indigo-100 p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-sky-700 uppercase">Unique Question Bank • Practice Mode</span>
                  <h2 className="font-display text-2xl font-extrabold text-slate-900">
                    Topic-Wise &amp; Difficulty-Based Practice Questions
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Immediate feedback and step-by-step explanations. All items are exclusive to Practice Questions.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <select
                    value={practiceSubject}
                    onChange={(e) => setPracticeSubject(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value="All">All Subjects</option>
                    {Array.from(new Set(classPracticePool.map((q) => q.subject))).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <select
                    value={practiceDifficulty}
                    onChange={(e) => setPracticeDifficulty(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value="All">All Difficulties</option>
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Challenge">Challenge</option>
                  </select>
                </div>
              </div>

              {filteredPractice.length === 0 ? (
                <div className="p-6 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-sky-900 font-semibold">
                  No practice questions match this exact subject/difficulty combination yet. Try selecting "All" above.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredPractice.map((q, idx) => {
                    const pick = practicePicks[q.id];
                    const answered = pick !== undefined;
                    return (
                      <div key={q.id} className="p-5 rounded-2xl bg-sky-50/40 border border-sky-200 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-indigo-700">
                            {q.id} • {q.subject} • {q.topic}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 font-bold text-slate-700">
                            {q.difficulty}
                          </span>
                        </div>
                        <div className="font-bold text-sm text-slate-900">
                          P{idx + 1}. {q.question}
                        </div>
                        <div className="grid sm:grid-cols-2 gap-2.5">
                          {q.options.map((opt, oIdx) => {
                            let cls = 'bg-white border-slate-200 hover:border-sky-400';
                            if (answered) {
                              if (oIdx === q.correctIndex) cls = 'bg-emerald-50 border-emerald-500 font-bold text-emerald-900';
                              else if (pick === oIdx) cls = 'bg-rose-50 border-rose-400 text-rose-900';
                            }
                            return (
                              <button
                                key={oIdx}
                                onClick={() => {
                                  const nextTry = (practiceAttempts[q.id] ?? 0) + 1;
                                  setPracticeAttempts((p) => ({ ...p, [q.id]: nextTry }));
                                  setPracticePicks((p) => ({ ...p, [q.id]: oIdx }));
                                  if (oIdx === q.correctIndex) {
                                    awardQuestionReward(
                                      `school-practice-${q.id}`,
                                      nextTry,
                                      `${q.subject} Practice Solved!`
                                    );
                                  }
                                }}
                                className={`p-3 rounded-xl border text-left text-xs sm:text-sm cursor-pointer ${cls}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {answered && (
                          <div className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200">
                            <strong>{pick === q.correctIndex ? 'Correct!' : 'Review:'}</strong> {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 2. UNIQUE QUIZZES BANK */}
          {activeTab === 'quizzes' && (
            <div className="bg-white rounded-3xl border border-indigo-100 p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-purple-700 uppercase">Unique Question Bank • Topic Quizzes</span>
                  <h2 className="font-display text-2xl font-extrabold text-slate-900">
                    Subject &amp; Chapter Topic Quizzes
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Separate assessment bank with distinct questions from Practice Questions and Mock Tests.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <select
                    value={quizSubject}
                    onChange={(e) => {
                      setQuizSubject(e.target.value);
                      setQuizPicks({});
                      setQuizSubmitted(false);
                    }}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value="All">All Subjects</option>
                    {Array.from(new Set(classQuizPool.map((q) => q.subject))).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  {quizSubmitted && (
                    <span className="px-4 py-2 rounded-xl bg-emerald-100 text-emerald-800 font-bold text-xs">
                      Score: {filteredQuizzes.filter((q) => quizPicks[q.id] === q.correctIndex).length} / {filteredQuizzes.length}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                {filteredQuizzes.map((q, idx) => (
                  <div key={q.id} className="p-5 rounded-2xl bg-purple-50/40 border border-purple-200 space-y-3">
                    <div className="text-[11px] font-bold text-purple-700">
                      {q.id} • {q.subject} • {q.chapter}
                    </div>
                    <div className="font-bold text-sm text-slate-900">
                      Q{idx + 1}. {q.question}
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, oIdx) => {
                        const selected = quizPicks[q.id] === oIdx;
                        const correct = oIdx === q.correctIndex;
                        let style = 'bg-white border-slate-200';
                        if (quizSubmitted) {
                          if (correct) style = 'bg-emerald-50 border-emerald-500 font-bold text-emerald-900';
                          else if (selected) style = 'bg-rose-50 border-rose-400 text-rose-900';
                        } else if (selected) {
                          style = 'bg-purple-100 border-purple-600 font-semibold text-purple-900';
                        }
                        return (
                          <button
                            key={oIdx}
                            disabled={quizSubmitted}
                            onClick={() => setQuizPicks((p) => ({ ...p, [q.id]: oIdx }))}
                            className={`p-3 rounded-xl border text-left text-xs sm:text-sm cursor-pointer ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && (
                      <div className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200">
                        <strong>Explanation:</strong> {q.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex gap-3">
                {!quizSubmitted ? (
                  <button
                    onClick={() => {
                      setQuizSubmitted(true);
                      const solved = filteredQuizzes
                        .filter((q) => quizPicks[q.id] === q.correctIndex)
                        .map((q) => ({ rewardId: `school-quiz-q-${q.id}`, attemptNumber: 1 }));
                      if (solved.length > 0) {
                        awardBatchQuestionRewards(
                          solved,
                          `Topic Quiz Completed (${solved.length}/${filteredQuizzes.length})`
                        );
                      }
                    }}
                    className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm cursor-pointer"
                  >
                    Submit Quiz &amp; Calculate Score
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setQuizPicks({});
                      setQuizSubmitted(false);
                    }}
                    className="px-6 py-3 rounded-xl border border-slate-300 font-bold text-sm cursor-pointer"
                  >
                    Retake Quiz
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 3. UNIQUE EXAM-ORIENTED MOCK TESTS BANK */}
          {activeTab === 'mocks' && (
            <div className="bg-white rounded-3xl border border-indigo-100 p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <span className="text-xs font-bold text-emerald-700 uppercase">Unique Question Bank • Exam Simulator</span>
                  <h2 className="font-display text-2xl font-extrabold text-slate-900">
                    {activeSchoolClass} ({student.board}) Full Mock Examination
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Exam-oriented question set completely distinct from Practice Questions and Quizzes.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={mockSubject}
                    onChange={(e) => {
                      setMockSubject(e.target.value);
                      setMockPicks({});
                      setMockSubmitted(false);
                      setMockTimerSec(10 * 60);
                    }}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value="All">All Subjects ({classMockPool.length} Qs)</option>
                    {Array.from(new Set(classMockPool.map((q) => q.subject))).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <div className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-mono font-bold text-sm">
                    ⏱ Exam Left: {Math.floor(mockTimerSec / 60).toString().padStart(2, '0')}:
                    {(mockTimerSec % 60).toString().padStart(2, '0')}
                  </div>
                </div>
              </div>

              {mockSubmitted && (
                <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-emerald-800 uppercase">Mock Performance Summary</div>
                    <div className="font-display text-2xl font-extrabold text-emerald-950">
                      Score: {filteredMocks.filter((q) => mockPicks[q.id] === q.correctIndex).length} /{' '}
                      {filteredMocks.length} (
                      {filteredMocks.length > 0
                        ? Math.round(
                          (filteredMocks.filter((q) => mockPicks[q.id] === q.correctIndex).length /
                            filteredMocks.length) *
                          100
                        )
                        : 0}
                      %)
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setMockPicks({});
                      setMockSubmitted(false);
                      setMockTimerSec(10 * 60);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-white border border-emerald-300 text-emerald-800 font-bold text-xs cursor-pointer"
                  >
                    Reattempt Mock Exam
                  </button>
                </div>
              )}

              <div className="space-y-4">
                {filteredMocks.map((q, idx) => (
                  <div key={q.id} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                      <span>{q.id} • {q.subject} ({q.difficulty})</span>
                      <span>1 Mark</span>
                    </div>
                    <div className="font-bold text-sm text-slate-900">
                      M{idx + 1}. {q.question}
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, oIdx) => {
                        const selected = mockPicks[q.id] === oIdx;
                        const correct = oIdx === q.correctIndex;
                        let style = 'bg-white border-slate-200';
                        if (mockSubmitted) {
                          if (correct) style = 'bg-emerald-50 border-emerald-500 font-bold text-emerald-900';
                          else if (selected) style = 'bg-rose-50 border-rose-400 text-rose-900';
                        } else if (selected) {
                          style = 'bg-indigo-50 border-indigo-600 font-semibold text-indigo-900';
                        }
                        return (
                          <button
                            key={oIdx}
                            disabled={mockSubmitted}
                            onClick={() => setMockPicks((p) => ({ ...p, [q.id]: oIdx }))}
                            className={`p-3 rounded-xl border text-left text-xs sm:text-sm cursor-pointer ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {mockSubmitted && (
                      <div className="text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-200">
                        <strong>Solution:</strong> {q.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {!mockSubmitted && (
                <button
                  onClick={() => {
                    setMockSubmitted(true);
                    const solved = filteredMocks.filter((q) => mockPicks[q.id] === q.correctIndex).map((q) => ({
                      rewardId: `school-mock-q-${q.id}`,
                      attemptNumber: 1,
                    }));
                    if (solved.length > 0) {
                      awardBatchQuestionRewards(
                        solved,
                        `Mock Exam Completed (${solved.length}/${filteredMocks.length})`
                      );
                    }
                  }}
                  className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm cursor-pointer"
                >
                  Submit Mock Test
                </button>
              )}
            </div>
          )}

          {/* STUDY PANEL FUNCTIONAL MONTHLY CALENDAR */}
          {activeTab === 'calendar' && <StudyCalendar subjectNames={SCHOOL_SUBJECTS.map((s) => s.name)} />}

          {/* MY PROGRESS: WEEKLY LINE GRAPH + VIEW SUBJECT PROGRESS BUTTON */}
          {activeTab === 'progress' && (
            <WeeklyProgressChart
              weeklyProgress={weeklyProgress}
              totalStudySeconds={totalStudySeconds}
              completedChaptersCount={completedChapterIds.length}
              accent="indigo"
            />
          )}
        </main>
      </div>

      {/* Draggable Animated Superhero Cutouts (6th-10th only) */}
      <FloatingCompanionSystem companions={SUPERHERO_COMPANIONS} variant="cutout" />

      {/* Floating Voice + Attachment AI Assistant */}
      <FloatingAiAssistant
        studentLevelLabel={`${student.classLevel} • ${student.board}`}
        subjects={SCHOOL_SUBJECTS}
        onOpenChapter={(subj, chapId) => {
          const ch = subj.chapters.find((c) => c.id === chapId) || subj.chapters[0];
          openChapterFromAnywhere(subj, ch);
        }}
      />

      {viewingPyq && <PyqViewerModal paper={viewingPyq} onClose={() => setViewingPyq(null)} />}
    </div>
  );
};
