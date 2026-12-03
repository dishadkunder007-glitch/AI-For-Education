import React, { useState } from 'react';
import Card from '../../../components/common/Card';
import Button from '../../../components/common/Button';
import QuizTimer from './QuizTimer';
import { getRapidFireQuestionLimit } from '../services/rapidFireService';
import { ASSESSMENT_TYPES, QUIZ_MODES } from '../utils/quizHelpers';

/**
 * Student quiz-taking player supporting standard and rapid_fire modes.
 * Never exposes formal assessment answer keys prior to submission.
 */
export function QuizPlayer({ quiz, onSubmit, isSubmitting = false }) {
  const questions = quiz?.questions || [];
  const isRapidFire = quiz?.mode === QUIZ_MODES.RAPID_FIRE;
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!quiz || !questions.length) {
    return null;
  }

  const selectOption = (questionId, optionId) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleAdvanceRapidFire = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      onSubmit(answers);
    }
  };

  const visibleQuestions = isRapidFire ? [questions[currentIndex]] : questions;

  return (
    <Card
      title={quiz.title}
      subtitle={`${quiz.subject} • ${quiz.learningLevel} • ${
        quiz.assessmentType === ASSESSMENT_TYPES.FORMAL ? 'Formal Assessment' : 'Practice Mode'
      }`}
      actions={
        <QuizTimer
          initialSeconds={
            isRapidFire ? getRapidFireQuestionLimit(quiz) : quiz.timeLimitSeconds || 300
          }
          resetKey={isRapidFire ? `rf-${currentIndex}` : quiz.id}
          onExpire={isRapidFire ? handleAdvanceRapidFire : () => onSubmit(answers)}
        />
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-slate-500">
            Answered {Object.keys(answers).length} of {questions.length}
          </span>
          {isRapidFire && currentIndex < questions.length - 1 ? (
            <Button size="sm" onClick={handleAdvanceRapidFire}>
              Next Question
            </Button>
          ) : (
            <Button size="sm" onClick={() => onSubmit(answers)} disabled={isSubmitting}>
              {isSubmitting ? 'Submitting...' : 'Submit Attempt'}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-5">
        {visibleQuestions.map((q, idx) => {
          const displayNumber = isRapidFire ? currentIndex + 1 : idx + 1;
          return (
            <div key={q.id} className="space-y-2.5">
              <p className="text-sm font-medium text-slate-900">
                {displayNumber}. {q.prompt}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {q.options?.map((opt) => {
                  const selected = answers[q.id] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => selectOption(q.id, opt.id)}
                      className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                        selected
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="font-semibold uppercase">{opt.id}.</span> {opt.text}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export default QuizPlayer;
