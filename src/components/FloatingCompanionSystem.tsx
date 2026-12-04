import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Volume2, VolumeX, Sparkles, X, GraduationCap } from 'lucide-react';
import { TeachBackModal } from './teachback/TeachBackModal';
import {
  RabbitCutout,
  SheruBhaiCutout,
} from './kids/PdfCartoonCutouts';
import { PoliceCutout, DoctorCutout } from './puc/PdfPucCutouts';
import {
  AdvocateCutout,
  AnanyaCutout,
  ChintuCutout,
  EngineerCutout,
  GajjuCutout,
  KavyaCutout,
  MeeraCutout,
  MithuCutout,
  RohanCutout,
  ScientistCutout,
  TinkuCutout,
  VikramCutout,
} from './mascots/OriginalMascotCutouts';

export interface CompanionConfig {
  id: string;
  name: string;
  role: string;
  greeting: string;
  messages: string[];
  initialPos: { xPct: number; yPct: number };
  bubbleColor: string;
  artType:
  | 'chintu'
  | 'vikram'
  | 'ananya'
  | 'sheru'
  | 'rabbit'
  | 'gajju'
  | 'mithu'
  | 'tinku'
  | 'kavya'
  | 'rohan'
  | 'meera'
  | 'police'
  | 'doctor'
  | 'engineer'
  | 'scientist'
  | 'advocate'
  // Legacy aliases retained for backwards compatibility — all map to original SVG mascots
  | 'tom-jerry'
  | 'shinchan'
  | 'doraemon'
  | 'batman'
  | 'superman'
  | 'ironman'
  | 'researcher';
}

interface Props {
  companions: CompanionConfig[];
  showWelcomeOnMount?: boolean;
  onActionClick?: (companionId: string) => void;
  actionLabel?: string;
  variant?: 'cutout' | 'standard';
}

/** Full-body original 3D-shaded SVG character artwork (head, blinking eyes, expressions, torso/costume, hands, legs, feet) */
const FullBodyCharacterSvg: React.FC<{
  artType: CompanionConfig['artType'];
  isTalking: boolean;
  isLaughing: boolean;
  variant?: 'cutout' | 'standard';
}> = ({ artType, isTalking, isLaughing, variant = 'standard' }) => {
  if (
    artType === 'chintu' ||
    artType === 'tom-jerry' ||
    artType === 'shinchan' ||
    artType === 'doraemon'
  ) {
    return <ChintuCutout isTalking={isTalking} isLaughing={isLaughing} />;
  }
  if (
    artType === 'vikram' ||
    artType === 'batman' ||
    artType === 'superman' ||
    artType === 'ironman'
  ) {
    return <VikramCutout isTalking={isTalking} isLaughing={isLaughing} />;
  }
  if (artType === 'ananya' || artType === 'researcher') {
    return <AnanyaCutout isTalking={isTalking} isLaughing={isLaughing} />;
  }
  if (artType === 'rabbit') {
    return <RabbitCutout isTalking={isTalking} isLaughing={isLaughing} />;
  }
  if (artType === 'sheru' && variant === 'cutout') {
    return <SheruBhaiCutout isTalking={isTalking} isLaughing={isLaughing} />;
  }
  if (artType === 'gajju') {
    return <GajjuCutout isTalking={isTalking} isLaughing={isLaughing} />;
  }
  if (artType === 'mithu') {
    return <MithuCutout isTalking={isTalking} isLaughing={isLaughing} />;
  }
  if (artType === 'tinku') {
    return <TinkuCutout isTalking={isTalking} isLaughing={isLaughing} />;
  }
  if (artType === 'kavya') {
    return <KavyaCutout isTalking={isTalking} isLaughing={isLaughing} />;
  }
  if (artType === 'rohan') {
    return <RohanCutout isTalking={isTalking} isLaughing={isLaughing} />;
  }
  if (artType === 'meera') {
    return <MeeraCutout isTalking={isTalking} isLaughing={isLaughing} />;
  }
  if (artType === 'police') {
    return <PoliceCutout isTalking={isTalking} isLaughing={isLaughing} />;
  }
  if (artType === 'doctor') {
    return <DoctorCutout isTalking={isTalking} isLaughing={isLaughing} />;
  }
  if (artType === 'engineer') {
    return <EngineerCutout isTalking={isTalking} isLaughing={isLaughing} />;
  }
  if (artType === 'scientist') {
    return <ScientistCutout isTalking={isTalking} isLaughing={isLaughing} />;
  }
  if (artType === 'advocate') {
    return <AdvocateCutout isTalking={isTalking} isLaughing={isLaughing} />;
  }

  // Blink animation handled via CSS/Framer scaleY on eyes
  const eyeScaleY = isLaughing ? 0.35 : 1;

  if (artType === 'sheru') {
    return (
      <svg viewBox="0 0 120 155" className="w-24 h-30 drop-shadow-lg select-none">
        <defs>
          <radialGradient id="sbMane" cx="40%" cy="35%">
            <stop offset="0%" stopColor="#FB923C" />
            <stop offset="100%" stopColor="#B45309" />
          </radialGradient>
          <radialGradient id="sbSkin" cx="45%" cy="35%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#F59E0B" />
          </radialGradient>
        </defs>
        {/* Tail */}
        <path d="M84 106 Q108 98 104 78" stroke="#D97706" strokeWidth="5" fill="none" strokeLinecap="round" />
        <circle cx="104" cy="76" r="5" fill="#92400E" />
        {/* Legs & Feet */}
        <rect x="42" y="114" width="12" height="24" rx="5" fill="#F59E0B" />
        <rect x="66" y="114" width="12" height="24" rx="5" fill="#F59E0B" />
        <ellipse cx="48" cy="140" rx="10" ry="6" fill="#2563EB" />
        <ellipse cx="72" cy="140" rx="10" ry="6" fill="#2563EB" />
        {/* Torso + Royal Vest */}
        <rect x="36" y="74" width="48" height="44" rx="16" fill="#2563EB" />
        <path d="M52 74 L60 116 L68 74 Z" fill="#FBBF24" />
        {/* Left & Right Waving Hands */}
        <motion.g
          animate={{ rotate: [0, -16, 0] }}
          transition={{ duration: 1.6, repeat: Infinity }}
          style={{ originX: '34px', originY: '82px' }}
        >
          <rect x="16" y="76" width="22" height="11" rx="5.5" fill="#F59E0B" />
          <circle cx="15" cy="81" r="6" fill="#FDE68A" />
        </motion.g>
        <motion.g
          animate={{ rotate: [0, 22, 0] }}
          transition={{ duration: 1.4, repeat: Infinity }}
          style={{ originX: '84px', originY: '82px' }}
        >
          <rect x="82" y="68" width="22" height="11" rx="5.5" fill="#F59E0B" transform="rotate(-28 84 82)" />
          <circle cx="101" cy="68" r="6" fill="#FDE68A" />
        </motion.g>
        {/* Mane & Head */}
        <circle cx="60" cy="44" r="32" fill="url(#sbMane)" />
        <circle cx="34" cy="24" r="9" fill="#D97706" />
        <circle cx="86" cy="24" r="9" fill="#D97706" />
        <circle cx="60" cy="45" r="23" fill="url(#sbSkin)" />
        {/* Blinking Eyes */}
        <motion.ellipse
          cx="51"
          cy="41"
          rx="4.2"
          ry="5"
          fill="#1E293B"
          animate={{ scaleY: [eyeScaleY, eyeScaleY, 0.1, eyeScaleY] }}
          transition={{ duration: 3.6, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
        />
        <motion.ellipse
          cx="69"
          cy="41"
          rx="4.2"
          ry="5"
          fill="#1E293B"
          animate={{ scaleY: [eyeScaleY, eyeScaleY, 0.1, eyeScaleY] }}
          transition={{ duration: 3.6, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
        />
        <circle cx="52" cy="39.5" r="1.4" fill="#FFFFFF" />
        <circle cx="70" cy="39.5" r="1.4" fill="#FFFFFF" />
        {/* Nose & Talking/Laughing Mouth */}
        <polygon points="56,48 64,48 60,53" fill="#78350F" />
        {isTalking || isLaughing ? (
          <ellipse cx="60" cy="58" rx="7" ry="4.5" fill="#991B1B" />
        ) : (
          <path d="M52 56 Q60 63 68 56" stroke="#78350F" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        )}
      </svg>
    );
  }

  return null;
};

export const FloatingCompanionSystem: React.FC<Props> = ({
  companions,
  showWelcomeOnMount = false,
  onActionClick,
  actionLabel = 'Play Mini-Game',
  variant = 'standard',
}) => {
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [activeBubbleId, setActiveBubbleId] = useState<string | null>(
    showWelcomeOnMount && companions[0] ? companions[0].id : null
  );
  const [messageIdxMap, setMessageIdxMap] = useState<Record<string, number>>({});
  const [muted, setMuted] = useState(false);
  const [laughingId, setLaughingId] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [teachBackOpen, setTeachBackOpen] = useState(false);

  const dragInfo = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    setReducedMotion(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

    const computeDefaults = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const next: Record<string, { x: number; y: number }> = {};
      companions.forEach((c) => {
        next[c.id] = {
          x: Math.max(12, Math.min(w - 115, Math.round((c.initialPos.xPct / 100) * w))),
          y: Math.max(84, Math.min(h - 155, Math.round((c.initialPos.yPct / 100) * h))),
        };
      });
      setPositions(next);
    };

    computeDefaults();
    window.addEventListener('resize', computeDefaults);
    return () => {
      window.removeEventListener('resize', computeDefaults);
      window.speechSynthesis?.cancel();
    };
  }, [companions]);

  const speakMessage = (text: string) => {
    if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.0;
    utter.pitch = 1.1;
    window.speechSynthesis.speak(utter);
  };

  const handlePointerDown = (e: React.PointerEvent, id: string) => {
    const pos = positions[id] || { x: 24, y: 160 };
    dragInfo.current = {
      id,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false,
    };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragInfo.current) return;
    const dx = e.clientX - dragInfo.current.startX;
    const dy = e.clientY - dragInfo.current.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      dragInfo.current.moved = true;
    }
    const maxX = Math.max(20, window.innerWidth - 110);
    const maxY = Math.max(90, window.innerHeight - 150);
    const nx = Math.max(8, Math.min(maxX, dragInfo.current.origX + dx));
    const ny = Math.max(76, Math.min(maxY, dragInfo.current.origY + dy));

    const targetId = dragInfo.current.id;
    setPositions((prev) => ({ ...prev, [targetId]: { x: nx, y: ny } }));
  };

  const handlePointerUp = (comp: CompanionConfig) => {
    if (!dragInfo.current) return;
    const wasDrag = dragInfo.current.moved;
    dragInfo.current = null;
    if (!wasDrag) {
      const nextIdx = ((messageIdxMap[comp.id] ?? -1) + 1) % (comp.messages.length + 1);
      setMessageIdxMap((prev) => ({ ...prev, [comp.id]: nextIdx }));
      const line = nextIdx === 0 ? comp.greeting : comp.messages[nextIdx - 1];
      setActiveBubbleId(comp.id);
      setLaughingId(comp.id);
      speakMessage(line);
      setTimeout(() => setLaughingId(null), 1500);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-label="Interactive Floating Companions">
      {/* Compact Mute Toggle Pill (bottom-left) */}
      <button
        type="button"
        onClick={() => {
          setMuted((m) => {
            if (!m) window.speechSynthesis?.cancel();
            return !m;
          });
        }}
        className="pointer-events-auto fixed bottom-4 left-4 z-40 px-3 py-1.5 rounded-full bg-white/90 backdrop-blur border border-slate-200 shadow-md text-[11px] font-bold text-slate-700 inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer"
        title={muted ? 'Unmute companion voices' : 'Mute companion voices'}
      >
        {muted ? <VolumeX className="w-3.5 h-3.5 text-rose-500" /> : <Volume2 className="w-3.5 h-3.5 text-indigo-600" />}
        {muted ? 'Voices Muted' : 'Voices On'}
      </button>

      {companions.map((comp, idx) => {
        const pos = positions[comp.id];
        if (!pos) return null;
        const isOpen = activeBubbleId === comp.id;
        const msgIdx = messageIdxMap[comp.id] ?? 0;
        const currentLine = msgIdx === 0 ? comp.greeting : comp.messages[(msgIdx - 1) % comp.messages.length];
        const bubbleOnRight = pos.x < window.innerWidth / 2;

        return (
          <div
            key={comp.id}
            style={{ left: pos.x, top: pos.y }}
            onPointerDown={(e) => handlePointerDown(e, comp.id)}
            onPointerMove={handlePointerMove}
            onPointerUp={() => handlePointerUp(comp)}
            className="pointer-events-auto fixed touch-none select-none cursor-grab active:cursor-grabbing group"
          >
            {/* Speech Bubble */}
            {isOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.85, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                onPointerDown={(e) => e.stopPropagation()}
                className={`absolute -top-28 ${bubbleOnRight ? 'left-0' : 'right-0'
                  } w-60 rounded-2xl bg-white border-2 ${comp.bubbleColor} p-3 shadow-xl text-xs space-y-2 z-50`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 text-[11px]">
                    {comp.name} • <span className="text-indigo-600">{comp.role}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveBubbleId(null)}
                    className="p-0.5 rounded-full hover:bg-slate-100 text-slate-400 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-slate-700 leading-snug text-[11px] font-medium">“{currentLine}”</p>
                {onActionClick && (
                  <button
                    type="button"
                    onClick={() => onActionClick(comp.id)}
                    className="w-full py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" /> {actionLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setActiveBubbleId(null);
                    setTeachBackOpen(true);
                  }}
                  className="w-full py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 font-bold text-[11px] inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <GraduationCap className="w-3.5 h-3.5" /> Teach it back
                </button>
              </motion.div>
            )}

            {/* Animated Living Full-Body Character */}
            <motion.div
              animate={
                reducedMotion
                  ? undefined
                  : {
                    y: [0, idx % 2 === 0 ? -8 : -5, 0, -3, 0],
                    x: [0, idx % 2 === 0 ? 4 : -4, 0],
                    rotate: laughingId === comp.id ? [0, -6, 6, -4, 0] : [0, 1.5, -1.5, 0],
                  }
              }
              transition={
                reducedMotion
                  ? undefined
                  : {
                    duration: 3.6 + idx * 0.4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
              }
              whileHover={{ scale: 1.09 }}
              className="flex flex-col items-center"
            >
              <FullBodyCharacterSvg
                artType={comp.artType}
                isTalking={isOpen}
                isLaughing={laughingId === comp.id}
                variant={variant}
              />
              {variant !== 'cutout' && (
                <span className="px-2 py-0.5 -mt-1 rounded-full bg-white/90 border border-slate-200 shadow-sm text-[10px] font-bold text-slate-800 opacity-90 group-hover:opacity-100">
                  {comp.name}
                </span>
              )}
            </motion.div>
          </div>
        );
      })}

      <TeachBackModal open={teachBackOpen} onClose={() => setTeachBackOpen(false)} />
    </div>
  );
};
