import React, { useEffect, useState } from 'react';
import { Activity, ArrowRight, Brain, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { FeatureUiLang, getTeachBackMistakeCopy } from '../../i18n/teachBackMistakeStrings';
import { useMistakeAutopsy } from '../../hooks/useMistakeAutopsy';

interface Props {
  subjectFilter?: string;
}

const CATEGORIES_ORDER = [
  'CARELESS_SLIP',
  'CONCEPT_GAP',
  'CALCULATION_ERROR',
  'MISREAD_QUESTION',
  'TIME_PRESSURE',
  'OTHER',
] as const;

const BAR_COLORS: Record<string, string> = {
  CARELESS_SLIP: '#F59E0B',
  CONCEPT_GAP: '#EF4444',
  CALCULATION_ERROR: '#8B5CF6',
  MISREAD_QUESTION: '#0EA5E9',
  TIME_PRESSURE: '#F97316',
  OTHER: '#64748B',
};

export const MistakeFingerprintCard: React.FC<Props> = ({ subjectFilter }) => {
  const { student, isOnlineStudent, logout } = useApp();
  const navigate = useNavigate();
  const [lang, setLang] = useState<FeatureUiLang>(student.language === 'Kannada' ? 'KN' : 'EN');
  const copy = getTeachBackMistakeCopy(lang, student.category);

  const { fingerprint, revisionPlan, loading, error, loadFingerprintAndPlan } = useMistakeAutopsy();

  useEffect(() => {
    if (!isOnlineStudent) return;
    void loadFingerprintAndPlan(subjectFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectFilter, isOnlineStudent]);

  const counts = fingerprint?.fingerprint?.countsByCategory || {};
  const maxVal = Math.max(1, ...CATEGORIES_ORDER.map((c) => counts[c] || 0));

  return (
    <section
      aria-label={copy.fingerprintTitle}
      className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase text-rose-600">
            AI Mistake Autopsy &amp; Habits
          </span>
          <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 flex items-center gap-2 mt-0.5">
            <Brain className="w-6 h-6 text-rose-600" /> {copy.fingerprintTitle}
          </h3>
        </div>

        <div className="flex bg-slate-100 rounded-xl p-1 text-xs font-bold">
          {(['EN', 'KN'] as const).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setLang(code)}
              className={`px-3 py-1 rounded-lg cursor-pointer ${
                lang === code ? 'bg-indigo-700 text-white' : 'text-slate-600'
              }`}
            >
              {code === 'EN' ? 'EN' : 'ಕನ್ನಡ'}
            </button>
          ))}
        </div>
      </div>

      {!isOnlineStudent ? (
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
          <span>
            Sign in with an online ANVIKSHA Student account to sync your personal Mistake Fingerprint across sessions.
          </span>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login/student');
            }}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs cursor-pointer"
          >
            Sign in Online
          </button>
        </div>
      ) : loading ? (
        <div className="flex items-center gap-2 text-xs text-indigo-700 font-semibold">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading Mistake Fingerprint...
        </div>
      ) : error ? (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Offline / Unavailable:</strong> {error}
          </span>
          <button
            type="button"
            onClick={() => void loadFingerprintAndPlan(subjectFilter)}
            className="px-3 py-1 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold text-[11px] cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : !fingerprint || fingerprint.totalMistakes === 0 ? (
        <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{copy.emptyMistakesMsg}</span>
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Category Bar Chart */}
          <div className="space-y-4">
            <p className="text-xs sm:text-sm text-slate-700 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
              {fingerprint.summaryText}
            </p>

            <div className="space-y-2.5">
              {CATEGORIES_ORDER.map((cat) => {
                const count = counts[cat] || 0;
                const widthPct = Math.round((count / maxVal) * 100);
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>{copy.categoryLabels[cat] || cat}</span>
                      <span className="font-mono font-bold">{count}</span>
                    </div>
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${count > 0 ? Math.max(8, widthPct) : 0}%`,
                          backgroundColor: BAR_COLORS[cat],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {fingerprint.fingerprint.topWeakTopics.length > 0 && (
              <div className="pt-2">
                <div className="text-[11px] font-bold text-slate-500 uppercase mb-2 flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5" /> Top Weak Topics
                </div>
                <div className="flex flex-wrap gap-2">
                  {fingerprint.fingerprint.topWeakTopics.map((wt, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-900 text-[11px] font-semibold"
                    >
                      {wt.subject}: {wt.topic} ({wt.count})
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Personalised Revision Plan */}
          <div className="p-5 rounded-2xl bg-indigo-50/60 border border-indigo-200 space-y-4">
            <h4 className="font-display font-bold text-base text-indigo-950 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-700" /> {copy.revisionPlanTitle}
            </h4>

            <div className="space-y-2.5">
              {(revisionPlan?.planSteps || []).map((step, i) => (
                <div
                  key={i}
                  className="p-3 rounded-xl bg-white border border-indigo-100 text-xs space-y-1.5"
                >
                  <div className="font-bold text-indigo-800">
                    {step.subject} • {step.resourceType}
                  </div>
                  <p className="text-slate-700">{step.actionText}</p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => navigate('/student-dashboard/subject-progress')}
              className="w-full py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copy.startRevisionBtn} <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
