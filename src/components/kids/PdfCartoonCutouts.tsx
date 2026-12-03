import React from 'react';
import { motion } from 'framer-motion';

interface CutoutProps {
  className?: string;
  isTalking?: boolean;
  isLaughing?: boolean;
}

/** Crisp white sticker-cutout filter so characters look like true die-cut animated cutouts */
const CUTOUT_FILTER: React.CSSProperties = {
  filter:
    'drop-shadow(0 0 2px #ffffff) drop-shadow(0 0 2px #ffffff) drop-shadow(0 8px 14px rgba(15,23,42,0.22))',
};

export const TomAndJerryCutout: React.FC<CutoutProps> = ({
  className = 'w-28 h-32',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.45 : 1;
  return (
    <svg viewBox="0 0 155 155" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Tom and jerry">
      {/* TOM (Left — Grey-Blue Cat waving) */}
      <g>
        {/* Tail */}
        <motion.path
          d="M28 114 Q8 106 14 82"
          stroke="#64748B"
          strokeWidth="7"
          fill="none"
          strokeLinecap="round"
          animate={{ d: ['M28 114 Q8 106 14 82', 'M28 114 Q6 96 18 76', 'M28 114 Q8 106 14 82'] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* Legs & White Feet */}
        <rect x="33" y="114" width="11" height="24" rx="5" fill="#64748B" />
        <rect x="52" y="114" width="11" height="24" rx="5" fill="#64748B" />
        <ellipse cx="38" cy="139" rx="9" ry="5.5" fill="#FFFFFF" />
        <ellipse cx="57" cy="139" rx="9" ry="5.5" fill="#FFFFFF" />
        {/* Body + White Belly */}
        <ellipse cx="48" cy="94" rx="22" ry="26" fill="#64748B" />
        <ellipse cx="49" cy="96" rx="13" ry="19" fill="#F8FAFC" />
        {/* Waving Left Arm */}
        <motion.g
          animate={{ rotate: [0, -18, 0] }}
          transition={{ duration: 1.3, repeat: Infinity }}
          style={{ originX: '66px', originY: '82px' }}
        >
          <rect x="64" y="64" width="24" height="9.5" rx="4.8" fill="#64748B" transform="rotate(-32 66 82)" />
          <circle cx="84" cy="56" r="6" fill="#FFFFFF" />
        </motion.g>
        {/* Right Arm */}
        <rect x="18" y="84" width="16" height="9" rx="4.5" fill="#64748B" transform="rotate(24 28 86)" />
        <circle cx="19" cy="92" r="5.5" fill="#FFFFFF" />
        {/* Ears */}
        <polygon points="28,42 22,12 43,29" fill="#64748B" />
        <polygon points="29,37 25,18 39,30" fill="#FDA4AF" />
        <polygon points="54,29 70,12 68,42" fill="#64748B" />
        <polygon points="56,30 67,18 65,37" fill="#FDA4AF" />
        {/* Head & White Muzzle */}
        <ellipse cx="48" cy="49" rx="24" ry="22" fill="#64748B" />
        <ellipse cx="48" cy="57" rx="17" ry="11" fill="#F8FAFC" />
        {/* Blinking Eyes */}
        <motion.ellipse
          cx="40"
          cy="43"
          rx="5"
          ry="6.5"
          fill="#FEF08A"
          animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
          transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
        />
        <motion.ellipse
          cx="56"
          cy="43"
          rx="5"
          ry="6.5"
          fill="#FEF08A"
          animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
          transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
        />
        <circle cx="41" cy="44" r="2.5" fill="#0F172A" />
        <circle cx="57" cy="44" r="2.5" fill="#0F172A" />
        <ellipse cx="48" cy="52" rx="4" ry="2.8" fill="#1E293B" />
        {isTalking || isLaughing ? (
          <ellipse cx="48" cy="61" rx="6" ry="3.8" fill="#BE123C" />
        ) : (
          <path d="M40 59 Q48 65 56 59" stroke="#1E293B" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        )}
      </g>

      {/* JERRY (Right — Cheerful Brown Mouse) */}
      <g>
        {/* Tail */}
        <path d="M126 124 Q146 118 142 98" stroke="#D97706" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        {/* Feet & Body */}
        <ellipse cx="104" cy="138" rx="7" ry="4" fill="#B45309" />
        <ellipse cx="120" cy="138" rx="7" ry="4" fill="#B45309" />
        <ellipse cx="112" cy="116" rx="14" ry="18" fill="#B45309" />
        <ellipse cx="112" cy="118" rx="9" ry="13" fill="#FDE68A" />
        {/* Waving Mouse Hand */}
        <motion.g
          animate={{ rotate: [0, 22, 0] }}
          transition={{ duration: 1.1, repeat: Infinity }}
          style={{ originX: '124px', originY: '108px' }}
        >
          <rect x="122" y="96" width="14" height="6.5" rx="3.2" fill="#B45309" transform="rotate(-35 124 108)" />
          <circle cx="135" cy="95" r="3.8" fill="#FDE68A" />
        </motion.g>
        {/* Big Round Mouse Ears */}
        <circle cx="96" cy="76" r="11" fill="#B45309" />
        <circle cx="96" cy="76" r="7" fill="#FDA4AF" />
        <circle cx="128" cy="76" r="11" fill="#B45309" />
        <circle cx="128" cy="76" r="7" fill="#FDA4AF" />
        {/* Head */}
        <circle cx="112" cy="88" r="16" fill="#B45309" />
        <ellipse cx="112" cy="94" rx="12" ry="8" fill="#FDE68A" />
        <motion.ellipse
          cx="106"
          cy="85"
          rx="3"
          ry="4"
          fill="#FFFFFF"
          animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
          transition={{ duration: 3, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
        />
        <motion.ellipse
          cx="118"
          cy="85"
          rx="3"
          ry="4"
          fill="#FFFFFF"
          animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
          transition={{ duration: 3, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
        />
        <circle cx="106.5" cy="85.5" r="1.7" fill="#0F172A" />
        <circle cx="118.5" cy="85.5" r="1.7" fill="#0F172A" />
        <circle cx="112" cy="91" r="2.5" fill="#0F172A" />
        <path d="M107 96 Q112 100 117 96" stroke="#78350F" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
};

export const RabbitCutout: React.FC<CutoutProps> = ({
  className = 'w-24 h-32',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.4 : 1;
  return (
    <svg viewBox="0 0 120 155" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Rabbit">
      <defs>
        <radialGradient id="rabFur" cx="45%" cy="35%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F5ECE1" />
        </radialGradient>
      </defs>
      {/* Animated Tall Fluffy Ears */}
      <motion.g
        animate={{ rotate: [0, -4, 0, 3, 0] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        style={{ originX: '44px', originY: '52px' }}
      >
        <ellipse cx="42" cy="27" rx="11" ry="26" fill="url(#rabFur)" stroke="#E7D8C9" strokeWidth="1.2" transform="rotate(-10 42 27)" />
        <ellipse cx="42" cy="29" rx="5.5" ry="18" fill="#FBCFE8" transform="rotate(-10 42 29)" />
      </motion.g>
      <motion.g
        animate={{ rotate: [0, 4, 0, -3, 0] }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        style={{ originX: '76px', originY: '52px' }}
      >
        <ellipse cx="78" cy="27" rx="11" ry="26" fill="url(#rabFur)" stroke="#E7D8C9" strokeWidth="1.2" transform="rotate(10 78 27)" />
        <ellipse cx="78" cy="29" rx="5.5" ry="18" fill="#FBCFE8" transform="rotate(10 78 29)" />
      </motion.g>

      {/* Fluffy Tail & Seated Body */}
      <circle cx="88" cy="122" r="9" fill="#FFFFFF" stroke="#E7D8C9" strokeWidth="1" />
      <ellipse cx="60" cy="110" rx="27" ry="28" fill="url(#rabFur)" stroke="#E7D8C9" strokeWidth="1.2" />
      <ellipse cx="60" cy="112" rx="16" ry="19" fill="#FFFFFF" />
      {/* Seated Feet */}
      <ellipse cx="41" cy="136" rx="12" ry="7" fill="#FFF8F0" stroke="#E7D8C9" strokeWidth="1.2" />
      <ellipse cx="79" cy="136" rx="12" ry="7" fill="#FFF8F0" stroke="#E7D8C9" strokeWidth="1.2" />
      {/* Cute Front Paws */}
      <motion.ellipse
        cx="46"
        cy="108"
        rx="6"
        ry="10"
        fill="#FFFFFF"
        stroke="#E7D8C9"
        strokeWidth="1.2"
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 1.8, repeat: Infinity }}
      />
      <motion.ellipse
        cx="74"
        cy="108"
        rx="6"
        ry="10"
        fill="#FFFFFF"
        stroke="#E7D8C9"
        strokeWidth="1.2"
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 1.8, repeat: Infinity, delay: 0.2 }}
      />

      {/* Head */}
      <ellipse cx="60" cy="68" rx="28" ry="24" fill="url(#rabFur)" stroke="#E7D8C9" strokeWidth="1.2" />
      {/* Big Bright Eyes */}
      <motion.ellipse
        cx="48"
        cy="65"
        rx="5.5"
        ry="6.8"
        fill="#3B2314"
        animate={{ scaleY: [eyeY, eyeY, 0.08, eyeY] }}
        transition={{ duration: 3.2, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <motion.ellipse
        cx="72"
        cy="65"
        rx="5.5"
        ry="6.8"
        fill="#3B2314"
        animate={{ scaleY: [eyeY, eyeY, 0.08, eyeY] }}
        transition={{ duration: 3.2, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <circle cx="49.5" cy="62.5" r="2.1" fill="#FFFFFF" />
      <circle cx="73.5" cy="62.5" r="2.1" fill="#FFFFFF" />
      {/* Rosy Cheeks, Pink Nose & Smile */}
      <circle cx="38" cy="74" r="4.5" fill="#FBCFE8" opacity="0.85" />
      <circle cx="82" cy="74" r="4.5" fill="#FBCFE8" opacity="0.85" />
      <ellipse cx="60" cy="73" rx="3.8" ry="2.6" fill="#F472B6" />
      {isTalking || isLaughing ? (
        <ellipse cx="60" cy="81" rx="4.5" ry="3.8" fill="#FB7185" />
      ) : (
        <path d="M53 78 Q60 84 67 78" stroke="#9D174D" strokeWidth="2" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
};

export const ShinchanCutout: React.FC<CutoutProps> = ({
  className = 'w-24 h-32',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.38 : 1;
  return (
    <svg viewBox="0 0 120 155" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Shinchan">
      {/* Legs & White Shoes */}
      <rect x="40" y="114" width="11" height="21" rx="4" fill="#FED7AA" />
      <rect x="69" y="114" width="11" height="21" rx="4" fill="#FED7AA" />
      <rect x="40" y="128" width="11" height="6" fill="#FFFFFF" />
      <rect x="69" y="128" width="11" height="6" fill="#FFFFFF" />
      <ellipse cx="45" cy="138" rx="9" ry="5" fill="#FACC15" stroke="#CA8A04" strokeWidth="1" />
      <ellipse cx="75" cy="138" rx="9" ry="5" fill="#FACC15" stroke="#CA8A04" strokeWidth="1" />

      {/* Yellow Shorts */}
      <rect x="33" y="96" width="54" height="22" rx="8" fill="#FACC15" />
      {/* Red Shirt */}
      <rect x="30" y="62" width="60" height="38" rx="14" fill="#EF4444" />

      {/* Animated Heart / Happy Hands Pose */}
      <motion.g
        animate={{ scale: [1, 1.07, 1] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        style={{ originX: '60px', originY: '82px' }}
      >
        <rect x="22" y="70" width="22" height="10" rx="5" fill="#EF4444" transform="rotate(24 32 75)" />
        <rect x="76" y="70" width="22" height="10" rx="5" fill="#EF4444" transform="rotate(-24 88 75)" />
        <circle cx="48" cy="82" r="5.5" fill="#FED7AA" />
        <circle cx="72" cy="82" r="5.5" fill="#FED7AA" />
        <path d="M60 89 C55 84, 51 77, 56 75 C58.5 74, 60 76.5, 60 76.5 C60 76.5, 61.5 74, 64 75 C69 77, 65 84, 60 89 Z" fill="#FB7185" />
      </motion.g>

      {/* Round-Cheeked Head */}
      <path d="M29 44 C29 19, 91 19, 91 44 C91 61, 77 67, 60 67 C43 67, 29 61, 29 44 Z" fill="#FED7AA" />
      {/* Ear */}
      <circle cx="28" cy="48" r="6" fill="#FED7AA" />
      {/* Classic Short Black Hair */}
      <path d="M30 37 C32 16, 86 16, 89 35 C75 26, 44 26, 30 37 Z" fill="#1E293B" />
      {/* Signature Thick Eyebrows */}
      <motion.path
        d="M41 34 Q48 29 55 34"
        stroke="#0F172A"
        strokeWidth="4.5"
        fill="none"
        strokeLinecap="round"
        animate={{ y: [0, -2, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      />
      <motion.path
        d="M65 34 Q72 29 79 34"
        stroke="#0F172A"
        strokeWidth="4.5"
        fill="none"
        strokeLinecap="round"
        animate={{ y: [0, -2, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      />
      {/* Eyes */}
      <motion.ellipse
        cx="48"
        cy="43"
        rx="4.8"
        ry="5.5"
        fill="#0F172A"
        animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
        transition={{ duration: 3.1, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <motion.ellipse
        cx="72"
        cy="43"
        rx="4.8"
        ry="5.5"
        fill="#0F172A"
        animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
        transition={{ duration: 3.1, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <circle cx="49" cy="41.5" r="1.6" fill="#FFFFFF" />
      <circle cx="73" cy="41.5" r="1.6" fill="#FFFFFF" />
      {/* Rosy Cheeks & Mouth */}
      <circle cx="38" cy="51" r="4.5" fill="#FB7185" opacity="0.65" />
      <circle cx="82" cy="51" r="4.5" fill="#FB7185" opacity="0.65" />
      <ellipse cx="60" cy="57" rx={isTalking || isLaughing ? 6 : 4.5} ry={isTalking || isLaughing ? 5 : 3.5} fill="#9A3412" />
    </svg>
  );
};

export const DoraemonCutout: React.FC<CutoutProps> = ({
  className = 'w-24 h-32',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.42 : 1;
  return (
    <svg viewBox="0 0 125 155" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Doraemon">
      {/* Little Red Tail */}
      <circle cx="24" cy="112" r="5" fill="#EF4444" />
      {/* Round Feet */}
      <ellipse cx="45" cy="137" rx="13" ry="7" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.5" />
      <ellipse cx="80" cy="137" rx="13" ry="7" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.5" />

      {/* Blue Body + White Belly & 4D Pocket */}
      <rect x="31" y="75" width="62" height="58" rx="24" fill="#0EA5E9" />
      <ellipse cx="62" cy="102" rx="23" ry="23" fill="#FFFFFF" />
      <path d="M44 102 L80 102 A18 16 0 0 1 44 102 Z" fill="#F8FAFC" stroke="#0284C7" strokeWidth="1.6" />

      {/* Left Arm */}
      <rect x="16" y="84" width="20" height="11" rx="5.5" fill="#0EA5E9" transform="rotate(-24 26 88)" />
      <circle cx="16" cy="92" r="7" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.2" />

      {/* Waving Right Hand */}
      <motion.g
        animate={{ rotate: [0, 22, 0] }}
        transition={{ duration: 1.4, repeat: Infinity }}
        style={{ originX: '88px', originY: '84px' }}
      >
        <rect x="86" y="70" width="22" height="11" rx="5.5" fill="#0EA5E9" transform="rotate(-32 88 84)" />
        <circle cx="107" cy="70" r="7" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.2" />
      </motion.g>

      {/* Red Collar & Golden Bell */}
      <rect x="34" y="72" width="56" height="7" rx="3.5" fill="#EF4444" />
      <circle cx="62" cy="80" r="6.5" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
      <circle cx="62" cy="81" r="1.8" fill="#78350F" />

      {/* Big Blue Head + White Face */}
      <circle cx="62" cy="44" r="34" fill="#0EA5E9" />
      <ellipse cx="62" cy="49" rx="27" ry="24" fill="#FFFFFF" />

      {/* Big Oval Eyes */}
      <motion.ellipse
        cx="53"
        cy="31"
        rx="7"
        ry="9"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="1.5"
        animate={{ scaleY: [eyeY, eyeY, 0.12, eyeY] }}
        transition={{ duration: 3.5, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <motion.ellipse
        cx="71"
        cy="31"
        rx="7"
        ry="9"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="1.5"
        animate={{ scaleY: [eyeY, eyeY, 0.12, eyeY] }}
        transition={{ duration: 3.5, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <circle cx="55" cy="32" r="2.6" fill="#0F172A" />
      <circle cx="69" cy="32" r="2.6" fill="#0F172A" />

      {/* Red Nose & Whiskers */}
      <circle cx="62" cy="41" r="5.2" fill="#EF4444" />
      <circle cx="60.5" cy="39.5" r="1.5" fill="#FFFFFF" />
      <line x1="62" y1="46" x2="62" y2="57" stroke="#0F172A" strokeWidth="1.6" />
      <g stroke="#0F172A" strokeWidth="1.4" strokeLinecap="round">
        <line x1="36" y1="43" x2="49" y2="46" />
        <line x1="35" y1="49" x2="49" y2="49" />
        <line x1="36" y1="55" x2="49" y2="52" />
        <line x1="88" y1="43" x2="75" y2="46" />
        <line x1="89" y1="49" x2="75" y2="49" />
        <line x1="88" y1="55" x2="75" y2="52" />
      </g>

      {/* Big Cheerful Smile */}
      {isTalking || isLaughing ? (
        <path d="M44 55 Q62 72 80 55 Z" fill="#EF4444" stroke="#0F172A" strokeWidth="1.5" />
      ) : (
        <path d="M44 55 Q62 67 80 55" stroke="#0F172A" strokeWidth="2" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
};

export const SheruBhaiCutout: React.FC<CutoutProps> = ({
  className = 'w-24 h-32',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.4 : 1;
  return (
    <svg viewBox="0 0 120 155" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Sheru bhai">
      <defs>
        <radialGradient id="sbCreamMane" cx="45%" cy="35%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="65%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
        <radialGradient id="sbSuitFace" cx="45%" cy="35%">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="100%" stopColor="#F59E0B" />
        </radialGradient>
      </defs>

      {/* Legs & Dress Shoes */}
      <rect x="41" y="114" width="13" height="25" rx="4" fill="#CBD5E1" />
      <rect x="66" y="114" width="13" height="25" rx="4" fill="#CBD5E1" />
      <ellipse cx="47" cy="141" rx="10" ry="5.5" fill="#334155" />
      <ellipse cx="73" cy="141" rx="10" ry="5.5" fill="#334155" />

      {/* Tailored Cream/White Suit Jacket (matching PDF Sheru bhai) */}
      <path d="M32 74 Q60 68 88 74 L91 118 L29 118 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />
      {/* Inner Shirt & Golden Tie/Pocket Accent */}
      <polygon points="50,74 70,74 60,104" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
      <polygon points="57,76 63,76 61,98 59,98" fill="#F59E0B" />
      <rect x="70" y="88" width="8" height="4" rx="1" fill="#F59E0B" />

      {/* Left Arm */}
      <rect x="19" y="76" width="14" height="28" rx="6" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" transform="rotate(14 28 80)" />
      <circle cx="21" cy="105" r="5.5" fill="#FDE68A" />

      {/* Waving Hand Holding Sparkle */}
      <motion.g
        animate={{ rotate: [0, 14, 0] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        style={{ originX: '88px', originY: '82px' }}
      >
        <rect x="86" y="68" width="13" height="26" rx="6" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.2" transform="rotate(-30 88 82)" />
        <circle cx="101" cy="68" r="5.5" fill="#FDE68A" />
        <text x="103" y="60" fontSize="14">✨</text>
      </motion.g>

      {/* Fluffy White-Gold Lion Mane */}
      <circle cx="60" cy="44" r="32" fill="url(#sbCreamMane)" />
      <circle cx="35" cy="24" r="8" fill="#FDE68A" />
      <circle cx="85" cy="24" r="8" fill="#FDE68A" />
      {/* Face */}
      <ellipse cx="60" cy="46" rx="21" ry="20" fill="url(#sbSuitFace)" />
      <ellipse cx="60" cy="54" rx="14" ry="9" fill="#FFFBEB" />

      {/* Expressive Eyes */}
      <motion.ellipse
        cx="51"
        cy="42"
        rx="4"
        ry="4.8"
        fill="#1E293B"
        animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
        transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <motion.ellipse
        cx="69"
        cy="42"
        rx="4"
        ry="4.8"
        fill="#1E293B"
        animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
        transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <circle cx="52" cy="40.5" r="1.4" fill="#FFFFFF" />
      <circle cx="70" cy="40.5" r="1.4" fill="#FFFFFF" />

      <polygon points="56,49 64,49 60,54" fill="#78350F" />
      {isTalking || isLaughing ? (
        <ellipse cx="60" cy="59" rx="6" ry="3.6" fill="#991B1B" />
      ) : (
        <path d="M52 57 Q60 63 68 57" stroke="#78350F" strokeWidth="2.3" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
};
