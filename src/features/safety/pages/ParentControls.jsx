import React, { useEffect, useState } from 'react';
import ErrorMessage from '../../../components/common/ErrorMessage';
import Loading from '../../../components/common/Loading';
import ContentNotice from '../components/ContentNotice';
import StudySettings from '../components/StudySettings';
import { updateParentSettings } from '../services/parentService';
import { getSafetySettings } from '../services/safetyService';

export function ParentControls({ linkedStudentId }) {
  const [settings, setSettings] = useState(null);
  const [dataSource, setDataSource] = useState('mock');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getSafetySettings(linkedStudentId)
      .then((res) => {
        if (!active) return;
        setSettings(res.settings);
        setDataSource(res.dataSource);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load safety settings.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [linkedStudentId]);

  const handleSave = async () => {
    if (!settings) return;
    setSaving(true);
    setSavedNotice('');
    setError('');
    try {
      const res = await updateParentSettings(linkedStudentId, settings);
      setSettings(res.settings);
      setSavedNotice(
        res.dataSource === 'supabase'
          ? 'Settings saved to Supabase.'
          : 'Settings updated in local mock preview.'
      );
    } catch (err) {
      setError(err.message || 'Failed to save parental control settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading label="Loading parental controls..." />;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Safety & Parental Controls</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage age-appropriate learning settings, daily study limits, and content safety.
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
          {dataSource === 'supabase' ? 'Live Supabase' : 'Mock Preview'}
        </span>
      </header>

      {error && <ErrorMessage message={error} />}
      {savedNotice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {savedNotice}
        </div>
      )}

      {settings && (
        <>
          <ContentNotice learningLevel={settings.learningLevel} />
          <StudySettings
            settings={settings}
            onChange={setSettings}
            onSave={handleSave}
            isSaving={saving}
          />
        </>
      )}
    </div>
  );
}

export default ParentControls;
