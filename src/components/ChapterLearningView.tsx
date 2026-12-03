import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Layers,
  Lightbulb,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import { ChapterItem, SubjectItem } from '../types';

interface Props {
  subject: SubjectItem;
  chapter: ChapterItem;
  isCompleted: boolean;
  onToggleComplete: () => void;
  onBack: () => void;
  onAskAi?: (prompt: string) => void;
}

export const ChapterLearningView: React.FC<Props> = ({
  subject,
  chapter,
  isCompleted,
  onToggleComplete,
  onBack,
  onAskAi,
}) => {
  const [tab, setTab] = useState<'lesson' | 'flashcards' | 'quiz'>('lesson');
  const [flippedIdx, setFlippedIdx] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header Banner */}
      <div className={`bg-gradient-to-r ${subject.color} text-white p-6 sm:p-8`}>
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-full mb-4 transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to {subject.name}
        </button>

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
            className={`px-4 py-2.5 rounded-xl font-bold text-xs inline-flex items-center gap-2 transition cursor-pointer ${
              isCompleted
                ? 'bg-emerald-400 text-slate-950'
                : 'bg-white text-slate-900 hover:bg-slate-100'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {isCompleted ? 'Chapter Completed' : 'Mark Chapter Complete'}
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex border-b border-slate-200 bg-slate-50 px-6 gap-2 overflow-x-auto">
        {[
          { id: 'lesson' as const, label: 'Notes & Key Concepts', icon: BookOpen },
          { id: 'flashcards' as const, label: `Flashcards (${chapter.flashcards.length})`, icon: Layers },
          { id: 'quiz' as const, label: `Chapter Quiz (${chapter.quiz.length})`, icon: HelpCircle },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`py-3.5 px-4 text-xs sm:text-sm font-bold inline-flex items-center gap-2 border-b-2 transition shrink-0 cursor-pointer ${
                tab === t.id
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
              <h4 className="font-bold text-indigo-950 text-sm">Chapter Summary</h4>
              <p className="text-sm text-slate-700 leading-relaxed">{chapter.summary}</p>
            </div>

            <div>
              <h4 className="font-display font-bold text-base text-slate-900 mb-3 flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-amber-500" />
                Key Formulas &amp; Exam Takeaways
              </h4>
              <div className="space-y-2.5">
                {chapter.keyFormulaOrConcept.map((item, i) => (
                  <div key={i} className="p-3.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs sm:text-sm">
                    {item}
                  </div>
                ))}
              </div>
            </div>

            {onAskAi && (
              <div className="pt-2">
                <button
                  onClick={() => onAskAi(`Explain "${chapter.title}" in ${subject.name} with an example.`)}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold text-xs inline-flex items-center gap-2 shadow cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" /> Ask AI Tutor About This Chapter
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'flashcards' && (
          <div className="grid sm:grid-cols-2 gap-4">
            {chapter.flashcards.map((card, idx) => {
              const isFlipped = flippedIdx === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setFlippedIdx(isFlipped ? null : idx)}
                  className={`min-h-[160px] p-6 rounded-2xl border-2 text-left transition flex flex-col justify-between cursor-pointer ${
                    isFlipped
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

        {tab === 'quiz' && (
          <div className="space-y-6">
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
                  onClick={() => setQuizSubmitted(true)}
                  className="px-6 py-2.5 rounded-xl bg-indigo-700 text-white font-bold text-sm cursor-pointer"
                >
                  Check Quiz Answers
                </button>
              ) : (
                <button
                  onClick={() => {
                    setAnswers({});
                    setQuizSubmitted(false);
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
