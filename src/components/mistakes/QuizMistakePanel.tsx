import React, { useState } from 'react';
import { AlertCircle, Brain, ChevronDown, ChevronUp, Loader2, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FeatureUiLang, getTeachBackMistakeCopy } from '../../i18n/teachBackMistakeStrings';
import { useMistakeAutopsy } from '../../hooks/useMistakeAutopsy';

export interface WrongQuizItemPayload {
  questionId: string;
  prompt: string;
  selectedOption: string;
  correctOption: string;
  subject: string;
  chapter: string;
  topic?: string;
  timeSpentSeconds?: number;
  answerChangeCount?: number;
  relatedCorrectCount?: number;
  attemptNumber?: number;
}

interface Props {
  quizAttemptId?: string;
  wrongQuestions: WrongQuizItemPayload[];
}

const CATEGORY_STYLE: Record<string, string> = {
  CARELESS_SLIP: 'bg-amber-100 text-amber-900 border-amber-300',
  CONCEPT_GAP: 'bg-rose-100 text-rose-900 border-rose-300',
  CALCULATION_ERROR: 'bg-purple-100 text-purple-900 border-purple-300',
  MISREAD_QUESTION: 'bg-sky-100 text-sky-900 border-sky-300',
  TIME_PRESSURE: 'bg-orange-100 text-orange-900 border-orange-300',
  OTHER: 'bg-slate-100 text-slate-800 border-slate-300',
};

export const QuizMistakePanel: React.FC<Props> = ({ quizAttemptId, wrongQuestions }) => {
  const { student, isOnlineStudent, logout } = useApp();
  const [lang, setLang] = useState<FeatureUiLang>(student.language === 'Kannada' ? 'KN' : 'EN');
  const [expanded, setExpanded] = useState(false);
  const { analyses, loading, error, analyzeWrongQuestions } = useMistakeAutopsy();

  if (wrongQuestions.length === 0) return null;

  const copy = getTeachBackMistakeCopy(lang, student.category);

  const handleOpenPanel = async () => {
    const next = !expanded;
    setExpanded(next);
    if (next && analyses.length === 0 && (quizAttemptId || !isOnlineStudent)) {
      await analyzeWrongQuestions({
        quizAttemptId: quizAttemptId || 'offline-attempt',
        language: lang,
        wrongQuestions,
      });
    }
  };

  return (
    <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50/60 overflow-hidden">
      <div className="p-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => void handleOpenPanel()}
          aria-expanded={expanded}
          className="inline-flex items-center gap-2 font-display font-bold text-xs sm:text-sm text-rose-900 hover:underline cursor-pointer"
        >
          <Brain className="w-4 h-4 text-rose-600" />
          {copy.whyWrongBtn} ({wrongQuestions.length})
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        <div className="flex bg-white rounded-lg border border-rose-200 p-0.5 text-[10px] font-bold">
          {(['EN', 'KN'] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              className={`px-2 py-0.5 rounded cursor-pointer ${
                lang === code ? 'bg-rose-600 text-white' : 'text-slate-600'
              }`}
            >
              {code === 'EN' ? 'EN' : 'ಕನ್ನಡ'}
            </button>
          ))}
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-rose-200/70 pt-3">
          {loading && (
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-800">
              <Loader2 className="w-4 h-4 animate-spin" /> {copy.analyzingMistakes}
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-white border border-rose-200 text-xs text-rose-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              {!isOnlineStudent && (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    window.location.assign('/login/student');
                  }}
                  className="px-3 py-1 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-[11px] shrink-0 cursor-pointer"
                >
                  Sign in Online
                </button>
              )}
            </div>
          )}

          {analyses.length > 0
            ? analyses.map((item) => {
                const matchedQ = wrongQuestions.find((w) => w.questionId === item.questionId);
                return (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                          CATEGORY_STYLE[item.category] || CATEGORY_STYLE.OTHER
                        }`}
                      >
                        {copy.categoryLabels[item.category] || item.category}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400">
                        {Math.round(item.confidence * 100)}% confidence
                      </span>
                    </div>
                    {matchedQ && (
                      <div className="text-xs font-bold text-slate-800">{matchedQ.prompt}</div>
                    )}
                    <p className="text-xs text-slate-700">{item.explanation}</p>
                    <div className="text-[11px] text-indigo-800 bg-indigo-50 px-2.5 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" /> {item.suggestedFix}
                    </div>
                  </div>
                );
              })
            : !loading && (
                <div className="space-y-2">
                  {wrongQuestions.map((wq) => (
                    <div
                      key={wq.questionId}
                      className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-1"
                    >
                      <div className="font-bold text-slate-900">{wq.prompt}</div>
                      <div className="text-rose-700">Picked: {wq.selectedOption}</div>
                      <div className="text-emerald-700 font-semibold">Correct: {wq.correctOption}</div>
                    </div>
                  ))}
                </div>
              )}
        </div>
      )}
    </div>
  );
};
