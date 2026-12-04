import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  HelpCircle,
  Layers,
  Lightbulb,
  Network,
  RotateCw,
  Shuffle,
  Sparkles,
  Video,
} from 'lucide-react';
import { ChapterItem, SubjectItem } from '../types';
import { MindMap3D } from './3d/MindMap3D';
import { useApp } from '../context/AppContext';
import { TeachBackModal } from './teachback/TeachBackModal';
import { QuizMistakePanel, WrongQuizItemPayload } from './mistakes/QuizMistakePanel';
import { ApexLearningCheckModal } from './apex/ApexLearningCheckModal';

type ChapterTab = 'lesson' | 'summary' | 'mindmap' | 'flashcards' | 'quiz';

interface Props {
  subject: SubjectItem;
  chapter: ChapterItem;
  isCompleted: boolean;
  onToggleComplete: () => void;
  onBack: () => void;
  globalStudyTimeFormatted?: string;
  initialTab?: ChapterTab;
  roadmapLevelKey?: string;
}

export const ChapterLearningView: React.FC<Props> = ({
  subject,
  chapter,
  isCompleted,
  onToggleComplete,
  onBack,
  globalStudyTimeFormatted,
  initialTab = 'lesson',
  roadmapLevelKey,
}) => {
  const { recordStudySession, recordChapterQuizResult, awardQuestionReward } = useApp();

  const [tab, setTab] = useState<ChapterTab>(initialTab);
  const [cardIdx, setCardIdx] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [showCardHint, setShowCardHint] = useState(false);
  const [cardViewMode, setCardViewMode] = useState<'deck' | 'grid'>('deck');
  const [flippedGridMap, setFlippedGridMap] = useState<Record<number, boolean>>({});
  const [cardConfidence, setCardConfidence] = useState<Record<number, 'mastered' | 'practice'>>({});
  const [cardOrder, setCardOrder] = useState<number[]>(() => chapter.flashcards.map((_, i) => i));
  const [filterPracticeOnly, setFilterPracticeOnly] = useState(false);

  const [quizIdx, setQuizIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizAttempts, setQuizAttempts] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScorePct, setQuizScorePct] = useState<number | null>(null);
  const [quizAttemptId, setQuizAttemptId] = useState<string | undefined>(undefined);
  const [wrongQuizItems, setWrongQuizItems] = useState<WrongQuizItemPayload[]>([]);
  const [teachBackOpen, setTeachBackOpen] = useState(false);
  const [apexOpen, setApexOpen] = useState(false);

  useEffect(() => {
    setTab(initialTab);
    setCardIdx(0);
    setIsCardFlipped(false);
    setShowCardHint(false);
    setFlippedGridMap({});
    setCardConfidence({});
    setCardOrder(chapter.flashcards.map((_, i) => i));
    setFilterPracticeOnly(false);
    setQuizIdx(0);
    setAnswers({});
    setQuizAttempts({});
    setQuizSubmitted(false);
    setQuizScorePct(null);
    setQuizAttemptId(undefined);
    setWrongQuizItems([]);
  }, [chapter.id, chapter.flashcards.length, initialTab]);

  // Use global timer when provided so we never run competing/duplicate timers
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const activeSecondsRef = useRef(0);
  const flushedRef = useRef(false);

  useEffect(() => {
    if (globalStudyTimeFormatted) return;
    setElapsedSeconds(0);
    activeSecondsRef.current = 0;
    flushedRef.current = false;

    const tick = () => {
      if (document.visibilityState === 'visible') {
        activeSecondsRef.current += 1;
        setElapsedSeconds(activeSecondsRef.current);
      }
    };

    const intervalId = setInterval(tick, 1000);

    const flushSession = () => {
      if (!flushedRef.current && activeSecondsRef.current > 0) {
        flushedRef.current = true;
        recordStudySession(subject.name, activeSecondsRef.current);
      }
    };

    window.addEventListener('beforeunload', flushSession);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener('beforeunload', flushSession);
      flushSession();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter.id, subject.name, globalStudyTimeFormatted]);

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60).toString().padStart(2, '0');
    const rem = (sec % 60).toString().padStart(2, '0');
    return `${mins}:${rem}`;
  };

  const handleSubmitQuiz = () => {
    setQuizSubmitted(true);
    const total = Math.max(1, chapter.quiz.length);
    const correctCount = chapter.quiz.filter((q, idx) => answers[idx] === q.correctIndex).length;
    const pct = Math.round((correctCount / total) * 100);
    setQuizScorePct(pct);

    const wrongList: WrongQuizItemPayload[] = chapter.quiz
      .map((q, idx): WrongQuizItemPayload | null => {
        const picked = answers[idx];
        if (picked === undefined || picked === q.correctIndex) return null;
        return {
          questionId: `${chapter.id}-q-${idx}`,
          prompt: q.question,
          selectedOption: q.options[picked] ?? String(picked),
          correctOption: q.options[q.correctIndex] ?? String(q.correctIndex),
          subject: subject.name,
          chapter: chapter.title,
          topic: chapter.topics[idx % Math.max(1, chapter.topics.length)] || chapter.title,
          attemptNumber: quizAttempts[idx] ?? 1,
        };
      })
      .filter((x): x is WrongQuizItemPayload => x !== null);

    setWrongQuizItems(wrongList);
    recordChapterQuizResult(chapter.id, pct, roadmapLevelKey, wrongList).then((id) => {
      if (id) setQuizAttemptId(id);
    });
  };

  const summaryBlock = chapter.summaryData ?? {
    overview: chapter.summary,
    keyConcepts: chapter.topics,
    definitions: chapter.flashcards.map((f) => ({ term: f.front, meaning: f.back })),
    formulas: chapter.keyFormulaOrConcept,
    mainPoints: [chapter.summary],
    examRevisionNotes: ['Review all formulas and complete the topic quiz to unlock the next roadmap level.'],
    importantQuestions: chapter.quiz.map((q) => q.question),
  };

  const fallbackMindMap = chapter.mindMap ?? {
    id: `mm-${chapter.id}`,
    label: chapter.title,
    definition: chapter.summary,
    explanation: `Core concepts for ${subject.name} Chapter ${chapter.number}.`,
    children: chapter.topics.map((t, idx) => ({
      id: `mm-${chapter.id}-${idx}`,
      label: t,
      definition: `Topic in ${chapter.title}`,
      explanation: chapter.keyFormulaOrConcept[idx] || chapter.summary,
    })),
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header Banner + Automatic Study Timer */}
      <div className={`bg-gradient-to-r ${subject.color} text-white p-6 sm:p-8`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-full transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to {subject.name}
          </button>

          {/* Consistent Study Timer Display */}
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/20 border border-white/30 text-xs font-mono font-bold"
            title="Active study session automatically tracked & saved"
          >
            <Clock className="w-3.5 h-3.5 text-amber-200 animate-pulse" />
            <span>STUDY TIME {globalStudyTimeFormatted || formatTimer(elapsedSeconds)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-white/85 uppercase tracking-wider">
              <span>Chapter {chapter.number}</span>
              {chapter.subBranch && chapter.subBranch !== 'Core' && (
                <span className="px-2 py-0.5 rounded-full bg-white/20">{chapter.subBranch}</span>
              )}
              <span>• {chapter.duration}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold mt-1">{chapter.title}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setApexOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
              title="Optional quick concept check with adaptive explanations"
            >
              <Sparkles className="w-4 h-4 text-amber-200" /> APEX – Smart Learning Check
            </button>

            <button
              type="button"
              onClick={() => setTeachBackOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Lightbulb className="w-4 h-4" /> Teach it back
            </button>

            <button
              onClick={onToggleComplete}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs inline-flex items-center gap-2 transition cursor-pointer ${isCompleted ? 'bg-emerald-400 text-slate-950' : 'bg-white text-slate-900 hover:bg-slate-100'
                }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {isCompleted ? 'Chapter Completed ✓' : 'Mark Chapter Complete'}
            </button>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex border-b border-slate-200 bg-slate-50 px-6 gap-2 overflow-x-auto">
        {[
          { id: 'lesson' as const, label: 'Study Materials & Videos', icon: BookOpen },
          { id: 'summary' as const, label: 'Chapter Summary', icon: FileText },
          { id: 'mindmap' as const, label: '3D Mind Map', icon: Network },
          { id: 'flashcards' as const, label: `Flashcards (${chapter.flashcards.length})`, icon: Layers },
          { id: 'quiz' as const, label: `Topic Quiz (${chapter.quiz.length})`, icon: HelpCircle },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`py-3.5 px-4 text-xs sm:text-sm font-bold inline-flex items-center gap-2 border-b-2 transition shrink-0 cursor-pointer ${tab === t.id
                  ? 'border-indigo-700 text-indigo-700 bg-white'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="p-6 sm:p-8">
        {tab === 'lesson' && (
          <div className="space-y-6">
            {chapter.learningObjectives && (
              <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                <h3 className="font-display font-bold text-sm text-emerald-950">Learning Objectives</h3>
                <ul className="list-disc pl-5 text-xs sm:text-sm text-emerald-900 space-y-1">
                  {chapter.learningObjectives.map((obj) => (
                    <li key={obj}>{obj}</li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <h3 className="font-display font-bold text-lg text-slate-900 mb-2">Topics Covered</h3>
              <div className="flex flex-wrap gap-2">
                {chapter.topics.map((topic) => (
                  <span key={topic} className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold">
                    {topic}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold text-indigo-950 text-sm">Textbook &amp; Concept Notes</h4>
                {chapter.textbookRef && (
                  <span className="text-[11px] font-semibold text-indigo-700 bg-white px-2.5 py-0.5 rounded-full">
                    {chapter.textbookRef}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{chapter.summary}</p>
            </div>

            {chapter.videoResource && (
              <div className="p-5 rounded-2xl bg-sky-50 border border-sky-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center">
                    <Video className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-slate-900">{chapter.videoResource.title}</div>
                    <div className="text-xs text-slate-500">Source: {chapter.videoResource.source}</div>
                  </div>
                </div>
                <a
                  href={chapter.videoResource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-bold text-xs inline-flex items-center gap-1.5"
                >
                  Open Educational Resource <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            <div>
              <h4 className="font-display font-bold text-base text-slate-900 mb-3 flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-amber-500" />
                Important Concepts &amp; Formulas
              </h4>
              <div className="space-y-2.5">
                {chapter.keyFormulaOrConcept.map((item, i) => (
                  <div key={i} className="p-3.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs sm:text-sm">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PART 3.12: INDIVIDUAL CHAPTER SUMMARY */}
        {tab === 'summary' && (
          <div className="space-y-6">
            <div className="p-5 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-1.5">
              <h3 className="font-display font-bold text-base text-indigo-950">Chapter Overview</h3>
              <p className="text-sm text-slate-700 leading-relaxed">{summaryBlock.overview}</p>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <h4 className="font-bold text-sm text-slate-900">Key Concepts</h4>
                <ul className="list-disc pl-5 text-xs sm:text-sm text-slate-700 space-y-1">
                  {summaryBlock.keyConcepts.map((kc) => (
                    <li key={kc}>{kc}</li>
                  ))}
                </ul>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <h4 className="font-bold text-sm text-slate-900">Important Definitions</h4>
                <div className="space-y-2">
                  {summaryBlock.definitions.map((d) => (
                    <div key={d.term} className="text-xs bg-white p-2.5 rounded-xl border border-slate-200">
                      <strong className="text-indigo-700">{d.term}:</strong> {d.meaning}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 text-slate-100 space-y-2">
              <h4 className="font-bold text-sm text-amber-300">Formulas &amp; Main Points</h4>
              {summaryBlock.formulas.map((f, i) => (
                <div key={i} className="font-mono text-xs sm:text-sm">
                  • {f}
                </div>
              ))}
              {summaryBlock.mainPoints.map((mp, i) => (
                <div key={`mp-${i}`} className="text-xs text-slate-300 pt-1">
                  ✓ {mp}
                </div>
              ))}
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                <h4 className="font-bold text-sm text-emerald-950">Exam-Oriented Revision Notes</h4>
                <ul className="list-disc pl-5 text-xs text-emerald-900 space-y-1">
                  {summaryBlock.examRevisionNotes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>

              <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
                <h4 className="font-bold text-sm text-amber-950">Important Questions</h4>
                <ul className="list-decimal pl-5 text-xs text-amber-900 space-y-1">
                  {summaryBlock.importantQuestions.map((q) => (
                    <li key={q}>{q}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* PART 3.11: ADVANCED 3D MIND MAP */}
        {tab === 'mindmap' && <MindMap3D chapterTitle={chapter.title} rootNode={fallbackMindMap} />}

        {/* EXPANDED INTERACTIVE FLASHCARDS DECK & GRID */}
        {tab === 'flashcards' && (() => {
          const deckIndices = filterPracticeOnly
            ? cardOrder.filter((idx) => cardConfidence[idx] !== 'mastered')
            : cardOrder;
          const activeOrigIdx = deckIndices[Math.min(cardIdx, Math.max(0, deckIndices.length - 1))] ?? 0;
          const activeCard = chapter.flashcards[activeOrigIdx];
          const masteredCount = Object.values(cardConfidence).filter((v) => v === 'mastered').length;
          const masteryPct = Math.round((masteredCount / Math.max(1, chapter.flashcards.length)) * 100);

          const handleShuffle = () => {
            const shuffled = [...chapter.flashcards.map((_, i) => i)].sort(() => Math.random() - 0.5);
            setCardOrder(shuffled);
            setCardIdx(0);
            setIsCardFlipped(false);
            setShowCardHint(false);
          };

          return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div>
                  <div className="text-xs font-bold text-indigo-700">
                    Interactive Flashcard Deck • {masteredCount}/{chapter.flashcards.length} Mastered ({masteryPct}%)
                  </div>
                  <div className="h-2 w-48 bg-white rounded-full overflow-hidden border border-slate-200 mt-1.5">
                    <div className="h-full bg-emerald-500 transition-all" style={{ width: `${masteryPct}%` }} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleShuffle}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-slate-100"
                  >
                    <Shuffle className="w-3.5 h-3.5" /> Shuffle
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFilterPracticeOnly((f) => !f);
                      setCardIdx(0);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      filterPracticeOnly
                        ? 'bg-amber-100 border-amber-400 text-amber-950'
                        : 'bg-white border-slate-300 text-slate-700'
                    }`}
                  >
                    {filterPracticeOnly ? 'Showing: Need Practice' : 'Filter: Unmastered'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCardViewMode((m) => (m === 'deck' ? 'grid' : 'deck'))}
                    className="px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold cursor-pointer"
                  >
                    {cardViewMode === 'deck' ? 'All Cards Grid' : 'Focus Deck Mode'}
                  </button>
                </div>
              </div>

              {cardViewMode === 'deck' && activeCard ? (
                <div className="space-y-4">
                  <div
                    onClick={() => setIsCardFlipped((f) => !f)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setIsCardFlipped((f) => !f);
                    }}
                    className={`min-h-[220px] p-7 rounded-3xl border-2 text-left transition flex flex-col justify-between cursor-pointer shadow-sm ${
                      isCardFlipped
                        ? 'bg-gradient-to-br from-indigo-700 to-violet-700 text-white border-indigo-800'
                        : 'bg-gradient-to-br from-white to-sky-50 text-slate-900 border-indigo-200 hover:border-indigo-400'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-bold uppercase opacity-80">
                      <span>
                        Card {Math.min(cardIdx + 1, deckIndices.length)} of {deckIndices.length} •{' '}
                        {activeCard.tag || 'Concept'} • {isCardFlipped ? 'Answer' : 'Prompt'}
                      </span>
                      <RotateCw className="w-4 h-4" />
                    </div>

                    <div className="font-display font-bold text-lg sm:text-xl my-5 leading-snug">
                      {isCardFlipped ? activeCard.back : activeCard.front}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="opacity-75">Tap card to flip front / back</span>
                      {!isCardFlipped && activeCard.hint && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowCardHint((h) => !h);
                          }}
                          className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 font-bold cursor-pointer"
                        >
                          {showCardHint ? `Hint: ${activeCard.hint}` : 'Show Hint'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={cardIdx === 0}
                        onClick={() => {
                          setCardIdx((i) => Math.max(0, i - 1));
                          setIsCardFlipped(false);
                          setShowCardHint(false);
                        }}
                        className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold disabled:opacity-40 cursor-pointer"
                      >
                        ← Previous
                      </button>
                      <button
                        type="button"
                        disabled={cardIdx >= deckIndices.length - 1}
                        onClick={() => {
                          setCardIdx((i) => Math.min(deckIndices.length - 1, i + 1));
                          setIsCardFlipped(false);
                          setShowCardHint(false);
                        }}
                        className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                      >
                        Next Card →
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCardConfidence((prev) => ({ ...prev, [activeOrigIdx]: 'practice' }))
                        }
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          cardConfidence[activeOrigIdx] === 'practice'
                            ? 'bg-amber-400 border-amber-500 text-slate-950'
                            : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}
                      >
                        Need Practice
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCardConfidence((prev) => ({ ...prev, [activeOrigIdx]: 'mastered' }));
                          if (cardIdx < deckIndices.length - 1) {
                            setCardIdx((i) => i + 1);
                            setIsCardFlipped(false);
                            setShowCardHint(false);
                          }
                        }}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                          cardConfidence[activeOrigIdx] === 'mastered'
                            ? 'bg-emerald-600 border-emerald-700 text-white'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        }`}
                      >
                        Mark Mastered ✓
                      </button>
                    </div>
                  </div>
                </div>
              ) : deckIndices.length === 0 ? (
                <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
                  All flashcards in this chapter are marked Mastered! Switch off the filter above to review all cards.
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {deckIndices.map((origIdx) => {
                    const card = chapter.flashcards[origIdx];
                    const isFlipped = !!flippedGridMap[origIdx];
                    return (
                      <button
                        key={origIdx}
                        type="button"
                        onClick={() =>
                          setFlippedGridMap((prev) => ({ ...prev, [origIdx]: !prev[origIdx] }))
                        }
                        className={`min-h-[160px] p-6 rounded-2xl border-2 text-left transition flex flex-col justify-between cursor-pointer ${
                          isFlipped
                            ? 'bg-indigo-700 text-white border-indigo-700'
                            : 'bg-slate-50 text-slate-900 border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-bold uppercase opacity-75">
                          <span>{card.tag || 'Card'} • {isFlipped ? 'Answer' : 'Question'}</span>
                          <RotateCw className="w-3.5 h-3.5" />
                        </div>
                        <div className="font-semibold text-sm sm:text-base my-3">
                          {isFlipped ? card.back : card.front}
                        </div>
                        <div className="text-[11px] opacity-70">
                          {cardConfidence[origIdx] === 'mastered' ? '✓ Mastered' : 'Click card to flip'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* TOPIC-SPECIFIC QUIZ (One Question at a Time + Shared Scoring & Jackpot) */}
        {tab === 'quiz' && chapter.quiz[quizIdx] && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-indigo-700">
                Topic-Specific Assessment: {subject.name} — {chapter.title} (Question {quizIdx + 1} of {chapter.quiz.length})
              </div>
              {quizScorePct !== null && (
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${quizScorePct >= 50 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}
                >
                  Score: {quizScorePct}% {quizScorePct >= 50 ? '(Passed ✓ Roadmap Progress Updated!)' : '(Score ≥50% to pass)'}
                </span>
              )}
            </div>

            {(() => {
              const q = chapter.quiz[quizIdx];
              const qSelected = answers[quizIdx] !== undefined;
              const isSolvedCorrectly = answers[quizIdx] === q.correctIndex;
              const showFeedback = quizSubmitted || qSelected;
              return (
                <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-4">
                  <div className="font-bold text-sm sm:text-base text-slate-900">
                    Q{quizIdx + 1}. {q.question}
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, oIdx) => {
                      const selected = answers[quizIdx] === oIdx;
                      const isCorrect = oIdx === q.correctIndex;
                      let cls = 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300';
                      if (showFeedback) {
                        if (isCorrect && isSolvedCorrectly) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold';
                        else if (selected && !isCorrect) cls = 'bg-rose-50 border-rose-400 text-rose-900';
                        else if (quizSubmitted && isCorrect) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold';
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={quizSubmitted || isSolvedCorrectly}
                          onClick={() => {
                            const nextAttempt = (quizAttempts[quizIdx] ?? 0) + 1;
                            setQuizAttempts((prev) => ({ ...prev, [quizIdx]: nextAttempt }));
                            setAnswers((prev) => ({ ...prev, [quizIdx]: oIdx }));
                            if (oIdx === q.correctIndex) {
                              awardQuestionReward(
                                `chapter-q-${chapter.id}-${quizIdx}`,
                                nextAttempt,
                                `${subject.name} Question Solved!`
                              );
                            }
                          }}
                          className={`p-3 rounded-xl border text-left text-xs sm:text-sm transition cursor-pointer ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {showFeedback && (
                    <div className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-200">
                      <strong>{isSolvedCorrectly ? 'Correct (+10 pts + Attempt Stars)! ' : 'Try again or review: '}</strong>
                      {isSolvedCorrectly || quizSubmitted ? q.explanation : 'Select another option to solve and unlock stars!'}
                    </div>
                  )}
                </div>
              );
            })()}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={quizIdx === 0}
                  onClick={() => setQuizIdx((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs disabled:opacity-40 cursor-pointer"
                >
                  ← Previous
                </button>
                {quizIdx < chapter.quiz.length - 1 && (
                  <button
                    type="button"
                    onClick={() => setQuizIdx((i) => Math.min(chapter.quiz.length - 1, i + 1))}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs cursor-pointer"
                  >
                    Next Question →
                  </button>
                )}
              </div>

              {!quizSubmitted ? (
                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  className="px-6 py-2.5 rounded-xl bg-indigo-700 text-white font-bold text-sm cursor-pointer"
                >
                  Submit Topic Quiz
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAnswers({});
                    setQuizAttempts({});
                    setQuizIdx(0);
                    setQuizSubmitted(false);
                    setQuizScorePct(null);
                    setQuizAttemptId(undefined);
                    setWrongQuizItems([]);
                  }}
                  className="px-6 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm cursor-pointer"
                >
                  Retry Quiz
                </button>
              )}
            </div>

            {quizSubmitted && wrongQuizItems.length > 0 && (
              <QuizMistakePanel quizAttemptId={quizAttemptId} wrongQuestions={wrongQuizItems} />
            )}
          </div>
        )}
      </div>

      <TeachBackModal
        open={teachBackOpen}
        onClose={() => setTeachBackOpen(false)}
        defaultSubject={subject.name}
        defaultChapter={chapter.title}
        suggestedConcepts={chapter.topics}
        onReviseSection={() => setTab('summary')}
      />

      <ApexLearningCheckModal
        open={apexOpen}
        onClose={() => setApexOpen(false)}
        subject={subject}
        chapter={chapter}
        onOpenQuizTab={() => {
          setApexOpen(false);
          setTab('quiz');
        }}
      />
    </div>
  );
};
