import React, { FormEvent, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  FileText,
  GraduationCap,
  Languages,
  LoaderCircle,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  aiApi,
  AiCitation,
  AiStatusPayload,
  ApiRequestError,
  BackendUnavailableError,
  getAuthToken,
} from '../services/apiClient';
import {
  BrowserSpeechRecognition,
  getBrowserSpeechRecognitionCtor,
  getSpeechLocaleForLanguage,
  getUnsupportedVoiceRecognitionMessage,
  isSpeechSynthesisAvailable,
  mapVoiceRecognitionError,
  resolveTutorLanguage,
  speakTutorText,
  stopTutorSpeech,
  SupportedTutorLanguage,
} from '../utils/aiTutorSupport';

type TutorMode = 'chat' | 'explain' | 'practice' | 'summary';
type ChatMessage = { role: 'student' | 'tutor'; content: string; citations?: AiCitation[] };

const MODES: { id: TutorMode; label: string; description: string; icon: React.ElementType }[] = [
  { id: 'chat', label: 'Ask your tutor', description: 'Discuss doubts and learn step by step.', icon: BrainCircuit },
  { id: 'explain', label: 'Explain a concept', description: 'Choose how deeply you want to learn.', icon: BookOpen },
  { id: 'practice', label: 'Practice questions', description: 'Generate questions for active revision.', icon: ClipboardList },
  { id: 'summary', label: 'Chapter summary', description: 'Create a focused revision sheet.', icon: FileText },
];

export const AiTutorStudio: React.FC = () => {
  const { student } = useApp();
  const navigate = useNavigate();
  const initialLang = resolveTutorLanguage(student.language);
  const [tutorLanguage, setTutorLanguage] = useState<SupportedTutorLanguage>(initialLang.language);
  const [mode, setMode] = useState<TutorMode>('chat');
  const [subject, setSubject] = useState('');
  const [chapter, setChapter] = useState('');
  const [topic, setTopic] = useState('');
  const [question, setQuestion] = useState('');
  const [depth, setDepth] = useState<'simple' | 'standard' | 'detailed'>('standard');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Challenge'>('Medium');
  const [questionCount, setQuestionCount] = useState(5);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'tutor',
      content: `Hello ${student.name || 'there'}! I'm your ANVIKSHA AI Tutor. Tell me what you're learning, ask a question, or choose one of the learning tools. I'll adapt explanations to ${student.classLevel}.`,
    },
  ]);
  const [conversationId, setConversationId] = useState<string>();
  const [result, setResult] = useState('');
  const [citations, setCitations] = useState<AiCitation[]>([]);
  const [status, setStatus] = useState<AiStatusPayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [voiceMuted, setVoiceMuted] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState('');
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const ttsSupported = isSpeechSynthesisAvailable();

  const context = {
    subject: subject.trim() || undefined,
    chapter: chapter.trim() || undefined,
    topic: topic.trim() || undefined,
    language: tutorLanguage,
    classLevel: student.classLevel,
    stream: student.stream,
    board: student.board,
  };

  useEffect(() => {
    aiApi.getStatus().then(setStatus).catch(() => setStatus(null));
    return () => {
      recognitionRef.current?.stop();
      stopTutorSpeech();
    };
  }, []);

  useEffect(() => {
    const resolved = resolveTutorLanguage(student.language);
    setTutorLanguage(resolved.language);
  }, [student.language]);

  const describeError = (err: unknown) => {
    if (err instanceof BackendUnavailableError) return `${err.message} Check that the project backend is running.`;
    if (err instanceof ApiRequestError) return `${err.message} (${err.code})`;
    return 'Something went wrong. Please try again.';
  };

  const toggleVoiceInput = () => {
    setVoiceNotice('');
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRec = getBrowserSpeechRecognitionCtor();
    if (!SpeechRec) {
      setVoiceNotice(getUnsupportedVoiceRecognitionMessage(tutorLanguage));
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = getSpeechLocaleForLanguage(tutorLanguage);
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript?.trim() || '';
        if (transcript) {
          if (mode === 'chat') {
            setQuestion((prev) => (prev ? `${prev} ${transcript}` : transcript));
          } else {
            setTopic((prev) => (prev ? `${prev} ${transcript}` : transcript));
          }
        }
        setIsRecording(false);
      };
      rec.onerror = (ev) => {
        setIsRecording(false);
        setVoiceNotice(mapVoiceRecognitionError(ev.error, tutorLanguage));
      };
      rec.onend = () => {
        setIsRecording(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setIsRecording(true);
    } catch {
      setIsRecording(false);
      setVoiceNotice('Unable to access microphone. Please check device permissions or type your question.');
    }
  };

  const handleReadAloud = (text: string) => {
    if (!ttsSupported) {
      setVoiceNotice('Audio playback is unavailable in this browser.');
      return;
    }
    setVoiceNotice('');
    speakTutorText(text, tutorLanguage, false);
  };

  const sendChat = async (event: FormEvent) => {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt || busy) return;
    if (!getAuthToken()) {
      setError('Please sign in to your student account before using the AI Tutor.');
      return;
    }
    setQuestion('');
    setError('');
    setMessages((items) => [...items, { role: 'student', content: prompt }]);
    setBusy(true);
    try {
      const response = await aiApi.chat({ conversationId, message: prompt, context });
      setConversationId(response.conversationId);
      setMessages((items) => [...items, { role: 'tutor', content: response.reply, citations: response.citations }]);
      if (!voiceMuted) {
        speakTutorText(response.reply, tutorLanguage, false);
      }
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(false);
    }
  };

  const runTool = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!getAuthToken()) {
      setError('Please sign in to your student account before using the AI Tutor.');
      return;
    }
    if (!subject.trim()) {
      setError('Enter a subject first so the tutor can personalize the result.');
      return;
    }
    if (mode === 'summary' && !chapter.trim()) {
      setError('Enter a chapter name to create a chapter summary.');
      return;
    }
    if (mode === 'explain' && !topic.trim()) {
      setError('Enter the concept or topic you want explained.');
      return;
    }

    setBusy(true);
    setError('');
    setResult('');
    setCitations([]);
    try {
      if (mode === 'explain') {
        const response = await aiApi.explain({ concept: topic.trim(), depth, context });
        setResult(response.explanation);
        setCitations(response.citations);
        if (!voiceMuted) speakTutorText(response.explanation, tutorLanguage, false);
      } else if (mode === 'practice') {
        const response = await aiApi.generateQuestions({
          subject: subject.trim(),
          chapter: [chapter.trim(), topic.trim()].filter(Boolean).join(' — ') || undefined,
          questionType: 'practice',
          difficulty,
          count: questionCount,
          language: tutorLanguage,
        });
        setResult(response.questionsText);
        setCitations(response.citations);
      } else if (mode === 'summary') {
        const response = await aiApi.summarize({
          subject: subject.trim(),
          chapter: chapter.trim(),
          includeFlashcards: true,
          language: tutorLanguage,
        });
        setResult(response.summaryText);
        setCitations(response.citations);
      }
    } catch (err) {
      setError(describeError(err));
    } finally {
      setBusy(false);
    }
  };

  const startNewChat = () => {
    stopTutorSpeech();
    setConversationId(undefined);
    setMessages([{
      role: 'tutor',
      content: `New learning session started. What would you like to understand today, ${student.name || 'student'}?`,
    }]);
    setError('');
    setVoiceNotice('');
  };

  const selectedMode = MODES.find((item) => item.id === mode)!;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('/student-dashboard')}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 p-1 text-xs font-semibold">
              <Languages className="ml-2 h-3.5 w-3.5 text-indigo-300" />
              {(['English', 'Kannada'] as const).map((langOption) => (
                <button
                  key={langOption}
                  type="button"
                  onClick={() => setTutorLanguage(langOption)}
                  className={`rounded-lg px-2.5 py-1 transition ${
                    tutorLanguage === langOption
                      ? 'bg-indigo-500 text-white'
                      : 'text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {langOption === 'Kannada' ? 'ಕನ್ನಡ' : 'English'}
                </button>
              ))}
            </div>
            {ttsSupported && (
              <button
                type="button"
                onClick={() => {
                  setVoiceMuted((muted) => {
                    if (!muted) stopTutorSpeech();
                    return !muted;
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                title={voiceMuted ? 'Enable auto voice readout' : 'Mute voice readout'}
              >
                {voiceMuted ? <VolumeX className="h-3.5 w-3.5 text-slate-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-300" />}
                <span>{voiceMuted ? 'Voice muted' : 'Voice on'}</span>
              </button>
            )}
            <div className="flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-200">
              <span className={`h-2 w-2 rounded-full ${status?.available ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              {status?.available ? `AI online · ${status.provider}` : 'AI service status unavailable'}
            </div>
          </div>
        </header>

        {initialLang.fallbackApplied && initialLang.requestedLanguage && (
          <div role="status" className="mb-6 flex items-start gap-2 rounded-2xl border border-amber-400/25 bg-amber-400/10 p-3.5 text-xs text-amber-100">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <span>
              Language preference "{initialLang.requestedLanguage}" is not currently supported for AI Tutor responses. Falling back cleanly to English (English and Kannada are supported).
            </span>
          </div>
        )}

        <section className="mb-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-400/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-indigo-200">
            <Sparkles className="h-3.5 w-3.5" /> Your personal learning space
          </div>
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <h1 className="text-3xl font-black tracking-tight text-white sm:text-5xl">AI Tutor Studio</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400 sm:text-base">
                Learn at your pace with explanations, voice support, guided practice and chapter revision built around your academic level.
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-200">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  {student.classLevel}{student.stream ? ` · ${student.stream}` : ''}
                </p>
                <p className="text-xs text-slate-400">{student.board} · {tutorLanguage}</p>
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="space-y-3">
            {MODES.map((item) => {
              const Icon = item.icon;
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { setMode(item.id); setError(''); setResult(''); setCitations([]); }}
                  className={`flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition ${
                    active ? 'border-indigo-400/50 bg-indigo-500/15 shadow-lg shadow-indigo-950/30' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07]'
                  }`}
                >
                  <span className={`rounded-xl p-2 ${active ? 'bg-indigo-400/20 text-indigo-200' : 'bg-white/5 text-slate-400'}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-white">{item.label}</span>
                    <span className="mt-1 block text-xs leading-5 text-slate-400">{item.description}</span>
                  </span>
                </button>
              );
            })}
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Study context</p>
              <label className="mt-3 block text-xs font-semibold text-slate-300">Subject</label>
              <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Mathematics" className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-400" />
              <label className="mt-3 block text-xs font-semibold text-slate-300">Chapter</label>
              <input value={chapter} onChange={(e) => setChapter(e.target.value)} placeholder="e.g. Linear Equations" className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-400" />
              <label className="mt-3 block text-xs font-semibold text-slate-300">Topic / concept</label>
              <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Variables" className="mt-1 w-full rounded-xl border border-white/10 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-400" />
            </div>
          </aside>

          <main className="min-h-[620px] overflow-hidden rounded-3xl border border-white/10 bg-slate-900/80 shadow-2xl shadow-black/20">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-7">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-300">Learning workspace</p>
                <h2 className="mt-1 text-lg font-bold text-white">{selectedMode.label}</h2>
              </div>
              {mode === 'chat' && (
                <button type="button" onClick={startNewChat} className="rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/5">
                  New conversation
                </button>
              )}
            </div>

            {mode === 'chat' ? (
              <>
                <div className="flex min-h-[420px] flex-col gap-4 overflow-y-auto p-5 sm:p-7">
                  {messages.map((message, index) => (
                    <div key={`${index}-${message.role}`} className={`max-w-[90%] rounded-2xl p-4 ${message.role === 'student' ? 'ml-auto bg-indigo-600 text-white' : 'mr-auto border border-white/10 bg-white/[0.05] text-slate-200'}`}>
                      <p className="whitespace-pre-wrap text-sm leading-7">{message.content}</p>
                      {message.role === 'tutor' && ttsSupported && (
                        <button
                          type="button"
                          onClick={() => handleReadAloud(message.content)}
                          className="mt-2 inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/10"
                        >
                          <Volume2 className="h-3 w-3" /> Listen
                        </button>
                      )}
                      {message.citations && message.citations.length > 0 && (
                        <div className="mt-3 border-t border-white/10 pt-2 text-xs text-indigo-200">
                          Sources: {message.citations.map((citation) => `${citation.title} (${citation.subject})`).join(' · ')}
                        </div>
                      )}
                    </div>
                  ))}
                  {busy && <div className="mr-auto flex items-center gap-2 text-sm text-slate-400"><LoaderCircle className="h-4 w-4 animate-spin" /> Your tutor is thinking…</div>}
                </div>
                <div className="flex flex-wrap gap-2 border-t border-white/5 px-5 pt-3 text-xs">
                  {[
                    `Explain ${topic.trim() || subject.trim() || 'this topic'} step by step with an example`,
                    `Give me a quick check question for ${student.classLevel}`,
                  ].map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => setQuestion(starter)}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-slate-300 transition hover:bg-white/10"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
                <form onSubmit={sendChat} className="p-4 sm:p-5">
                  <div className="flex gap-2 rounded-2xl border border-white/10 bg-slate-950 p-2 focus-within:border-indigo-400/60">
                    <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={isRecording ? 'Listening… speak your question' : 'Ask a question or tap mic to speak…'} className="min-w-0 flex-1 bg-transparent px-3 text-sm text-white outline-none placeholder:text-slate-500" />
                    <button
                      type="button"
                      onClick={toggleVoiceInput}
                      aria-label={isRecording ? 'Stop voice input' : 'Start voice input'}
                      title={isRecording ? 'Stop listening' : 'Speak your question'}
                      className={`inline-flex items-center justify-center rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                        isRecording
                          ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                          : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    </button>
                    <button type="submit" disabled={busy || !question.trim()} className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50">
                      {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} <span className="hidden sm:inline">Send</span>
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <form onSubmit={runTool} className="space-y-5 p-5 sm:p-7">
                <div className="rounded-2xl border border-indigo-400/15 bg-indigo-400/[0.06] p-4 text-sm leading-6 text-slate-300">
                  {mode === 'explain' && 'Get a clear explanation of a concept, adjusted to your selected depth and academic level.'}
                  {mode === 'practice' && 'Generate a focused set of questions to check your understanding and strengthen recall.'}
                  {mode === 'summary' && 'Build a chapter revision sheet with key ideas and supporting study material.'}
                </div>
                {mode === 'explain' && (
                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-200">Topic to explain</label>
                      <div className="flex gap-2">
                        <input
                          value={topic}
                          onChange={(e) => setTopic(e.target.value)}
                          placeholder="e.g. Photosynthesis or Ohm's Law"
                          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none placeholder:text-slate-600 focus:border-indigo-400"
                        />
                        <button
                          type="button"
                          onClick={toggleVoiceInput}
                          aria-label={isRecording ? 'Stop voice input' : 'Speak topic'}
                          className={`inline-flex items-center justify-center rounded-xl border px-3 py-2.5 text-sm transition ${
                            isRecording
                              ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-200">Explanation depth</label>
                      <div className="flex flex-wrap gap-2">
                        {(['simple', 'standard', 'detailed'] as const).map((item) => (
                          <button key={item} type="button" onClick={() => setDepth(item)} className={`rounded-xl border px-4 py-2 text-sm font-semibold capitalize ${depth === item ? 'border-indigo-400 bg-indigo-500/20 text-indigo-100' : 'border-white/10 text-slate-400 hover:bg-white/5'}`}>{item}</button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                {mode === 'practice' && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-200">Difficulty</label>
                      <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as typeof difficulty)} className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm text-white">
                        <option>Easy</option><option>Medium</option><option>Challenge</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-slate-200">Number of questions</label>
                      <select value={questionCount} onChange={(e) => setQuestionCount(Number(e.target.value))} className="w-full rounded-xl border border-white/10 bg-slate-950 px-3 py-3 text-sm text-white">
                        {[3, 5, 7, 10].map((count) => <option key={count} value={count}>{count} questions</option>)}
                      </select>
                    </div>
                  </div>
                )}
                <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-950/40 transition hover:brightness-110 disabled:opacity-50">
                  {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {busy ? 'Preparing your learning material…' : 'Generate with AI Tutor'}
                </button>
                {result && (
                  <section className="rounded-2xl border border-white/10 bg-slate-950/70 p-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-2 font-bold text-white"><CheckCircle2 className="h-5 w-5 text-emerald-400" /> Your learning material</h3>
                      {ttsSupported && (
                        <button
                          type="button"
                          onClick={() => handleReadAloud(result)}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-white/10"
                        >
                          <Volume2 className="h-3.5 w-3.5" /> Read aloud
                        </button>
                      )}
                    </div>
                    <div className="whitespace-pre-wrap text-sm leading-7 text-slate-300">{result}</div>
                    {citations.length > 0 && <div className="mt-5 border-t border-white/10 pt-3 text-xs text-slate-400">Curriculum references: {citations.map((citation) => `${citation.title} · ${citation.subject}`).join(' | ')}</div>}
                  </section>
                )}
              </form>
            )}

            {voiceNotice && (
              <div role="status" className="mx-5 mb-4 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-xs text-amber-100">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <span>{voiceNotice}</span>
              </div>
            )}
            {error && <div role="alert" className="mx-5 mb-5 flex items-start gap-2 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-200"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}
          </main>
        </div>
        <p className="mt-6 text-center text-xs text-slate-500">ANVIKSHA AI Tutor · Responses can contain mistakes. Verify important academic information with your teacher or textbook.</p>
      </div>
    </div>
  );
};

export default AiTutorStudio;
