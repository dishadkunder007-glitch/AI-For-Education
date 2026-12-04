import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Lock,
  CheckCircle2,
  Sparkles,
  Compass,
  Flag,
  BookOpen,
  Network,
  HelpCircle,
  Layers,
} from 'lucide-react';
import { RoadmapLevelItem, SubLevelItem } from '../../types';

interface Props {
  levels: RoadmapLevelItem[];
  unlockedUpTo: number;
  completedLevels: number[];
  mode: 'superhero' | 'career';
  onSelectLevel: (level: RoadmapLevelItem) => void;
  onSelectSublevel?: (level: RoadmapLevelItem, sublevel: SubLevelItem) => void;
}

const SUB_MODE_ICON: Record<SubLevelItem['mode'], React.ElementType> = {
  lesson: BookOpen,
  mindmap: Network,
  flashcards: Layers,
  quiz: HelpCircle,
};

/** Horizontal S-curve offsets (%) as path winds bottom-to-top Candy Crush style */
const S_CURVE_OFFSETS = [0, -18, -26, -12, 16, 26, 14, -14, -24, 0];

export const Roadmap3D: React.FC<Props> = ({
  levels,
  unlockedUpTo,
  completedLevels,
  mode,
  onSelectLevel,
  onSelectSublevel,
}) => {
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const [expandedLevel, setExpandedLevel] = useState<number>(unlockedUpTo);

  // Render levels BOTTOM-TO-TOP: Level 1 at bottom, highest level (Level 10) at summit
  const bottomToTopLevels = [...levels].sort((a, b) => b.level - a.level);

  const handleLevelClick = (lvl: RoadmapLevelItem) => {
    if (lvl.level > unlockedUpTo) {
      setLockedNotice(
        `Level ${lvl.level} is LOCKED! Complete the required chapter & pass the quiz in Level ${lvl.level - 1} first.`
      );
      return;
    }
    setLockedNotice(null);
    setExpandedLevel(lvl.level);
    onSelectLevel(lvl);
  };

  const handleSubClick = (lvl: RoadmapLevelItem, sub: SubLevelItem) => {
    if (lvl.level > unlockedUpTo) {
      setLockedNotice(
        `Sublevel ${sub.code} is LOCKED until you complete Level ${lvl.level - 1}!`
      );
      return;
    }
    setLockedNotice(null);
    if (onSelectSublevel) {
      onSelectSublevel(lvl, sub);
    } else {
      onSelectLevel(lvl);
    }
  };

  return (
    <div className="rounded-3xl bg-white text-slate-900 border border-indigo-100 shadow-lg overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-sky-50 via-white to-purple-50">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-sm">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display font-extrabold text-base sm:text-lg text-slate-900">
              {mode === 'superhero'
                ? 'Vertical Adventure Roadmap (Bottom → Summit)'
                : 'Vertical PUC Academic Roadmap (Bottom → Summit)'}
            </h2>
            <p className="text-[11px] text-slate-500">
              Start at Level 1 below and climb upward • Tap any unlocked major level or sublevel node
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800">
            {completedLevels.length}/{levels.length} Done
          </span>
          <span className="px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-800">
            Unlocked: Level 1–{unlockedUpTo}
          </span>
        </div>
      </div>

      {/* Locked Feedback Banner */}
      {lockedNotice && (
        <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{lockedNotice}</span>
        </div>
      )}

      {/* Candy Crush-Style Winding Vertical 3D-Elevated Trail (Summit Top -> Base Level 1 Bottom) */}
      <div className="relative px-4 sm:px-8 py-8 bg-gradient-to-b from-indigo-50/70 via-sky-50/40 to-amber-50/60 overflow-hidden">
        {/* Summit Banner at Top */}
        <div className="flex justify-center mb-8">
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-display font-extrabold text-xs shadow-md">
            <Flag className="w-4 h-4" />
            SUMMIT GOAL • LEVEL {levels.length} MASTERY
          </div>
        </div>

        {/* Vertical Winding Spine Connector */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute left-1/2 top-24 bottom-24 w-3 -translate-x-1/2 rounded-full bg-gradient-to-t from-emerald-300 via-sky-300 to-violet-300 opacity-55 shadow-inner"
        />

        <div className="relative max-w-4xl mx-auto space-y-6">
          {bottomToTopLevels.map((lvl, idxFromTop) => {
            const isCompleted = completedLevels.includes(lvl.level);
            const isUnlocked = lvl.level <= unlockedUpTo;
            const isCurrent = lvl.level === unlockedUpTo && !isCompleted;
            const isExpanded = expandedLevel === lvl.level;

            const offsetPct = S_CURVE_OFFSETS[(lvl.level - 1) % S_CURVE_OFFSETS.length];
            const sublevels = lvl.sublevels || [];

            return (
              <div
                key={lvl.level}
                className="relative flex flex-col items-center"
              >
                {/* Path node container with responsive horizontal S-offset on sm+ */}
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idxFromTop * 0.03 }}
                  style={{ marginLeft: `${offsetPct}%` }}
                  className="w-full max-w-lg transition-all"
                >
                  <div
                    onClick={() => handleLevelClick(lvl)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') handleLevelClick(lvl);
                    }}
                    className={`rounded-3xl p-4 sm:p-5 border-2 shadow-md transition cursor-pointer ${
                      isCompleted
                        ? 'bg-gradient-to-r from-emerald-50 to-teal-50 border-emerald-400 hover:shadow-lg'
                        : isCurrent
                        ? 'bg-gradient-to-r from-sky-50 via-white to-indigo-50 border-sky-500 ring-4 ring-sky-200/70 hover:-translate-y-0.5'
                        : isUnlocked
                        ? 'bg-white border-indigo-200 hover:border-indigo-400'
                        : 'bg-slate-100/90 border-slate-300 opacity-80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        {/* Candy-style glossy 3D level medallion */}
                        <motion.div
                          animate={isCurrent ? { scale: [1, 1.08, 1] } : undefined}
                          transition={{ duration: 1.8, repeat: Infinity }}
                          className={`w-13 h-13 rounded-2xl flex flex-col items-center justify-center font-display font-extrabold border-b-4 shadow-md shrink-0 ${
                            isCompleted
                              ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-white border-emerald-800'
                              : isUnlocked
                              ? 'bg-gradient-to-b from-sky-400 to-indigo-600 text-white border-indigo-800'
                              : 'bg-gradient-to-b from-slate-300 to-slate-400 text-slate-700 border-slate-500'
                          }`}
                        >
                          <span className="text-[9px] uppercase tracking-wider opacity-85">LVL</span>
                          <span className="text-lg leading-none">{lvl.level}</span>
                        </motion.div>

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display font-extrabold text-sm sm:text-base text-slate-900">
                              {mode === 'career' ? `Level ${lvl.level}` : `Level ${lvl.level}: ${lvl.title}`}
                            </h3>
                            {isCurrent && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold animate-pulse">
                                NEXT MILESTONE
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5">{lvl.subtitle}</p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isCompleted ? (
                          <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                        ) : isUnlocked ? (
                          <Sparkles className="w-5 h-5 text-sky-600" />
                        ) : (
                          <Lock className="w-5 h-5 text-slate-500" />
                        )}
                      </div>
                    </div>

                    {/* Sublevel Stepping Stones inside this Major Level */}
                    {sublevels.length > 0 && (isExpanded || isCurrent || isCompleted) && (
                      <div className="mt-4 pt-3 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {sublevels.map((sub) => {
                          const SubIcon = SUB_MODE_ICON[sub.mode];
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSubClick(lvl, sub);
                              }}
                              className={`px-3 py-2 rounded-xl border text-left text-[11px] font-bold flex items-center gap-2 transition cursor-pointer ${
                                isCompleted
                                  ? 'bg-white border-emerald-200 text-emerald-900 hover:bg-emerald-100/60'
                                  : isUnlocked
                                  ? 'bg-white border-sky-200 text-slate-800 hover:border-indigo-500 hover:bg-indigo-50/50'
                                  : 'bg-slate-200/70 border-slate-300 text-slate-500'
                              }`}
                            >
                              <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 inline-flex items-center justify-center shrink-0">
                                <SubIcon className="w-3.5 h-3.5" />
                              </span>
                              <div className="min-w-0">
                                <div className="text-[10px] text-indigo-600 font-extrabold">{sub.code}</div>
                                <div className="truncate">{sub.title}</div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>

        {/* Starting Base Marker at Bottom */}
        <div className="flex justify-center mt-8">
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-emerald-600 text-white font-display font-bold text-xs shadow-md">
            🚀 START HERE • LEVEL 1 FOUNDATION
          </div>
        </div>
      </div>
    </div>
  );
};
