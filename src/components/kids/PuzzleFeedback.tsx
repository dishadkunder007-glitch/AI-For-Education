import React from 'react';
import { motion } from 'framer-motion';
import { XCircle, Lightbulb, RotateCcw } from 'lucide-react';

interface Props {
  status: 'correct' | 'wrong';
  message: string;
  hint?: string;
  onRetry?: () => void;
}

const PETAL_COLORS = ['#F43F5E', '#F59E0B', '#EC4899', '#8B5CF6', '#10B981', '#38BDF8'];

export const PuzzleFeedback: React.FC<Props> = ({ status, message, hint, onRetry }) => {
  if (status === 'correct') {
    return (
      <motion.div
        initial={{ scale: 0.88, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="relative overflow-hidden p-4 rounded-2xl bg-gradient-to-r from-emerald-50 via-amber-50 to-pink-50 border-2 border-emerald-400 text-center space-y-2"
      >
        {/* Colourful Floating Petals & Popping Flowers */}
        <div className="flex justify-center gap-3 pointer-events-none" aria-hidden="true">
          {PETAL_COLORS.map((color, idx) => (
            <motion.svg
              key={idx}
              viewBox="0 0 36 36"
              className="w-7 h-7"
              initial={{ y: 12, scale: 0.2, rotate: 0 }}
              animate={{
                y: [8, -10, 0],
                scale: [0.3, 1.25, 1],
                rotate: [0, idx % 2 === 0 ? 25 : -25, 0],
              }}
              transition={{ duration: 0.75, delay: idx * 0.06 }}
            >
              <circle cx="18" cy="8" r="6" fill={color} />
              <circle cx="27" cy="15" r="6" fill={color} />
              <circle cx="24" cy="25" r="6" fill={color} />
              <circle cx="12" cy="25" r="6" fill={color} />
              <circle cx="9" cy="15" r="6" fill={color} />
              <circle cx="18" cy="18" r="5" fill="#FACC15" />
            </motion.svg>
          ))}
        </div>

        <div className="font-playful font-bold text-base text-emerald-800">{message} 🌸</div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ x: -8, opacity: 0 }}
      animate={{ x: [0, -6, 6, -4, 4, 0], opacity: 1 }}
      transition={{ duration: 0.45 }}
      className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-400 space-y-2"
    >
      <div className="flex items-center justify-center gap-2 text-rose-700 font-playful font-bold text-sm sm:text-base">
        <XCircle className="w-6 h-6 text-rose-600 shrink-0" />
        <span>{message}</span>
      </div>
      {hint && (
        <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-800 bg-white/80 px-3 py-1.5 rounded-xl">
          <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
          <span>Hint: {hint}</span>
        </div>
      )}
      {onRetry && (
        <div className="text-center">
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-1.5 rounded-xl bg-rose-600 text-white font-playful font-bold text-xs inline-flex items-center gap-1 cursor-pointer hover:bg-rose-700"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Try Again
          </button>
        </div>
      )}
    </motion.div>
  );
};
