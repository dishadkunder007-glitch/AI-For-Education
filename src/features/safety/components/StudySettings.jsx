import React from 'react';
import Card from '../../../components/common/Card';
import Button from '../../../components/common/Button';
import { getRecommendedDailyLimit, LEARNING_LEVELS } from '../utils/learningLevelRules';

/**
 * Interactive study & safety settings form (age group, daily study limits, safe mode).
 */
export function StudySettings({ settings, onChange, onSave, isSaving = false }) {
  const updateField = (field, value) => {
    onChange({ ...settings, [field]: value });
  };

  const handleLevelChange = (level) => {
    onChange({
      ...settings,
      learningLevel: level,
      dailyStudyLimitMinutes: getRecommendedDailyLimit(level),
    });
  };

  return (
    <Card
      title="Study & Safety Settings"
      subtitle="Configure age-appropriate learning level, daily study limits, and content filtering."
      actions={
        <Button size="sm" onClick={onSave} disabled={isSaving}>
          {isSaving ? 'Saving...' : 'Save Settings'}
        </Button>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-xs font-medium text-slate-700">Learning Level</label>
          <select
            value={settings.learningLevel}
            onChange={(e) => handleLevelChange(e.target.value)}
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
          <label className="block text-xs font-medium text-slate-700">
            Daily Study Limit (minutes)
          </label>
          <input
            type="number"
            min={15}
            max={360}
            step={15}
            value={settings.dailyStudyLimitMinutes}
            onChange={(e) => updateField('dailyStudyLimitMinutes', Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <label className="flex items-center gap-2.5 text-sm text-slate-700 sm:col-span-2">
          <input
            type="checkbox"
            checked={Boolean(settings.safeContentFilterEnabled)}
            onChange={(e) => updateField('safeContentFilterEnabled', e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
          />
          Enable age-appropriate content safety filter
        </label>

        <label className="flex items-center gap-2.5 text-sm text-slate-700 sm:col-span-2">
          <input
            type="checkbox"
            checked={Boolean(settings.restrictExternalLinks)}
            onChange={(e) => updateField('restrictExternalLinks', e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600"
          />
          Restrict external unverified links during study sessions
        </label>
      </div>
    </Card>
  );
}

export default StudySettings;
