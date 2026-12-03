import React from 'react';
import { motion } from 'framer-motion';

interface CutoutProps {
  className?: string;
  isTalking?: boolean;
  isLaughing?: boolean;
}

/** Crisp white sticker-cutout outline so PUC characters appear as true die-cut animated cutouts */
const CUTOUT_FILTER: React.CSSProperties = {
  filter:
    'drop-shadow(0 0 2px #ffffff) drop-shadow(0 0 2px #ffffff) drop-shadow(0 9px 15px rgba(15,23,42,0.24))',
};

export const PoliceCutout: React.FC<CutoutProps> = ({
  className = 'w-26 h-34',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.45 : 1;

  return (
    <svg
      viewBox="0 0 130 162"
      className={`${className} select-none`}
      style={CUTOUT_FILTER}
      aria-label="Police"
    >
      <defs>
        <linearGradient id="polKhaki" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#C8A97E" />
          <stop offset="100%" stopColor="#9C7A4C" />
        </linearGradient>
        <linearGradient id="polSkin" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFE0BD" />
          <stop offset="100%" stopColor="#F5BA8C" />
        </linearGradient>
      </defs>

      {/* Khaki Trousers & Dark Brown Shoes */}
      <rect x="44" y="106" width="16" height="40" rx="5" fill="#9A784A" />
      <rect x="70" y="106" width="16" height="40" rx="5" fill="#9A784A" />
      <ellipse cx="51" cy="148" rx="11" ry="5.5" fill="#451A03" />
      <ellipse cx="79" cy="148" rx="11" ry="5.5" fill="#451A03" />

      {/* Left Arm */}
      <motion.g
        animate={{ rotate: [0, -8, 0] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        style={{ originX: '40px', originY: '68px' }}
      >
        <rect x="26" y="66" width="14" height="36" rx="6" fill="url(#polKhaki)" transform="rotate(11 40 68)" />
        <circle cx="29" cy="103" r="6" fill="url(#polSkin)" />
      </motion.g>

      {/* Right Animated Salute / Greeting Arm */}
      <motion.g
        animate={{ rotate: [0, 14, 0] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        style={{ originX: '90px', originY: '68px' }}
      >
        <rect x="90" y="62" width="14" height="35" rx="6" fill="url(#polKhaki)" transform="rotate(-22 90 68)" />
        <circle cx="105" cy="92" r="6" fill="url(#polSkin)" />
      </motion.g>

      {/* Khaki Uniform Shirt, Epaulets, Pockets & Leather Belt */}
      <rect x="39" y="60" width="52" height="50" rx="12" fill="url(#polKhaki)" stroke="#785A32" strokeWidth="1.2" />
      <rect x="39" y="59" width="14" height="5" rx="2" fill="#78350F" />
      <rect x="77" y="59" width="14" height="5" rx="2" fill="#78350F" />
      <rect x="44" y="72" width="15" height="12" rx="2.5" fill="#B08D5E" stroke="#785A32" strokeWidth="1" />
      <rect x="71" y="72" width="15" height="12" rx="2.5" fill="#B08D5E" stroke="#785A32" strokeWidth="1" />
      <line x1="65" y1="62" x2="65" y2="99" stroke="#785A32" strokeWidth="1.1" />
      <circle cx="65" cy="70" r="1.4" fill="#FACC15" />
      <circle cx="65" cy="81" r="1.4" fill="#FACC15" />
      <circle cx="65" cy="92" r="1.4" fill="#FACC15" />

      {/* Belt & Brass Buckle */}
      <rect x="39" y="99" width="52" height="8" rx="2" fill="#5C2D0C" />
      <rect x="60" y="98.5" width="10" height="9" rx="1.8" fill="#FACC15" stroke="#78350F" strokeWidth="1" />

      {/* Head & Peaked Cap */}
      <circle cx="65" cy="39" r="21" fill="url(#polSkin)" stroke="#D99B66" strokeWidth="0.9" />
      <path d="M44 33 Q44 21 65 21 Q86 21 86 33 Z" fill="#1E293B" />
      <path d="M39 24 Q65 6 91 24 L86 30 L44 30 Z" fill="#B08D5E" stroke="#785A32" strokeWidth="1.2" />
      <rect x="43" y="25" width="44" height="5.5" rx="2" fill="#5C2D0C" />
      <path d="M44 30 Q65 37 86 30 Z" fill="#29160A" />
      <circle cx="65" cy="19" r="4.4" fill="#FACC15" stroke="#78350F" strokeWidth="0.9" />

      {/* Blinking Eyes */}
      <motion.ellipse
        cx="57"
        cy="38"
        rx="3.2"
        ry="3.8"
        fill="#0F172A"
        animate={{ scaleY: [eyeY, eyeY, 0.12, eyeY] }}
        transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <motion.ellipse
        cx="73"
        cy="38"
        rx="3.2"
        ry="3.8"
        fill="#0F172A"
        animate={{ scaleY: [eyeY, eyeY, 0.12, eyeY] }}
        transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <circle cx="58" cy="36.8" r="1.1" fill="#FFFFFF" />
      <circle cx="74" cy="36.8" r="1.1" fill="#FFFFFF" />

      {/* Classic Mustache & Smile */}
      <path d="M55 46 Q65 42 75 46 Q70 49.5 65 48 Q60 49.5 55 46 Z" fill="#1E293B" />
      {isTalking || isLaughing ? (
        <ellipse cx="65" cy="52" rx="5" ry="2.8" fill="#991B1B" />
      ) : (
        <path d="M59 51.5 Q65 55 71 51.5" stroke="#78350F" strokeWidth="1.9" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
};

export const DoctorCutout: React.FC<CutoutProps> = ({
  className = 'w-26 h-34',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.45 : 1;

  return (
    <svg
      viewBox="0 0 130 162"
      className={`${className} select-none`}
      style={CUTOUT_FILTER}
      aria-label="Doctor"
    >
      <defs>
        <linearGradient id="docSkin" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFE0BD" />
          <stop offset="100%" stopColor="#F5BA8C" />
        </linearGradient>
        <linearGradient id="docCoat" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
      </defs>

      {/* Blue Trousers & Dark Shoes */}
      <rect x="44" y="106" width="16" height="40" rx="5" fill="#0284C7" />
      <rect x="70" y="106" width="16" height="40" rx="5" fill="#0284C7" />
      <ellipse cx="51" cy="148" rx="11" ry="5.5" fill="#1E293B" />
      <ellipse cx="79" cy="148" rx="11" ry="5.5" fill="#1E293B" />

      {/* Left Arm */}
      <motion.g
        animate={{ rotate: [0, -10, 0] }}
        transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
        style={{ originX: '40px', originY: '68px' }}
      >
        <rect x="26" y="66" width="14" height="36" rx="6" fill="url(#docCoat)" stroke="#CBD5E1" strokeWidth="1" transform="rotate(14 40 68)" />
        <circle cx="27" cy="102" r="6" fill="url(#docSkin)" />
      </motion.g>

      {/* Right Waving Arm */}
      <motion.g
        animate={{ rotate: [0, 18, 0] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
        style={{ originX: '90px', originY: '68px' }}
      >
        <rect x="90" y="60" width="14" height="35" rx="6" fill="url(#docCoat)" stroke="#CBD5E1" strokeWidth="1" transform="rotate(-24 90 68)" />
        <circle cx="107" cy="89" r="6" fill="url(#docSkin)" />
      </motion.g>

      {/* White Lab Coat over Light Blue Shirt & Tie */}
      <rect x="39" y="61" width="52" height="51" rx="13" fill="url(#docCoat)" stroke="#CBD5E1" strokeWidth="1.3" />
      <path d="M54 61 L65 89 L76 61 Z" fill="#BAE6FD" />
      <polygon points="63,65 67,65 66,85 65,88 64,85" fill="#0369A1" />
      <path d="M52 61 L61 86 L49 82 Z" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1" />
      <path d="M78 61 L69 86 L81 82 Z" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1" />

      {/* Pocket + Medical Pens */}
      <rect x="72" y="90" width="13" height="14" rx="2.5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
      <line x1="76" y1="86" x2="76" y2="91" stroke="#EF4444" strokeWidth="2.3" strokeLinecap="round" />
      <line x1="81" y1="85" x2="81" y2="91" stroke="#2563EB" strokeWidth="2.3" strokeLinecap="round" />

      {/* Stethoscope */}
      <path d="M49 61 Q47 84 65 88 Q83 84 81 61" stroke="#334155" strokeWidth="2.8" fill="none" />
      <circle cx="65" cy="89" r="4.2" fill="#94A3B8" stroke="#334155" strokeWidth="1.2" />

      {/* Head & Neat Hair */}
      <circle cx="65" cy="38" r="21" fill="url(#docSkin)" stroke="#D99B66" strokeWidth="0.9" />
      <path d="M44 36 C45 14, 85 14, 86 36 C79 24, 71 26, 65 22 C59 26, 51 25, 44 36 Z" fill="#334155" />

      {/* Blinking Eyes */}
      <motion.ellipse
        cx="57"
        cy="38"
        rx="3.2"
        ry="3.9"
        fill="#0F172A"
        animate={{ scaleY: [eyeY, eyeY, 0.12, eyeY] }}
        transition={{ duration: 3.1, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <motion.ellipse
        cx="73"
        cy="38"
        rx="3.2"
        ry="3.9"
        fill="#0F172A"
        animate={{ scaleY: [eyeY, eyeY, 0.12, eyeY] }}
        transition={{ duration: 3.1, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <circle cx="58" cy="36.8" r="1.1" fill="#FFFFFF" />
      <circle cx="74" cy="36.8" r="1.1" fill="#FFFFFF" />

      {/* Mouth */}
      {isTalking || isLaughing ? (
        <ellipse cx="65" cy="50" rx="5.2" ry="3.1" fill="#BE123C" />
      ) : (
        <path d="M58 49 Q65 55 72 49" stroke="#78350F" strokeWidth="2.1" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
};

export const ResearcherCutout: React.FC<CutoutProps> = ({
  className = 'w-28 h-34',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.42 : 1;

  return (
    <svg
      viewBox="0 0 135 162"
      className={`${className} select-none`}
      style={CUTOUT_FILTER}
      aria-label="Researcher"
    >
      <defs>
        <linearGradient id="resHair" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#451A03" />
          <stop offset="100%" stopColor="#1C0A02" />
        </linearGradient>
        <linearGradient id="resSkin" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFE4CC" />
          <stop offset="100%" stopColor="#F4BE96" />
        </linearGradient>
        <linearGradient id="resCoat" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
      </defs>

      {/* Subtle Animated Science Sparkle beside Researcher */}
      <motion.g
        animate={{ y: [0, -4, 0], rotate: [0, 15, 0], opacity: [0.75, 1, 0.75] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        style={{ originX: '115px', originY: '36px' }}
      >
        <ellipse cx="115" cy="36" rx="10" ry="4" fill="none" stroke="#38BDF8" strokeWidth="1.4" transform="rotate(30 115 36)" />
        <ellipse cx="115" cy="36" rx="10" ry="4" fill="none" stroke="#818CF8" strokeWidth="1.4" transform="rotate(-30 115 36)" />
        <circle cx="115" cy="36" r="2.3" fill="#0284C7" />
      </motion.g>

      {/* Long Dark Back Hair */}
      <path
        d="M34 38 C28 58, 29 88, 36 98 L99 98 C106 88, 107 58, 101 38 C98 14, 37 14, 34 38 Z"
        fill="url(#resHair)"
      />

      {/* Jeans & Sneakers */}
      <rect x="49" y="108" width="14" height="36" rx="5" fill="#2563EB" />
      <rect x="72" y="108" width="14" height="36" rx="5" fill="#2563EB" />
      <ellipse cx="55" cy="146" rx="10" ry="5.5" fill="#F8FAFC" stroke="#1D4ED8" strokeWidth="2" />
      <ellipse cx="80" cy="146" rx="10" ry="5.5" fill="#F8FAFC" stroke="#1D4ED8" strokeWidth="2" />

      {/* Inner Light Blue Hoodie Collar + Open White Lab Coat */}
      <rect x="41" y="65" width="53" height="47" rx="14" fill="url(#resCoat)" stroke="#CBD5E1" strokeWidth="1.3" />
      <path d="M55 65 L67.5 92 L80 65 Z" fill="#93C5FD" />
      <path d="M52 65 L62 88 L48 84 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
      <path d="M83 65 L73 88 L87 84 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
      {/* Lab Coat Pocket + Pen */}
      <rect x="75" y="91" width="12" height="12" rx="2" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
      <line x1="81" y1="87" x2="81" y2="92" stroke="#0284C7" strokeWidth="2.2" strokeLinecap="round" />

      {/* Animated Welcoming Namaste Arms & Hands */}
      <motion.g
        animate={{ y: [0, -2.5, 0], scale: [1, 1.03, 1] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        style={{ originX: '67.5px', originY: '82px' }}
      >
        <path d="M42 71 Q47 93 63 87" stroke="#E2E8F0" strokeWidth="10" fill="none" strokeLinecap="round" />
        <path d="M93 71 Q88 93 72 87" stroke="#E2E8F0" strokeWidth="10" fill="none" strokeLinecap="round" />
        {/* Pressed Greeting Hands */}
        <path d="M63 72 C60 80, 62 90, 67.5 90 C73 90, 75 80, 72 72 Q67.5 67 63 72 Z" fill="url(#resSkin)" stroke="#E2A478" strokeWidth="1" />
        <line x1="67.5" y1="70" x2="67.5" y2="89" stroke="#D99B66" strokeWidth="1" />
      </motion.g>

      {/* Head & Soft Cheek Blush */}
      <circle cx="67.5" cy="40" r="24" fill="url(#resSkin)" stroke="#E2A478" strokeWidth="0.9" />
      <ellipse cx="49" cy="46" rx="4.5" ry="2.4" fill="#FDA4AF" opacity="0.55" />
      <ellipse cx="86" cy="46" rx="4.5" ry="2.4" fill="#FDA4AF" opacity="0.55" />

      {/* Center-Parted Front Hair */}
      <path d="M41 37 C42 15, 93 15, 94 37 C86 27, 74 26, 67.5 23 C61 26, 49 27, 41 37 Z" fill="url(#resHair)" />
      {/* Soft Highlight Shine on Hair */}
      <path d="M48 24 Q60 17 72 20" stroke="#78350F" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.65" />

      {/* Big Cute Blinking Eyes */}
      <motion.ellipse
        cx="57"
        cy="40"
        rx="4.6"
        ry="5.2"
        fill="#1E1B18"
        animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
        transition={{ duration: 3.2, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <motion.ellipse
        cx="78"
        cy="40"
        rx="4.6"
        ry="5.2"
        fill="#1E1B18"
        animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
        transition={{ duration: 3.2, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <circle cx="58.5" cy="38.2" r="1.6" fill="#FFFFFF" />
      <circle cx="79.5" cy="38.2" r="1.6" fill="#FFFFFF" />

      {/* Large Round Glasses */}
      <g stroke="#292524" strokeWidth="2.2" fill="rgba(255,255,255,0.12)">
        <circle cx="56.5" cy="40" r="9.5" />
        <circle cx="78.5" cy="40" r="9.5" />
        <line x1="66" y1="39.5" x2="69" y2="39.5" />
      </g>

      {/* Mouth */}
      {isTalking || isLaughing ? (
        <ellipse cx="67.5" cy="53" rx="5.2" ry="3.2" fill="#BE123C" />
      ) : (
        <path d="M61 52 Q67.5 57 74 52" stroke="#9A3412" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
};
