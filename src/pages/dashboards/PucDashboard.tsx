import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  Target,
  Timer,
  FlaskConical,
  FileSpreadsheet,
  Bot,
  FolderKanban,
  Settings,
  GraduationCap,
  LogOut,
  Menu,
  X,
  CheckCircle2,
  Flag,
  Send,
  Award,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LEARNING_RESOURCES, PUC_MOCK_EXAM_QUESTIONS, PUC_SUBJECTS } from '../../data/curriculumData';
import { ChapterItem, PucStream, SubjectItem } from '../../types';
import { ChapterLearningView } from '../../components/ChapterLearningView';

type PucTab =
  | 'hub'
  | 'subjects'
  | 'entrance'
  | 'simulator'
  | 'labs'
  | 'pyqs'
  | 'ai'
  | 'resources'
  | 'settings';

const PUC_NAV: { id: PucTab; label: string; icon: React.ElementType }[] = [
  { id: 'hub', label: 'Academic Hub', icon: LayoutDashboard },
  { id: 'subjects', label: 'Stream Subjects', icon: BookOpen },
  { id: 'entrance', label: 'Entrance Prep (KCET/NEET/CA)', icon: Target },
  { id: 'simulator', label: 'CBT / OMR Mock Simulator', icon: Timer },
  { id: 'labs', label: 'Practical Labs & Case Studies', icon: FlaskConical },
  { id: 'pyqs', label: 'Previous Year Papers (PYQs)', icon: FileSpreadsheet },
  { id: 'ai', label: 'AI Derivation & Essay Mentor', icon: Bot },
  { id: 'resources', label: 'PUC Resource Library', icon: FolderKanban },
  { id: 'settings', label: 'Stream & Class Settings', icon: Settings },
];

export const PucDashboard: React.FC = () => {
  const { student, completedChapterIds, toggleCompleteChapter, updateStudentPreferences, logout } = useApp();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<PucTab>('hub');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentStream: PucStream = student.stream || 'Science';
  const [selectedSubject, setSelectedSubject] = useState<SubjectItem | null>(null);
  const [selectedChapter, setSelectedChapter] = useState<ChapterItem | null>(null);

  // CBT Mock Simulator state
  const [simIndex, setSimIndex] = useState(0);
  const [simAnswers, setSimAnswers] = useState<Record<number, number>>({});
  const [simMarked, setSimMarked] = useState<Record<number, boolean>>({});
  const [simNegative, setSimNegative] = useState(true);
  const [simSubmitted, setSimSubmitted] = useState(false);
  const [simSeconds, setSimSeconds] = useState(15 * 60);

  // Entrance Track selector
  const [entranceGoal, setEntranceGoal] = useState<'KCET' | 'NEET' | 'JEE Main' | 'CA Foundation' | 'CLAT / CUET'>(
    currentStream === 'Commerce' ? 'CA Foundation' : currentStream === 'Arts / Humanities' ? 'CLAT / CUET' : 'KCET'
  );

  // AI Mentor
  const [aiInput, setAiInput] = useState('');
  const [aiMessages, setAiMessages] = useState<{ sender: 'user' | 'ai'; text: string }[]>([
    {
      sender: 'ai',
      text: `Welcome ${student.name}! I am your ${student.classLevel} (${currentStream}) AI Mentor. Ask for 5-mark board derivations, Organic mechanisms, Accountancy adjustments, or History essay outlines.`,
    },
  ]);

  useEffect(() => {
    if (activeTab !== 'simulator' || simSubmitted) return;
    const id = setInterval(() => setSimSeconds((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [activeTab, simSubmitted]);

  const streamSubjects = useMemo(
    () => PUC_SUBJECTS.filter((s) => s.stream === currentStream),
    [currentStream]
  );

  const pucResources = useMemo(() => LEARNING_RESOURCES.filter((r) => r.level === 'puc'), []);

  const simScore = useMemo(() => {
    let score = 0;
    PUC_MOCK_EXAM_QUESTIONS.forEach((q, idx) => {
      if (simAnswers[idx] === undefined) return;
      if (simAnswers[idx] === q.correctIndex) score += 4;
      else if (simNegative) score -= 1;
    });
    return score;
  }, [simAnswers, simNegative]);

  const sendAiPrompt = (custom?: string) => {
    const query = (custom ?? aiInput).trim();
    if (!query) return;
    setAiMessages((prev) => [...prev, { sender: 'user', text: query }]);
    setAiInput('');
    setTimeout(() => {
      let reply = `PUC ${currentStream} Mentor Analysis for "${query}":\n• Board Weightage: High-frequency 5-mark / 8-mark question.\n• Structure: State the law/principle clearly, write labeled equations or balance-sheet format, and highlight the final boxed result.`;
      if (query.toLowerCase().includes('gauss')) {
        reply = 'Gauss’s Law Derivation Steps:\n1. Consider a spherical Gaussian surface of radius r around charge +q.\n2. Electric field E is radially outward and parallel to dA (θ = 0°).\n3. Φ = ∮ E·dA = E (4πr²) = q/ε₀ → E = q / (4πε₀r²).';
      }
      setAiMessages((prev) => [...prev, { sender: 'ai', text: reply }]);
    }, 300);
  };

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-slate-950 text-slate-200 flex flex-col transition-transform lg:translate-x-0 lg:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
          <Link to="/" className="flex items-center gap-2.5 text-white">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-amber-500 flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-extrabold text-base block leading-none">ANVIKSHA PUC</span>
              <span className="text-[10px] text-amber-300 font-semibold">
                {student.classLevel} • {currentStream}
              </span>
            </div>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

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
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-violet-700 text-white shadow'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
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
            className="w-full py-2 px-3 rounded-xl bg-slate-900 border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-violet-300 cursor-pointer"
          >
            Switch Stream / Class
          </button>
          <button
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="w-full py-2 px-3 rounded-xl text-xs font-semibold text-rose-400 hover:bg-slate-900 flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg border border-slate-200">
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-display font-bold text-base sm:text-lg text-slate-900">
                {PUC_NAV.find((n) => n.id === activeTab)?.label}
              </h1>
              <p className="text-[11px] text-slate-500">
                {student.classLevel} • {currentStream} Stream • {student.board}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-violet-100 text-violet-800 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" /> Target: 95%+ Board &amp; {entranceGoal}
            </div>
            <div className="w-9 h-9 rounded-full bg-violet-700 text-white font-bold text-xs flex items-center justify-center">
              {student.name.slice(0, 2).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* HUB */}
          {activeTab === 'hub' && (
            <>
              <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-violet-950 to-indigo-950 text-white p-6 sm:p-8 shadow-xl grid lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-8 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold">
                      {student.classLevel} • {currentStream}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-white/10 text-xs font-semibold">
                      {student.board}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
                    Welcome, {student.name} — Higher Secondary Scholar Hub
                  </h2>
                  <p className="text-sm text-slate-300 max-w-2xl">
                    Switch between Board Exam derivations, Entrance Mock Simulators, Practical Viva Prep, and 10-Year PYQs tailored to your {currentStream} stream.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {(['Science', 'Commerce', 'Arts / Humanities'] as PucStream[]).map((st) => (
                      <button
                        key={st}
                        onClick={() => {
                          updateStudentPreferences({
                            category: 'puc',
                            classLevel: student.classLevel,
                            board: student.board,
                            stream: st,
                            language: student.language,
                          });
                          setSelectedSubject(null);
                          setSelectedChapter(null);
                        }}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                          currentStream === st
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-white/10 text-white hover:bg-white/20'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-4 bg-white/10 border border-white/15 rounded-2xl p-5 space-y-3">
                  <div className="text-xs font-bold text-amber-300 uppercase">Exam Readiness Index</div>
                  <div className="font-display text-3xl font-extrabold">84% Ready</div>
                  <div className="text-xs text-slate-300">
                    Next Milestone: Complete {streamSubjects[0]?.name} Mock Paper &amp; Viva Sheet.
                  </div>
                  <button
                    onClick={() => setActiveTab('simulator')}
                    className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-extrabold text-xs cursor-pointer hover:bg-amber-300"
                  >
                    Launch Mock Simulator →
                  </button>
                </div>
              </div>

              {/* Stream Subjects Grid */}
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {streamSubjects.map((subj) => {
                  const done = subj.chapters.filter((c) => completedChapterIds.includes(c.id)).length;
                  return (
                    <div key={subj.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between">
                      <div className={`p-5 bg-gradient-to-r ${subj.color} text-white`}>
                        <div className="text-[11px] font-bold uppercase opacity-80">{subj.stream}</div>
                        <h3 className="font-display font-extrabold text-xl mt-0.5">{subj.name}</h3>
                      </div>
                      <div className="p-5 space-y-4">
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
                          className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-violet-700 text-white font-bold text-xs cursor-pointer transition"
                        >
                          Open Notes &amp; Derivations
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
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
                  onAskAi={(p) => {
                    setActiveTab('ai');
                    sendAiPrompt(p);
                  }}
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
                      <div key={chap.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-4">
                        <div>
                          <div className="text-xs font-bold text-violet-700">Chapter {chap.number} • {chap.duration}</div>
                          <div className="font-display font-bold text-lg text-slate-900">{chap.title}</div>
                          <div className="text-xs text-slate-500 mt-1">{chap.topics.join(' • ')}</div>
                        </div>
                        <button
                          onClick={() => setSelectedChapter(chap)}
                          className="px-5 py-2.5 rounded-xl bg-violet-700 text-white font-bold text-xs cursor-pointer shrink-0"
                        >
                          Study Chapter →
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {streamSubjects.map((subj) => (
                    <div key={subj.id} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                      <span className={`inline-block px-3 py-1 rounded-lg bg-gradient-to-r ${subj.color} text-white text-xs font-bold`}>
                        {subj.stream}
                      </span>
                      <h3 className="font-display font-extrabold text-xl text-slate-900">{subj.name}</h3>
                      <p className="text-xs text-slate-600">{subj.description}</p>
                      <button
                        onClick={() => setSelectedSubject(subj)}
                        className="w-full py-2.5 rounded-xl bg-violet-700 text-white font-bold text-xs cursor-pointer"
                      >
                        View Chapters ({subj.chapters.length})
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* ENTRANCE PREP */}
          {activeTab === 'entrance' && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-slate-900">
                    Entrance &amp; Competitive Exam Track
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Select your target entrance exam for curated high-weightage modules.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['KCET', 'NEET', 'JEE Main', 'CA Foundation', 'CLAT / CUET'] as const).map((goal) => (
                    <button
                      key={goal}
                      onClick={() => setEntranceGoal(goal)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                        entranceGoal === goal ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {goal}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-5">
                {[
                  { title: `${entranceGoal} High-Yield Topics`, desc: 'Top 20% chapters contributing 65% of exam marks.', badge: 'Must Revise' },
                  { title: 'Speed & Accuracy Sprint', desc: '45-second per MCQ timed drills with shortcut formulas.', badge: 'Timed Drill' },
                  { title: 'Previous Rank Cutoffs & Planner', desc: 'Target score benchmarks and weekly mock schedule.', badge: 'Strategy' },
                ].map((card) => (
                  <div key={card.title} className="p-5 rounded-2xl bg-violet-50/60 border border-violet-200 space-y-3">
                    <span className="px-2.5 py-0.5 rounded-full bg-violet-200 text-violet-900 text-[11px] font-bold">
                      {card.badge}
                    </span>
                    <h3 className="font-display font-bold text-base text-slate-900">{card.title}</h3>
                    <p className="text-xs text-slate-600">{card.desc}</p>
                    <button
                      onClick={() => setActiveTab('simulator')}
                      className="text-xs font-bold text-violet-700 hover:underline cursor-pointer"
                    >
                      Practice in Simulator →
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CBT / OMR MOCK TEST SIMULATOR */}
          {activeTab === 'simulator' && (
            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <span className="text-xs font-bold text-violet-700">
                      Question {simIndex + 1} of {PUC_MOCK_EXAM_QUESTIONS.length} • {PUC_MOCK_EXAM_QUESTIONS[simIndex].subject}
                    </span>
                    <h2 className="font-display font-bold text-lg text-slate-900 mt-1">
                      {PUC_MOCK_EXAM_QUESTIONS[simIndex].question}
                    </h2>
                  </div>
                  <div className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-amber-300 font-mono font-bold text-sm">
                    ⏱ {formatClock(simSeconds)}
                  </div>
                </div>

                <div className="space-y-3">
                  {PUC_MOCK_EXAM_QUESTIONS[simIndex].options.map((opt, oIdx) => {
                    const selected = simAnswers[simIndex] === oIdx;
                    const correct = oIdx === PUC_MOCK_EXAM_QUESTIONS[simIndex].correctIndex;
                    let cls = 'bg-slate-50 border-slate-200 hover:border-violet-400';
                    if (simSubmitted) {
                      if (correct) cls = 'bg-emerald-50 border-emerald-500 font-bold text-emerald-900';
                      else if (selected) cls = 'bg-rose-50 border-rose-400 text-rose-900';
                    } else if (selected) {
                      cls = 'bg-violet-50 border-violet-700 font-bold text-violet-900';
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
                  <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-950">
                    <strong>Solution:</strong> {PUC_MOCK_EXAM_QUESTIONS[simIndex].explanation}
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

                  {simIndex < PUC_MOCK_EXAM_QUESTIONS.length - 1 ? (
                    <button
                      onClick={() => setSimIndex((i) => i + 1)}
                      className="px-5 py-2 rounded-xl bg-violet-700 text-white text-xs font-bold cursor-pointer"
                    >
                      Save &amp; Next →
                    </button>
                  ) : !simSubmitted ? (
                    <button
                      onClick={() => setSimSubmitted(true)}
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
                      className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                    >
                      Restart Simulator
                    </button>
                  )}
                </div>
              </div>

              {/* Question Palette */}
              <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base">Question Palette</h3>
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
                  {PUC_MOCK_EXAM_QUESTIONS.map((_, idx) => {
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
                            ? 'bg-amber-400 text-slate-950 border-amber-500'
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
                      {simScore} / {PUC_MOCK_EXAM_QUESTIONS.length * 4}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PRACTICAL LABS & CASE STUDIES */}
          {activeTab === 'labs' && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[
                { title: 'Physics: Meter Bridge & Resistivity Lab', stream: 'Science', detail: 'Circuit diagram, observation table & 10 Viva questions.' },
                { title: 'Chemistry: KMnO₄ Redox Titration', stream: 'Science', detail: 'End-point colour change, molarity calculation & salt analysis.' },
                { title: 'Accountancy: Cash Flow Statement Case Study', stream: 'Commerce', detail: 'Operating, Investing & Financing activity ledger adjustments.' },
                { title: 'Business Studies: Marketing Mix Project', stream: 'Commerce', detail: '4Ps practical viva & real-world brand evaluation rubric.' },
                { title: 'History: Archaeological Epigraphy Project', stream: 'Arts / Humanities', detail: 'Hampi inscriptions, source criticism & viva prep.' },
                { title: 'Political Science: Election Commission Survey', stream: 'Arts / Humanities', detail: 'Electoral reforms case report & 6-mark viva guide.' },
              ].map((lab) => (
                <div key={lab.title} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <span className="px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-800 text-[11px] font-bold">
                    {lab.stream} Practical
                  </span>
                  <h3 className="font-display font-bold text-base text-slate-900">{lab.title}</h3>
                  <p className="text-xs text-slate-600">{lab.detail}</p>
                  <div className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Lab Manual &amp; Viva Ready
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* PYQs */}
          {activeTab === 'pyqs' && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                10-Year Previous Board &amp; Entrance Question Papers
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {[
                  { year: '2025 March Annual Exam', sub: `${currentStream} Complete Blueprint + Marking Scheme` },
                  { year: '2024 Model Question Paper', sub: 'KSEAB / NCERT Official Pattern Solved' },
                  { year: '2023 Supplementary & Topper Scripts', sub: 'Annotated 98/100 answer presentation guide' },
                  { year: '2022–2016 Question Archive', sub: 'Chapter-wise sorted 1, 2, 3 & 5-mark questions' },
                ].map((p) => (
                  <div key={p.year} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-sm text-slate-900">{p.year}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{p.sub}</div>
                    </div>
                    <button
                      onClick={() => setActiveTab('simulator')}
                      className="px-3.5 py-2 rounded-xl bg-violet-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                    >
                      Practice
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI MENTOR */}
          {activeTab === 'ai' && (
            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden flex flex-col h-[520px]">
              <div className="p-4 bg-slate-950 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bot className="w-5 h-5 text-amber-400" />
                  <span className="font-bold text-sm">PUC AI Derivation &amp; Concept Mentor</span>
                </div>
                <button
                  onClick={() => sendAiPrompt('Derive Electric Field using Gauss Law')}
                  className="text-[11px] px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                >
                  Sample: Gauss’s Law Derivation
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50">
                {aiMessages.map((m, idx) => (
                  <div
                    key={idx}
                    className={`max-w-xl p-3.5 rounded-2xl text-xs sm:text-sm whitespace-pre-line ${
                      m.sender === 'user' ? 'ml-auto bg-violet-700 text-white' : 'bg-white border border-slate-200 text-slate-800'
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
                  placeholder={`Ask a ${currentStream} PUC question...`}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <button type="submit" className="px-5 py-2.5 rounded-xl bg-violet-700 text-white font-bold text-sm inline-flex items-center gap-1 cursor-pointer">
                  <Send className="w-4 h-4" /> Ask
                </button>
              </form>
            </div>
          )}

          {/* PUC RESOURCES */}
          {activeTab === 'resources' && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {pucResources.map((r) => (
                <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <span className="px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-800 text-[11px] font-bold">
                    {r.subject} • {r.type}
                  </span>
                  <h3 className="font-bold text-sm text-slate-900">{r.title}</h3>
                  <p className="text-xs text-slate-600">{r.summary}</p>
                  <div className="text-[11px] font-semibold text-slate-400">{r.durationOrSize}</div>
                </div>
              ))}
            </div>
          )}

          {/* SETTINGS */}
          {activeTab === 'settings' && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 max-w-xl space-y-5">
              <h2 className="font-display text-xl font-extrabold text-slate-900">PUC Class &amp; Stream Settings</h2>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-600">Select PUC Year</label>
                <div className="flex gap-3">
                  {(['1st PUC', '2nd PUC'] as const).map((yr) => (
                    <button
                      key={yr}
                      onClick={() =>
                        updateStudentPreferences({
                          category: 'puc',
                          classLevel: yr,
                          board: student.board,
                          stream: currentStream,
                          language: student.language,
                        })
                      }
                      className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        student.classLevel === yr ? 'bg-violet-700 text-white border-violet-700' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-600">Select Stream</label>
                <div className="flex flex-wrap gap-2">
                  {(['Science', 'Commerce', 'Arts / Humanities'] as PucStream[]).map((st) => (
                    <button
                      key={st}
                      onClick={() =>
                        updateStudentPreferences({
                          category: 'puc',
                          classLevel: student.classLevel,
                          board: student.board,
                          stream: st,
                          language: student.language,
                        })
                      }
                      className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                        currentStream === st ? 'bg-violet-700 text-white border-violet-700' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={() => navigate('/onboarding')}
                className="px-5 py-2.5 rounded-xl bg-violet-50 text-violet-700 font-bold text-xs cursor-pointer"
              >
                Open Full Onboarding Wizard
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
