import React from 'react';
import { Sparkles } from 'lucide-react';
import Card from '../../../components/common/Card';
import Button from '../../../components/common/Button';
import {
  ASSESSMENT_TYPES,
  LEARNING_LEVELS,
  QUIZ_MODES,
  RAPID_FIRE_DEFAULT_SECONDS,
} from '../utils/quizHelpers';

/**
 * Faculty quiz metadata builder with "Generate with AI" trigger.
 */
export function QuizBuilder({
  quiz,
  onChange,
  onSaveDraft,
  onGenerateWithAi,
  isGeneratingAi = false,
  isSaving = false,
}) {
  const updateField = (field, value) => {
    onChange({ ...quiz, [field]: value });
  };

  return (
    <Card
      title="Quiz Builder"
      subtitle="Configure quiz details, learning level, mode, and time limit."
      actions={
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={onGenerateWithAi}
            disabled={isGeneratingAi || !quiz.topic?.trim()}
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
            {isGeneratingAi ? 'Generating...' : 'Generate with AI'}
          </Button>
          <Button size="sm" onClick={onSaveDraft} disabled={isSaving || !quiz.title?.trim()}>
            {isSaving ? 'Saving...' : 'Save Draft'}
          </Button>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700">Quiz Title</label>
          <input
            type="text"
            value={quiz.title || ''}
            onChange={(e) => updateField('title', e.target.value)}
            placeholder="e.g., Fractions & Decimals Check"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Subject</label>
          <input
            type="text"
            value={quiz.subject || ''}
            onChange={(e) => updateField('subject', e.target.value)}
            placeholder="e.g., Mathematics"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Topic</label>
          <input
            type="text"
            value={quiz.topic || ''}
            onChange={(e) => updateField('topic', e.target.value)}
            placeholder="e.g., Fractions"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Learning Level</label>
          <select
            value={quiz.learningLevel || 'Primary'}
            onChange={(e) => updateField('learningLevel', e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            {LEARNING_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Assessment Type</label>
          <select
            value={quiz.assessmentType || ASSESSMENT_TYPES.PRACTICE}
            onChange={(e) => updateField('assessmentType', e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value={ASSESSMENT_TYPES.PRACTICE}>Practice (with feedback)</option>
            <option value={ASSESSMENT_TYPES.FORMAL}>Formal Assessment</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">Quiz Mode</label>
          <select
            value={quiz.mode || QUIZ_MODES.STANDARD}
            onChange={(e) => updateField('mode', e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value={QUIZ_MODES.STANDARD}>Standard</option>
            <option value={QUIZ_MODES.RAPID_FIRE}>Rapid Fire (10–15s/question)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700">
            {quiz.mode === QUIZ_MODES.RAPID_FIRE
              ? 'Seconds per Question (10–15s)'
              : 'Time Limit (seconds)'}
          </label>
          {quiz.mode === QUIZ_MODES.RAPID_FIRE ? (
            <input
              type="number"
              min={10}
              max={15}
              value={quiz.rapidFireSeconds || RAPID_FIRE_DEFAULT_SECONDS}
              onChange={(e) => updateField('rapidFireSeconds', Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          ) : (
            <input
              type="number"
              min={30}
              step={30}
              value={quiz.timeLimitSeconds || 300}
              onChange={(e) => updateField('timeLimitSeconds', Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          )}
        </div>
      </div>
    </Card>
  );
}

export default QuizBuilder;
