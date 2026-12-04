import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, Clock, BookOpenCheck, ArrowRight } from 'lucide-react';
import { DailyProgressPoint } from '../types';
import { MistakeFingerprintCard } from './mistakes/MistakeFingerprintCard';
import { GuardianWeeklyReportCard } from './guardian/GuardianWeeklyReportCard';

interface Props {
  weeklyProgress: DailyProgressPoint[];
  totalStudySeconds: number;
  completedChaptersCount: number;
  accent?: 'indigo' | 'violet';
}

export const WeeklyProgressChart: React.FC<Props> = ({
  weeklyProgress,
  totalStudySeconds,
  completedChaptersCount,
  accent = 'indigo',
}) => {
  const navigate = useNavigate();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const width = 680;
  const height = 220;
  const padX = 48;
  const padY = 28;

  const maxScore = 100;
  const maxMins = Math.max(80, ...weeklyProgress.map((d) => d.studyMinutes));

  const pointsScore = weeklyProgress.map((d, i) => {
    const x = padX + (i / (weeklyProgress.length - 1)) * (width - padX * 2);
    const y = height - padY - (d.progressScore / maxScore) * (height - padY * 2);
    return { x, y, ...d };
  });

  const pointsTime = weeklyProgress.map((d, i) => {
    const x = padX + (i / (weeklyProgress.length - 1)) * (width - padX * 2);
    const y = height - padY - (d.studyMinutes / maxMins) * (height - padY * 2);
    return { x, y, ...d };
  });

  const polylineScore = pointsScore.map((p) => `${p.x},${p.y}`).join(' ');
  const polylineTime = pointsTime.map((p) => `${p.x},${p.y}`).join(' ');

  const totalWeeklyMins = weeklyProgress.reduce((a, b) => a + b.studyMinutes, 0);
  const activeMins = Math.round(totalStudySeconds / 60);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className={`text-xs font-bold uppercase ${accent === 'violet' ? 'text-violet-700' : 'text-indigo-700'}`}>
              Monday – Sunday Performance Analytics
            </span>
            <h2 className="font-display text-2xl font-extrabold text-slate-900 mt-0.5 flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-emerald-600" /> Weekly Learning Progress Line Graph
            </h2>
          </div>

          <div className="flex flex-wrap gap-3 text-xs font-bold">
            <span className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-800 inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" /> Progress Trend (%)
            </span>
            <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Study Time (mins)
            </span>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-indigo-600" /> Weekly Active Study
            </div>
            <div className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
              {totalWeeklyMins} mins
            </div>
            <div className="text-[10px] text-slate-400">{activeMins} mins tracked across chapters</div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
              <BookOpenCheck className="w-3.5 h-3.5 text-emerald-600" /> Chapters Completed
            </div>
            <div className="font-display text-xl sm:text-2xl font-extrabold text-emerald-700 mt-1">
              {completedChaptersCount}
            </div>
            <div className="text-[10px] text-slate-400">Saved in learner profile</div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] font-semibold text-slate-500">Latest Trend Score</div>
            <div className="font-display text-xl sm:text-2xl font-extrabold text-indigo-700 mt-1">
              {weeklyProgress[weeklyProgress.length - 1]?.progressScore ?? 0}%
            </div>
            <div className="text-[10px] text-emerald-600 font-semibold">Mon → Sun growth</div>
          </div>
        </div>

        {/* Interactive SVG Line Graph */}
        <div className="relative w-full overflow-x-auto">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[460px] h-60">
            {/* Horizontal grid lines */}
            {[0, 25, 50, 75, 100].map((v) => {
              const y = height - padY - (v / 100) * (height - padY * 2);
              return (
                <g key={v}>
                  <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="#E2E8F0" strokeDasharray="4 4" />
                  <text x={12} y={y + 4} fontSize="10" fill="#64748B">
                    {v}%
                  </text>
                </g>
              );
            })}

            {/* Study Time Line */}
            <polyline
              fill="none"
              stroke="#10B981"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylineTime}
            />

            {/* Progress Trend Line */}
            <polyline
              fill="none"
              stroke={accent === 'violet' ? '#6D28D9' : '#4338CA'}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylineScore}
            />

            {/* Interactive Day Nodes */}
            {pointsScore.map((p, idx) => (
              <g
                key={p.day}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={hoveredIdx === idx ? 7 : 5}
                  fill="#FFFFFF"
                  stroke={accent === 'violet' ? '#6D28D9' : '#4338CA'}
                  strokeWidth="3"
                />
                <circle
                  cx={pointsTime[idx].x}
                  cy={pointsTime[idx].y}
                  r={hoveredIdx === idx ? 6 : 4}
                  fill="#10B981"
                />
                <text x={p.x} y={height - 6} textAnchor="middle" fontSize="11" fontWeight="bold" fill="#334155">
                  {p.day}
                </text>
              </g>
            ))}
          </svg>

          {hoveredIdx !== null && (
            <div className="mt-2 p-3 rounded-2xl bg-slate-900 text-white text-xs flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold">{weeklyProgress[hoveredIdx].day} Summary:</span>
              <span>Progress Trend: {weeklyProgress[hoveredIdx].progressScore}%</span>
              <span>Study Time: {weeklyProgress[hoveredIdx].studyMinutes} mins</span>
              <span>Chapters Done: {weeklyProgress[hoveredIdx].chaptersCompleted}</span>
            </div>
          )}
        </div>

        {/* Prominent VIEW SUBJECT PROGRESS Button */}
        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={() => navigate('/student-dashboard/subject-progress')}
            className={`px-8 py-3.5 rounded-2xl font-display font-extrabold text-sm text-white shadow-lg inline-flex items-center gap-2 transition hover:-translate-y-0.5 cursor-pointer ${
              accent === 'violet'
                ? 'bg-gradient-to-r from-violet-700 to-indigo-700'
                : 'bg-gradient-to-r from-indigo-700 to-cyan-600'
            }`}
          >
            VIEW SUBJECT PROGRESS
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <MistakeFingerprintCard />

      <GuardianWeeklyReportCard />
    </div>
  );
};
