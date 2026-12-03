import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Trophy, BrainCircuit, BookOpenCheck } from 'lucide-react';

export const HeroIllustration: React.FC = () => {
  return (
    <div className="relative w-full max-w-xl mx-auto">
      {/* Ambient glowing backdrop */}
      <div className="absolute -inset-4 bg-gradient-to-tr from-indigo-200/60 via-amber-100/60 to-emerald-200/60 rounded-[2.5rem] blur-2xl -z-10" />

      <div className="bg-white/90 backdrop-blur-lg border border-slate-200/80 rounded-[2rem] p-5 sm:p-7 shadow-2xl shadow-indigo-900/10">
        {/* Top pill */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-rose-400" />
            <span className="w-3 h-3 rounded-full bg-amber-400" />
            <span className="w-3 h-3 rounded-full bg-emerald-400" />
          </div>
          <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full">
            AI Adaptive Engine • N–PUC
          </span>
        </div>

        {/* 3 Age-Group Student Cards */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          {/* Early Learner */}
          <motion.div
            whileHover={{ y: -4 }}
            className="rounded-2xl bg-gradient-to-b from-amber-50 to-orange-100/80 border border-amber-200 p-3 text-center"
          >
            <svg viewBox="0 0 80 80" className="w-14 h-14 mx-auto mb-2">
              <circle cx="40" cy="40" r="36" fill="#FDE68A" />
              <circle cx="40" cy="36" r="16" fill="#FDBA74" />
              <path d="M24 34 C26 18, 54 18, 56 34" fill="#78350F" />
              <circle cx="34" cy="36" r="2.2" fill="#1E293B" />
              <circle cx="46" cy="36" r="2.2" fill="#1E293B" />
              <path d="M35 43 Q40 48 45 43" stroke="#1E293B" strokeWidth="2.2" fill="none" strokeLinecap="round" />
              <rect x="25" y="54" width="30" height="16" rx="8" fill="#F97316" />
              <text x="40" y="65" textAnchor="middle" fill="white" fontSize="9" fontWeight="bold">A B C</text>
            </svg>
            <div className="font-bold text-xs text-slate-900">Early Kids</div>
            <div className="text-[10px] text-amber-800 font-medium">Nursery – 5</div>
          </motion.div>

          {/* School Learner */}
          <motion.div
            whileHover={{ y: -4 }}
            className="rounded-2xl bg-gradient-to-b from-sky-50 to-indigo-100/80 border border-indigo-200 p-3 text-center"
          >
            <svg viewBox="0 0 80 80" className="w-14 h-14 mx-auto mb-2">
              <circle cx="40" cy="40" r="36" fill="#C7D2FE" />
              <circle cx="40" cy="35" r="16" fill="#FED7AA" />
              <path d="M23 32 C23 16, 57 16, 57 32 L54 25 L26 25 Z" fill="#1E293B" />
              <rect x="30" y="31" width="8" height="6" rx="2" fill="none" stroke="#312E81" strokeWidth="1.8" />
              <rect x="42" y="31" width="8" height="6" rx="2" fill="none" stroke="#312E81" strokeWidth="1.8" />
              <line x1="38" y1="34" x2="42" y2="34" stroke="#312E81" strokeWidth="1.8" />
              <path d="M36 43 Q40 46 44 43" stroke="#1E293B" strokeWidth="2" fill="none" strokeLinecap="round" />
              <rect x="23" y="54" width="34" height="16" rx="8" fill="#4F46E5" />
              <text x="40" y="65" textAnchor="middle" fill="white" fontSize="8" fontWeight="bold">6–10</text>
            </svg>
            <div className="font-bold text-xs text-slate-900">School Pro</div>
            <div className="text-[10px] text-indigo-800 font-medium">Class 6 – 10</div>
          </motion.div>

          {/* PUC Scholar */}
          <motion.div
            whileHover={{ y: -4 }}
            className="rounded-2xl bg-gradient-to-b from-violet-50 to-purple-100/80 border border-purple-200 p-3 text-center"
          >
            <svg viewBox="0 0 80 80" className="w-14 h-14 mx-auto mb-2">
              <circle cx="40" cy="40" r="36" fill="#DDD6FE" />
              <polygon points="40,11 58,19 40,26 22,19" fill="#4C1D95" />
              <circle cx="40" cy="37" r="15" fill="#FDBA74" />
              <circle cx="35" cy="36" r="2" fill="#1E293B" />
              <circle cx="45" cy="36" r="2" fill="#1E293B" />
              <path d="M36 44 Q40 47 44 44" stroke="#1E293B" strokeWidth="2" fill="none" strokeLinecap="round" />
              <rect x="23" y="54" width="34" height="16" rx="8" fill="#7C3AED" />
              <text x="40" y="65" textAnchor="middle" fill="white" fontSize="8" fontWeight="bold">PUC</text>
            </svg>
            <div className="font-bold text-xs text-slate-900">PUC Scholar</div>
            <div className="text-[10px] text-purple-800 font-medium">1st &amp; 2nd PUC</div>
          </motion.div>
        </div>

        {/* Live AI Learning Preview Box */}
        <div className="rounded-2xl bg-slate-900 text-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/30 border border-indigo-400/40 flex items-center justify-center">
                <BrainCircuit className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <div className="text-xs font-bold">ANVIKSHA AI Tutor</div>
                <div className="text-[11px] text-slate-400">Adapting to State, CBSE &amp; ICSE</div>
              </div>
            </div>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold">
              Active
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="bg-slate-800/80 rounded-xl p-2.5 border border-slate-700">
              <div className="text-slate-400 text-[10px]">Personalization</div>
              <div className="font-semibold text-white mt-0.5">3 Distinct Dashboards</div>
            </div>
            <div className="bg-slate-800/80 rounded-xl p-2.5 border border-slate-700">
              <div className="text-slate-400 text-[10px]">Languages</div>
              <div className="font-semibold text-white mt-0.5">English • ಕನ್ನಡ • हिन्दी</div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Badges */}
      <motion.div
        animate={{ y: [0, -7, 0] }}
        transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
        className="hidden sm:flex absolute -left-6 top-16 bg-white rounded-2xl px-3.5 py-2.5 shadow-lg border border-slate-200 items-center gap-2.5"
      >
        <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
          <Trophy className="w-4 h-4" />
        </div>
        <div>
          <div className="text-xs font-bold text-slate-900">Gamified Streaks</div>
          <div className="text-[10px] text-slate-500">Stars &amp; Daily XP</div>
        </div>
      </motion.div>

      <motion.div
        animate={{ y: [0, 7, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        className="hidden sm:flex absolute -right-5 bottom-12 bg-white rounded-2xl px-3.5 py-2.5 shadow-lg border border-slate-200 items-center gap-2.5"
      >
        <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
          <BookOpenCheck className="w-4 h-4" />
        </div>
        <div>
          <div className="text-xs font-bold text-slate-900">Smart Revision</div>
          <div className="text-[10px] text-slate-500">Chapter-wise Notes</div>
        </div>
      </motion.div>

      <motion.div
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        className="hidden sm:flex absolute right-8 -top-4 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-full px-3.5 py-1.5 shadow-md items-center gap-1.5 text-xs font-semibold"
      >
        <Sparkles className="w-3.5 h-3.5 text-amber-300" />
        AI-Powered Learning
      </motion.div>
    </div>
  );
};
