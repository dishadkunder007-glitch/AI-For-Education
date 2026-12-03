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
  Video,
} from 'lucide-react';
import { ChapterItem, SubjectItem } from '../types';
import { MindMap3D } from './3d/MindMap3D';
import { useApp } from '../context/AppContext';

interface Props {
  subject: SubjectItem;
  chapter: ChapterItem;
  isCompleted: boolean;
  onToggleComplete: () => void;
  onBack: () => void;
  globalStudyTimeFormatted?: string;
}

export const ChapterLearningView: React.FC<Props> = ({
  subject,
  chapter,
  isCompleted,
  onToggleComplete,
  onBack,
  globalStudyTimeFormatted,
}) => {
  const { recordStudySession, recordChapterQuizResult } = useApp();

  const [tab, setTab] = useState<'lesson' | 'summary' | 'mindmap' | 'flashcards' | 'quiz'>('lesson');
  const [flippedIdx, setFlippedIdx] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScorePct, setQuizScorePct] = useState<number | null>(null);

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
    recordChapterQuizResult(chapter.id, pct);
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

        {/* FLASHCARDS */}
        {tab === 'flashcards' && (
          <div className="grid sm:grid-cols-2 gap-4">
            {chapter.flashcards.map((card, idx) => {
              const isFlipped = flippedIdx === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setFlippedIdx(isFlipped ? null : idx)}
                  className={`min-h-[160px] p-6 rounded-2xl border-2 text-left transition flex flex-col justify-between cursor-pointer ${isFlipped
                      ? 'bg-indigo-700 text-white border-indigo-700'
                      : 'bg-slate-50 text-slate-900 border-slate-200 hover:border-indigo-300'
                    }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase opacity-75">
                    <span>{isFlipped ? 'Answer' : 'Question Card'}</span>
                    <RotateCw className="w-3.5 h-3.5" />
                  </div>
                  <div className="font-semibold text-sm sm:text-base my-3">
                    {isFlipped ? card.back : card.front}
                  </div>
                  <div className="text-[11px] opacity-70">Click card to flip</div>
                </button>
              );
            })}
          </div>
        )}

        {/* TOPIC-SPECIFIC QUIZ */}
        {tab === 'quiz' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-indigo-700">
                Topic-Specific Assessment: {subject.name} — {chapter.title}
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

            {chapter.quiz.map((q, qIdx) => (
              <div key={qIdx} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div className="font-bold text-sm text-slate-900">
                  Q{qIdx + 1}. {q.question}
                </div>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, oIdx) => {
                    const selected = answers[qIdx] === oIdx;
                    const isCorrect = oIdx === q.correctIndex;
                    let cls = 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300';
                    if (quizSubmitted) {
                      if (isCorrect) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold';
                      else if (selected) cls = 'bg-rose-50 border-rose-400 text-rose-900';
                    } else if (selected) {
                      cls = 'bg-indigo-50 border-indigo-600 text-indigo-900 font-semibold';
                    }
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        disabled={quizSubmitted}
                        onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                        className={`p-3 rounded-xl border text-left text-xs sm:text-sm transition cursor-pointer ${cls}`}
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
            <div className="flex items-center gap-3">
              {!quizSubmitted ? (
                <button
                  onClick={handleSubmitQuiz}
                  className="px-6 py-2.5 rounded-xl bg-indigo-700 text-white font-bold text-sm cursor-pointer"
                >
                  Submit Topic Quiz
                </button>
              ) : (
                <button
                  onClick={() => {
                    setAnswers({});
                    setQuizSubmitted(false);
                    setQuizScorePct(null);
                  }}
                  className="px-6 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm cursor-pointer"
                >
                  Retry Quiz
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
