import React from 'react';
import { motion } from 'framer-motion';
import { EducationCategory } from '../../types';
import { getStageMascot, resolveStageFromMascot } from '../../config/mascots';

export interface MascotCutoutProps {
  className?: string;
  isTalking?: boolean;
  isLaughing?: boolean;
}

const CUTOUT_FILTER: React.CSSProperties = {
  filter:
    'drop-shadow(0 0 2px #ffffff) drop-shadow(0 0 2px #ffffff) drop-shadow(0 8px 14px rgba(15,23,42,0.22))',
};

/** Early Stage Original Mascot: Chintu (Banyan Grove Squirrel Buddy) */
export const ChintuCutout: React.FC<MascotCutoutProps> = ({
  className = 'w-26 h-32',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.4 : 1;
  const def = getStageMascot('early');
  return (
    <svg viewBox="0 0 135 155" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label={def.name}>
      <defs>
        <radialGradient id="chintuFur" cx="42%" cy="35%">
          <stop offset="0%" stopColor="#FCD34D" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
        <linearGradient id="chintuLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>

      {/* Fluffy Curved Squirrel Tail */}
      <motion.path
        d="M84 114 Q124 104 118 58 Q112 30 92 48 Q103 74 84 96 Z"
        fill="#B45309"
        animate={{ rotate: [0, 5, -4, 0] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        style={{ originX: '84px', originY: '108px' }}
      />
      <path d="M90 106 Q114 92 108 58 Q101 52 94 64 Q100 84 86 98 Z" fill="#FDE68A" />

      {/* Feet & Torso */}
      <ellipse cx="49" cy="140" rx="10" ry="5.5" fill="#92400E" />
      <ellipse cx="73" cy="140" rx="10" ry="5.5" fill="#92400E" />
      <rect x="44" y="114" width="11" height="24" rx="5" fill="#D97706" />
      <rect x="67" y="114" width="11" height="24" rx="5" fill="#D97706" />
      <ellipse cx="61" cy="96" rx="22" ry="25" fill="url(#chintuFur)" />
      <ellipse cx="61" cy="98" rx="13" ry="18" fill="#FEF3C7" />

      {/* Green Banyan-Leaf Scarf */}
      <path d="M40 73 Q61 84 82 73 Q78 85 61 87 Q44 85 40 73 Z" fill="url(#chintuLeaf)" />
      <path d="M62 82 L75 94 L66 97 L57 85 Z" fill="#10B981" />

      {/* Waving Arms + Tiny Acorn Badge */}
      <motion.g
        animate={{ rotate: [0, -18, 0] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        style={{ originX: '39px', originY: '84px' }}
      >
        <rect x="20" y="75" width="22" height="10" rx="5" fill="#D97706" transform="rotate(-24 39 84)" />
        <circle cx="21" cy="74" r="5.5" fill="#FDE68A" />
      </motion.g>
      <motion.g
        animate={{ rotate: [0, 14, 0] }}
        transition={{ duration: 1.8, repeat: Infinity }}
        style={{ originX: '83px', originY: '84px' }}
      >
        <rect x="81" y="79" width="21" height="10" rx="5" fill="#D97706" transform="rotate(20 83 84)" />
        <circle cx="99" cy="89" r="5.5" fill="#FDE68A" />
      </motion.g>

      {/* Squirrel Ears */}
      <ellipse cx="42" cy="24" rx="7" ry="13" fill="#B45309" transform="rotate(-14 42 24)" />
      <ellipse cx="42" cy="25" rx="4" ry="8" fill="#FDE68A" transform="rotate(-14 42 25)" />
      <ellipse cx="80" cy="24" rx="7" ry="13" fill="#B45309" transform="rotate(14 80 24)" />
      <ellipse cx="80" cy="25" rx="4" ry="8" fill="#FDE68A" transform="rotate(14 80 25)" />

      {/* Head & Cheeks */}
      <circle cx="61" cy="49" r="26" fill="url(#chintuFur)" />
      <ellipse cx="61" cy="57" rx="18" ry="13" fill="#FEF3C7" />
      <circle cx="43" cy="54" r="4.5" fill="#FCA5A5" opacity="0.65" />
      <circle cx="79" cy="54" r="4.5" fill="#FCA5A5" opacity="0.65" />

      {/* Blinking Eyes */}
      <motion.ellipse
        cx="51"
        cy="44"
        rx="4.4"
        ry="5.5"
        fill="#1E293B"
        animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
        transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <motion.ellipse
        cx="71"
        cy="44"
        rx="4.4"
        ry="5.5"
        fill="#1E293B"
        animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
        transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <circle cx="52.4" cy="42" r="1.6" fill="#FFFFFF" />
      <circle cx="72.4" cy="42" r="1.6" fill="#FFFFFF" />

      {/* Nose & Talking/Smiling Mouth */}
      <ellipse cx="61" cy="52" rx="3.8" ry="2.6" fill="#78350F" />
      {isTalking || isLaughing ? (
        <ellipse cx="61" cy="61" rx="6" ry="4" fill="#BE123C" />
      ) : (
        <path d="M53 59 Q61 66 69 59" stroke="#78350F" strokeWidth="2.3" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
};

/** School Stage (Classes 6-10) Original Mascot: Vikram (Tinker Lab Inventor) */
export const VikramCutout: React.FC<MascotCutoutProps> = ({
  className = 'w-26 h-34',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.45 : 1;
  const def = getStageMascot('school');
  return (
    <svg viewBox="0 0 130 160" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label={def.name}>
      <defs>
        <linearGradient id="vikJacket" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id="vikSkin" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FED7AA" />
          <stop offset="100%" stopColor="#FDBA74" />
        </linearGradient>
      </defs>

      {/* Sneakers & Jeans */}
      <rect x="45" y="108" width="15" height="34" rx="5" fill="#1E293B" />
      <rect x="70" y="108" width="15" height="34" rx="5" fill="#1E293B" />
      <ellipse cx="52" cy="145" rx="10.5" ry="5.5" fill="#F59E0B" />
      <ellipse cx="78" cy="145" rx="10.5" ry="5.5" fill="#F59E0B" />

      {/* Arms */}
      <motion.g
        animate={{ rotate: [0, -10, 0] }}
        transition={{ duration: 2.0, repeat: Infinity }}
        style={{ originX: '40px', originY: '68px' }}
      >
        <rect x="25" y="66" width="14" height="35" rx="6" fill="url(#vikJacket)" transform="rotate(14 40 68)" />
        <circle cx="29" cy="102" r="5.5" fill="url(#vikSkin)" />
      </motion.g>
      <motion.g
        animate={{ rotate: [0, 18, 0] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        style={{ originX: '90px', originY: '68px' }}
      >
        <rect x="90" y="61" width="14" height="35" rx="6" fill="url(#vikJacket)" transform="rotate(-24 90 68)" />
        <circle cx="105" cy="91" r="5.5" fill="url(#vikSkin)" />
      </motion.g>

      {/* Tinker Lab Hoodie Jacket & Amber Gear Badge */}
      <rect x="40" y="60" width="50" height="52" rx="13" fill="url(#vikJacket)" />
      <path d="M57 60 L65 110 L73 60 Z" fill="#E0F2FE" />
      <circle cx="65" cy="82" r="9.5" fill="#FBBF24" stroke="#1E3A8A" strokeWidth="1.4" />
      <circle cx="65" cy="82" r="4" fill="#1E3A8A" />

      {/* Head, Tousled Hair & Forehead Tinker Goggles */}
      <circle cx="65" cy="40" r="21" fill="url(#vikSkin)" />
      <path d="M43 37 Q44 15 65 16 Q86 15 87 37 Q78 24 65 26 Q52 24 43 37 Z" fill="#0F172A" />
      {/* Goggle Strap + Dual Lenses on Forehead */}
      <rect x="45" y="23" width="40" height="5" rx="2.5" fill="#334155" />
      <circle cx="56" cy="25" r="6" fill="#38BDF8" stroke="#F59E0B" strokeWidth="2" />
      <circle cx="74" cy="25" r="6" fill="#38BDF8" stroke="#F59E0B" strokeWidth="2" />

      {/* Blinking Eyes */}
      <motion.ellipse
        cx="57"
        cy="42"
        rx="3.4"
        ry="4.1"
        fill="#0F172A"
        animate={{ scaleY: [eyeY, eyeY, 0.12, eyeY] }}
        transition={{ duration: 3.3, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <motion.ellipse
        cx="73"
        cy="42"
        rx="3.4"
        ry="4.1"
        fill="#0F172A"
        animate={{ scaleY: [eyeY, eyeY, 0.12, eyeY] }}
        transition={{ duration: 3.3, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <circle cx="58" cy="40.5" r="1.2" fill="#FFFFFF" />
      <circle cx="74" cy="40.5" r="1.2" fill="#FFFFFF" />

      {isTalking || isLaughing ? (
        <ellipse cx="65" cy="52" rx="5" ry="3.2" fill="#991B1B" />
      ) : (
        <path d="M58 51 Q65 56 72 51" stroke="#7C2D12" strokeWidth="2" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
};

/** PUC Stage Original Mascot: Ananya (Campus Research Peer) */
export const AnanyaCutout: React.FC<MascotCutoutProps> = ({
  className = 'w-26 h-34',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.45 : 1;
  const def = getStageMascot('puc');
  return (
    <svg viewBox="0 0 130 162" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label={def.name}>
      <defs>
        <linearGradient id="anaBlazer" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>
        <linearGradient id="anaSkin" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFE0BD" />
          <stop offset="100%" stopColor="#F5BA8C" />
        </linearGradient>
      </defs>

      {/* Trousers & Shoes */}
      <rect x="46" y="108" width="14" height="38" rx="5" fill="#1E1B4B" />
      <rect x="70" y="108" width="14" height="38" rx="5" fill="#1E1B4B" />
      <ellipse cx="52" cy="148" rx="10" ry="5" fill="#312E81" />
      <ellipse cx="78" cy="148" rx="10" ry="5" fill="#312E81" />

      {/* Left Hand Holding Study Notebook */}
      <motion.g
        animate={{ rotate: [0, -7, 0] }}
        transition={{ duration: 2.2, repeat: Infinity }}
        style={{ originX: '40px', originY: '68px' }}
      >
        <rect x="26" y="66" width="14" height="34" rx="6" fill="url(#anaBlazer)" transform="rotate(14 40 68)" />
        <rect x="16" y="88" width="18" height="22" rx="3" fill="#FDE68A" stroke="#78350F" strokeWidth="1.2" />
        <line x1="20" y1="95" x2="30" y2="95" stroke="#92400E" strokeWidth="1.4" />
        <line x1="20" y1="101" x2="29" y2="101" stroke="#92400E" strokeWidth="1.4" />
      </motion.g>

      {/* Right Greeting Arm */}
      <motion.g
        animate={{ rotate: [0, 16, 0] }}
        transition={{ duration: 1.7, repeat: Infinity }}
        style={{ originX: '90px', originY: '68px' }}
      >
        <rect x="90" y="62" width="14" height="34" rx="6" fill="url(#anaBlazer)" transform="rotate(-22 90 68)" />
        <circle cx="105" cy="92" r="5.5" fill="url(#anaSkin)" />
      </motion.g>

      {/* Campus Blazer & Gold Star Pin */}
      <rect x="40" y="60" width="50" height="52" rx="12" fill="url(#anaBlazer)" />
      <path d="M56 60 L65 86 L74 60 Z" fill="#FFFFFF" />
      <circle cx="77" cy="76" r="4.5" fill="#FBBF24" stroke="#78350F" strokeWidth="1" />

      {/* Hair & Face */}
      <circle cx="65" cy="40" r="24" fill="#1E1B4B" />
      <circle cx="65" cy="41" r="20" fill="url(#anaSkin)" />
      <path d="M44 35 Q55 18 65 24 Q77 18 86 35 Q76 28 65 30 Q54 28 44 35 Z" fill="#1E1B4B" />

      {/* Smart Round Spectacles */}
      <circle cx="56.5" cy="40.5" r="6.8" fill="none" stroke="#312E81" strokeWidth="1.9" />
      <circle cx="73.5" cy="40.5" r="6.8" fill="none" stroke="#312E81" strokeWidth="1.9" />
      <line x1="63.3" y1="40.5" x2="66.7" y2="40.5" stroke="#312E81" strokeWidth="1.8" />

      {/* Blinking Eyes */}
      <motion.ellipse
        cx="56.5"
        cy="40.5"
        rx="2.9"
        ry="3.6"
        fill="#0F172A"
        animate={{ scaleY: [eyeY, eyeY, 0.12, eyeY] }}
        transition={{ duration: 3.5, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <motion.ellipse
        cx="73.5"
        cy="40.5"
        rx="2.9"
        ry="3.6"
        fill="#0F172A"
        animate={{ scaleY: [eyeY, eyeY, 0.12, eyeY] }}
        transition={{ duration: 3.5, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <circle cx="57.5" cy="39.2" r="1" fill="#FFFFFF" />
      <circle cx="74.5" cy="39.2" r="1" fill="#FFFFFF" />

      {isTalking || isLaughing ? (
        <ellipse cx="65" cy="51.5" rx="4.5" ry="2.8" fill="#991B1B" />
      ) : (
        <path d="M59 51 Q65 55.5 71 51" stroke="#78350F" strokeWidth="2" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
};

/** Early Stage Animated Animal: Gajju (Playful Baby Elephant) */
export const GajjuCutout: React.FC<MascotCutoutProps> = ({
  className = 'w-24 h-30',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.45 : 1;
  return (
    <svg viewBox="0 0 135 150" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Gajju the Elephant">
      <defs>
        <radialGradient id="gajjuSkin" cx="45%" cy="35%">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="100%" stopColor="#3B82F6" />
        </radialGradient>
      </defs>
      {/* Flapping Ears */}
      <motion.ellipse
        cx="31"
        cy="56"
        rx="18"
        ry="26"
        fill="#60A5FA"
        stroke="#2563EB"
        strokeWidth="1.2"
        animate={{ rotate: [0, -8, 0] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        style={{ originX: '48px', originY: '56px' }}
      />
      <ellipse cx="30" cy="57" rx="10" ry="17" fill="#FBCFE8" />
      <motion.ellipse
        cx="104"
        cy="56"
        rx="18"
        ry="26"
        fill="#60A5FA"
        stroke="#2563EB"
        strokeWidth="1.2"
        animate={{ rotate: [0, 8, 0] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        style={{ originX: '87px', originY: '56px' }}
      />
      <ellipse cx="105" cy="57" rx="10" ry="17" fill="#FBCFE8" />
      {/* Body & Feet */}
      <ellipse cx="67.5" cy="105" rx="28" ry="26" fill="url(#gajjuSkin)" />
      <ellipse cx="67.5" cy="106" rx="16" ry="18" fill="#DBEAFE" />
      <ellipse cx="51" cy="133" rx="11" ry="7" fill="#2563EB" />
      <ellipse cx="84" cy="133" rx="11" ry="7" fill="#2563EB" />
      {/* Head */}
      <circle cx="67.5" cy="54" r="27" fill="url(#gajjuSkin)" />
      {/* Swaying Trunk */}
      <motion.path
        d="M62 60 Q64 88 80 86 Q87 84 85 77 Q77 79 72 60 Z"
        fill="#60A5FA"
        stroke="#2563EB"
        strokeWidth="1.2"
        animate={{ rotate: [0, 7, -5, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        style={{ originX: '67px', originY: '60px' }}
      />
      {/* Blinking Eyes */}
      <motion.ellipse
        cx="55"
        cy="47"
        rx="4"
        ry="4.8"
        fill="#0F172A"
        animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
        transition={{ duration: 3.3, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <motion.ellipse
        cx="80"
        cy="47"
        rx="4"
        ry="4.8"
        fill="#0F172A"
        animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
        transition={{ duration: 3.3, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <circle cx="56" cy="45.5" r="1.4" fill="#FFFFFF" />
      <circle cx="81" cy="45.5" r="1.4" fill="#FFFFFF" />
      {isTalking && <circle cx="67.5" cy="64" r="3.5" fill="#FB7185" />}
    </svg>
  );
};

/** Early Stage Animated Animal: Mithu (Talking Emerald Parrot) */
export const MithuCutout: React.FC<MascotCutoutProps> = ({
  className = 'w-24 h-30',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.45 : 1;
  return (
    <svg viewBox="0 0 130 150" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Mithu the Parrot">
      <defs>
        <linearGradient id="mithuBody" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
      </defs>
      {/* Crest Feather */}
      <motion.path
        d="M60 22 Q54 7 69 13 Q74 6 77 22 Z"
        fill="#FACC15"
        animate={{ rotate: [0, -8, 0] }}
        transition={{ duration: 1.9, repeat: Infinity }}
        style={{ originX: '67px', originY: '22px' }}
      />
      {/* Tail & Body */}
      <path d="M56 116 L49 144 L65 138 L81 144 L74 116 Z" fill="#0284C7" />
      <ellipse cx="65" cy="88" rx="26" ry="34" fill="url(#mithuBody)" />
      <ellipse cx="65" cy="94" rx="15" ry="22" fill="#BBF7D0" />
      {/* Animated Wings */}
      <motion.ellipse
        cx="38"
        cy="88"
        rx="10"
        ry="22"
        fill="#22C55E"
        stroke="#15803D"
        strokeWidth="1.2"
        animate={{ rotate: [0, -16, 0] }}
        transition={{ duration: 1.4, repeat: Infinity }}
        style={{ originX: '44px', originY: '75px' }}
      />
      <motion.ellipse
        cx="92"
        cy="88"
        rx="10"
        ry="22"
        fill="#22C55E"
        stroke="#15803D"
        strokeWidth="1.2"
        animate={{ rotate: [0, 16, 0] }}
        transition={{ duration: 1.4, repeat: Infinity }}
        style={{ originX: '86px', originY: '75px' }}
      />
      {/* Head & Red Collar */}
      <circle cx="65" cy="46" r="24" fill="url(#mithuBody)" />
      <path d="M46 64 Q65 73 84 64 Q76 72 65 72 Q54 72 46 64 Z" fill="#EF4444" />
      <circle cx="54" cy="43" r="6.5" fill="#FFFFFF" />
      <circle cx="76" cy="43" r="6.5" fill="#FFFFFF" />
      <motion.ellipse
        cx="54"
        cy="43"
        rx="3.2"
        ry="3.8"
        fill="#0F172A"
        animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
        transition={{ duration: 3.1, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <motion.ellipse
        cx="76"
        cy="43"
        rx="3.2"
        ry="3.8"
        fill="#0F172A"
        animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
        transition={{ duration: 3.1, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      {/* Curved Beak */}
      <path d="M58 49 Q65 44 72 49 Q71 61 65 62 Q59 56 58 49 Z" fill="#F97316" stroke="#C2410C" strokeWidth="1" />
      {(isTalking || isLaughing) && <ellipse cx="65" cy="58" rx="4" ry="2.5" fill="#7F1D1D" />}
    </svg>
  );
};

/** Early Stage Animated Animal: Tinku (Bouncy Bamboo Panda) */
export const TinkuCutout: React.FC<MascotCutoutProps> = ({
  className = 'w-24 h-30',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.45 : 1;
  return (
    <svg viewBox="0 0 130 150" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Tinku the Panda">
      {/* Ears */}
      <circle cx="42" cy="28" r="10" fill="#1E293B" />
      <circle cx="88" cy="28" r="10" fill="#1E293B" />
      {/* Legs & Body */}
      <ellipse cx="50" cy="133" rx="11" ry="7" fill="#1E293B" />
      <ellipse cx="80" cy="133" rx="11" ry="7" fill="#1E293B" />
      <ellipse cx="65" cy="100" rx="27" ry="29" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.4" />
      <rect x="40" y="76" width="50" height="14" rx="7" fill="#1E293B" />
      {/* Animated Paws + Bamboo Twig */}
      <motion.g
        animate={{ rotate: [0, -14, 0] }}
        transition={{ duration: 1.7, repeat: Infinity }}
        style={{ originX: '42px', originY: '82px' }}
      >
        <ellipse cx="32" cy="86" rx="10" ry="14" fill="#1E293B" transform="rotate(25 32 86)" />
        <rect x="18" y="64" width="4" height="26" rx="2" fill="#22C55E" />
        <ellipse cx="23" cy="67" rx="5" ry="2.5" fill="#4ADE80" />
      </motion.g>
      <motion.ellipse
        cx="98"
        cy="86"
        rx="10"
        ry="14"
        fill="#1E293B"
        transform="rotate(-25 98 86)"
        animate={{ rotate: [0, 14, 0] }}
        transition={{ duration: 1.7, repeat: Infinity }}
        style={{ originX: '88px', originY: '82px' }}
      />
      {/* Head & Eye Patches */}
      <circle cx="65" cy="48" r="26" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.4" />
      <ellipse cx="53" cy="46" rx="7.5" ry="9" fill="#1E293B" transform="rotate(-14 53 46)" />
      <ellipse cx="77" cy="46" rx="7.5" ry="9" fill="#1E293B" transform="rotate(14 77 46)" />
      <motion.ellipse
        cx="54"
        cy="46"
        rx="2.6"
        ry="3.2"
        fill="#FFFFFF"
        animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
        transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <motion.ellipse
        cx="76"
        cy="46"
        rx="2.6"
        ry="3.2"
        fill="#FFFFFF"
        animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
        transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <ellipse cx="65" cy="54" rx="4.2" ry="2.8" fill="#1E293B" />
      {isTalking || isLaughing ? (
        <ellipse cx="65" cy="62" rx="4.5" ry="3" fill="#FB7185" />
      ) : (
        <path d="M58 60 Q65 65 72 60" stroke="#334155" strokeWidth="2" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
};

/** School 6-10 Character: Kavya (Astro & Coding Navigator) */
export const KavyaCutout: React.FC<MascotCutoutProps> = ({
  className = 'w-26 h-34',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.45 : 1;
  return (
    <svg viewBox="0 0 130 162" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Kavya">
      <rect x="46" y="108" width="14" height="38" rx="5" fill="#0F172A" />
      <rect x="70" y="108" width="14" height="38" rx="5" fill="#0F172A" />
      <ellipse cx="52" cy="148" rx="10" ry="5" fill="#0284C7" />
      <ellipse cx="78" cy="148" rx="10" ry="5" fill="#0284C7" />
      {/* Tablet Wave */}
      <motion.g
        animate={{ rotate: [0, 12, 0] }}
        transition={{ duration: 1.8, repeat: Infinity }}
        style={{ originX: '90px', originY: '68px' }}
      >
        <rect x="90" y="64" width="13" height="33" rx="6" fill="#0EA5E9" transform="rotate(-18 90 68)" />
        <rect x="98" y="80" width="18" height="22" rx="3" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.5" />
      </motion.g>
      <rect x="26" y="66" width="13" height="33" rx="6" fill="#0EA5E9" transform="rotate(14 40 68)" />
      <rect x="40" y="60" width="50" height="52" rx="13" fill="#0284C7" />
      <polygon points="65,71 68,78 75,78 69,83 71,90 65,86 59,90 61,83 55,78 62,78" fill="#FDE047" />
      <circle cx="65" cy="40" r="23" fill="#1E293B" />
      <circle cx="65" cy="41" r="19" fill="#FED7AA" />
      <path d="M46 35 Q65 20 84 35 Z" fill="#1E293B" />
      <motion.ellipse cx="57" cy="41" rx="3.1" ry="3.8" fill="#0F172A" animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }} transition={{ duration: 3.3, repeat: Infinity, times: [0, 0.9, 0.95, 1] }} />
      <motion.ellipse cx="73" cy="41" rx="3.1" ry="3.8" fill="#0F172A" animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }} transition={{ duration: 3.3, repeat: Infinity, times: [0, 0.9, 0.95, 1] }} />
      {isTalking || isLaughing ? <ellipse cx="65" cy="51" rx="4.5" ry="2.8" fill="#991B1B" /> : <path d="M59 51 Q65 55 71 51" stroke="#7C2D12" strokeWidth="2" fill="none" strokeLinecap="round" />}
    </svg>
  );
};

/** School 6-10 Character: Rohan (Eco-Science Explorer) */
export const RohanCutout: React.FC<MascotCutoutProps> = ({
  className = 'w-26 h-34',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.45 : 1;
  return (
    <svg viewBox="0 0 130 162" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Rohan">
      <rect x="46" y="108" width="14" height="38" rx="5" fill="#334155" />
      <rect x="70" y="108" width="14" height="38" rx="5" fill="#334155" />
      <ellipse cx="52" cy="148" rx="10" ry="5" fill="#047857" />
      <ellipse cx="78" cy="148" rx="10" ry="5" fill="#047857" />
      <motion.g
        animate={{ rotate: [0, -15, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
        style={{ originX: '40px', originY: '68px' }}
      >
        <rect x="25" y="66" width="13" height="33" rx="6" fill="#10B981" transform="rotate(18 40 68)" />
        <circle cx="23" cy="96" r="8" fill="#BAE6FD" stroke="#065F46" strokeWidth="2.5" />
      </motion.g>
      <rect x="91" y="66" width="13" height="33" rx="6" fill="#10B981" transform="rotate(-14 90 68)" />
      <rect x="40" y="60" width="50" height="52" rx="13" fill="#059669" />
      <path d="M58 78 Q65 68 72 78 Q65 92 58 78 Z" fill="#A7F3D0" />
      <circle cx="65" cy="40" r="20" fill="#FDBA74" />
      <path d="M44 37 Q46 17 65 18 Q84 17 86 37 Q75 26 65 28 Q55 26 44 37 Z" fill="#1E293B" />
      <motion.ellipse cx="57" cy="41" rx="3.1" ry="3.8" fill="#0F172A" animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }} transition={{ duration: 3.1, repeat: Infinity, times: [0, 0.9, 0.95, 1] }} />
      <motion.ellipse cx="73" cy="41" rx="3.1" ry="3.8" fill="#0F172A" animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }} transition={{ duration: 3.1, repeat: Infinity, times: [0, 0.9, 0.95, 1] }} />
      {isTalking || isLaughing ? <ellipse cx="65" cy="51" rx="4.5" ry="2.8" fill="#991B1B" /> : <path d="M59 51 Q65 55 71 51" stroke="#7C2D12" strokeWidth="2" fill="none" strokeLinecap="round" />}
    </svg>
  );
};

/** School 6-10 Character: Meera (Maths & Quiz Strategist) */
export const MeeraCutout: React.FC<MascotCutoutProps> = ({
  className = 'w-26 h-34',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.45 : 1;
  return (
    <svg viewBox="0 0 130 162" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Meera">
      <rect x="46" y="108" width="14" height="38" rx="5" fill="#4C1D95" />
      <rect x="70" y="108" width="14" height="38" rx="5" fill="#4C1D95" />
      <ellipse cx="52" cy="148" rx="10" ry="5" fill="#DB2777" />
      <ellipse cx="78" cy="148" rx="10" ry="5" fill="#DB2777" />
      <rect x="26" y="66" width="13" height="33" rx="6" fill="#EC4899" transform="rotate(14 40 68)" />
      <motion.g animate={{ rotate: [0, 14, 0] }} transition={{ duration: 1.7, repeat: Infinity }} style={{ originX: '90px', originY: '68px' }}>
        <rect x="90" y="64" width="13" height="33" rx="6" fill="#EC4899" transform="rotate(-18 90 68)" />
        <rect x="100" y="79" width="14" height="18" rx="2" fill="#FDE047" stroke="#854D0E" strokeWidth="1.2" />
      </motion.g>
      <rect x="40" y="60" width="50" height="52" rx="13" fill="#DB2777" />
      <circle cx="65" cy="83" r="10" fill="#FCE7F3" />
      <text x="65" y="87" textAnchor="middle" fontSize="12" fontWeight="bold" fill="#9D174D">π</text>
      <circle cx="65" cy="40" r="23" fill="#312E81" />
      <circle cx="65" cy="41" r="19" fill="#FED7AA" />
      <path d="M46 34 Q65 20 84 34 Z" fill="#312E81" />
      <motion.ellipse cx="57" cy="41" rx="3.1" ry="3.8" fill="#0F172A" animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }} transition={{ duration: 3.5, repeat: Infinity, times: [0, 0.9, 0.95, 1] }} />
      <motion.ellipse cx="73" cy="41" rx="3.1" ry="3.8" fill="#0F172A" animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }} transition={{ duration: 3.5, repeat: Infinity, times: [0, 0.9, 0.95, 1] }} />
      {isTalking || isLaughing ? <ellipse cx="65" cy="51" rx="4.5" ry="2.8" fill="#991B1B" /> : <path d="M59 51 Q65 55 71 51" stroke="#7C2D12" strokeWidth="2" fill="none" strokeLinecap="round" />}
    </svg>
  );
};

/** PUC Animated Job Companion: Engineer (Systems & Robotics Architect) */
export const EngineerCutout: React.FC<MascotCutoutProps> = ({
  className = 'w-26 h-34',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.45 : 1;
  return (
    <svg viewBox="0 0 130 162" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Engineer">
      <rect x="45" y="108" width="15" height="38" rx="5" fill="#1E293B" />
      <rect x="70" y="108" width="15" height="38" rx="5" fill="#1E293B" />
      <ellipse cx="52" cy="148" rx="10" ry="5" fill="#334155" />
      <ellipse cx="78" cy="148" rx="10" ry="5" fill="#334155" />
      <rect x="26" y="66" width="13" height="33" rx="6" fill="#0284C7" transform="rotate(14 40 68)" />
      <motion.g animate={{ rotate: [0, 13, 0] }} transition={{ duration: 1.8, repeat: Infinity }} style={{ originX: '90px', originY: '68px' }}>
        <rect x="90" y="64" width="13" height="33" rx="6" fill="#0284C7" transform="rotate(-20 90 68)" />
        <rect x="98" y="80" width="19" height="14" rx="2" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.4" />
      </motion.g>
      <rect x="40" y="60" width="50" height="52" rx="12" fill="#0369A1" />
      <rect x="46" y="72" width="38" height="10" rx="2" fill="#FACC15" />
      <circle cx="65" cy="41" r="20" fill="#FFE0BD" />
      {/* Yellow Safety Helmet */}
      <path d="M41 34 Q65 10 89 34 Z" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
      <rect x="38" y="32" width="54" height="5" rx="2.5" fill="#EAB308" />
      <motion.ellipse cx="57" cy="42" rx="3.1" ry="3.8" fill="#0F172A" animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }} transition={{ duration: 3.3, repeat: Infinity, times: [0, 0.9, 0.95, 1] }} />
      <motion.ellipse cx="73" cy="42" rx="3.1" ry="3.8" fill="#0F172A" animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }} transition={{ duration: 3.3, repeat: Infinity, times: [0, 0.9, 0.95, 1] }} />
      {isTalking || isLaughing ? <ellipse cx="65" cy="52" rx="4.5" ry="2.8" fill="#991B1B" /> : <path d="M59 52 Q65 56 71 52" stroke="#78350F" strokeWidth="2" fill="none" strokeLinecap="round" />}
    </svg>
  );
};

/** PUC Animated Job Companion: Scientist (ISRO Space & Lab Innovator) */
export const ScientistCutout: React.FC<MascotCutoutProps> = ({
  className = 'w-26 h-34',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.45 : 1;
  return (
    <svg viewBox="0 0 130 162" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Space Scientist">
      <rect x="45" y="108" width="15" height="38" rx="5" fill="#312E81" />
      <rect x="70" y="108" width="15" height="38" rx="5" fill="#312E81" />
      <ellipse cx="52" cy="148" rx="10" ry="5" fill="#1E1B4B" />
      <ellipse cx="78" cy="148" rx="10" ry="5" fill="#1E1B4B" />
      {/* Animated Glowing Lab Flask */}
      <motion.g animate={{ rotate: [0, -12, 0] }} transition={{ duration: 1.7, repeat: Infinity }} style={{ originX: '40px', originY: '68px' }}>
        <rect x="26" y="66" width="13" height="32" rx="6" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" transform="rotate(14 40 68)" />
        <polygon points="22,82 30,82 35,100 17,100" fill="#A5F3FC" stroke="#0891B2" strokeWidth="1.4" />
      </motion.g>
      <rect x="91" y="66" width="13" height="32" rx="6" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" transform="rotate(-14 90 68)" />
      {/* White Lab Coat */}
      <rect x="39" y="60" width="52" height="53" rx="11" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
      <path d="M57 60 L65 88 L73 60 Z" fill="#4F46E5" />
      <circle cx="65" cy="40" r="20" fill="#FFE0BD" />
      <path d="M44 34 Q65 16 86 34 Z" fill="#0F172A" />
      <motion.ellipse cx="57" cy="41" rx="3.1" ry="3.8" fill="#0F172A" animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }} transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }} />
      <motion.ellipse cx="73" cy="41" rx="3.1" ry="3.8" fill="#0F172A" animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }} transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }} />
      {isTalking || isLaughing ? <ellipse cx="65" cy="51.5" rx="4.5" ry="2.8" fill="#991B1B" /> : <path d="M59 51 Q65 55.5 71 51" stroke="#78350F" strokeWidth="2" fill="none" strokeLinecap="round" />}
    </svg>
  );
};

/** PUC Animated Job Companion: Advocate (Constitutional & Legal Counsel) */
export const AdvocateCutout: React.FC<MascotCutoutProps> = ({
  className = 'w-26 h-34',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.45 : 1;
  return (
    <svg viewBox="0 0 130 162" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Advocate">
      <rect x="45" y="108" width="15" height="38" rx="5" fill="#0F172A" />
      <rect x="70" y="108" width="15" height="38" rx="5" fill="#0F172A" />
      <ellipse cx="52" cy="148" rx="10" ry="5" fill="#1E293B" />
      <ellipse cx="78" cy="148" rx="10" ry="5" fill="#1E293B" />
      <rect x="26" y="66" width="13" height="33" rx="6" fill="#1E293B" transform="rotate(14 40 68)" />
      <motion.g animate={{ rotate: [0, 12, 0] }} transition={{ duration: 2, repeat: Infinity }} style={{ originX: '90px', originY: '68px' }}>
        <rect x="90" y="64" width="13" height="33" rx="6" fill="#1E293B" transform="rotate(-18 90 68)" />
        <rect x="98" y="80" width="16" height="20" rx="2" fill="#991B1B" stroke="#FBBF24" strokeWidth="1.2" />
      </motion.g>
      {/* Advocate Robe & White Collar Bands */}
      <rect x="39" y="60" width="52" height="53" rx="11" fill="#1E293B" />
      <rect x="59" y="61" width="5" height="16" rx="1" fill="#FFFFFF" />
      <rect x="66" y="61" width="5" height="16" rx="1" fill="#FFFFFF" />
      <circle cx="65" cy="40" r="20" fill="#FFE0BD" />
      <path d="M45 35 Q65 18 85 35 Z" fill="#1E1B4B" />
      <motion.ellipse cx="57" cy="41" rx="3.1" ry="3.8" fill="#0F172A" animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }} transition={{ duration: 3.2, repeat: Infinity, times: [0, 0.9, 0.95, 1] }} />
      <motion.ellipse cx="73" cy="41" rx="3.1" ry="3.8" fill="#0F172A" animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }} transition={{ duration: 3.2, repeat: Infinity, times: [0, 0.9, 0.95, 1] }} />
      {isTalking || isLaughing ? <ellipse cx="65" cy="51.5" rx="4.5" ry="2.8" fill="#991B1B" /> : <path d="M59 51 Q65 55.5 71 51" stroke="#78350F" strokeWidth="2" fill="none" strokeLinecap="round" />}
    </svg>
  );
};

export const StageMascotArtwork: React.FC<
  MascotCutoutProps & { stage: EducationCategory; mascotName?: string | null }
> = ({ stage, mascotName, className, isTalking, isLaughing }) => {
  const resolvedStage = mascotName ? resolveStageFromMascot(mascotName, stage) : stage;
  if (resolvedStage === 'early') {
    return <ChintuCutout className={className} isTalking={isTalking} isLaughing={isLaughing} />;
  }
  if (resolvedStage === 'puc') {
    return <AnanyaCutout className={className} isTalking={isTalking} isLaughing={isLaughing} />;
  }
  return <VikramCutout className={className} isTalking={isTalking} isLaughing={isLaughing} />;
};
