import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  Compass,
  Target,
  Timer,
  FlaskConical,
  FileSpreadsheet,
  TrendingUp,
  GraduationCap,
  LogOut,
  Menu,
  X,
  CheckCircle2,
  Flag,
  ExternalLink,
  Eye,
  Briefcase,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  getPucRoadmapLevels,
  getPucSubjectsForProfile,
  PUC_CAREERS,
  PUC_ENTRANCE_EXAMS,
  PUC_MOCK_EXAM_QUESTIONS,
  PUC_PRACTICAL_LABS,
  PUC_PYQS,
} from '../../data/curriculumData';
import {
  CareerGuideItem,
  ChapterItem,
  PreviousYearPaper,
  PucScienceCombo,
  PucStream,
  RoadmapLevelItem,
  SubjectItem,
  SubLevelItem,
} from '../../types';
import { ChapterLearningView } from '../../components/ChapterLearningView';
import { ThreeUniverseBackground } from '../../components/3d/ThreeUniverseBackground';
import { Roadmap3D } from '../../components/3d/Roadmap3D';
import { FloatingAiAssistant } from '../../components/FloatingAiAssistant';
import { WeeklyProgressChart } from '../../components/WeeklyProgressChart';
import { PyqViewerModal } from '../../components/PyqViewerModal';
import { CompanionConfig, FloatingCompanionSystem } from '../../components/FloatingCompanionSystem';
import { getStageMascot } from '../../config/mascots';
import { DailyChallengeWidget, StarLeaderboard, VirtualRewardsPanel } from '../../components/GamificationHub';

type PucTab =
  | 'hub'
  | 'subjects'
  | 'careers'
  | 'entrance'
  | 'simulator'
  | 'labs'
  | 'pyqs'
  | 'progress';

// Strictly removed PUC Resource Library & Stream/Class Settings per Part 4.8
const PUC_NAV: { id: PucTab; label: string; icon: React.ElementType }[] = [
  { id: 'hub', label: '3D Learning Roadmap', icon: LayoutDashboard },
  { id: 'subjects', label: 'Stream Subjects', icon: BookOpen },
  { id: 'careers', label: 'Career Guidance', icon: Compass },
  { id: 'entrance', label: 'Entrance Preparation', icon: Target },
  { id: 'simulator', label: 'CBT / OMR Mock Simulator', icon: Timer },
  { id: 'labs', label: 'Practical Labs & Case Studies', icon: FlaskConical },
  { id: 'pyqs', label: 'Previous Year Papers (PYQs)', icon: FileSpreadsheet },
  { id: 'progress', label: 'My Progress', icon: TrendingUp },
];

const CAREER_CATEGORIES: CareerGuideItem['category'][] = [
  'Engineering and Technology',
  'Medical and Healthcare',
  'Commerce',
  'Arts and Other Careers',
];

const PUC_MASCOT = getStageMascot('puc');

const PUC_PROFESSIONAL_COMPANIONS: CompanionConfig[] = [
  {
    id: 'police',
    name: 'Police',
    role: 'Civic & Law Guide',
    greeting: 'Welcome! Focus, discipline, and sharp thinking unlock any competitive exam!',
    messages: [
      'Manage your time carefully in the CBT / OMR Mock Simulator!',
      'Consistent daily study builds rock-solid confidence for Board & Entrance tests!',
    ],
    initialPos: { xPct: 2, yPct: 68 },
    bubbleColor: 'border-amber-500',
    artType: 'police',
  },
  {
    id: 'doctor',
    name: 'Doctor',
    role: 'Medical & Biology Mentor',
    greeting: 'Keep learning! Every science concept you master brings you closer to healing lives!',
    messages: [
      'Explore Biology, Chemistry, and Physics chapters in Stream Subjects!',
      'Practice Previous Year Papers (PYQs) to build NEET and Board accuracy!',
    ],
    initialPos: { xPct: 87, yPct: 15 },
    bubbleColor: 'border-emerald-500',
    artType: 'doctor',
  },
  {
    id: 'engineer',
    name: 'Engineer',
    role: 'Systems & Robotics Architect',
    greeting: 'Build strong fundamentals in Calculus, Circuits, and Algorithms—one problem at a time!',
    messages: [
      'Explain Kirchhoff loop signs or derivatives back to Ananya in Teach-Back Mode!',
      'Use OMR Mock Simulators under Career Paths & CET/JEE tracks to build speed.',
    ],
    initialPos: { xPct: 16, yPct: 22 },
    bubbleColor: 'border-sky-500',
    artType: 'engineer',
  },
  {
    id: 'scientist',
    name: 'Space Scientist',
    role: 'ISRO Space & Lab Innovator',
    greeting: 'Curiosity turns equations into breakthroughs—keep testing your intuition!',
    messages: [
      'Check Mistake Autopsy after physics or chemistry mocks to isolate sign slips.',
      'Open Practical Labs to link viva questions directly with syllabus concepts.',
    ],
    initialPos: { xPct: 34, yPct: 76 },
    bubbleColor: 'border-indigo-500',
    artType: 'scientist',
  },
  {
    id: 'advocate',
    name: 'Advocate',
    role: 'Constitutional & Legal Counsel',
    greeting: 'Clear arguments start with crisp reasoning—perfect for Commerce, Arts, and CLAT!',
    messages: [
      'Practice articulating Economics, Accountancy, or Civics topics via Teach-Back!',
      'Review Career Guides to explore Legal, Policy, and Humanities university paths.',
    ],
    initialPos: { xPct: 72, yPct: 48 },
    bubbleColor: 'border-rose-500',
    artType: 'advocate',
  },
  {
    id: PUC_MASCOT.id,
    name: PUC_MASCOT.name,
    role: PUC_MASCOT.role,
    greeting: PUC_MASCOT.introEn,
    messages: [
      PUC_MASCOT.personalityLine,
      PUC_MASCOT.introKn,
      'Explore Practical Labs and Case Studies to connect theory with real experiments!',
    ],
    initialPos: { xPct: 87, yPct: 66 },
    bubbleColor: 'border-violet-400',
    artType: PUC_MASCOT.artType,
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

export const PucDashboard: React.FC = () => {
  const {
    student,
    completedChapterIds,
    passedQuizChapterIds,
    passedRoadmapKeys,
    studySecondsBySubject,
    weeklyProgress,
    toggleCompleteChapter,
    awardBatchQuestionRewards,
    recordStudySession,
    updateStudentPreferences,
    logout,
  } = useApp();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<PucTab>('hub');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentStream: PucStream = student.stream || 'Science';
  const scienceCombo: PucScienceCombo = student.scienceCombo || 'PCMB';

  const [activeLevel, setActiveLevel] = useState<RoadmapLevelItem | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<SubjectItem | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<ChapterItem | null>(null);
  const [chapterInitialTab, setChapterInitialTab] = useState<'lesson' | 'mindmap' | 'flashcards' | 'quiz'>('lesson');
  const [activeRoadmapKey, setActiveRoadmapKey] = useState<string | undefined>(undefined);

  // Global consistent study timer
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const activeSecondsRef = useRef(0);
  const flushedRef = useRef(false);
  const currentSubjectRef = useRef(`${currentStream} Core`);

  useEffect(() => {
    currentSubjectRef.current = selectedSubject?.name || `${currentStream} Core`;
  }, [selectedSubject, currentStream]);

  useEffect(() => {
    setSessionSeconds(0);
    activeSecondsRef.current = 0;
    flushedRef.current = false;

    const id = setInterval(() => {
      if (document.visibilityState === 'visible') {
        activeSecondsRef.current += 1;
        setSessionSeconds(activeSecondsRef.current);
      }
    }, 1000);

    const flush = () => {
      if (!flushedRef.current && activeSecondsRef.current > 0) {
        flushedRef.current = true;
        recordStudySession(currentSubjectRef.current, activeSecondsRef.current);
      }
    };
    window.addEventListener('beforeunload', flush);
    return () => {
      clearInterval(id);
      window.removeEventListener('beforeunload', flush);
      flush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Career Guidance filters
  const [careerCat, setCareerCat] = useState<'All' | CareerGuideItem['category']>('All');
  const [careerStreamFilter, setCareerStreamFilter] = useState<'All Streams' | PucStream>('All Streams');

  // CBT Mock Simulator state (filtered strictly by stream + subject!)
  const [mockSubjectFilter, setMockSubjectFilter] = useState<string>('All');
  const [simIndex, setSimIndex] = useState(0);
  const [simAnswers, setSimAnswers] = useState<Record<number, number>>({});
  const [simMarked, setSimMarked] = useState<Record<number, boolean>>({});
  const [simNegative, setSimNegative] = useState(true);
  const [simSubmitted, setSimSubmitted] = useState(false);
  const [simSeconds, setSimSeconds] = useState(15 * 60);

  // PYQ filters (strictly separated from mock simulator)
  const [pyqSubject, setPyqSubject] = useState('All');
  const [pyqYear, setPyqYear] = useState('All');
  const [viewingPyq, setViewingPyq] = useState<PreviousYearPaper | null>(null);

  // Practical Labs subject filter
  const [labSubjectFilter, setLabSubjectFilter] = useState('All');

  const streamSubjects = useMemo(
    () => getPucSubjectsForProfile(currentStream, scienceCombo),
    [currentStream, scienceCombo]
  );

  const roadmapLevels = useMemo(
    () => getPucRoadmapLevels(currentStream, scienceCombo),
    [currentStream, scienceCombo]
  );

  // Strict sequential level unlocking across all 10 major vertical levels
  const { completedLevels, unlockedUpTo } = useMemo(() => {
    const uniqueChapterGateMax = currentStream === 'Science' ? 5 : 3;
    const done: number[] = [];
    let maxUnlocked = 1;
    for (const lvl of roadmapLevels) {
      const chaptersDone = lvl.requiredChapterIds.every(
        (id) => completedChapterIds.includes(id) && passedQuizChapterIds.includes(id)
      );
      const levelKey = `puc-${currentStream}-${lvl.level}`;
      const milestoneOk =
        lvl.level <= uniqueChapterGateMax ? chaptersDone : chaptersDone && passedRoadmapKeys.includes(levelKey);
      if (milestoneOk) {
        done.push(lvl.level);
        if (lvl.level === maxUnlocked && maxUnlocked < roadmapLevels.length) {
          maxUnlocked += 1;
        }
      } else {
        break;
      }
    }
    return { completedLevels: done, unlockedUpTo: maxUnlocked };
  }, [roadmapLevels, completedChapterIds, passedQuizChapterIds, passedRoadmapKeys, currentStream]);

  // Stream-specific Entrance Exams
  const streamEntrances = useMemo(() => {
    return PUC_ENTRANCE_EXAMS.filter((ex) => {
      if (ex.stream !== currentStream) return false;
      if (currentStream === 'Science') {
        if (scienceCombo === 'PCMB' && ex.comboTag === 'Engineering / Math / CS') return true;
        if (scienceCombo === 'PCMC' && ex.comboTag === 'Biology') return false;
      }
      return true;
    });
  }, [currentStream, scienceCombo]);

  // Stream + Subject-combo specific CBT Mock Questions
  const streamMockPool = useMemo(() => {
    return PUC_MOCK_EXAM_QUESTIONS.filter((q) => {
      if (q.stream !== currentStream) return false;
      if (currentStream === 'Science') {
        if (scienceCombo === 'PCMB' && q.subject === 'Computer Science') return false;
        if (scienceCombo === 'PCMC' && q.subject === 'Biology') return false;
      }
      return true;
    });
  }, [currentStream, scienceCombo]);

  const mockSubjectTabs = useMemo(
    () => ['All', ...Array.from(new Set(streamMockPool.map((q) => q.subject)))],
    [streamMockPool]
  );

  const activeMockQuestions = useMemo(() => {
    if (mockSubjectFilter === 'All') return streamMockPool;
    return streamMockPool.filter((q) => q.subject === mockSubjectFilter);
  }, [streamMockPool, mockSubjectFilter]);

  useEffect(() => {
    setSimIndex(0);
    setSimAnswers({});
    setSimMarked({});
    setSimSubmitted(false);
  }, [mockSubjectFilter, currentStream, scienceCombo]);

  useEffect(() => {
    if (activeTab !== 'simulator' || simSubmitted) return;
    const id = setInterval(() => setSimSeconds((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [activeTab, simSubmitted]);

  const streamLabs = useMemo(() => {
    return PUC_PRACTICAL_LABS.filter((l) => {
      if (l.stream !== currentStream) return false;
      if (currentStream === 'Science') {
        if (scienceCombo === 'PCMB' && l.subject === 'Computer Science') return false;
        if (scienceCombo === 'PCMC' && l.subject === 'Biology') return false;
      }
      if (labSubjectFilter !== 'All' && l.subject !== labSubjectFilter) return false;
      return true;
    });
  }, [currentStream, scienceCombo, labSubjectFilter]);

  const streamPyqs = useMemo(() => {
    return PUC_PYQS.filter((p) => {
      if (p.stream !== currentStream) return false;
      if (pyqSubject !== 'All' && p.subject !== pyqSubject) return false;
      if (pyqYear !== 'All' && String(p.year) !== pyqYear) return false;
      return true;
    });
  }, [currentStream, pyqSubject, pyqYear]);

  const simScore = useMemo(() => {
    let score = 0;
    activeMockQuestions.forEach((q, idx) => {
      if (simAnswers[idx] === undefined) return;
      if (simAnswers[idx] === q.correctIndex) score += 4;
      else if (simNegative) score -= 1;
    });
    return score;
  }, [activeMockQuestions, simAnswers, simNegative]);

  const totalStudySeconds = Object.values(studySecondsBySubject).reduce((a, b) => a + b, 0) + sessionSeconds;
  const globalStudyFormatted = formatHHMMSS(sessionSeconds);

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-purple-50 via-white to-amber-50/40 flex overflow-x-hidden">
      <ThreeUniverseBackground theme="career" className="fixed inset-0 z-0 opacity-55" />

      {/* Complete Light-Themed Sidebar (No dark backgrounds!) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-white/95 backdrop-blur-md text-slate-800 border-r border-purple-100 flex flex-col transition-transform lg:translate-x-0 lg:static shadow-sm ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-purple-100 bg-gradient-to-r from-purple-50 to-amber-50/70">
          <Link to="/" className="flex items-center gap-2.5 text-slate-900">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-amber-500 text-white flex items-center justify-center shadow-sm">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-extrabold text-base block leading-none">ANVIKSHA PUC</span>
              <span className="text-[10px] text-violet-700 font-bold">
                {student.classLevel} • {currentStream}
                {currentStream === 'Science' ? ` (${scienceCombo})` : ''}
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
          {PUC_NAV.map((item) => {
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
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-purple-100 via-indigo-50 to-sky-100 text-violet-800 border border-purple-200 shadow-xs'
                    : 'text-slate-600 hover:bg-purple-50/70 hover:text-violet-700'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-purple-100">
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
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-purple-100 px-4 sm:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700">
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display font-bold text-base sm:text-lg text-slate-900">
                {PUC_NAV.find((n) => n.id === activeTab)?.label}
              </h1>
              <p className="text-[11px] text-slate-500">
                {student.classLevel} • {currentStream}
                {currentStream === 'Science' ? ` (${scienceCombo})` : ''} • {student.board}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-50 to-sky-50 border border-emerald-200 text-emerald-900 text-xs font-mono font-extrabold">
              <Clock className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
              <span className="hidden sm:inline font-sans font-bold text-[11px] text-emerald-700">STUDY TIME</span>
              <span>{globalStudyFormatted}</span>
            </div>

            {currentStream === 'Science' && (
              <div className="hidden md:flex items-center gap-1 bg-purple-50 p-1 rounded-xl border border-purple-200 text-xs font-bold">
                {(['PCMB', 'PCMC'] as PucScienceCombo[]).map((combo) => (
                  <button
                    key={combo}
                    onClick={() =>
                      updateStudentPreferences({
                        category: 'puc',
                        classLevel: student.classLevel,
                        board: student.board,
                        stream: 'Science',
                        scienceCombo: combo,
                        language: student.language,
                      })
                    }
                    className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                      scienceCombo === combo ? 'bg-violet-600 text-white' : 'text-slate-600'
                    }`}
                  >
                    {combo}
                  </button>
                ))}
              </div>
            )}
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-600 to-indigo-500 text-white font-bold text-xs flex items-center justify-center">
              {student.name.slice(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6 pb-24">
          {/* HUB: LIGHT CAREER WELCOME BANNER + 3D NUMBERED PUC ROADMAP */}
          {activeTab === 'hub' && (
            <>
              <div className="rounded-3xl bg-gradient-to-r from-purple-100 via-sky-50 to-amber-50 text-slate-900 p-6 sm:p-8 shadow-sm border border-purple-200 grid lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-8 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-white border border-purple-200 text-violet-800 text-xs font-bold">
                      {student.classLevel} • {currentStream}
                      {currentStream === 'Science' ? ` (${scienceCombo})` : ''}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                      Light Academic &amp; Career Universe
                    </span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                    Welcome, {student.name} — Explore Your Academic Future ✨
                  </h2>
                  <p className="text-sm text-slate-700 max-w-2xl">
                    Progress through Level 1, Level 2, and beyond on the 3D Learning Pathway below, explore Career Guidance separately, and sharpen exam readiness with stream-specific CBT mock tests.
                  </p>
                </div>

                <div className="lg:col-span-4 grid grid-cols-2 gap-3 text-center">
                  <div className="p-4 rounded-2xl bg-white/90 border border-purple-200">
                    <div className="text-xs font-bold text-slate-500">Roadmap Progress</div>
                    <div className="font-display text-2xl font-extrabold text-violet-700 mt-1">
                      {completedLevels.length}/{roadmapLevels.length} Levels
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('careers')}
                    className="p-4 rounded-2xl bg-white/90 border border-amber-200 hover:bg-amber-50 transition cursor-pointer"
                  >
                    <div className="text-xs font-bold text-amber-800">Career Explorer</div>
                    <div className="font-display text-sm font-extrabold text-slate-900 mt-1">
                      Open Guidance →
                    </div>
                  </button>
                </div>
              </div>

              {/* Vertical Candy Crush-Style Hierarchical 10-Level PUC Roadmap */}
              <Roadmap3D
                levels={roadmapLevels}
                unlockedUpTo={unlockedUpTo}
                completedLevels={completedLevels}
                mode="career"
                onSelectLevel={(lvl) => setActiveLevel(lvl)}
                onSelectSublevel={(lvl: RoadmapLevelItem, sub: SubLevelItem) => {
                  const subj = streamSubjects.find((s) => s.id === sub.subjectId) || streamSubjects[0];
                  const chap = subj?.chapters.find((c) => c.id === sub.chapterId) || subj?.chapters[0];
                  if (subj && chap) {
                    setActiveRoadmapKey(`puc-${currentStream}-${lvl.level}`);
                    setChapterInitialTab(sub.mode);
                    setSelectedSubject(subj);
                    setSelectedChapter(chap);
                    setActiveTab('subjects');
                  }
                }}
              />

              {/* Inside Selected Roadmap Level */}
              {activeLevel && (
                <div className="bg-white rounded-3xl border-2 border-purple-300 p-6 shadow-md space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-violet-700 uppercase">Level {activeLevel.level}</span>
                      <h3 className="font-display text-xl font-extrabold text-slate-900">{activeLevel.subtitle}</h3>
                    </div>
                    <button onClick={() => setActiveLevel(null)} className="text-xs font-bold text-slate-500 cursor-pointer">
                      Close ✕
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    {streamSubjects
                      .filter((s) => activeLevel.subjectIds.includes(s.id))
                      .map((subj) => (
                        <div key={subj.id} className="p-4 rounded-2xl bg-purple-50/40 border border-purple-100 space-y-3">
                          <div className="font-bold text-slate-900">{subj.name}</div>
                          {subj.chapters
                            .filter((c) => activeLevel.requiredChapterIds.includes(c.id))
                            .map((chap) => (
                              <div key={chap.id} className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2">
                                <div className="text-xs font-bold text-slate-800">
                                  Ch {chap.number}: {chap.title}
                                </div>
                                <button
                                  onClick={() => {
                                    setActiveRoadmapKey(`puc-${currentStream}-${activeLevel.level}`);
                                    setChapterInitialTab('lesson');
                                    setSelectedSubject(subj);
                                    setSelectedChapter(chap);
                                    setActiveTab('subjects');
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-bold cursor-pointer"
                                >
                                  Open
                                </button>
                              </div>
                            ))}
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Stream Subjects Overview */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {streamSubjects.map((subj) => {
                  const done = subj.chapters.filter((c) => completedChapterIds.includes(c.id)).length;
                  return (
                    <div key={subj.id} className="bg-white rounded-2xl border border-purple-100 overflow-hidden shadow-sm flex flex-col justify-between">
                      <div className={`p-5 bg-gradient-to-r ${subj.color} text-white`}>
                        <div className="text-[11px] font-bold uppercase opacity-80">{subj.stream}</div>
                        <h3 className="font-display font-extrabold text-xl mt-0.5">{subj.name}</h3>
                      </div>
                      <div className="p-5 space-y-3">
                        <p className="text-xs text-slate-600">{subj.description}</p>
                        <div className="text-xs font-bold text-slate-500">
                          {done}/{subj.chapters.length} Chapters Completed
                        </div>
                        <button
                          onClick={() => {
                            setSelectedSubject(subj);
                            setSelectedChapter(null);
                            setActiveTab('subjects');
                          }}
                          className="w-full py-2.5 rounded-xl bg-purple-50 hover:bg-violet-700 text-violet-800 hover:text-white font-bold text-xs cursor-pointer transition"
                        >
                          Open Notes &amp; 3D Mind Maps
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <DailyChallengeWidget category="puc" classLevel={student.classLevel} stream={currentStream} />
              <VirtualRewardsPanel />
              <StarLeaderboard levelTitle={`${student.classLevel} • ${currentStream}`} />
            </>
          )}

          {/* STREAM SUBJECTS + CHAPTER VIEW */}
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
                  roadmapLevelKey={activeRoadmapKey}
                />
              ) : selectedSubject ? (
                <div className="space-y-5">
                  <button onClick={() => setSelectedSubject(null)} className="text-xs font-bold text-violet-700 hover:underline cursor-pointer">
                    ← Back to {currentStream} Subjects
                  </button>
                  <div className={`rounded-3xl bg-gradient-to-r ${selectedSubject.color} text-white p-7`}>
                    <h2 className="font-display text-2xl font-extrabold">{selectedSubject.name}</h2>
                    <p className="text-sm text-white/90 mt-1">{selectedSubject.description}</p>
                  </div>
                  <div className="space-y-3">
                    {selectedSubject.chapters.map((chap) => (
                      <div key={chap.id} className="bg-white rounded-2xl border border-purple-100 p-5 flex items-center justify-between gap-4">
                        <div>
                          <div className="text-xs font-bold text-violet-700">Chapter {chap.number} • {chap.duration}</div>
                          <div className="font-display font-bold text-lg text-slate-900">{chap.title}</div>
                          <div className="text-xs text-slate-500 mt-1">{chap.topics.join(' • ')}</div>
                        </div>
                        <button
                          onClick={() => setSelectedChapter(chap)}
                          className="px-5 py-2.5 rounded-xl bg-violet-600 text-white font-bold text-xs cursor-pointer shrink-0"
                        >
                          Study Chapter &amp; 3D Mind Map →
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {streamSubjects.map((subj) => (
                    <div key={subj.id} className="bg-white rounded-2xl border border-purple-100 p-6 space-y-4">
                      <span className={`inline-block px-3 py-1 rounded-lg bg-gradient-to-r ${subj.color} text-white text-xs font-bold`}>
                        {subj.stream}
                      </span>
                      <h3 className="font-display font-extrabold text-xl text-slate-900">{subj.name}</h3>
                      <p className="text-xs text-slate-600">{subj.description}</p>
                      <button
                        onClick={() => setSelectedSubject(subj)}
                        className="w-full py-2.5 rounded-xl bg-violet-600 text-white font-bold text-xs cursor-pointer"
                      >
                        View Chapters ({subj.chapters.length})
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* SEPARATE CAREER GUIDANCE SECTION (INTACT) */}
          {activeTab === 'careers' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl border border-purple-100 p-6 space-y-4">
                <div className="flex items-center gap-2.5">
                  <Briefcase className="w-6 h-6 text-violet-700" />
                  <div>
                    <h2 className="font-display text-2xl font-extrabold text-slate-900">
                      PUC Career Guidance Explorer
                    </h2>
                    <p className="text-xs text-slate-500">
                      Compare eligibility, required PUC subjects, entrance exams, degrees, skills, and opportunities across all career domains.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['All Streams', 'Science', 'Commerce', 'Arts / Humanities'] as const).map((st) => (
                    <button
                      key={st}
                      onClick={() => setCareerStreamFilter(st)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                        careerStreamFilter === st
                          ? 'bg-emerald-600 text-white border-emerald-700'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setCareerCat('All')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      careerCat === 'All' ? 'bg-violet-700 text-white' : 'bg-purple-50 text-slate-700'
                    }`}
                  >
                    All Domains
                  </button>
                  {CAREER_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setCareerCat(cat)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                        careerCat === cat ? 'bg-violet-700 text-white' : 'bg-purple-50 text-slate-700'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {PUC_CAREERS.filter(
                  (c) =>
                    (careerCat === 'All' || c.category === careerCat) &&
                    (careerStreamFilter === 'All Streams' || c.stream === careerStreamFilter)
                ).map((career) => (
                  <div key={career.id} className="bg-white rounded-3xl border border-purple-100 p-6 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-full bg-purple-100 text-violet-800 text-[11px] font-bold">
                        {career.category} {career.stream ? `• ${career.stream}` : ''}
                      </span>
                      {career.verifiedPortal && (
                        <a
                          href={career.verifiedPortal.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-bold text-sky-700 hover:underline inline-flex items-center gap-1"
                        >
                          {career.verifiedPortal.label} <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <h3 className="font-display font-extrabold text-lg text-slate-900">{career.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{career.overview}</p>

                    {career.pathwaySteps && (
                      <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-100 space-y-1.5">
                        <strong className="text-[11px] text-indigo-900 block uppercase">Verified Pathway:</strong>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-indigo-800">
                          {career.pathwaySteps.map((step, i) => (
                            <React.Fragment key={step}>
                              <span className="px-2 py-0.5 rounded-lg bg-white border border-indigo-200">{step}</span>
                              {i < career.pathwaySteps!.length - 1 && <span>→</span>}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1">
                      <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-100">
                        <strong className="text-slate-900 block">Required Subjects:</strong>
                        <span className="text-slate-600">{career.requiredSubjects}</span>
                      </div>
                      <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-100">
                        <strong className="text-slate-900 block">Eligibility:</strong>
                        <span className="text-slate-600">{career.eligibility}</span>
                      </div>
                    </div>
                    <div className="text-xs space-y-1.5 pt-1">
                      <div>
                        <strong className="text-indigo-700">Entrance Exams:</strong> {career.entranceExams.join(', ')}
                      </div>
                      <div>
                        <strong className="text-emerald-700">Course Options:</strong> {career.courseOptions.join(' • ')}
                      </div>
                      <div>
                        <strong className="text-amber-700">Key Skills:</strong> {career.skills.join(', ')}
                      </div>
                      <div>
                        <strong className="text-slate-800">Career Roles:</strong> {career.opportunities.join(', ')}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STREAM-SPECIFIC ENTRANCE PREPARATION */}
          {activeTab === 'entrance' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl border border-purple-100 p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-violet-700 uppercase">
                    {currentStream} Stream {currentStream === 'Science' ? `(${scienceCombo})` : ''}
                  </span>
                  <h2 className="font-display text-2xl font-extrabold text-slate-900 mt-0.5">
                    Stream-Specific Entrance Examinations
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Showing only examinations applicable to {currentStream}
                    {currentStream === 'Science' ? ` (${scienceCombo})` : ''}.
                  </p>
                </div>

                {currentStream === 'Science' && (
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span className="text-slate-500">Subject Track:</span>
                    {(['PCMB', 'PCMC'] as PucScienceCombo[]).map((c) => (
                      <button
                        key={c}
                        onClick={() =>
                          updateStudentPreferences({
                            category: 'puc',
                            classLevel: student.classLevel,
                            board: student.board,
                            stream: 'Science',
                            scienceCombo: c,
                            language: student.language,
                          })
                        }
                        className={`px-3 py-1.5 rounded-xl border cursor-pointer ${
                          scienceCombo === c ? 'bg-violet-700 text-white border-violet-700' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        {c === 'PCMB' ? 'PCMB (Biology + Math)' : 'PCMC (Computer Science + Math)'}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {streamEntrances.map((ex) => (
                  <div key={ex.id} className="bg-white rounded-3xl border border-purple-100 p-6 shadow-sm space-y-3">
                    <span className="inline-block px-3 py-1 rounded-full bg-purple-100 text-violet-800 text-xs font-bold">
                      {ex.stream} {ex.comboTag ? `• ${ex.comboTag}` : ''}
                    </span>
                    <h3 className="font-display font-extrabold text-xl text-slate-900">{ex.name}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{ex.overview}</p>
                    <div className="p-3.5 rounded-2xl bg-sky-50/60 border border-sky-100 text-xs space-y-1">
                      <div>
                        <strong>Subjects Tested:</strong> {ex.subjectsTested}
                      </div>
                      <div>
                        <strong>Exam Pattern:</strong> {ex.pattern}
                      </div>
                    </div>
                    <button
                      onClick={() => setActiveTab('simulator')}
                      className="px-4 py-2 rounded-xl bg-violet-600 text-white font-bold text-xs cursor-pointer"
                    >
                      Launch {currentStream} Mock Simulator →
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STREAM & SUBJECT-SPECIFIC CBT / OMR MOCK SIMULATOR */}
          {activeTab === 'simulator' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-purple-100 p-4 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-bold text-slate-700">
                  {currentStream} {currentStream === 'Science' ? `(${scienceCombo})` : ''} Subject Filter:
                </span>
                <div className="flex flex-wrap gap-2">
                  {mockSubjectTabs.map((sub) => (
                    <button
                      key={sub}
                      onClick={() => setMockSubjectFilter(sub)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                        mockSubjectFilter === sub ? 'bg-violet-600 text-white' : 'bg-purple-50 text-slate-700'
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 bg-white rounded-3xl border border-purple-100 p-6 sm:p-8 space-y-6">
                  {activeMockQuestions[simIndex] && (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                        <div>
                          <span className="text-xs font-bold text-violet-700">
                            Question {simIndex + 1} of {activeMockQuestions.length} • {activeMockQuestions[simIndex].subject}
                          </span>
                          <h2 className="font-display font-bold text-lg text-slate-900 mt-1">
                            {activeMockQuestions[simIndex].question}
                          </h2>
                        </div>
                        <div className="px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-mono font-bold text-sm">
                          ⏱ {formatClock(simSeconds)}
                        </div>
                      </div>

                      <div className="space-y-3">
                        {activeMockQuestions[simIndex].options.map((opt, oIdx) => {
                          const selected = simAnswers[simIndex] === oIdx;
                          const correct = oIdx === activeMockQuestions[simIndex].correctIndex;
                          let cls = 'bg-slate-50 border-slate-200 hover:border-violet-400';
                          if (simSubmitted) {
                            if (correct) cls = 'bg-emerald-50 border-emerald-500 font-bold text-emerald-900';
                            else if (selected) cls = 'bg-rose-50 border-rose-400 text-rose-900';
                          } else if (selected) {
                            cls = 'bg-purple-50 border-violet-600 font-bold text-violet-900';
                          }
                          return (
                            <button
                              key={oIdx}
                              disabled={simSubmitted}
                              onClick={() => setSimAnswers((p) => ({ ...p, [simIndex]: oIdx }))}
                              className={`w-full p-4 rounded-2xl border-2 text-left text-sm transition cursor-pointer ${cls}`}
                            >
                              {String.fromCharCode(65 + oIdx)}. {opt}
                            </button>
                          );
                        })}
                      </div>

                      {simSubmitted && (
                        <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-sky-950">
                          <strong>Solution:</strong> {activeMockQuestions[simIndex].explanation}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                        <div className="flex gap-2">
                          <button
                            disabled={simIndex === 0}
                            onClick={() => setSimIndex((i) => i - 1)}
                            className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold disabled:opacity-40 cursor-pointer"
                          >
                            Previous
                          </button>
                          <button
                            onClick={() => setSimMarked((p) => ({ ...p, [simIndex]: !p[simIndex] }))}
                            className="px-4 py-2 rounded-xl bg-amber-100 text-amber-900 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Flag className="w-3.5 h-3.5" /> {simMarked[simIndex] ? 'Unmark Review' : 'Mark for Review'}
                          </button>
                        </div>

                        {simIndex < activeMockQuestions.length - 1 ? (
                          <button
                            onClick={() => setSimIndex((i) => i + 1)}
                            className="px-5 py-2 rounded-xl bg-violet-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Save &amp; Next →
                          </button>
                        ) : !simSubmitted ? (
                          <button
                            onClick={() => {
                              setSimSubmitted(true);
                              const solvedItems = activeMockQuestions
                                .filter((q, i) => simAnswers[i] === q.correctIndex)
                                .map((q) => ({ rewardId: `puc-mock-q-${q.id}`, attemptNumber: 1 }));
                              if (solvedItems.length > 0) {
                                awardBatchQuestionRewards(
                                  solvedItems,
                                  `${currentStream} Mock Submitted (${solvedItems.length}/${activeMockQuestions.length})`
                                );
                              }
                            }}
                            className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Submit Mock Exam
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setSimAnswers({});
                              setSimMarked({});
                              setSimSubmitted(false);
                              setSimIndex(0);
                              setSimSeconds(15 * 60);
                            }}
                            className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Restart Simulator
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>

                {/* Question Palette */}
                <div className="lg:col-span-4 bg-white rounded-3xl border border-purple-100 p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-base">OMR / CBT Palette</h3>
                    <label className="text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={simNegative}
                        onChange={(e) => setSimNegative(e.target.checked)}
                      />
                      +4 / -1 Marking
                    </label>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {activeMockQuestions.map((_, idx) => {
                      const answered = simAnswers[idx] !== undefined;
                      const marked = simMarked[idx];
                      return (
                        <button
                          key={idx}
                          onClick={() => setSimIndex(idx)}
                          className={`h-10 rounded-xl font-bold text-xs border cursor-pointer ${
                            simIndex === idx ? 'ring-2 ring-violet-600 ' : ''
                          }${
                            marked
                              ? 'bg-amber-300 text-slate-950 border-amber-400'
                              : answered
                              ? 'bg-emerald-500 text-white border-emerald-600'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>

                  {simSubmitted && (
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
                      <div className="text-xs font-bold text-emerald-800">Final Mock Score</div>
                      <div className="font-display text-3xl font-extrabold text-emerald-900">
                        {simScore} / {activeMockQuestions.length * 4}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PRACTICAL LABS & CASE STUDIES */}
          {activeTab === 'labs' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl border border-purple-100 p-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-extrabold text-xl text-slate-900">
                    {currentStream} Practical Labs &amp; Case Studies
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Step-by-step equipment, procedure, observations, conclusions, and verified interactive lab/video links.
                  </p>
                </div>
                <select
                  value={labSubjectFilter}
                  onChange={(e) => setLabSubjectFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                >
                  <option value="All">All {currentStream} Subjects</option>
                  {streamSubjects.map((s) => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-5">
                {streamLabs.map((lab) => (
                  <div key={lab.id} className="bg-white rounded-3xl border border-purple-100 p-6 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-violet-800 text-[11px] font-bold">
                          {lab.subject} • {lab.type}
                        </span>
                        <h3 className="font-display font-extrabold text-lg text-slate-900 mt-1">{lab.title}</h3>
                      </div>
                      <a
                        href={lab.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs inline-flex items-center gap-1.5"
                      >
                        {lab.videoTitle} ({lab.externalSource}) <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4 text-xs">
                      <div className="p-4 rounded-2xl bg-sky-50/50 border border-sky-100 space-y-1.5">
                        <strong className="text-slate-900 block">Equipment / Materials Required:</strong>
                        <ul className="list-disc pl-4 text-slate-700 space-y-0.5">
                          {lab.equipment.map((eq) => (
                            <li key={eq}>{eq}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="p-4 rounded-2xl bg-purple-50/50 border border-purple-100 space-y-1.5">
                        <strong className="text-slate-900 block">Step-by-Step Procedure:</strong>
                        <ol className="list-decimal pl-4 text-slate-700 space-y-0.5">
                          {lab.procedure.map((step) => (
                            <li key={step}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4 text-xs">
                      <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950">
                        <strong>Observations:</strong> {lab.observations}
                      </div>
                      <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>
                          <strong>Conclusion:</strong> {lab.conclusion}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PREVIOUS YEAR QUESTION PAPERS (SEPARATE FROM MOCKS, ZERO QUIZZES) */}
          {activeTab === 'pyqs' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl border border-purple-100 p-6 space-y-4">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-slate-900">
                    {currentStream} Previous Year Question Papers (PYQs)
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Authentic board papers and official model blueprints separated strictly by stream ({currentStream}). Quizzes are excluded from this archive.
                  </p>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <select
                    value={pyqSubject}
                    onChange={(e) => setPyqSubject(e.target.value)}
                    className="px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value="All">All {currentStream} Subjects</option>
                    {streamSubjects.map((s) => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                  <select
                    value={pyqYear}
                    onChange={(e) => setPyqYear(e.target.value)}
                    className="px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value="All">All Years</option>
                    <option value="2025">2025</option>
                    <option value="2024">2024</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                {streamPyqs.map((p) => (
                  <div key={p.id} className="bg-white rounded-2xl border border-purple-100 p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          p.paperType === 'Authentic Previous Year Paper'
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
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> View / Download Paper
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PUC MY PROGRESS (WEEKLY LINE GRAPH + VIEW SUBJECT PROGRESS BUTTON) */}
          {activeTab === 'progress' && (
            <WeeklyProgressChart
              weeklyProgress={weeklyProgress}
              totalStudySeconds={totalStudySeconds}
              completedChaptersCount={completedChapterIds.length}
              accent="violet"
            />
          )}
        </main>
      </div>

      {/* Animated Floating Die-Cut PUC Cartoon Cutouts */}
      <FloatingCompanionSystem
        companions={PUC_PROFESSIONAL_COMPANIONS}
        showWelcomeOnMount={true}
        variant="cutout"
      />

      {/* Floating Voice + Attachment AI Assistant */}
      <FloatingAiAssistant
        studentLevelLabel={`${student.classLevel} • ${currentStream}`}
        subjects={streamSubjects}
        onOpenChapter={(subj, chapId) => {
          const ch = subj.chapters.find((c) => c.id === chapId) || subj.chapters[0];
          setSelectedSubject(subj);
          setSelectedChapter(ch);
          setActiveTab('subjects');
        }}
      />

      {viewingPyq && <PyqViewerModal paper={viewingPyq} onClose={() => setViewingPyq(null)} />}
    </div>
  );
};
