import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StageMascotArtwork } from '../mascots/OriginalMascotCutouts';
import { getStageMascot, resolveMascotName } from '../../config/mascots';
import { FeatureUiLang, getTeachBackMistakeCopy } from '../../i18n/teachBackMistakeStrings';
import {
  TeachBackFinishStageKey,
  useTeachBackSession,
} from '../../hooks/useTeachBackSession';
import { aiApi, authApi, LlmHealthPayload } from '../../services/apiClient';

const FINISH_STEPS: { key: TeachBackFinishStageKey; label: string }[] = [
  { key: 'reading', label: 'Reading your explanation...' },
  { key: 'checking', label: 'Checking the syllabus...' },
  { key: 'preparing', label: 'Preparing your report...' },
];

export const TeachBackFinishProgress: React.FC<{
  stageKey: TeachBackFinishStageKey;
  elapsedSeconds: number;
}> = ({ stageKey, elapsedSeconds }) => {
  const activeIdx = FINISH_STEPS.findIndex((s) => s.key === stageKey);
  return (
    <div
      role="status"
      aria-live="polite"
      className="p-4 rounded-2xl bg-indigo-50/90 border border-indigo-200 space-y-2.5"
    >
      <div className="flex items-center justify-between text-xs font-bold text-indigo-900">
        <span className="inline-flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
          {FINISH_STEPS[activeIdx >= 0 ? activeIdx : 0].label}
        </span>
        <span className="font-mono text-[11px] text-indigo-700">{elapsedSeconds}s elapsed</span>
      </div>
      <div className="grid sm:grid-cols-3 gap-2">
        {FINISH_STEPS.map((step, idx) => {
          const done = activeIdx > idx;
          const active = activeIdx === idx;
          return (
            <div
              key={step.key}
              className={`px-3 py-2 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 ${done
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : active
                    ? 'bg-white border-indigo-300 text-indigo-900 shadow-2xs'
                    : 'bg-slate-50/70 border-slate-200 text-slate-400'
                }`}
            >
              {done ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              ) : active ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600 shrink-0" />
              ) : (
                <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0" />
              )}
              <span className="truncate">{step.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface TeachBackModalProps {
  open: boolean;
  onClose: () => void;
  defaultSubject?: string;
  defaultChapter?: string;
  suggestedConcepts?: string[];
  onReviseSection?: (suggestedSection: string) => void;
}

interface SpeechRecLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export const TeachBackModal: React.FC<TeachBackModalProps> = ({
  open,
  onClose,
  defaultSubject,
  defaultChapter,
  suggestedConcepts = [],
  onReviseSection,
}) => {
  const { student, isOnlineStudent, logout, awardQuestionReward } = useApp();
  const stage = student.category;
  const [lang, setLang] = useState<FeatureUiLang>(
    student.language === 'Kannada' ? 'KN' : 'EN'
  );
  const copy = getTeachBackMistakeCopy(lang, stage);

  const fallbackSubject =
    defaultSubject ||
    (stage === 'early' ? 'General Knowledge' : stage === 'puc' ? 'Physics' : 'Science');
  const fallbackChapter =
    defaultChapter ||
    (stage === 'early' ? 'Animal & Plant Wonders' : stage === 'puc' ? 'Laws of Motion & Electricity' : 'Core Chapter Concepts');
  const concepts =
    suggestedConcepts.length > 0
      ? suggestedConcepts
      : stage === 'early'
        ? ['Why plants need sunlight', 'Shapes and fractions', 'Good moral habits']
        : stage === 'puc'
          ? ['Kirchhoff loop rule', 'Chain rule in differentiation', 'Conservation of momentum']
          : ['Force and atmospheric pressure', 'Linear equations balance', 'Photosynthesis process'];

  const [selectedConcept, setSelectedConcept] = useState(concepts[0]);
  const [customConcept, setCustomConcept] = useState('');
  const [draft, setDraft] = useState('');
  const [lastInputMode, setLastInputMode] = useState<'TEXT' | 'VOICE'>('TEXT');
  const [isRecording, setIsRecording] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const [llmHealth, setLlmHealth] = useState<LlmHealthPayload | null>(null);
  const recRef = useRef<SpeechRecLike | null>(null);
  const isDemoAccount =
    Boolean(student.email?.endsWith('@demo.anviksha.local')) ||
    student.name.includes('(Demo data)');

  const {
    phase,
    session,
    turns,
    report,
    loading,
    streamingReply,
    error,
    maxTurns,
    usedFallback,
    finishStage,
    elapsedSeconds,
    resetSession,
    startSession,
    sendExplanationTurn,
    finishAndEvaluate,
  } = useTeachBackSession();

  useEffect(() => {
    setSelectedConcept(concepts[0]);
    setCustomConcept('');
  }, [defaultSubject, defaultChapter]);

  useEffect(() => {
    if (!open) return;
    aiApi
      .getHealth(false)
      .then((h) => setLlmHealth(h))
      .catch(() => { });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      recRef.current?.stop();
    };
  }, [open, onClose]);

  if (!open) return null;

  const mascotArt = (
    <StageMascotArtwork
      stage={stage}
      mascotName={session?.mascot}
      isTalking={loading}
      isLaughing={phase === 'report'}
    />
  );
  const mascotInfo = getStageMascot(stage);
  const displayMascotName = resolveMascotName(session?.mascot, stage);

  const headerBg =
    stage === 'early'
      ? 'from-amber-500 via-orange-500 to-rose-500'
      : stage === 'puc'
        ? 'from-violet-700 via-indigo-700 to-purple-800'
        : 'from-indigo-600 via-sky-600 to-cyan-600';

  const speakMascotLine = (txt: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(txt.slice(0, 220));
    u.lang = lang === 'KN' ? 'kn-IN' : 'en-IN';
    window.speechSynthesis.speak(u);
  };

  const toggleVoiceInput = () => {
    setMicNote(null);
    if (isRecording) {
      recRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecLike })
        .webkitSpeechRecognition;
    if (!SpeechRec) {
      setMicNote(copy.micUnsupportedHint);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = lang === 'KN' ? 'kn-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setDraft((prev) => (prev ? `${prev} ${transcript}` : transcript));
          setLastInputMode('VOICE');
        }
        setIsRecording(false);
      };
      rec.onerror = (ev) => {
        setIsRecording(false);
        if (ev.error === 'language-not-supported' && lang === 'KN') {
          setMicNote(
            'Kannada voice input (kn-IN) is unsupported on this browser — please type in Kannada or English below. (ಕನ್ನಡ ಧ್ವನಿ ಟೈಪಿಂಗ್ ಲಭ್ಯವಿಲ್ಲ — ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ.)'
          );
        } else {
          setMicNote(copy.micUnsupportedHint);
        }
      };
      rec.onend = () => setIsRecording(false);
      recRef.current = rec;
      rec.start();
      setIsRecording(true);
    } catch {
      setIsRecording(false);
      setMicNote(copy.micUnsupportedHint);
    }
  };

  const handleStart = async () => {
    const activeConcept = customConcept.trim() || selectedConcept;
    await startSession({
      subject: fallbackSubject,
      chapter: fallbackChapter,
      concept: activeConcept,
      language: lang,
      inputMode: 'TEXT',
    });
  };

  const handleSendTurn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || loading) return;
    const text = draft;
    setDraft('');
    await sendExplanationTurn(text, lastInputMode);
    setLastInputMode('TEXT');
  };

  const handleFinish = async () => {
    const result = await finishAndEvaluate();
    if (result && session) {
      // Trigger GamificationHub celebration safely & refresh synced XP/badges
      awardQuestionReward(`teachback-${session.id}`, 1, `Teach-Back Score: ${result.score}%`);
      authApi.me().catch(() => { });
    }
  };

  const scorePct = Math.max(0, Math.min(100, report?.score ?? 0));
  const ringRadius = 40;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (scorePct / 100) * ringCirc;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.teachBackTitle}
      className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-auto">
        {/* Header */}
        <div className={`bg-gradient-to-r ${headerBg} text-white px-6 py-4 flex items-center justify-between gap-3`}>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-white/85 flex items-center gap-2">
              <span>{fallbackSubject} • {student.classLevel}</span>
              {isDemoAccount && (
                <span className="px-2 py-0.5 rounded-full bg-amber-300 text-amber-950 font-extrabold normal-case">
                  Demo data
                </span>
              )}
            </div>
            <h2 className="font-display font-extrabold text-lg sm:text-xl flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-200" /> {copy.teachBackTitle}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {/* EN / KN Toggle */}
            <div className="bg-white/20 p-0.5 rounded-xl flex text-[11px] font-bold" role="group" aria-label="Language switch">
              {(['EN', 'KN'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  disabled={phase === 'chat'}
                  onClick={() => setLang(code)}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer disabled:opacity-70 ${lang === code ? 'bg-white text-slate-900' : 'text-white hover:bg-white/10'
                    }`}
                >
                  {code === 'EN' ? 'EN' : 'ಕನ್ನಡ'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Teach-Back modal"
              className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white cursor-pointer focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {(usedFallback || report?.usedFallback || (llmHealth && !llmHealth.available)) ? (
            <div
              role="status"
              className="px-3.5 py-2 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-2"
            >
              <span className="font-bold">Quick mode: simple feedback</span>
              <span className="text-[11px] text-amber-800">
                {llmHealth && !llmHealth.available
                  ? 'Live AI is offline, using syllabus quick feedback.'
                  : 'Fast syllabus fallback used for responsiveness.'}
              </span>
            </div>
          ) : llmHealth?.slow && llmHealth.typicalLatencyMs ? (
            <div className="px-3.5 py-2 rounded-2xl bg-sky-50 border border-sky-200 text-sky-900 text-xs flex items-center justify-between gap-2">
              <span className="font-semibold">
                Local AI is running slowly (~{Math.round(llmHealth.typicalLatencyMs / 1000)}s per reply).
              </span>
              <span className="text-[11px] text-sky-700">Live progress will stay visible.</span>
            </div>
          ) : null}

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              {!isOnlineStudent && (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    window.location.assign('/login/student');
                  }}
                  className="px-3 py-1 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-[11px] shrink-0 cursor-pointer"
                >
                  Sign in Online
                </button>
              )}
            </div>
          )}

          {phase === 'setup' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="w-24 h-24 flex items-center justify-center shrink-0">{mascotArt}</div>
                <div className="text-center sm:text-left space-y-1">
                  <div className="font-display font-bold text-base text-slate-900">
                    {lang === 'KN' ? mascotInfo.nameKn : mascotInfo.name} —{' '}
                    <span className="text-indigo-700 font-semibold text-xs">
                      {lang === 'KN' ? mascotInfo.roleKn : mascotInfo.role}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {lang === 'KN' ? mascotInfo.personalityLineKn : mascotInfo.personalityLine}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-700">
                    “{lang === 'KN' ? mascotInfo.introKn : mascotInfo.introEn}”
                  </p>
                  <p className="text-xs text-slate-500">{copy.teachBackSubtitle}</p>
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-slate-700">{copy.chooseConceptLabel}</label>
                <div className="flex flex-wrap gap-2">
                  {concepts.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setSelectedConcept(c);
                        setCustomConcept('');
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${selectedConcept === c && !customConcept
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-400'
                        }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={customConcept}
                  onChange={(e) => setCustomConcept(e.target.value)}
                  placeholder={copy.customConceptPlaceholder}
                  aria-label="Custom concept"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={handleStart}
                className="w-full py-3 rounded-2xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-60 text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {copy.startTeachingBtn}
              </button>
            </div>
          )}

          {phase === 'chat' && session && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs bg-indigo-50 px-4 py-2 rounded-xl border border-indigo-100">
                <span className="font-bold text-indigo-900 truncate">
                  {displayMascotName}: "{session.concept}"
                </span>
                <span className="font-mono font-bold text-indigo-700 shrink-0">
                  Turn {session.turnCount} / {maxTurns}
                </span>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-20 shrink-0 hidden sm:flex justify-center pt-1">{mascotArt}</div>
                <div className="flex-1 max-h-64 overflow-y-auto space-y-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                  {turns.map((t) => (
                    <div
                      key={t.id}
                      className={`p-3 rounded-2xl text-xs sm:text-sm leading-relaxed ${t.role === 'STUDENT'
                        ? 'ml-auto max-w-[85%] bg-indigo-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-800'
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1 text-[10px] font-bold opacity-75">
                        <span>{t.role === 'STUDENT' ? student.name : displayMascotName}</span>
                        {t.role === 'MASCOT' && (
                          <button
                            type="button"
                            onClick={() => speakMascotLine(t.content)}
                            aria-label="Read question aloud"
                            className="hover:text-indigo-700 cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {t.content}
                    </div>
                  ))}
                  {loading && streamingReply ? (
                    <div className="p-3 rounded-2xl text-xs sm:text-sm leading-relaxed bg-white border border-indigo-200 text-slate-800">
                      <div className="flex items-center justify-between gap-2 mb-1 text-[10px] font-bold opacity-75">
                        <span>{displayMascotName}</span>
                        <Loader2 className="w-3 h-3 animate-spin text-indigo-600" />
                      </div>
                      {streamingReply}
                    </div>
                  ) : (
                    loading && !finishStage && (
                      <div className="p-2.5 rounded-xl bg-white border border-indigo-100 text-xs text-indigo-700 inline-flex items-center gap-2">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> {displayMascotName} is thinking... ({elapsedSeconds}s)
                      </div>
                    )
                  )}
                </div>
              </div>

              {loading && finishStage && (
                <TeachBackFinishProgress stageKey={finishStage} elapsedSeconds={elapsedSeconds} />
              )}

              {isRecording && (
                <div className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center justify-between">
                  <span>🎙️ {copy.micListenLabel}</span>
                  <button type="button" onClick={toggleVoiceInput} className="underline cursor-pointer">
                    Stop
                  </button>
                </div>
              )}
              {micNote && <div className="text-[11px] text-amber-800 bg-amber-50 px-3 py-1.5 rounded-xl">{micNote}</div>}

              <form onSubmit={handleSendTurn} className="flex items-center gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  disabled={loading || session.turnCount >= maxTurns}
                  placeholder={copy.typeOrSpeakPlaceholder}
                  aria-label="Teach-Back explanation input"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  disabled={loading || session.turnCount >= maxTurns}
                  aria-label="Voice input for Teach-Back"
                  className={`p-2.5 rounded-xl border cursor-pointer ${isRecording ? 'bg-rose-600 text-white border-rose-600' : 'bg-sky-50 text-sky-700 border-sky-200'
                    }`}
                >
                  {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <button
                  type="submit"
                  disabled={loading || !draft.trim() || session.turnCount >= maxTurns}
                  aria-label={copy.sendExplanationBtn}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <Send className="w-4 h-4" /> {copy.sendExplanationBtn}
                </button>
              </form>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={loading || session.turnCount === 0}
                  onClick={handleFinish}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm cursor-pointer"
                >
                  {copy.finishAndEvaluateBtn}
                </button>
              </div>
            </div>
          )}

          {phase === 'report' && report && (
            <div className="space-y-5">
              {/* Score Ring + XP */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50 to-emerald-50 border border-indigo-200 flex flex-col sm:flex-row items-center gap-5">
                <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                  <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r={ringRadius} fill="none" stroke="#E2E8F0" strokeWidth="10" />
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke={scorePct >= 80 ? '#10B981' : scorePct >= 50 ? '#6366F1' : '#F59E0B'}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={ringCirc}
                      strokeDashoffset={ringOffset}
                    />
                  </svg>
                  <span className="absolute font-display font-extrabold text-xl text-slate-900">
                    {scorePct}%
                  </span>
                </div>

                <div className="space-y-2 text-center sm:text-left">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full">
                    <Award className="w-4 h-4" /> +{report.xpAwarded} XP Earned!
                    {report.newlyUnlockedBadges.length > 0 && ` • Unlocked: ${report.newlyUnlockedBadges.join(', ')}`}
                  </div>
                  <p className="text-sm text-slate-800 font-medium">{report.feedbackSummary}</p>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <div className="font-bold text-xs text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> {copy.explainedWellTitle}
                  </div>
                  <ul className="text-xs text-emerald-950 space-y-1 list-disc pl-4">
                    {(report.coveredPoints.length > 0 ? report.coveredPoints : ['Clear intro shared']).map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
                  <div className="font-bold text-xs text-amber-900 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-amber-600" /> {copy.skippedTitle}
                  </div>
                  <ul className="text-xs text-amber-950 space-y-1 list-disc pl-4">
                    {(report.missedPoints.length > 0 ? report.missedPoints : ['None missed!']).map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
                  <div className="font-bold text-xs text-rose-900 flex items-center gap-1.5">
                    <XCircle className="w-4 h-4 text-rose-600" /> {copy.needsFixingTitle}
                  </div>
                  <ul className="text-xs text-rose-950 space-y-1 list-disc pl-4">
                    {(report.incorrectPoints.length > 0 ? report.incorrectPoints : ['No major misconceptions spotted!']).map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                {onReviseSection ? (
                  <button
                    type="button"
                    onClick={() => {
                      onReviseSection(report.suggestedNextSection);
                      onClose();
                    }}
                    className="px-4 py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" /> {copy.revisePartBtn}: {report.suggestedNextSection}
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-slate-600">
                    Suggested revision: {report.suggestedNextSection}
                  </span>
                )}

                <button
                  type="button"
                  onClick={resetSession}
                  className="px-5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> {copy.playAgainBtn}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
