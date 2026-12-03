import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  FolderKanban,
  FileText,
  Bot,
  PenTool,
  HelpCircle,
  ClipboardCheck,
  CalendarDays,
  TrendingUp,
  Bookmark,
  Settings,
  GraduationCap,
  LogOut,
  Search,
  Clock,
  CheckCircle2,
  Flame,
  Send,
  Play,
  Pause,
  RotateCcw,
  Plus,
  Menu,
  X,
  Atom,
  Award,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LEARNING_RESOURCES, SCHOOL_SUBJECTS } from '../../data/curriculumData';
import { ChapterItem, ClassLevel, SubjectItem } from '../../types';
import { ChapterLearningView } from '../../components/ChapterLearningView';

type SchoolTab =
  | 'overview'
  | 'subjects'
  | 'resources'
  | 'notes'
  | 'ai'
  | 'practice'
  | 'quizzes'
  | 'mocks'
  | 'planner'
  | 'progress'
  | 'bookmarks'
  | 'settings';

const SIDEBAR_ITEMS: { id: SchoolTab; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'subjects', label: 'My Subjects', icon: BookOpen },
  { id: 'resources', label: 'Learning Resources', icon: FolderKanban },
  { id: 'notes', label: 'Chapter-wise Notes', icon: FileText },
  { id: 'ai', label: 'AI Learning Assistant', icon: Bot },
  { id: 'practice', label: 'Practice Questions', icon: PenTool },
  { id: 'quizzes', label: 'Quizzes', icon: HelpCircle },
  { id: 'mocks', label: 'Mock Tests', icon: ClipboardCheck },
  { id: 'planner', label: 'Study Planner', icon: CalendarDays },
  { id: 'progress', label: 'My Progress', icon: TrendingUp },
  { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const SCHOOL_CLASSES: ClassLevel[] = ['Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'];

export const SchoolDashboard: React.FC = () => {
  const {
    student,
    completedChapterIds,
    toggleCompleteChapter,
    bookmarkedResourceIds,
    toggleBookmarkResource,
    studyTasks,
    addStudyTask,
    toggleStudyTask,
    updateStudentPreferences,
    logout,
  } = useApp();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<SchoolTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Subject & Chapter Drilldown
  const [selectedSubject, setSelectedSubject] = useState<SubjectItem | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<ChapterItem | null>(null);
  const [scienceFilter, setScienceFilter] = useState<'All' | 'Physics' | 'Chemistry' | 'Biology'>('All');

  // Resource Filters
  const [resSearch, setResSearch] = useState('');
  const [resSubject, setResSubject] = useState('All');
  const [resChapter, setResChapter] = useState('All');
  const [resTopic, setResTopic] = useState('All');
  const [resType, setResType] = useState('All');

  // AI Assistant state
  const [aiInput, setAiInput] = useState('');
  const [aiMessages, setAiMessages] = useState<{ sender: 'user' | 'ai'; text: string }[]>([
    {
      sender: 'ai',
      text: `Hello ${student.name}! I am your ${student.classLevel} (${student.board}) AI Learning Assistant. Ask me about Science (Physics, Chemistry, Biology), Mathematics formulas, Social Science, or Grammar!`,
    },
  ]);

  // Study Planner input
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState('Mathematics');

  // Standard 6-10 Option: Focus Pomodoro Timer (25 min)
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Mock Test Runner state
  const [mockAnswers, setMockAnswers] = useState<Record<number, number>>({});
  const [mockSubmitted, setMockSubmitted] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setTimerSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  const schoolResources = useMemo(() => LEARNING_RESOURCES.filter((r) => r.level === 'school'), []);

  const filteredResources = useMemo(() => {
    return schoolResources.filter((r) => {
      if (resSubject !== 'All' && r.subject !== resSubject) return false;
      if (resChapter !== 'All' && r.chapter !== resChapter) return false;
      if (resTopic !== 'All' && r.topic !== resTopic) return false;
      if (resType !== 'All' && r.type !== resType) return false;
      if (resSearch && !`${r.title} ${r.summary} ${r.subject}`.toLowerCase().includes(resSearch.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [schoolResources, resSubject, resChapter, resTopic, resType, resSearch]);

  const totalChapters = SCHOOL_SUBJECTS.reduce((acc, s) => acc + s.chapters.length, 0);
  const completedCount = SCHOOL_SUBJECTS.reduce(
    (acc, s) => acc + s.chapters.filter((c) => completedChapterIds.includes(c.id)).length,
    0
  );
  const overallProgress = Math.round((completedCount / Math.max(1, totalChapters)) * 100);

  const sendAiPrompt = (customPrompt?: string) => {
    const query = (customPrompt ?? aiInput).trim();
    if (!query) return;
    setAiMessages((prev) => [...prev, { sender: 'user', text: query }]);
    setAiInput('');

    // Context-aware mock AI response
    setTimeout(() => {
      let reply = `Here is a structured ${student.classLevel} (${student.board}) breakdown for "${query}":\n1. Core Principle: Start with the textbook definition and units.\n2. Key Formula / Rule: Break the problem into Given, To Find, and Solution steps.\n3. Exam Tip: Practice 3 board-style numericals from Chapter-wise Notes to lock in full marks!`;
      if (query.toLowerCase().includes('force') || query.toLowerCase().includes('pressure')) {
        reply = 'Physics Concept — Force & Pressure: Pressure (P) = Force (F) / Area (A). Reducing contact area increases pressure (e.g., sharp knife edges), while wide school-bag straps increase area to reduce pressure on shoulders!';
      } else if (query.toLowerCase().includes('linear') || query.toLowerCase().includes('equation')) {
        reply = 'Mathematics Tip — Linear Equations: Keep variables on LHS and constants on RHS using transposition. Example: 3x - 5 = 16 → 3x = 21 → x = 7. Always verify by substituting x back!';
      }
      setAiMessages((prev) => [...prev, { sender: 'ai', text: reply }]);
    }, 350);
  };

  const openChapterFromAnywhere = (subj: SubjectItem, chap: ChapterItem) => {
    setSelectedSubject(subj);
    setSelectedChapter(chap);
    setActiveTab('subjects');
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-68 bg-slate-900 text-slate-200 flex flex-col transition-transform lg:translate-x-0 lg:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
          <Link to="/" className="flex items-center gap-2.5 text-white">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-extrabold text-base block leading-none">ANVIKSHA</span>
              <span className="text-[10px] text-indigo-300 font-semibold">{student.classLevel} • {student.board}</span>
            </div>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setSelectedChapter(null);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <button
            onClick={() => navigate('/onboarding')}
            className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-indigo-300 transition cursor-pointer"
          >
            Switch Class / Board
          </button>
          <button
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="w-full py-2 px-3 rounded-xl text-xs font-semibold text-rose-400 hover:bg-slate-800 flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display font-bold text-base sm:text-lg text-slate-900">
                {SIDEBAR_ITEMS.find((s) => s.id === activeTab)?.label}
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                {student.classLevel} • {student.board} • Language: {student.language}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Standard Class 6-10 Focus Timer Pill */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700">
              <Clock className="w-3.5 h-3.5 text-indigo-600" />
              <span>Focus: {formatTimer(timerSeconds)}</span>
              <button
                onClick={() => setTimerRunning((r) => !r)}
                className="p-1 rounded bg-white shadow-sm hover:bg-indigo-50 cursor-pointer"
                title={timerRunning ? 'Pause' : 'Start'}
              >
                {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              </button>
              <button
                onClick={() => {
                  setTimerRunning(false);
                  setTimerSeconds(25 * 60);
                }}
                className="p-1 rounded bg-white shadow-sm hover:bg-slate-200 cursor-pointer"
                title="Reset"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
              <Flame className="w-4 h-4 text-amber-500" />
              {student.streakDays}d Streak
            </div>

            <div className="w-9 h-9 rounded-full bg-indigo-700 text-white font-bold text-xs flex items-center justify-center">
              {student.name.slice(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <>
              <div className="rounded-3xl bg-gradient-to-r from-indigo-700 via-blue-700 to-slate-900 text-white p-6 sm:p-8 shadow-lg grid md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-8 space-y-2">
                  <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
                    {student.classLevel} • {student.board}
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
                    Welcome back, {student.name}!
                  </h2>
                  <p className="text-sm text-indigo-100 max-w-xl">
                    Stay consistent with your daily targets, chapter-wise NCERT/State resources, and board practice papers.
                  </p>
                </div>
                <div className="md:col-span-4 bg-white/10 rounded-2xl p-4 border border-white/15">
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>Overall Syllabus Progress</span>
                    <span>{overallProgress}%</span>
                  </div>
                  <div className="h-2.5 bg-slate-900/40 rounded-full overflow-hidden mb-3">
                    <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${overallProgress}%` }} />
                  </div>
                  <div className="text-xs text-indigo-100">
                    {completedCount} of {totalChapters} chapters completed
                  </div>
                </div>
              </div>

              {/* KPI Grid */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Completed Lessons', value: `${completedCount}/${totalChapters}`, sub: 'Across 6 subjects', color: 'text-emerald-600' },
                  { label: 'XP Points', value: `${student.xp} XP`, sub: 'Top 15% in class', color: 'text-indigo-600' },
                  { label: 'Pending Tasks', value: `${studyTasks.filter((t) => !t.completed).length}`, sub: 'In Study Planner', color: 'text-amber-600' },
                  { label: 'Bookmarked Items', value: `${bookmarkedResourceIds.length}`, sub: 'Saved for revision', color: 'text-violet-600' },
                ].map((kpi) => (
                  <div key={kpi.label} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                    <div className="text-xs font-semibold text-slate-500">{kpi.label}</div>
                    <div className={`font-display text-2xl font-extrabold mt-1 ${kpi.color}`}>{kpi.value}</div>
                    <div className="text-[11px] text-slate-400 mt-1">{kpi.sub}</div>
                  </div>
                ))}
              </div>

              {/* Subjects Preview + Upcoming & Recent */}
              <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-lg text-slate-900">Your Subjects ({student.classLevel})</h3>
                    <button onClick={() => setActiveTab('subjects')} className="text-xs font-bold text-indigo-700 hover:underline cursor-pointer">
                      View All Subjects →
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {SCHOOL_SUBJECTS.slice(0, 4).map((subj) => {
                      const done = subj.chapters.filter((c) => completedChapterIds.includes(c.id)).length;
                      return (
                        <button
                          key={subj.id}
                          onClick={() => {
                            setSelectedSubject(subj);
                            setSelectedChapter(null);
                            setActiveTab('subjects');
                          }}
                          className="p-4 rounded-2xl border border-slate-200 hover:border-indigo-300 text-left transition cursor-pointer group"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className={`px-2.5 py-1 rounded-lg bg-gradient-to-r ${subj.color} text-white text-xs font-bold`}>
                              {subj.name}
                            </span>
                            <span className="text-xs font-semibold text-slate-500">
                              {done}/{subj.chapters.length} Ch
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 line-clamp-2">{subj.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Upcoming & Recent Activity */}
                <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <h3 className="font-display font-bold text-lg text-slate-900">Upcoming &amp; Recent</h3>
                  <div className="space-y-3 text-xs">
                    {studyTasks.slice(0, 3).map((t) => (
                      <div key={t.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={t.completed}
                          onChange={() => toggleStudyTask(t.id)}
                          className="mt-0.5 rounded text-indigo-600"
                        />
                        <div>
                          <div className={`font-semibold ${t.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                            {t.title}
                          </div>
                          <div className="text-[11px] text-slate-500">{t.subject} • {t.due}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {/* Standard 6-10 Option: Board Blueprint Quick Badge */}
                  <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-900">
                    <div className="font-bold flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-indigo-600" /> {student.board} Exam Blueprint Ready
                    </div>
                    <p className="text-[11px] text-indigo-700 mt-1">
                      Check Mock Tests for unit-wise weightage &amp; model question papers.
                    </p>
                  </div>
                </div>
              </div>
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
                  onAskAi={(prompt) => {
                    setActiveTab('ai');
                    sendAiPrompt(prompt);
                  }}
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

                  {/* Physics / Chemistry / Biology Filter for Science */}
                  {selectedSubject.name === 'Science' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-slate-600 flex items-center gap-1 mr-2">
                        <Atom className="w-4 h-4 text-emerald-600" /> Science Branch:
                      </span>
                      {(['All', 'Physics', 'Chemistry', 'Biology'] as const).map((branch) => (
                        <button
                          key={branch}
                          onClick={() => setScienceFilter(branch)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                            scienceFilter === branch
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white border border-slate-200 text-slate-700'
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
                                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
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
                              className="px-5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs shrink-0 cursor-pointer"
                            >
                              Open Chapter →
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
                      <div
                        key={subj.id}
                        className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between"
                      >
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
                            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-indigo-700 text-white font-bold text-xs transition cursor-pointer"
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

          {/* LEARNING RESOURCES BROWSER */}
          {activeTab === 'resources' && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    value={resSearch}
                    onChange={(e) => setResSearch(e.target.value)}
                    placeholder="Search notes, PDFs, videos, flashcards..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div className="grid sm:grid-cols-4 gap-3">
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
                    value={resChapter}
                    onChange={(e) => setResChapter(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value="All">All Chapters</option>
                    {Array.from(new Set(schoolResources.map((r) => r.chapter))).map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    value={resTopic}
                    onChange={(e) => setResTopic(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value="All">All Topics</option>
                    {Array.from(new Set(schoolResources.map((r) => r.topic))).map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  <select
                    value={resType}
                    onChange={(e) => setResType(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white"
                  >
                    <option value="All">All Resource Types</option>
                    {['Notes', 'PDFs', 'Videos', 'Text Lessons', 'Practice Questions', 'Quizzes', 'Flashcards'].map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredResources.map((res) => {
                  const saved = bookmarkedResourceIds.includes(res.id);
                  return (
                    <div key={res.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold">
                            {res.type}
                          </span>
                          <button
                            onClick={() => toggleBookmarkResource(res.id)}
                            className={`p-1.5 rounded-lg cursor-pointer ${
                              saved ? 'text-amber-500 bg-amber-50' : 'text-slate-400 hover:bg-slate-100'
                            }`}
                            title="Bookmark"
                          >
                            <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm mb-1">{res.title}</h4>
                        <p className="text-xs text-slate-500 mb-2">{res.subject} • {res.topic}</p>
                        <p className="text-xs text-slate-600">{res.summary}</p>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                        <span className="text-slate-400 font-medium">{res.durationOrSize}</span>
                        <button
                          onClick={() => {
                            const subj = SCHOOL_SUBJECTS.find((s) => s.name === res.subject) || SCHOOL_SUBJECTS[0];
                            openChapterFromAnywhere(subj, subj.chapters[0]);
                          }}
                          className="font-bold text-indigo-700 hover:underline cursor-pointer"
                        >
                          Open Resource →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* CHAPTER-WISE NOTES */}
          {activeTab === 'notes' && (
            <div className="grid sm:grid-cols-2 gap-5">
              {SCHOOL_SUBJECTS.flatMap((s) =>
                s.chapters.map((c) => (
                  <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-700">{s.name} • Ch {c.number}</span>
                      <span className="text-[11px] text-slate-400">{c.duration}</span>
                    </div>
                    <h3 className="font-display font-bold text-base text-slate-900">{c.title}</h3>
                    <p className="text-xs text-slate-600">{c.summary}</p>
                    <button
                      onClick={() => openChapterFromAnywhere(s, c)}
                      className="text-xs font-bold text-indigo-700 hover:underline cursor-pointer"
                    >
                      Read Full Notes &amp; Formulas →
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* AI LEARNING ASSISTANT */}
          {activeTab === 'ai' && (
            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden flex flex-col h-[540px]">
              <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Bot className="w-5 h-5 text-amber-400" />
                  <div>
                    <div className="font-bold text-sm">ANVIKSHA AI Doubt Solver</div>
                    <div className="text-[11px] text-slate-400">{student.classLevel} • {student.board}</div>
                  </div>
                </div>
                <div className="flex gap-2">
                  {['Explain Force & Pressure', 'Linear Equations tip'].map((q) => (
                    <button
                      key={q}
                      onClick={() => sendAiPrompt(q)}
                      className="hidden sm:inline-block px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50">
                {aiMessages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`max-w-xl p-3.5 rounded-2xl text-xs sm:text-sm whitespace-pre-line ${
                      m.sender === 'user'
                        ? 'ml-auto bg-indigo-700 text-white'
                        : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                  >
                    {m.text}
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendAiPrompt();
                }}
                className="p-4 border-t border-slate-200 flex gap-2 bg-white"
              >
                <input
                  type="text"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="Ask any Science, Math, Social, or Grammar doubt..."
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-700 text-white font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" /> Ask
                </button>
              </form>
            </div>
          )}

          {/* PRACTICE QUESTIONS / QUIZZES / MOCK TESTS */}
          {(activeTab === 'practice' || activeTab === 'quizzes' || activeTab === 'mocks') && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-slate-900">
                    {activeTab === 'mocks'
                      ? `${student.classLevel} (${student.board}) Mock Test`
                      : activeTab === 'quizzes'
                      ? 'Subject Quick Quizzes'
                      : 'Chapter Practice Questions'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Instant answer verification with step-by-step explanations.
                  </p>
                </div>
                {mockSubmitted && (
                  <span className="px-4 py-2 rounded-xl bg-emerald-100 text-emerald-800 font-bold text-sm">
                    Score:{' '}
                    {
                      SCHOOL_SUBJECTS.flatMap((s) => s.chapters.flatMap((c) => c.quiz)).filter(
                        (q, idx) => mockAnswers[idx] === q.correctIndex
                      ).length
                    }{' '}
                    / {SCHOOL_SUBJECTS.flatMap((s) => s.chapters.flatMap((c) => c.quiz)).length}
                  </span>
                )}
              </div>

              <div className="space-y-4">
                {SCHOOL_SUBJECTS.flatMap((s) => s.chapters.flatMap((c) => c.quiz)).map((q, idx) => (
                  <div key={idx} className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="font-bold text-sm text-slate-900">
                      Q{idx + 1}. {q.question}
                    </div>
                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, oIdx) => {
                        const selected = mockAnswers[idx] === oIdx;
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
                            onClick={() => setMockAnswers((p) => ({ ...p, [idx]: oIdx }))}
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

              <div className="flex gap-3">
                {!mockSubmitted ? (
                  <button
                    onClick={() => setMockSubmitted(true)}
                    className="px-6 py-3 rounded-xl bg-indigo-700 text-white font-bold text-sm cursor-pointer"
                  >
                    Submit &amp; Evaluate
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setMockAnswers({});
                      setMockSubmitted(false);
                    }}
                    className="px-6 py-3 rounded-xl border border-slate-300 font-bold text-sm cursor-pointer"
                  >
                    Retake Test
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STUDY PLANNER */}
          {activeTab === 'planner' && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-6">
              <h2 className="font-display text-xl font-extrabold text-slate-900">Weekly Study Planner</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newTaskTitle.trim()) return;
                  addStudyTask(newTaskTitle, newTaskSubject, 'This Week');
                  setNewTaskTitle('');
                }}
                className="flex flex-wrap gap-3"
              >
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Add a study task (e.g., Solve Chapter 3 worksheet)"
                  className="flex-1 min-w-[220px] px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <select
                  value={newTaskSubject}
                  onChange={(e) => setNewTaskSubject(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {SCHOOL_SUBJECTS.map((s) => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-indigo-700 text-white font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Task
                </button>
              </form>

              <div className="space-y-2.5">
                {studyTasks.map((t) => (
                  <div key={t.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={t.completed}
                        onChange={() => toggleStudyTask(t.id)}
                        className="w-4 h-4 rounded text-indigo-600"
                      />
                      <div>
                        <div className={`font-semibold text-sm ${t.completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                          {t.title}
                        </div>
                        <div className="text-xs text-slate-500">{t.subject} • {t.due}</div>
                      </div>
                    </label>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${t.completed ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}`}>
                      {t.completed ? 'Completed' : 'Pending'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* MY PROGRESS */}
          {activeTab === 'progress' && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
              <h2 className="font-display text-xl font-extrabold text-slate-900">Subject-wise Progress</h2>
              <div className="space-y-4">
                {SCHOOL_SUBJECTS.map((s) => {
                  const done = s.chapters.filter((c) => completedChapterIds.includes(c.id)).length;
                  const pct = Math.round((done / s.chapters.length) * 100);
                  return (
                    <div key={s.id} className="space-y-1.5">
                      <div className="flex justify-between text-sm font-bold text-slate-800">
                        <span>{s.name}</span>
                        <span>{pct}% ({done}/{s.chapters.length} chapters)</span>
                      </div>
                      <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                        <div className={`h-full bg-gradient-to-r ${s.color} rounded-full`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* BOOKMARKS */}
          {activeTab === 'bookmarks' && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-display text-xl font-extrabold text-slate-900">Saved Bookmarks</h2>
              {bookmarkedResourceIds.length === 0 ? (
                <p className="text-sm text-slate-500">No bookmarks saved yet. Visit Learning Resources to bookmark materials.</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {LEARNING_RESOURCES.filter((r) => bookmarkedResourceIds.includes(r.id)).map((r) => (
                    <div key={r.id} className="p-4 rounded-2xl border border-slate-200 flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-bold text-indigo-700">{r.subject} • {r.type}</span>
                        <div className="font-bold text-sm text-slate-900 mt-0.5">{r.title}</div>
                        <div className="text-xs text-slate-500 mt-1">{r.summary}</div>
                      </div>
                      <button
                        onClick={() => toggleBookmarkResource(r.id)}
                        className="text-xs text-rose-600 font-semibold cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SETTINGS */}
          {activeTab === 'settings' && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 max-w-xl space-y-5">
              <h2 className="font-display text-xl font-extrabold text-slate-900">Class &amp; Curriculum Settings</h2>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2">Switch Class (Classes 6–10)</label>
                <div className="flex flex-wrap gap-2">
                  {SCHOOL_CLASSES.map((cls) => (
                    <button
                      key={cls}
                      onClick={() =>
                        updateStudentPreferences({
                          category: 'school',
                          classLevel: cls,
                          board: student.board,
                          language: student.language,
                        })
                      }
                      className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        student.classLevel === cls
                          ? 'bg-indigo-700 text-white border-indigo-700'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={() => navigate('/onboarding')}
                className="px-5 py-2.5 rounded-xl bg-indigo-50 text-indigo-700 font-bold text-xs cursor-pointer"
              >
                Re-run Full Onboarding (Switch to Nursery–5 or PUC)
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
