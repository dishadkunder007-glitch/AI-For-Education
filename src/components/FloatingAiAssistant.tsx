import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bot,
  X,
  Send,
  AlertTriangle,
  BookOpen,
  Sparkles,
  Mic,
  MicOff,
  Plus,
  Image as ImageIcon,
  FileText,
  Paperclip,
  Volume2,
  VolumeX,
  Trash2,
  Loader2,
  History,
  MessageSquarePlus,
  CheckCircle2,
} from 'lucide-react';
import { SubjectItem } from '../types';
import { useApp } from '../context/AppContext';
import {
  aiApi,
  AiCitation,
  AiConversationSummary,
  AiStatusPayload,
  ApiRequestError,
  BackendUnavailableError,
  getAuthToken,
  LlmHealthPayload,
} from '../services/apiClient';

interface Props {
  studentLevelLabel: string;
  subjects: SubjectItem[];
  onOpenChapter?: (subj: SubjectItem, chapterId: string) => void;
}

interface AttachedFileItem {
  file: File;
  name: string;
  sizeLabel: string;
  kind: 'image' | 'pdf' | 'doc';
  previewUrl?: string;
}

interface ChatMessage {
  sender: 'user' | 'system';
  text: string;
  isError?: boolean;
  isFallback?: boolean;
  attachmentName?: string;
  attachmentPreview?: string;
  citations?: AiCitation[];
  toolsUsed?: string[];
  modelInfo?: string;
  matchedChapter?: { subj: SubjectItem; chapId: string; title: string };
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

const ALLOWED_MIME = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export const FloatingAiAssistant: React.FC<Props> = ({
  studentLevelLabel,
  subjects,
  onOpenChapter,
}) => {
  const { student } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [attachment, setAttachment] = useState<AttachedFileItem | null>(null);
  const [attachError, setAttachError] = useState<string | null>(null);

  const [sending, setSending] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [streamPhase, setStreamPhase] = useState<'thinking' | 'tools' | 'streaming'>('thinking');
  const [aiStatus, setAiStatus] = useState<AiStatusPayload | null>(null);
  const [llmHealth, setLlmHealth] = useState<LlmHealthPayload | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [conversations, setConversations] = useState<AiConversationSummary[]>([]);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const initialGreeting: ChatMessage = {
    sender: 'system',
    text: `ANVIKSHA AI Tutor (${studentLevelLabel}) ready.\n\n• Ask conceptual doubts, generate ${student.classLevel} practice quizzes, summarize chapters, or request bilingual English + Kannada explanations.\n• Use Microphone for Speech-to-Text voice questions and + to attach notes.`,
  };

  const [messages, setMessages] = useState<ChatMessage[]>([initialGreeting]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending, streamingText]);

  useEffect(() => {
    if (!open) return;
    aiApi
      .getStatus()
      .then((status) => {
        setAiStatus(status);
        setStatusError(null);
      })
      .catch((err) => {
        setAiStatus(null);
        setStatusError(
          err instanceof Error
            ? err.message
            : 'Unable to reach ANVIKSHA AI backend status endpoint.'
        );
      });

    aiApi
      .getHealth(false)
      .then((health) => setLlmHealth(health))
      .catch(() => { });

    if (getAuthToken()) {
      aiApi
        .listConversations()
        .then((list) => setConversations(list))
        .catch(() => { });
    }
  }, [open]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      window.speechSynthesis?.cancel();
      if (attachment?.previewUrl) URL.revokeObjectURL(attachment.previewUrl);
    };
  }, [attachment]);

  const speakResponse = (text: string) => {
    if (voiceMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.slice(0, 260));
    utter.rate = 1.0;
    window.speechSynthesis.speak(utter);
  };

  const toggleRecording = () => {
    setVoiceError(null);
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => BrowserSpeechRecognition }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => BrowserSpeechRecognition }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceError(
        student.language === 'Kannada'
          ? 'Kannada/voice typing (SpeechRecognition API) is not supported on this browser — please type in Kannada or English below. (ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಟೈಪಿಂಗ್ ಲಭ್ಯವಿಲ್ಲ — ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.)'
          : 'Voice recognition (SpeechRecognition API) is not supported in this browser. Please type your question.'
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = student.language === 'Kannada' ? 'kn-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
        setIsRecording(false);
      };
      rec.onerror = (ev) => {
        setIsRecording(false);
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          setVoiceError('Microphone permission denied. Please allow microphone access or type your question below.');
        } else if (ev.error === 'language-not-supported') {
          setVoiceError(
            student.language === 'Kannada'
              ? 'Kannada voice input (kn-IN) is not supported on this device/browser — please type in Kannada or English below.'
              : 'Selected voice language is not supported on this browser — please type below.'
          );
        } else {
          setVoiceError(`Voice input stopped (${ev.error}). You can type your question below.`);
        }
      };
      rec.onend = () => {
        setIsRecording(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setIsRecording(true);
    } catch {
      setIsRecording(false);
      setVoiceError('Unable to access microphone. Please check device permissions.');
    }
  };

  const openFilePicker = (accept: string) => {
    setAttachMenuOpen(false);
    setAttachError(null);
    if (fileInputRef.current) {
      fileInputRef.current.accept = accept;
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAttachError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const extValid = /\.(png|jpe?g|webp|pdf|txt|docx?)$/i.test(file.name);
    if (!ALLOWED_MIME.includes(file.type) && !extValid) {
      setAttachError(`Unsupported file "${file.name}". Allowed: Images (PNG/JPG/WEBP), PDF, TXT, DOC/DOCX.`);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setAttachError(`File "${file.name}" exceeds the 5 MB limit.`);
      return;
    }

    if (attachment?.previewUrl) {
      URL.revokeObjectURL(attachment.previewUrl);
    }

    const isImg = file.type.startsWith('image/') || /\.(png|jpe?g|webp)$/i.test(file.name);
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    const sizeLabel =
      file.size < 1024 * 1024
        ? `${Math.max(1, Math.round(file.size / 1024))} KB`
        : `${(file.size / (1024 * 1024)).toFixed(1)} MB`;

    setAttachment({
      file,
      name: file.name,
      sizeLabel,
      kind: isImg ? 'image' : isPdf ? 'pdf' : 'doc',
      previewUrl: isImg ? URL.createObjectURL(file) : undefined,
    });
  };

  const removeAttachment = () => {
    if (attachment?.previewUrl) URL.revokeObjectURL(attachment.previewUrl);
    setAttachment(null);
    setAttachError(null);
  };

  const findMatchedChapter = (query: string) => {
    const qLow = query.toLowerCase();
    for (const s of subjects) {
      for (const c of s.chapters) {
        const hay = `${s.name} ${c.title} ${c.topics.join(' ')} ${c.summary}`.toLowerCase();
        if (hay.includes(qLow) || qLow.split(' ').some((w) => w.length > 3 && hay.includes(w))) {
          return {
            subj: s,
            chapId: c.id,
            title: `${s.name} — Ch. ${c.number}: ${c.title}`,
          };
        }
      }
    }
    return undefined;
  };

  const sendMessageToAgent = async (promptText: string) => {
    const q = promptText.trim();
    if ((!q && !attachment) || sending) return;

    const sentAttachment = attachment;
    setInput('');
    setAttachment(null);
    setAttachMenuOpen(false);

    const userMsg: ChatMessage = {
      sender: 'user',
      text: q || `Analyze attached file: ${sentAttachment?.name}`,
      attachmentName: sentAttachment?.name,
      attachmentPreview: sentAttachment?.previewUrl,
    };
    setMessages((prev) => [...prev, userMsg]);

    if (!getAuthToken()) {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'system',
          isError: true,
          text: 'Please sign in with an online ANVIKSHA Student account to start a live LLM-powered tutoring session.',
        },
      ]);
      return;
    }

    const matchedChapter = q ? findMatchedChapter(q) : undefined;
    setSending(true);
    setStreamingText('');
    setStreamPhase('thinking');
    try {
      const res = await aiApi.chatStream(
        {
          conversationId,
          message: q || `Please review my attached file ${sentAttachment?.name}`,
          attachment: sentAttachment?.file,
          context: {
            classLevel: student.classLevel,
            board: student.board,
            stream: student.stream,
            language: student.language,
            subject: matchedChapter?.subj.name,
            chapter: matchedChapter?.title,
          },
        },
        {
          onMeta: (meta) => {
            if (meta.conversationId) setConversationId(meta.conversationId);
          },
          onStatus: (st) => {
            if (st.phase === 'tools' || st.phase === 'streaming' || st.phase === 'thinking') {
              setStreamPhase(st.phase);
            }
          },
          onToken: (delta) => {
            setStreamPhase('streaming');
            setStreamingText((prev) => prev + delta);
          },
        }
      );

      setConversationId(res.conversationId);
      const assistantMsg: ChatMessage = {
        sender: 'system',
        text: res.reply,
        citations: res.citations,
        toolsUsed: res.toolsUsed,
        modelInfo: `${res.provider} / ${res.model}`,
        matchedChapter,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      speakResponse(res.reply);
      aiApi.listConversations().then(setConversations).catch(() => { });
    } catch (err) {
      const isTimeoutOrDown =
        err instanceof BackendUnavailableError ||
        (err instanceof ApiRequestError &&
          (err.status === 503 || err.status === 504 || err.status === 408));
      if (isTimeoutOrDown) {
        const chap = matchedChapter
          ? matchedChapter.subj.chapters.find((c) => c.id === matchedChapter.chapId)
          : subjects[0]?.chapters[0];
        const subjName = matchedChapter?.subj.name || subjects[0]?.name || 'your syllabus';
        const fallbackText = chap
          ? student.language === 'Kannada'
            ? `ತ್ವರಿತ ಸಲಹೆ (${subjName} — ${chap.title}):\n${chap.summary}\nಪ್ರಮುಖ ವಿಷಯಗಳು: ${chap.topics.slice(0, 3).join(', ')}.`
            : `Quick syllabus overview (${subjName} — ${chap.title}):\n${chap.summary}\nKey topics: ${chap.topics.slice(0, 3).join(', ')}.`
          : student.language === 'Kannada'
            ? 'AI ಮಾದರಿ ಸದ್ಯ ಲಭ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪಠ್ಯದ ಅಧ್ಯಾಯ ಸಾರಾಂಶವನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.'
            : 'Live AI is temporarily offline or slow. Review the matching chapter summary cards and try again shortly.';
        setMessages((prev) => [
          ...prev,
          {
            sender: 'system',
            isFallback: true,
            text: fallbackText,
            matchedChapter,
          },
        ]);
      } else {
        const errText =
          err instanceof ApiRequestError
            ? `AI Service Error (${err.code}): ${err.message}`
            : 'AI Tutor encountered an unexpected error.';
        setMessages((prev) => [...prev, { sender: 'system', isError: true, text: errText }]);
      }
    } finally {
      setStreamingText('');
      setSending(false);
    }
  };

  const handleQuery = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessageToAgent(input);
  };

  const handleLoadConversation = async (id: string) => {
    try {
      const detail = await aiApi.getConversation(id);
      setConversationId(detail.id);
      setHistoryOpen(false);
      setMessages(
        detail.messages.map((m) => ({
          sender: m.role === 'user' ? 'user' : 'system',
          text: m.content,
          attachmentName: m.attachmentName || undefined,
          citations: m.citationsJson || undefined,
          toolsUsed: m.toolCallsJson || undefined,
        }))
      );
    } catch {
      setHistoryOpen(false);
    }
  };

  const handleDeleteConversation = async (id: string) => {
    try {
      await aiApi.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (conversationId === id) {
        setConversationId(undefined);
        setMessages([initialGreeting]);
      }
    } catch {
      // ignore delete error quietly
    }
  };

  const startNewChat = () => {
    setConversationId(undefined);
    setMessages([initialGreeting]);
    setHistoryOpen(false);
  };

  const quickSubject = subjects[0]?.name || 'Science';

  return (
    <>
      <input ref={fileInputRef} type="file" onChange={handleFileChange} className="hidden" />

      {/* Bottom-Right Floating Light-Themed AI Button */}
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.94 }}
        aria-label="Open Floating AI Learning Assistant"
        className="fixed bottom-5 right-5 z-40 w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-500 via-indigo-500 to-purple-500 text-white shadow-xl shadow-indigo-500/30 border-2 border-white flex items-center justify-center cursor-pointer"
      >
        {open ? <X className="w-6 h-6" /> : <Bot className="w-7 h-7" />}
        {!open && (
          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white animate-pulse" />
        )}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-22 right-5 z-50 w-[355px] sm:w-[420px] max-w-[calc(100vw-2rem)] bg-white rounded-3xl border border-indigo-200 shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-sky-600 via-indigo-600 to-purple-600 text-white px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 text-amber-200" />
                </div>
                <div className="truncate">
                  <div className="font-display font-bold text-sm truncate">
                    ANVIKSHA AI Tutor
                  </div>
                  <div className="text-[10px] text-sky-100 truncate">{studentLevelLabel}</div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={startNewChat}
                  className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                  title="Start New Conversation"
                >
                  <MessageSquarePlus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryOpen((v) => !v)}
                  className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                  title="Saved Conversations"
                >
                  <History className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVoiceMuted((m) => {
                      if (!m) window.speechSynthesis?.cancel();
                      return !m;
                    });
                  }}
                  className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                  title={voiceMuted ? 'Unmute AI voice' : 'Mute AI voice'}
                >
                  {voiceMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Live AI / RAG Connection Banner */}
            {statusError ? (
              <div className="px-4 py-2 bg-rose-50 border-b border-rose-200 text-[11px] text-rose-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>
                  <strong>AI Backend Offline:</strong> {statusError}
                </span>
              </div>
            ) : aiStatus && !aiStatus.available ? (
              <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Quick mode: simple feedback</strong> — LLM ({aiStatus.provider}) offline:{' '}
                  {aiStatus.reason || 'Configure Ollama or API credentials on backend.'}
                </span>
              </div>
            ) : aiStatus?.available ? (
              <div className="px-4 py-1.5 bg-emerald-50 border-b border-emerald-200 text-[11px] text-emerald-900 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold truncate">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  Live LLM: {aiStatus.provider} ({aiStatus.model})
                  {llmHealth?.slow && llmHealth.typicalLatencyMs
                    ? ` • ~${Math.round(llmHealth.typicalLatencyMs / 1000)}s slow`
                    : ''}
                </span>
                {aiStatus.rag && (
                  <span className="text-[10px] font-bold text-emerald-700 shrink-0">
                    RAG: {aiStatus.rag.chunksIndexed} chunks
                  </span>
                )}
              </div>
            ) : null}

            {/* Saved Conversation History Drawer */}
            {historyOpen && (
              <div className="max-h-48 overflow-y-auto bg-indigo-50/70 border-b border-indigo-200 p-3 space-y-1.5">
                <div className="text-[10px] font-bold uppercase text-indigo-800">
                  Recent Saved Conversations
                </div>
                {conversations.length === 0 ? (
                  <div className="text-xs text-slate-500">No saved conversations yet.</div>
                ) : (
                  conversations.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-xl border border-indigo-100 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => handleLoadConversation(c.id)}
                        className="text-left flex-1 truncate font-semibold text-slate-800 hover:text-indigo-700 cursor-pointer"
                      >
                        {c.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteConversation(c.id)}
                        className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                        title="Delete conversation"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Quick Contextual Educational Action Pills */}
            <div className="px-3 py-1.5 bg-white border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto text-[10px] font-bold">
              <button
                type="button"
                disabled={sending}
                onClick={() =>
                  void sendMessageToAgent(`Explain key concepts from my ${quickSubject} syllabus simply with an example.`)
                }
                className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-800 border border-sky-200 hover:bg-sky-100 whitespace-nowrap cursor-pointer"
              >
                Explain Concept
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={() =>
                  void sendMessageToAgent(`Generate 3 ${student.classLevel} ${quickSubject} MCQs with answers and explanations.`)
                }
                className="px-2.5 py-1 rounded-full bg-purple-50 text-purple-800 border border-purple-200 hover:bg-purple-100 whitespace-nowrap cursor-pointer"
              >
                Practice Quiz
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={() =>
                  void sendMessageToAgent('Check my progress and recommend what topic I should study or revise next.')
                }
                className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 whitespace-nowrap cursor-pointer"
              >
                Next Topic Guide
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/70">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-2xl text-xs whitespace-pre-line leading-relaxed ${m.sender === 'user'
                      ? 'ml-auto max-w-[85%] bg-indigo-600 text-white'
                      : m.isError
                        ? 'bg-rose-50 border border-rose-200 text-rose-900'
                        : m.isFallback
                          ? 'bg-amber-50/90 border border-amber-200 text-slate-800'
                          : 'bg-white border border-slate-200 text-slate-800'
                    }`}
                >
                  {m.isFallback && (
                    <div className="mb-1.5 inline-block px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-950 text-[10px] font-bold">
                      Quick mode: simple feedback
                    </div>
                  )}
                  {m.attachmentPreview && (
                    <img
                      src={m.attachmentPreview}
                      alt={m.attachmentName || 'Attachment'}
                      className="max-h-32 rounded-xl mb-2 border border-white/20"
                    />
                  )}
                  {m.attachmentName && !m.attachmentPreview && (
                    <div className="mb-1.5 px-2.5 py-1 rounded-lg bg-black/15 text-[11px] font-semibold inline-flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" /> {m.attachmentName}
                    </div>
                  )}
                  <div>{m.text}</div>

                  {m.citations && m.citations.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-100 space-y-1 text-[10px] text-slate-600">
                      <div className="font-bold text-indigo-700">Verified ANVIKSHA Sources:</div>
                      {m.citations.slice(0, 3).map((cit, cIdx) => (
                        <div key={cIdx} className="truncate">
                          • {cit.title} ({Math.round(cit.similarity * 100)}% match)
                        </div>
                      ))}
                    </div>
                  )}

                  {m.toolsUsed && m.toolsUsed.length > 0 && (
                    <div className="mt-1 text-[10px] text-slate-400">
                      Tools: {m.toolsUsed.join(', ')}
                    </div>
                  )}

                  {m.matchedChapter && onOpenChapter && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenChapter(m.matchedChapter!.subj, m.matchedChapter!.chapId);
                        setOpen(false);
                      }}
                      className="mt-2.5 w-full py-1.5 px-3 rounded-xl bg-indigo-50 text-indigo-700 font-bold inline-flex items-center justify-center gap-1 hover:bg-indigo-100 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" /> Open Chapter
                    </button>
                  )}
                </div>
              ))}

              {sending && streamingText ? (
                <div className="p-3.5 rounded-2xl text-xs sm:text-sm whitespace-pre-line leading-relaxed max-w-[92%] bg-white text-slate-800 border border-indigo-200 shadow-xs">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-700 mb-1">
                    <Loader2 className="w-3 h-3 animate-spin" /> ANVIKSHA AI streaming...
                  </div>
                  {streamingText}
                </div>
              ) : (
                sending && (
                  <div className="p-3 rounded-2xl bg-white border border-indigo-200 text-xs text-indigo-700 inline-flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {streamPhase === 'tools'
                      ? 'Checking curriculum & student progress...'
                      : 'Retrieving syllabus context & thinking...'}
                  </div>
                )
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Error / Recording Status Bars */}
            {isRecording && (
              <div className="px-4 py-1.5 bg-rose-50 border-t border-rose-200 text-rose-700 text-[11px] font-bold flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                  Listening... Speak your educational question
                </span>
                <button type="button" onClick={toggleRecording} className="underline cursor-pointer">
                  Stop
                </button>
              </div>
            )}
            {voiceError && (
              <div className="px-4 py-1.5 bg-rose-50 border-t border-rose-200 text-rose-700 text-[11px]">
                {voiceError}
              </div>
            )}
            {attachError && (
              <div className="px-4 py-1.5 bg-rose-50 border-t border-rose-200 text-rose-700 text-[11px]">
                {attachError}
              </div>
            )}

            {/* Selected Attachment Preview */}
            {attachment && (
              <div className="px-3 py-2 bg-indigo-50 border-t border-indigo-200 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  {attachment.previewUrl ? (
                    <img
                      src={attachment.previewUrl}
                      alt={attachment.name}
                      className="w-10 h-10 rounded-lg object-cover border border-indigo-200 shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-lg bg-white border border-indigo-200 flex items-center justify-center text-indigo-700 shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                  )}
                  <div className="truncate text-xs">
                    <div className="font-bold text-slate-900 truncate">{attachment.name}</div>
                    <div className="text-[10px] text-slate-500">{attachment.sizeLabel} • Ready</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={removeAttachment}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100 cursor-pointer"
                  title="Remove attachment"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Input Row */}
            <div className="relative p-3 border-t border-slate-200 bg-white">
              {attachMenuOpen && (
                <div className="absolute bottom-full left-3 mb-2 w-56 bg-white rounded-2xl border border-slate-200 shadow-xl p-1.5 space-y-1 z-50 text-xs">
                  <button
                    type="button"
                    onClick={() => openFilePicker('image/png,image/jpeg,image/webp')}
                    className="w-full px-3 py-2 rounded-xl hover:bg-sky-50 text-slate-800 font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4 text-sky-600" /> Upload Image
                  </button>
                  <button
                    type="button"
                    onClick={() => openFilePicker('application/pdf')}
                    className="w-full px-3 py-2 rounded-xl hover:bg-rose-50 text-slate-800 font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-rose-600" /> Upload PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => openFilePicker('.txt,.doc,.docx,application/pdf,image/*')}
                    className="w-full px-3 py-2 rounded-xl hover:bg-indigo-50 text-slate-800 font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Paperclip className="w-4 h-4 text-indigo-600" /> Upload Document / File
                  </button>
                </div>
              )}

              <form onSubmit={handleQuery} className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAttachMenuOpen((v) => !v)}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 cursor-pointer shrink-0"
                  title="Attach Image, PDF, or Document"
                  aria-label="Add attachment"
                >
                  <Plus className="w-4 h-4" />
                </button>

                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={sending}
                  placeholder="Ask or tap mic..."
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-50"
                />

                <button
                  type="button"
                  onClick={toggleRecording}
                  className={`p-2 rounded-xl border cursor-pointer shrink-0 transition ${isRecording
                      ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                      : 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'
                    }`}
                  title={isRecording ? 'Stop voice input' : 'Start voice input'}
                  aria-label="Voice input"
                >
                  {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>

                <button
                  type="submit"
                  disabled={sending}
                  className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold text-xs inline-flex items-center cursor-pointer shrink-0"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
