import React, { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import Card from '../../../components/common/Card';
import Button from '../../../components/common/Button';

/**
 * Faculty review & edit screen for AI-generated questions before saving as a draft.
 */
export function AiQuestionReview({
  questions = [],
  dataSource = 'mock',
  onApproveDraft,
  onDiscard,
}) {
  const [editable, setEditable] = useState(questions);

  useEffect(() => {
    setEditable(questions);
  }, [questions]);

  if (!editable.length) return null;

  const updatePrompt = (id, prompt) => {
    setEditable((prev) => prev.map((q) => (q.id === id ? { ...q, prompt } : q)));
  };

  const removeItem = (id) => {
    setEditable((prev) => prev.filter((q) => q.id !== id));
  };

  return (
    <Card
      title="AI Question Review"
      subtitle={`Review and edit generated questions before saving as a draft (${
        dataSource === 'mock' ? 'Mock AI Preview' : 'Member 1 AI Service'
      }).`}
      actions={
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={onDiscard}>
            <X className="h-3.5 w-3.5" />
            Discard
          </Button>
          <Button size="sm" onClick={() => onApproveDraft(editable)}>
            <Check className="h-3.5 w-3.5" />
            Add to Draft ({editable.length})
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {editable.map((q, index) => (
          <div key={q.id} className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">
                Draft Question {index + 1}
              </span>
              <button
                type="button"
                onClick={() => removeItem(q.id)}
                className="text-xs text-rose-600 hover:underline"
              >
                Remove
              </button>
            </div>
            <input
              type="text"
              value={q.prompt}
              onChange={(e) => updatePrompt(q.id, e.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            />
            <ul className="mt-2 grid gap-1.5 text-xs text-slate-600 sm:grid-cols-2">
              {q.options.map((opt) => (
                <li
                  key={opt.id}
                  className={`rounded px-2 py-1 ${
                    opt.id === q.correctOptionId
                      ? 'bg-emerald-50 font-medium text-emerald-800'
                      : 'bg-white'
                  }`}
                >
                  {opt.id.toUpperCase()}. {opt.text}
                </li>
              ))}
            </ul>
            {q.explanation && (
              <p className="mt-2 text-xs text-slate-500">Explanation: {q.explanation}</p>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

export default AiQuestionReview;
