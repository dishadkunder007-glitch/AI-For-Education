import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2, Gauge } from 'lucide-react';

interface Props {
  text: string;
  mood: 'happy' | 'moral' | 'adventure' | 'emotional' | 'educational';
}

const MOOD_STYLE: Record<Props['mood'], { label: string; pitch: number; badge: string }> = {
  happy: { label: 'Cheerful Narration', pitch: 1.2, badge: 'bg-amber-100 text-amber-900' },
  moral: { label: 'Warm Moral Narration', pitch: 1.0, badge: 'bg-emerald-100 text-emerald-900' },
  adventure: { label: 'Exciting Adventure Narration', pitch: 1.15, badge: 'bg-sky-100 text-sky-900' },
  emotional: { label: 'Gentle Emotional Narration', pitch: 0.92, badge: 'bg-rose-100 text-rose-900' },
  educational: { label: 'Clear Friendly Narration', pitch: 1.05, badge: 'bg-indigo-100 text-indigo-900' },
};

const SPEEDS = [0.5, 1, 1.5, 2] as const;

export const AudioPlayerBar: React.FC<Props> = ({ text, mood }) => {
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [progress, setProgress] = useState(0);
  const [spokenCharIdx, setSpokenCharIdx] = useState<number>(-1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const charOffsetRef = useRef(0);

  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    setPlaying(false);
    setPaused(false);
    setProgress(0);
    setSpokenCharIdx(-1);
    charOffsetRef.current = 0;
    if (ttsSupported) window.speechSynthesis.cancel();
  }, [text, ttsSupported]);

  useEffect(() => {
    if (!ttsSupported) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      if (list.length > 0 && !selectedVoiceURI) {
        const eng = list.find((v) => v.lang.startsWith('en')) || list[0];
        setSelectedVoiceURI(eng.voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [ttsSupported, selectedVoiceURI]);

  useEffect(() => {
    if (!playing || paused) return;
    const interval = setInterval(() => {
      setProgress((p) => (p >= 98 ? 98 : p + 4 * speed));
    }, 200);
    return () => clearInterval(interval);
  }, [playing, paused, speed]);

  const startSpeech = (rateVal = speed, fromOffset = 0) => {
    if (!ttsSupported) return;
    window.speechSynthesis.cancel();
    const safeOffset = Math.max(0, Math.min(fromOffset, Math.max(0, text.length - 1)));
    const slice = safeOffset > 0 ? text.slice(safeOffset) : text;
    if (!slice.trim()) return;

    const utter = new SpeechSynthesisUtterance(slice);
    utter.rate = rateVal;
    utter.pitch = MOOD_STYLE[mood].pitch;
    const voiceObj = voices.find((v) => v.voiceURI === selectedVoiceURI);
    if (voiceObj) utter.voice = voiceObj;
    utter.onboundary = (ev) => {
      if (typeof ev.charIndex === 'number') {
        const absIdx = safeOffset + ev.charIndex;
        charOffsetRef.current = absIdx;
        setSpokenCharIdx(absIdx);
        if (text.length > 0) {
          setProgress(Math.min(99, Math.round((absIdx / text.length) * 100)));
        }
      }
    };
    utter.onend = () => {
      setPlaying(false);
      setPaused(false);
      setProgress(100);
      setSpokenCharIdx(-1);
      charOffsetRef.current = 0;
    };
    utter.onerror = () => {
      setPlaying(false);
      setPaused(false);
    };
    if (safeOffset === 0) setProgress(5);
    setPlaying(true);
    setPaused(false);
    window.speechSynthesis.speak(utter);
  };

  const handlePlayPause = () => {
    if (!ttsSupported) return;
    if (!playing) {
      startSpeech(speed, 0);
    } else if (!paused) {
      window.speechSynthesis.pause();
      setPaused(true);
    } else {
      window.speechSynthesis.resume();
      setPaused(false);
    }
  };

  const moodMeta = MOOD_STYLE[mood];

  const renderHighlightedText = () => {
    if (spokenCharIdx < 0 || spokenCharIdx >= text.length) {
      return text;
    }
    const before = text.slice(0, spokenCharIdx);
    const rest = text.slice(spokenCharIdx);
    const wordMatch = rest.match(/^\S+/);
    const word = wordMatch ? wordMatch[0] : '';
    const after = rest.slice(word.length);
    return (
      <>
        <span className="text-slate-500">{before}</span>
        <mark className="bg-amber-300 text-slate-950 font-bold rounded px-0.5">{word}</mark>
        <span>{after}</span>
      </>
    );
  };

  return (
    <div className="rounded-2xl bg-sky-50 border-2 border-sky-200 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-sky-700" />
          <span className="font-playful font-bold text-sm text-slate-900">Listen Audio</span>
          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${moodMeta.badge}`}>
            {moodMeta.label}
          </span>
        </div>

        {/* Speed Controls: 0.5x, 1x, 1.5x, 2x */}
        <div className="flex items-center gap-1">
          <Gauge className="w-3.5 h-3.5 text-slate-500 mr-1" />
          {SPEEDS.map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => {
                setSpeed(sp);
                if (playing && !paused) startSpeech(sp, charOffsetRef.current);
              }}
              className={`px-2 py-0.5 rounded-lg text-xs font-bold cursor-pointer ${
                speed === sp ? 'bg-sky-600 text-white' : 'bg-white border border-sky-200 text-slate-700'
              }`}
            >
              {sp}x
            </button>
          ))}
        </div>
      </div>

      {/* Play/Pause + Progress Bar + Voice Selector */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handlePlayPause}
          disabled={!ttsSupported}
          className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-playful font-bold text-xs inline-flex items-center gap-1.5 shadow cursor-pointer disabled:opacity-40"
        >
          {playing && !paused ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          {playing && !paused ? 'Pause' : paused ? 'Resume' : 'Play Audio'}
        </button>

        <div className="flex-1 min-w-[120px] h-2.5 bg-white rounded-full overflow-hidden border border-sky-200">
          <div
            className="h-full bg-gradient-to-r from-sky-500 to-indigo-500 transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>

        {voices.length > 0 && (
          <select
            value={selectedVoiceURI}
            onChange={(e) => setSelectedVoiceURI(e.target.value)}
            aria-label="Select Narration Voice"
            className="max-w-[170px] px-2.5 py-1.5 rounded-xl bg-white border border-sky-200 text-[11px] font-semibold text-slate-700"
          >
            {voices.slice(0, 8).map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="px-3 py-2 rounded-xl bg-white/90 border border-sky-200 text-xs text-slate-700 leading-relaxed">
        {renderHighlightedText()}
      </div>

      <p className="text-[10px] text-slate-500">
        {ttsSupported
          ? 'Uses browser SpeechSynthesis voices & pitch/rate presets (dedicated neural emotional voice models require backend TTS integration).'
          : 'Text-to-Speech is not supported by this browser.'}
      </p>
    </div>
  );
};
