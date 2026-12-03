import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Card from '../../../components/common/Card';
import Button from '../../../components/common/Button';

const EMPTY_QUESTION = {
  prompt: '',
  options: [
    { id: 'a', text: '' },
    { id: 'b', text: '' },
    { id: 'c', text: '' },
    { id: 'd', text: '' },
  ],
  correctOptionId: 'a',
  explanation: '',
  conceptTag: '',
  points: 1,
};

/**
 * Faculty question editor for adding and removing objective questions.
 */
export function QuestionEditor({ questions = [], onAddQuestion, onRemoveQuestion }) {
  const [draft, setDraft] = useState(EMPTY_QUESTION);

  const handleOptionChange = (id, text) => {
    setDraft((prev) => ({
      ...prev,
      options: prev.options.map((o) => (o.id === id ? { ...o, text } : o)),
    }));
  };

  const handleAdd = () => {
    if (!draft.prompt.trim()) return;
    onAddQuestion({
      ...draft,
      id: `q-${Date.now()}`,
      orderIndex: questions.length,
    });
    setDraft(EMPTY_QUESTION);
  };

  return (
    <Card
      title="Question Editor"
      subtitle={`Add objective questions (${questions.length} added).`}
      actions={
        <Button size="sm" onClick={handleAdd} disabled={!draft.prompt.trim()}>
          <Plus className="h-3.5 w-3.5" />
          Add Question
        </Button>
      }
    >
      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-slate-700">Question Prompt</label>
          <textarea
            rows={2}
            value={draft.prompt}
            onChange={(e) => setDraft({ ...draft, prompt: e.target.value })}
            placeholder="Enter the question..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {draft.options.map((opt) => (
            <div key={opt.id} className="flex items-center gap-2">
              <input
                type="radio"
                name="correctOption"
                checked={draft.correctOptionId === opt.id}
                onChange={() => setDraft({ ...draft, correctOptionId: opt.id })}
                aria-label={`Mark option ${opt.id.toUpperCase()} as correct`}
              />
              <input
                type="text"
                value={opt.text}
                onChange={(e) => handleOptionChange(opt.id, e.target.value)}
                placeholder={`Option ${opt.id.toUpperCase()}`}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={draft.conceptTag}
            onChange={(e) => setDraft({ ...draft, conceptTag: e.target.value })}
            placeholder="Concept tag (optional)"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <input
            type="text"
            value={draft.explanation}
            onChange={(e) => setDraft({ ...draft, explanation: e.target.value })}
            placeholder="Explanation for practice mode"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {questions.length > 0 && (
          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {questions.map((q, idx) => (
              <li key={q.id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                <span className="truncate text-slate-700">
                  {idx + 1}. {q.prompt}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveQuestion(q.id)}
                  aria-label="Remove question"
                  className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

export default QuestionEditor;
