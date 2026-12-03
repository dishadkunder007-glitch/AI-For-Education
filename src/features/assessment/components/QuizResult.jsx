import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import Card from '../../../components/common/Card';
import { getPracticeFeedback } from '../services/gradingService';
import { ASSESSMENT_TYPES } from '../utils/quizHelpers';

/**
 * Displays graded quiz result and practice-mode explanations for incorrect answers.
 */
export function QuizResult({ result, quiz, safetySettings, aiAdapter }) {
  const [explanations, setExplanations] = useState({});
  const isPractice =
    (result?.assessmentType || quiz?.assessmentType) === ASSESSMENT_TYPES.PRACTICE;

  useEffect(() => {
    let active = true;
    if (!isPractice || !result?.breakdown?.length || !quiz?.questions?.length) {
      return undefined;
    }

    const loadExplanations = async () => {
      const entries = {};
      for (const item of result.breakdown) {
        if (item.isCorrect) continue;
        const question = quiz.questions.find((q) => q.id === item.questionId);
        const feedback = await getPracticeFeedback({
          question,
          selectedOptionId: item.selectedOptionId,
          learningLevel: safetySettings?.learningLevel || quiz.learningLevel,
          safeContentFilterEnabled: safetySettings?.safeContentFilterEnabled !== false,
          aiAdapter,
        });
        entries[item.questionId] = feedback;
      }
      if (active) setExplanations(entries);
    };

    loadExplanations();
    return () => {
      active = false;
    };
  }, [isPractice, result, quiz, safetySettings, aiAdapter]);

  if (!result) return null;

  return (
    <Card
      title={result.quizTitle || 'Quiz Results'}
      subtitle={`Score: ${result.score} / ${result.total} (${result.percentage}%)`}
    >
      <div className="space-y-4">
        {(result.breakdown || []).map((item, idx) => {
          const question = quiz?.questions?.find((q) => q.id === item.questionId);
          const feedback = explanations[item.questionId];

          return (
            <div key={item.questionId || idx} className="rounded-lg border border-slate-200 p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-slate-900">
                  {idx + 1}. {question?.prompt || `Question ${idx + 1}`}
                </p>
                {item.isCorrect ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
                )}
              </div>

              {!item.isCorrect && isPractice && feedback && (
                <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {feedback.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export default QuizResult;
