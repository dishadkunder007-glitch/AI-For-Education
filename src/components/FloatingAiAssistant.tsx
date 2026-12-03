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
} from 'lucide-react';
import { SubjectItem } from '../types';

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
  attachmentName?: string;
  attachmentPreview?: string;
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
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [attachment, setAttachment] = useState<AttachedFileItem | null>(null);
  const [attachError, setAttachError] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: 'system',
      text: `ANVIKSHA AI Companion (${studentLevelLabel}) ready.\n\n• Use the Microphone for Speech-to-Text voice questions and spoken TTS replies.\n• Use the + button to attach Images, PDFs, or Documents (previewed locally; backend AI processing endpoint not yet connected).`,
    },
  ]);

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
      setVoiceError('Voice recognition (SpeechRecognition API) is not supported in this browser. Please type your question.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'en-IN';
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
          setVoiceError('Microphone permission denied. Please allow microphone access in browser settings.');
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

  const handleQuery = (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q && !attachment) return;

    const sentAttachment = attachment;
    setInput('');
    setAttachment(null);
    setAttachMenuOpen(false);

    const userMsg: ChatMessage = {
      sender: 'user',
      text: q || `Attached file: ${sentAttachment?.name}`,
      attachmentName: sentAttachment?.name,
      attachmentPreview: sentAttachment?.previewUrl,
    };

    // Search actual curriculum chapters for genuine matches
    const qLow = q.toLowerCase();
    let matched: { subj: SubjectItem; chapId: string; title: string; summary: string; formulas: string[] } | null = null;
    if (qLow) {
      for (const s of subjects) {
        for (const c of s.chapters) {
          const hay = `${s.name} ${c.title} ${c.topics.join(' ')} ${c.summary}`.toLowerCase();
          if (hay.includes(qLow) || qLow.split(' ').some((w) => w.length > 3 && hay.includes(w))) {
            matched = {
              subj: s,
              chapId: c.id,
              title: `${s.name} — Ch. ${c.number}: ${c.title}`,
              summary: c.summary,
              formulas: c.keyFormulaOrConcept,
            };
            break;
          }
        }
        if (matched) break;
      }
    }

    let replyText = '';
    if (sentAttachment) {
      replyText += `Attachment "${sentAttachment.name}" (${sentAttachment.sizeLabel}) selected and validated locally.\nNote: AI image/PDF analysis requires backend upload & multimodal AI integration (POST /api/ai/tutor-attachment).\n\n`;
    }

    if (matched) {
      replyText += `Curriculum Match Found (Local Textbook Data):\n${matched.title}\n\nSummary: ${matched.summary}\n\nKey Formulas/Points:\n• ${matched.formulas.join('\n• ')}`;
    } else if (q) {
      replyText += `No exact local curriculum entry matched "${q}".\n\nMissing Integration: Live generative AI Q&A and open-ended doubt solving require connecting a backend AI endpoint (POST /api/ai/tutor).`;
    }

    const sysMsg: ChatMessage = {
      sender: 'system',
      text: replyText.trim(),
      matchedChapter: matched ? { subj: matched.subj, chapId: matched.chapId, title: matched.title } : undefined,
    };

    setMessages((prev) => [...prev, userMsg, sysMsg]);
    speakResponse(sysMsg.text);
  };

  return (
    <>
      <input ref={fileInputRef} type="file" onChange={handleFileChange} className="hidden" />

      {/* Bottom-Right Floating Light-Themed AI Superhero Button */}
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
            className="fixed bottom-22 right-5 z-50 w-[350px] sm:w-[410px] max-w-[calc(100vw-2rem)] bg-white rounded-3xl border border-indigo-200 shadow-2xl overflow-hidden flex flex-col max-h-[78vh]"
          >
            {/* Bright Light Header */}
            <div className="bg-gradient-to-r from-sky-600 via-indigo-600 to-purple-600 text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-amber-200" />
                </div>
                <div>
                  <div className="font-display font-bold text-sm">ANVIKSHA AI Voice &amp; Study Chat</div>
                  <div className="text-[10px] text-sky-100">{studentLevelLabel}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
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

            {/* Honest Backend Integration Notice */}
            <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>AI Backend Not Connected:</strong> Voice &amp; file preview work locally; live LLM &amp; attachment processing require backend API integration.
              </span>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/70">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-2xl text-xs whitespace-pre-line leading-relaxed ${
                    m.sender === 'user'
                      ? 'ml-auto max-w-[85%] bg-indigo-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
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

            {/* Input Row with + Attachment Popover & Mic */}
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
                  placeholder="Ask or tap mic..."
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />

                <button
                  type="button"
                  onClick={toggleRecording}
                  className={`p-2 rounded-xl border cursor-pointer shrink-0 transition ${
                    isRecording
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
                  className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs inline-flex items-center cursor-pointer shrink-0"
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
