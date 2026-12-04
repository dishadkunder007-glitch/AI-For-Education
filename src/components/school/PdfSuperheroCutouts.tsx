import React from 'react';
import { motion } from 'framer-motion';

interface CutoutProps {
  className?: string;
  isTalking?: boolean;
  isLaughing?: boolean;
}

const CUTOUT_FILTER: React.CSSProperties = {
  filter:
    'drop-shadow(0 0 2px #ffffff) drop-shadow(0 0 2px #ffffff) drop-shadow(0 9px 15px rgba(15,23,42,0.24))',
};

export const BatmanCutout: React.FC<CutoutProps> = ({
  className = 'w-26 h-34',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.5 : 1;
  return (
    <svg viewBox="0 0 130 160" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Batman">
      {/* Animated Flowing Scalloped Cape */}
      <motion.path
        d="M38 56 L14 134 L34 126 L48 136 L65 128 L82 136 L96 126 L116 134 L92 56 Z"
        fill="#1E293B"
        animate={{
          d: [
            'M38 56 L14 134 L34 126 L48 136 L65 128 L82 136 L96 126 L116 134 L92 56 Z',
            'M38 56 L10 130 L32 129 L48 132 L65 130 L82 134 L98 124 L119 130 L92 56 Z',
            'M38 56 L14 134 L34 126 L48 136 L65 128 L82 136 L96 126 L116 134 L92 56 Z',
          ],
        }}
        transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Boots & Legs */}
      <rect x="46" y="106" width="13" height="36" rx="4" fill="#94A3B8" />
      <rect x="71" y="106" width="13" height="36" rx="4" fill="#94A3B8" />
      <rect x="45" y="125" width="15" height="19" rx="4" fill="#0F172A" />
      <rect x="70" y="125" width="15" height="19" rx="4" fill="#0F172A" />
      <ellipse cx="52" cy="145" rx="9" ry="5" fill="#0F172A" />
      <ellipse cx="78" cy="145" rx="9" ry="5" fill="#0F172A" />

      {/* Tactical Grey-Black Torso + Bat Emblem */}
      <path d="M40 60 L90 60 L84 108 L46 108 Z" fill="#94A3B8" stroke="#334155" strokeWidth="1.2" />
      <ellipse cx="65" cy="76" rx="13" ry="7" fill="#FACC15" stroke="#0F172A" strokeWidth="1.4" />
      <path d="M55 76 Q60 72 65 75 Q70 72 75 76 Q70 79 65 78 Q60 79 55 76 Z" fill="#0F172A" />

      {/* Yellow Utility Belt */}
      <rect x="45" y="99" width="40" height="8" rx="2.5" fill="#F59E0B" stroke="#78350F" strokeWidth="1" />
      <rect x="61" y="98" width="8" height="10" rx="1.5" fill="#FDE047" stroke="#78350F" strokeWidth="1" />

      {/* Left & Right Gauntlet Arms */}
      <motion.g
        animate={{ rotate: [0, -8, 0] }}
        transition={{ duration: 2.2, repeat: Infinity }}
        style={{ originX: '40px', originY: '66px' }}
      >
        <rect x="27" y="64" width="14" height="34" rx="6" fill="#64748B" transform="rotate(14 40 66)" />
        <rect x="23" y="84" width="13" height="16" rx="4" fill="#0F172A" transform="rotate(14 40 66)" />
      </motion.g>
      <motion.g
        animate={{ rotate: [0, 12, 0] }}
        transition={{ duration: 1.8, repeat: Infinity }}
        style={{ originX: '90px', originY: '66px' }}
      >
        <rect x="89" y="64" width="14" height="34" rx="6" fill="#64748B" transform="rotate(-18 90 66)" />
        <rect x="93" y="84" width="13" height="16" rx="4" fill="#0F172A" transform="rotate(-18 90 66)" />
      </motion.g>

      {/* Pointed Bat Cowl & Face */}
      <polygon points="48,30 45,6 57,23" fill="#0F172A" />
      <polygon points="82,30 85,6 73,23" fill="#0F172A" />
      <circle cx="65" cy="39" r="21" fill="#0F172A" />
      <path d="M51 43 L79 43 C79 55, 72 59, 65 59 C58 59, 51 55, 51 43 Z" fill="#FED7AA" />
      {/* Glowing White Mask Eyes */}
      <motion.polygon
        points="53,36 62,38 55,41"
        fill="#FFFFFF"
        animate={{ scaleY: [eyeY, eyeY, 0.15, eyeY] }}
        transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <motion.polygon
        points="77,36 68,38 75,41"
        fill="#FFFFFF"
        animate={{ scaleY: [eyeY, eyeY, 0.15, eyeY] }}
        transition={{ duration: 3.4, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      {isTalking || isLaughing ? (
        <ellipse cx="65" cy="52" rx="4.5" ry="2.6" fill="#7C2D12" />
      ) : (
        <path d="M59 52 L71 51" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  );
};

export const SupermanCutout: React.FC<CutoutProps> = ({
  className = 'w-26 h-34',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeY = isLaughing ? 0.45 : 1;
  return (
    <svg viewBox="0 0 135 160" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Superman">
      {/* Animated Flowing Red Cape */}
      <motion.path
        d="M42 58 Q18 96 14 134 Q67 124 121 134 Q116 96 93 58 Z"
        fill="#EF4444"
        animate={{
          d: [
            'M42 58 Q18 96 14 134 Q67 124 121 134 Q116 96 93 58 Z',
            'M42 58 Q12 94 20 138 Q67 120 116 138 Q122 94 93 58 Z',
            'M42 58 Q18 96 14 134 Q67 124 121 134 Q116 96 93 58 Z',
          ],
        }}
        transition={{ duration: 2.3, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Legs & Red Hero Boots */}
      <rect x="49" y="105" width="14" height="36" rx="6" fill="#2563EB" />
      <rect x="72" y="105" width="14" height="36" rx="6" fill="#2563EB" />
      <rect x="49" y="126" width="14" height="17" rx="4" fill="#DC2626" />
      <rect x="72" y="126" width="14" height="17" rx="4" fill="#DC2626" />
      <ellipse cx="56" cy="144" rx="8" ry="4.5" fill="#DC2626" />
      <ellipse cx="79" cy="144" rx="8" ry="4.5" fill="#DC2626" />

      {/* Blue Hero Suit + Red Trunks & Gold Belt */}
      <path d="M41 58 L94 58 L87 104 L48 104 Z" fill="#2563EB" />
      <rect x="47" y="96" width="41" height="12" rx="4" fill="#DC2626" />
      <rect x="47" y="94" width="41" height="5" rx="2" fill="#FACC15" />

      {/* Golden-Red Chest Emblem */}
      <polygon points="55,66 80,66 84,74 67.5,87 51,74" fill="#FACC15" stroke="#DC2626" strokeWidth="2.2" />
      <text x="67.5" y="79" textAnchor="middle" fontSize="13" fontWeight="900" fill="#DC2626">
        S
      </text>

      {/* Heroic Open / Waving Arms */}
      <motion.g
        animate={{ rotate: [0, -10, 0] }}
        transition={{ duration: 1.8, repeat: Infinity }}
        style={{ originX: '41px', originY: '64px' }}
      >
        <rect x="20" y="64" width="24" height="11" rx="5.5" fill="#2563EB" transform="rotate(-18 41 64)" />
        <circle cx="20" cy="72" r="5.5" fill="#FED7AA" />
      </motion.g>
      <motion.g
        animate={{ rotate: [0, 14, 0] }}
        transition={{ duration: 1.6, repeat: Infinity }}
        style={{ originX: '94px', originY: '64px' }}
      >
        <rect x="92" y="60" width="24" height="11" rx="5.5" fill="#2563EB" transform="rotate(-24 94 64)" />
        <circle cx="114" cy="56" r="5.5" fill="#FED7AA" />
      </motion.g>

      {/* Head & Classic Black Hair */}
      <circle cx="67.5" cy="36" r="19" fill="#FED7AA" />
      <path d="M48 33 C50 14, 86 14, 87 33 L82 25 C72 23, 66 28, 63 29 C60 25, 53 25, 48 33 Z" fill="#0F172A" />
      {/* Blinking Eyes */}
      <motion.ellipse
        cx="60"
        cy="36"
        rx="2.8"
        ry="3.4"
        fill="#0F172A"
        animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
        transition={{ duration: 3.3, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <motion.ellipse
        cx="75"
        cy="36"
        rx="2.8"
        ry="3.4"
        fill="#0F172A"
        animate={{ scaleY: [eyeY, eyeY, 0.1, eyeY] }}
        transition={{ duration: 3.3, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      {isTalking || isLaughing ? (
        <ellipse cx="67.5" cy="46" rx="5" ry="3" fill="#991B1B" />
      ) : (
        <path d="M61 45 Q67.5 50 74 45" stroke="#7C2D12" strokeWidth="2.1" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
};

export const IronManCutout: React.FC<CutoutProps> = ({
  className = 'w-26 h-34',
  isTalking = false,
  isLaughing = false,
}) => {
  const eyeScale = isLaughing ? 0.5 : 1;
  return (
    <svg viewBox="0 0 135 160" className={`${className} select-none`} style={CUTOUT_FILTER} aria-label="Iron Man">
      {/* Armored Legs & Gold Plates */}
      <rect x="46" y="104" width="14" height="37" rx="5" fill="#B91C1C" />
      <rect x="74" y="104" width="14" height="37" rx="5" fill="#B91C1C" />
      <rect x="47" y="110" width="12" height="14" rx="3" fill="#FACC15" />
      <rect x="75" y="110" width="12" height="14" rx="3" fill="#FACC15" />
      <ellipse cx="53" cy="143" rx="10" ry="5.5" fill="#991B1B" />
      <ellipse cx="81" cy="143" rx="10" ry="5.5" fill="#991B1B" />

      {/* Crimson & Gold Armor Torso */}
      <path d="M40 58 L94 58 L87 104 L47 104 Z" fill="#B91C1C" stroke="#FACC15" strokeWidth="1.4" />
      <path d="M48 64 L86 64 L81 90 L53 90 Z" fill="#DC2626" />
      <rect x="52" y="92" width="30" height="8" rx="3" fill="#FACC15" />

      {/* Glowing Cyan Arc Reactor */}
      <motion.circle
        cx="67"
        cy="74"
        r="7.5"
        fill="#E0F2FE"
        stroke="#38BDF8"
        strokeWidth="2.5"
        animate={{ scale: [1, 1.15, 1] }}
        transition={{ duration: 1.5, repeat: Infinity }}
        style={{ originX: '67px', originY: '74px' }}
      />

      {/* Raised Repulsor Hand (matching PDF pose!) */}
      <motion.g
        animate={{ rotate: [0, -10, 0] }}
        transition={{ duration: 1.7, repeat: Infinity }}
        style={{ originX: '40px', originY: '64px' }}
      >
        <rect x="16" y="54" width="26" height="11" rx="5" fill="#B91C1C" transform="rotate(-14 40 64)" />
        <rect x="14" y="54" width="11" height="10" rx="3" fill="#FACC15" transform="rotate(-14 40 64)" />
        <motion.circle
          cx="15"
          cy="56"
          r="6"
          fill="#7DD3FC"
          animate={{ opacity: [0.5, 1, 0.5], scale: [0.9, 1.25, 0.9] }}
          transition={{ duration: 1.2, repeat: Infinity }}
          style={{ originX: '15px', originY: '56px' }}
        />
      </motion.g>

      {/* Right Armored Arm */}
      <motion.g
        animate={{ rotate: [0, 8, 0] }}
        transition={{ duration: 2.1, repeat: Infinity }}
        style={{ originX: '94px', originY: '64px' }}
      >
        <rect x="92" y="64" width="13" height="34" rx="5.5" fill="#B91C1C" transform="rotate(-18 94 64)" />
        <rect x="95" y="76" width="11" height="12" rx="3" fill="#FACC15" transform="rotate(-18 94 64)" />
      </motion.g>

      {/* Helmet & Gold Faceplate */}
      <ellipse cx="67" cy="36" rx="19" ry="22" fill="#B91C1C" />
      <path d="M52 24 L82 24 L80 51 L67 56 L54 51 Z" fill="#FACC15" />
      <rect x="61" y="16" width="12" height="9" rx="2" fill="#B91C1C" />

      {/* Glowing Helmet Eyes */}
      <motion.rect
        x="55"
        y="34"
        width="9"
        height="4.2"
        rx="1.5"
        fill="#E0F2FE"
        animate={{ scaleY: [eyeScale, eyeScale, 0.2, eyeScale] }}
        transition={{ duration: 3.5, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <motion.rect
        x="70"
        y="34"
        width="9"
        height="4.2"
        rx="1.5"
        fill="#E0F2FE"
        animate={{ scaleY: [eyeScale, eyeScale, 0.2, eyeScale] }}
        transition={{ duration: 3.5, repeat: Infinity, times: [0, 0.9, 0.95, 1] }}
      />
      <rect
        x="60"
        y={isTalking || isLaughing ? 46 : 47}
        width="14"
        height={isTalking || isLaughing ? 4 : 2.5}
        rx="1.2"
        fill="#991B1B"
      />
    </svg>
  );
};
