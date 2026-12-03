import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Button from '../../../components/common/Button';
import EmptyState from '../../../components/common/EmptyState';
import QuizResult from '../components/QuizResult';

export function QuizResultPage({ aiAdapter }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { result, quiz, dataSource, safetySettings } = location.state || {};

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Assessment Results</h1>
          <p className="mt-1 text-sm text-slate-500">
            Review your score and practice feedback.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {dataSource && (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
              {dataSource === 'supabase' ? 'Server Graded' : 'Mock Preview'}
            </span>
          )}
          <Button variant="secondary" size="sm" onClick={() => navigate('/assessment/student')}>
            Back to Quizzes
          </Button>
        </div>
      </header>

      {result ? (
        <QuizResult
          result={result}
          quiz={quiz}
          safetySettings={safetySettings}
          aiAdapter={aiAdapter}
        />
      ) : (
        <EmptyState
          title="No attempt selected"
          description="Complete a quiz from the Student Assessment page to view results."
          action={
            <Button size="sm" onClick={() => navigate('/assessment/student')}>
              Go to Quizzes
            </Button>
          }
        />
      )}
    </div>
  );
}

export default QuizResultPage;
