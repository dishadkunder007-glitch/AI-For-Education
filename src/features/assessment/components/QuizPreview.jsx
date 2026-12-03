import React from 'react';
import Card from '../../../components/common/Card';
import Button from '../../../components/common/Button';
import EmptyState from '../../../components/common/EmptyState';
import { QUIZ_STATUSES } from '../utils/quizHelpers';

/**
 * Faculty quiz preview before publishing or archiving.
 */
export function QuizPreview({ quiz, onPublish, onArchive }) {
  if (!quiz) return null;

  return (
    <Card
      title={`Preview: ${quiz.title || 'Untitled Quiz'}`}
      subtitle={`${quiz.subject || 'Subject'} • ${quiz.learningLevel} • Status: ${quiz.status}`}
      actions={
        <div className="flex gap-2">
          {quiz.status !== QUIZ_STATUSES.PUBLISHED && (
            <Button size="sm" onClick={onPublish} disabled={!quiz.questions?.length}>
              Publish
            </Button>
          )}
          {quiz.status !== QUIZ_STATUSES.ARCHIVED && (
            <Button variant="secondary" size="sm" onClick={onArchive}>
              Archive
            </Button>
          )}
        </div>
      }
    >
      {!quiz.questions?.length ? (
        <EmptyState
          title="No questions yet"
          description="Add questions manually or use Generate with AI to preview this quiz."
        />
      ) : (
        <ol className="space-y-3 text-sm">
          {quiz.questions.map((q, idx) => (
            <li key={q.id} className="rounded-lg border border-slate-200 p-3">
              <div className="font-medium text-slate-900">
                {idx + 1}. {q.prompt}
              </div>
              <div className="mt-2 grid gap-1.5 text-xs text-slate-600 sm:grid-cols-2">
                {q.options?.map((o) => (
                  <div key={o.id} className="rounded bg-slate-50 px-2.5 py-1.5">
                    {o.id.toUpperCase()}. {o.text}
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

export default QuizPreview;
