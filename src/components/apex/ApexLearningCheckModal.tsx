import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { ChapterItem, SubjectItem } from '../../types';
import { useApp } from '../../context/AppContext';
import { FeatureUiLang } from '../../i18n/teachBackMistakeStrings';
import {
  apexApi,
  ApexDiagnoseResponse,
  ApexEvaluateResponse,
  ApexMasteryStatus,
  ApexStartResponse,
} from '../../services/apexApi';

interface Props {
  open: boolean;
  onClose: () => void;
  subject: SubjectItem;
  chapter: ChapterItem;
  onOpenQuizTab?: () => void;
}

type ApexStep = 'intro' | 'diagnosis' | 'adaptive' | 'summary';

function getUiStrings(lang: FeatureUiLang) {
  if (lang === 'KN') {
    return {
      title: 'APEX – ಸ್ಮಾರ್ಟ್ ಕಲಿಕಾ ತಪಾಸಣೆ',
      subtitle: 'ಐಚ್ಛಿಕ • ನಿಮ್ಮ ಪಠ್ಯದ ಆಧಾರದ ಮೇಲೆ ತ್ವರಿತ ತಿಳುವಳಿಕೆ ಪರಿಶೀಲನೆ',
      skipBtn: 'ಸದ್ಯಕ್ಕೆ ಬಿಟ್ಟುಬಿಡಿ',
      chooseConcept: 'ಪರಿಕಲ್ಪನೆಯನ್ನು ಆರಿಸಿ:',
      startBtn: 'ತ್ವರಿತ ತಪಾಸಣೆ ಪ್ರಾರಂಭಿಸಿ',
      diagnoseSubmit: 'ಉತ್ತರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ',
      simplerBtn: 'ಇನ್ನೂ ಸರಳ ವಿವರಣೆ',
      exampleBtn: 'ಮತ್ತೊಂದು ಉದಾಹರಣೆ',
      askDoubtBtn: 'ಸಂಶಯ ಕೇಳಿ',
      explainPrompt: 'ಈ ಪರಿಕಲ್ಪನೆಯನ್ನು ನಿಮ್ಮ ಸ್ವಂತ ಮಾತುಗಳಲ್ಲಿ ಸರಳವಾಗಿ ವಿವರಿಸಿ:',
      examplePrompt: 'ದೈನಂದಿನ ಜೀವನದ ಒಂದು ಸಣ್ಣ ಉದಾಹರಣೆ ಬರೆಯಿರಿ (ಐಚ್ಛಿಕ):',
      evaluateBtn: 'ತಿಳುವಳಿಕೆ ಮೌಲ್ಯಮಾಪನ ಮಾಡಿ',
      retryBtn: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
      doneBtn: 'ಮುಗಿಸಿ',
      quizJumpBtn: 'ಅಧ್ಯಾಯ ಕ್ವಿಜ್ ತೆರೆಯಿರಿ',
      anotherBtn: 'ಮತ್ತೊಂದು ವಿಷಯ ಪರಿಶೀಲಿಸಿ',
      recommendationsTitle: 'ಮುಂದಿನ ಕಲಿಕಾ ಶಿಫಾರಸುಗಳು',
      retentionTitle: 'ಪುನರವಲೋಕನ ಜ್ಞಾಪನೆ',
      masteryLabels: {
        MASTERED: 'ಉತ್ತಮ ಹಿಡಿತ',
        DEVELOPING: 'ಸ್ಥಿರ ಪ್ರಗತಿ',
        NEEDS_FOUNDATION: 'ಮೂಲ ಹಂತದ ಬಲವರ್ಧನೆ',
      } as Record<ApexMasteryStatus, string>,
    };
  }
  return {
    title: 'APEX – Smart Learning Check',
    subtitle: 'Optional • Quick curriculum diagnosis, adaptive examples & mastery check',
    skipBtn: 'Skip for now',
    chooseConcept: 'Select a concept to check (mastered topics can be skipped):',
    startBtn: 'Start Quick Diagnosis',
    diagnoseSubmit: 'Check Quick Diagnosis',
    simplerBtn: 'Simpler Explanation',
    exampleBtn: 'Another Example',
    askDoubtBtn: 'Ask Doubt',
    explainPrompt: 'Explain this concept briefly in your own words:',
    examplePrompt: 'Share one real-life example (optional):',
    evaluateBtn: 'Evaluate Deep Understanding',
    retryBtn: 'Retry',
    doneBtn: 'Done',
    quizJumpBtn: 'Open Chapter Quiz',
    anotherBtn: 'Check Another Concept',
    recommendationsTitle: 'Personalised Learning Recommendations',
    retentionTitle: 'Later Retention Check',
    masteryLabels: {
      MASTERED: 'Strong Grasp',
      DEVELOPING: 'Steady Progress',
      NEEDS_FOUNDATION: 'Strengthening Basics',
    } as Record<ApexMasteryStatus, string>,
  };
}

export const ApexLearningCheckModal: React.FC<Props> = ({
  open,
  onClose,
  subject,
  chapter,
  onOpenQuizTab,
}) => {
  const { student, isOnlineStudent, refreshBackendSession } = useApp();
  const [lang, setLang] = useState<FeatureUiLang>(student.language === 'Kannada' ? 'KN' : 'EN');
  const ui = getUiStrings(lang);

  const [step, setStep] = useState<ApexStep>('intro');
  const [selectedTopic, setSelectedTopic] = useState<string>(chapter.topics[0] || chapter.title);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRetryAction, setLastRetryAction] = useState<(() => Promise<void>) | null>(null);

  const [startData, setStartData] = useState<ApexStartResponse | null>(null);
  const [diagAnswers, setDiagAnswers] = useState<Record<string, number>>({});
  const [diagData, setDiagData] = useState<ApexDiagnoseResponse | null>(null);

  const [adaptiveText, setAdaptiveText] = useState('');
  const [exampleText, setExampleText] = useState('');
  const [adaptiveFallback, setAdaptiveFallback] = useState(false);
  const [customDoubt, setCustomDoubt] = useState('');

  const [studentExplanation, setStudentExplanation] = useState('');
  const [realWorldExample, setRealWorldExample] = useState('');
  const [evalData, setEvalData] = useState<ApexEvaluateResponse | null>(null);

  const loadHistoryIntro = async () => {
    if (!isOnlineStudent) return;
    try {
      const h = await apexApi.history({ subject: subject.name, chapterId: chapter.id });
      setStartData((prev) =>
        prev
          ? { ...prev, previousMastery: h.items }
          : {
              subject: subject.name,
              chapterId: chapter.id,
              chapter: chapter.title,
              selectedConcept: chapter.topics[0] || chapter.title,
              language: lang,
              classLevel: student.classLevel,
              board: student.board,
              masteredConcepts: h.items.filter((i) => i.status === 'MASTERED').map((i) => i.concept),
              needsRevisionConcepts: h.items
                .filter((i) => i.status !== 'MASTERED')
                .map((i) => i.concept),
              skipAlreadyMasteredNote: null,
              questions: [],
              citations: [],
              previousMastery: h.items,
            }
      );
    } catch {
      // Non-blocking history preview
    }
  };

  useEffect(() => {
    if (!open) return;
    setStep('intro');
    setSelectedTopic(chapter.topics[0] || chapter.title);
    setError(null);
    setDiagAnswers({});
    setDiagData(null);
    setStudentExplanation('');
    setRealWorldExample('');
    setEvalData(null);
    void loadHistoryIntro();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, chapter.id]);

  if (!open) return null;

  const ensureOnline = async (): Promise<boolean> => {
    if (isOnlineStudent) return true;
    const ok = await refreshBackendSession();
    if (!ok) {
      setError('Please sign in with an online ANVIKSHA student account to save APEX mastery checks.');
      return false;
    }
    return true;
  };

  const handleStartDiagnosis = async () => {
    setError(null);
    const run = async () => {
      if (!(await ensureOnline())) return;
      setLoading(true);
      try {
        const res = await apexApi.start({
          subject: subject.name,
          chapterId: chapter.id,
          chapter: chapter.title,
          topic: selectedTopic,
          availableTopics: chapter.topics,
          chapterQuiz: chapter.quiz.map((q, idx) => ({
            id: `${chapter.id}-q-${idx}`,
            prompt: q.question,
            options: q.options,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
            topic: chapter.topics[idx % Math.max(1, chapter.topics.length)] || chapter.title,
          })),
          language: lang,
        });
        setStartData(res);
        setDiagAnswers({});
        if (res.questions.length === 0) {
          // Move directly to adaptive teaching if no MCQs exist for this topic
          const directTeach = await apexApi.reteach({
            subject: subject.name,
            chapterId: chapter.id,
            chapter: chapter.title,
            concept: res.selectedConcept,
            language: lang,
            mode: 'simpler',
          });
          setAdaptiveText(directTeach.explanation);
          setExampleText(directTeach.example);
          setAdaptiveFallback(directTeach.usedFallback);
          setStep('adaptive');
        } else {
          setStep('diagnosis');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load Quick Diagnosis.');
      } finally {
        setLoading(false);
      }
    };
    setLastRetryAction(() => run);
    await run();
  };

  const handleSubmitDiagnosis = async () => {
    if (!startData) return;
    setError(null);
    const run = async () => {
      setLoading(true);
      try {
        const res = await apexApi.diagnose({
          subject: subject.name,
          chapterId: chapter.id,
          chapter: chapter.title,
          concept: startData.selectedConcept,
          language: lang,
          questions: startData.questions,
          answers: diagAnswers,
        });
        setDiagData(res);
        setAdaptiveText(res.adaptiveExplanation);
        setExampleText(res.simpleExample);
        setAdaptiveFallback(res.usedFallback);
        setStep('adaptive');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to grade diagnosis.');
      } finally {
        setLoading(false);
      }
    };
    setLastRetryAction(() => run);
    await run();
  };

  const handleReteach = async (mode: 'simpler' | 'example' | 'custom') => {
    if (!startData) return;
    if (mode === 'custom' && !customDoubt.trim()) return;
    setError(null);
    const run = async () => {
      setLoading(true);
      try {
        const res = await apexApi.reteach({
          subject: subject.name,
          chapterId: chapter.id,
          chapter: chapter.title,
          concept: startData.selectedConcept,
          language: lang,
          mode,
          studentMessage: mode === 'custom' ? customDoubt.trim() : undefined,
          previousExplanation: adaptiveText,
        });
        setAdaptiveText(res.explanation);
        setExampleText(res.example);
        setAdaptiveFallback(res.usedFallback);
        if (mode === 'custom') setCustomDoubt('');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not fetch alternative explanation.');
      } finally {
        setLoading(false);
      }
    };
    setLastRetryAction(() => run);
    await run();
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startData || !studentExplanation.trim()) return;
    setError(null);
    const run = async () => {
      setLoading(true);
      try {
        const res = await apexApi.evaluate({
          subject: subject.name,
          chapterId: chapter.id,
          chapter: chapter.title,
          concept: startData.selectedConcept,
          language: lang,
          diagnosticScorePct: diagData?.diagnosticScorePct ?? 70,
          diagnosticCorrect: diagData?.diagnosticCorrect ?? 1,
          diagnosticTotal: diagData?.diagnosticTotal ?? 1,
          studentExplanation: studentExplanation.trim(),
          realWorldExample: realWorldExample.trim(),
          availableTopics: chapter.topics,
        });
        setEvalData(res);
        setStep('summary');
        void loadHistoryIntro();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not complete evaluation.');
      } finally {
        setLoading(false);
      }
    };
    setLastRetryAction(() => run);
    await run();
  };

  const previousMastery = startData?.previousMastery || [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ui.title}
      className="fixed inset-0 z-[82] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden my-auto">
        {/* Compact Header aligned with existing ChapterLearningView */}
        <div className="bg-gradient-to-r from-indigo-700 via-sky-700 to-teal-700 text-white px-6 py-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-white/85">
              {subject.name} • {chapter.title}
            </div>
            <h2 className="font-display font-extrabold text-base sm:text-lg flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300" /> {ui.title}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="bg-white/20 p-0.5 rounded-xl flex text-[11px] font-bold"
              role="group"
              aria-label="APEX language toggle"
            >
              {(['EN', 'KN'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    lang === code ? 'bg-white text-slate-900' : 'text-white hover:bg-white/10'
                  }`}
                >
                  {code === 'EN' ? 'EN' : 'ಕನ್ನಡ'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={ui.skipBtn}
              className="px-2.5 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> {ui.skipBtn}
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          <p className="text-xs text-slate-500">{ui.subtitle}</p>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              {lastRetryAction && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void lastRetryAction()}
                  className="px-3 py-1 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> {ui.retryBtn}
                </button>
              )}
            </div>
          )}

          {step === 'intro' && (
            <div className="space-y-4">
              {previousMastery.length > 0 && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="text-xs font-bold text-slate-700">
                    Concept Mastery History ({chapter.title})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {previousMastery.map((item) => (
                      <span
                        key={item.id}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          item.status === 'MASTERED'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : item.status === 'DEVELOPING'
                              ? 'bg-sky-50 border-sky-200 text-sky-800'
                              : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}
                      >
                        {item.concept}: {ui.masteryLabels[item.status]} ({item.overallMasteryPct}%)
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">{ui.chooseConcept}</label>
                <div className="flex flex-wrap gap-2">
                  {(chapter.topics.length > 0 ? chapter.topics : [chapter.title]).map((topic) => {
                    const matched = previousMastery.find(
                      (m) => m.concept.toLowerCase() === topic.toLowerCase()
                    );
                    const mastered = matched?.status === 'MASTERED';
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => setSelectedTopic(topic)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer inline-flex items-center gap-1.5 ${
                          selectedTopic === topic
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-400'
                        }`}
                      >
                        {mastered && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                        {topic}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  {ui.skipBtn}
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleStartDiagnosis()}
                  className="px-5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Target className="w-4 h-4" />}
                  {ui.startBtn}
                </button>
              </div>
            </div>
          )}

          {step === 'diagnosis' && startData && (
            <div className="space-y-4">
              {startData.skipAlreadyMasteredNote && (
                <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
                  {startData.skipAlreadyMasteredNote}
                </div>
              )}

              <div className="space-y-4">
                {startData.questions.map((q, qIdx) => (
                  <div key={q.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="text-[11px] font-bold uppercase text-indigo-700">
                      Quick Check {qIdx + 1} • {q.topic}
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-900">{q.prompt}</p>
                    <div className="grid sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oIdx) => (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => setDiagAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                          className={`text-left px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer transition ${
                            diagAnswers[q.id] === oIdx
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white text-slate-700 border-slate-300 hover:border-indigo-400'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={loading || Object.keys(diagAnswers).length < startData.questions.length}
                  onClick={() => void handleSubmitDiagnosis()}
                  className="px-5 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {ui.diagnoseSubmit}
                </button>
              </div>
            </div>
          )}

          {step === 'adaptive' && startData && (
            <div className="space-y-4">
              {diagData && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1 text-xs text-emerald-950">
                  <div className="font-bold">{diagData.encouragingHeadline}</div>
                  {diagData.prerequisiteGaps.length > 0 && (
                    <div className="text-[11px] text-emerald-800">
                      Focus building blocks: {diagData.prerequisiteGaps.join(', ')}
                    </div>
                  )}
                </div>
              )}

              <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-indigo-900 inline-flex items-center gap-1.5">
                    <Lightbulb className="w-4 h-4 text-amber-500" /> {startData.selectedConcept}
                  </span>
                  {adaptiveFallback && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                      Quick mode: simple feedback
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">{adaptiveText}</p>
                <div className="p-3 rounded-xl bg-white border border-indigo-100 text-xs text-slate-700">
                  {exampleText}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void handleReteach('simpler')}
                    className="px-3 py-1.5 rounded-xl bg-white border border-indigo-300 text-indigo-800 hover:bg-indigo-100 text-xs font-bold cursor-pointer"
                  >
                    {ui.simplerBtn}
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => void handleReteach('example')}
                    className="px-3 py-1.5 rounded-xl bg-white border border-sky-300 text-sky-800 hover:bg-sky-100 text-xs font-bold cursor-pointer"
                  >
                    {ui.exampleBtn}
                  </button>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    value={customDoubt}
                    onChange={(e) => setCustomDoubt(e.target.value)}
                    placeholder={
                      lang === 'KN'
                        ? 'ಯಾವುದಾದರೂ ಚಿಕ್ಕ ಸಂಶಯ ಕೇಳಿ...'
                        : 'Still unsure about a step? Ask here...'
                    }
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                  />
                  <button
                    type="button"
                    disabled={loading || !customDoubt.trim()}
                    onClick={() => void handleReteach('custom')}
                    className="px-3 py-2 rounded-xl bg-indigo-600 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                  >
                    {ui.askDoubtBtn}
                  </button>
                </div>
              </div>

              <form onSubmit={handleEvaluate} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {ui.explainPrompt}
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={studentExplanation}
                    onChange={(e) => setStudentExplanation(e.target.value)}
                    placeholder={
                      lang === 'KN'
                        ? 'ಉದಾ: ನಿಯಮ ಏಕೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ ಎಂದು 1–2 ವಾಕ್ಯಗಳಲ್ಲಿ ಬರೆಯಿರಿ...'
                        : 'Write 1–2 sentences explaining why the rule works...'
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {ui.examplePrompt}
                  </label>
                  <input
                    type="text"
                    value={realWorldExample}
                    onChange={(e) => setRealWorldExample(e.target.value)}
                    placeholder={
                      lang === 'KN'
                        ? 'ಉದಾ: ದಿನನಿತ್ಯದ ವಸ್ತು ಅಥವಾ ಲೆಕ್ಕದ ಉದಾಹರಣೆ...'
                        : 'e.g., Sharing sweets equally or balancing a scale...'
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={loading || !studentExplanation.trim()}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    {ui.evaluateBtn}
                  </button>
                </div>
              </form>
            </div>
          )}

          {step === 'summary' && evalData && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50 to-emerald-50 border border-indigo-200 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-white border border-indigo-200 text-indigo-900 text-xs font-extrabold">
                    {ui.masteryLabels[evalData.record.status]} • {evalData.record.overallMasteryPct}%
                  </span>
                  {evalData.usedFallback && (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                      Quick mode: simple feedback
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-800 font-medium">
                  {evalData.feedbackSummary}
                </p>
              </div>

              <div className="grid sm:grid-cols-3 gap-2.5 text-xs">
                {[
                  { label: 'Concept Clarity', value: evalData.record.conceptUnderstanding },
                  { label: 'Logical Reasoning', value: evalData.record.logicalReasoning },
                  { label: 'Real-World Link', value: evalData.record.realWorldApplication },
                ].map((metric) => (
                  <div key={metric.label} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="flex justify-between font-bold text-slate-700">
                      <span>{metric.label}</span>
                      <span>{metric.value}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full"
                        style={{ width: `${Math.min(100, Math.max(5, metric.value))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
                <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">
                    {ui.retentionTitle} ({evalData.record.nextReviewAt.slice(0, 10)})
                  </div>
                  <p>{evalData.record.retentionCheckPrompt}</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5 text-xs">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-indigo-600" /> {ui.recommendationsTitle}
                </div>
                <div className="text-slate-700">
                  <strong>Next Concept:</strong> {evalData.nextConceptSuggestion}
                </div>
                {evalData.recommendedPracticeQuestions.length > 0 && (
                  <div className="space-y-1">
                    <div className="font-bold text-slate-700 flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5 text-emerald-600" /> Recommended Practice:
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-slate-600">
                      {evalData.recommendedPracticeQuestions.map((pq) => (
                        <li key={pq.id}>
                          {pq.prompt} <span className="text-slate-400">({pq.difficulty})</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStep('intro');
                    setEvalData(null);
                    setDiagData(null);
                    setStudentExplanation('');
                    setRealWorldExample('');
                  }}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  {ui.anotherBtn}
                </button>
                <div className="flex items-center gap-2">
                  {onOpenQuizTab && (
                    <button
                      type="button"
                      onClick={onOpenQuizTab}
                      className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      {ui.quizJumpBtn} <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                  >
                    {ui.doneBtn}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
