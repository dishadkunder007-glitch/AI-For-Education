import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Award, CheckCircle2, Crown, Lock, Sparkles, Star, Trophy, X, ShieldCheck, BookOpen } from 'lucide-react';
import { BADGE_CATALOG, useApp } from '../context/AppContext';
import { getDailyChallengeForStudent } from '../data/dailyContent';
import { ClassLevel, EducationCategory, PucStream } from '../types';
import { playErrorTone, playSuccessChime } from '../utils/soundEffects';

/** Privacy-preserving display name: First Name + Last Initial (or Learner handle) */
export function maskDisplayName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length <= 1) return parts[0] || 'Learner';
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

/** Animated Jackpot & Badge Achievement Celebrations */
export const JackpotOverlay: React.FC = () => {
  const { student, latestJackpot, dismissJackpot, latestBadgeUnlock, dismissBadgeUnlock } = useApp();

  useEffect(() => {
    if (!latestJackpot || student.category === 'early') return;
    playSuccessChime();
    const timer = setTimeout(() => {
      dismissJackpot();
    }, 3600);
    return () => clearTimeout(timer);
  }, [latestJackpot, dismissJackpot, student.category]);

  useEffect(() => {
    if (!latestBadgeUnlock || student.category === 'early') return;
    const timer = setTimeout(() => {
      dismissBadgeUnlock();
    }, 4500);
    return () => clearTimeout(timer);
  }, [latestBadgeUnlock, dismissBadgeUnlock, student.category]);

  if (student.category === 'early') return null;

  return (
    <AnimatePresence>
      {latestBadgeUnlock && (
        <motion.div
          key={`badge-${latestBadgeUnlock.id}`}
          initial={{ opacity: 0, scale: 0.8, y: -30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: -20 }}
          className="fixed top-20 right-4 sm:right-6 z-[72] w-[90vw] max-w-sm pointer-events-auto"
        >
          <div className="rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 p-0.5 shadow-2xl">
            <div className="bg-white rounded-[1.4rem] px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <motion.div
                  animate={{ rotate: [0, -10, 10, 0], scale: [1, 1.18, 1] }}
                  transition={{ duration: 0.8, repeat: 2 }}
                  className="w-11 h-11 rounded-2xl bg-amber-100 border-2 border-amber-300 flex items-center justify-center text-2xl shrink-0"
                >
                  {latestBadgeUnlock.emoji}
                </motion.div>
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-violet-700">
                    🎉 Achievement Badge Unlocked!
                  </div>
                  <div className="font-display font-extrabold text-sm text-slate-900">
                    {latestBadgeUnlock.title}
                  </div>
                  <div className="text-[11px] text-slate-600">{latestBadgeUnlock.tier} Tier</div>
                </div>
              </div>
              <button
                type="button"
                onClick={dismissBadgeUnlock}
                className="p-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 cursor-pointer"
                aria-label="Close Badge Notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {latestJackpot && (
        <motion.div
          key={latestJackpot.id}
          initial={{ opacity: 0, scale: 0.75, y: 40 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: 20 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] w-[92vw] max-w-md pointer-events-auto"
        >
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 p-1 shadow-2xl">
            <div className="bg-slate-950 text-white rounded-[1.35rem] px-5 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <motion.div
                  animate={{ rotate: [0, -12, 12, 0], scale: [1, 1.2, 1] }}
                  transition={{ duration: 0.7, repeat: 2 }}
                  className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shrink-0 shadow-lg"
                >
                  <Trophy className="w-6 h-6" />
                </motion.div>
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    <Sparkles className="w-3.5 h-3.5" /> Jackpot Reward!
                  </div>
                  <div className="font-display font-extrabold text-base text-white">
                    {latestJackpot.label}
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-xs font-bold">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                      +{latestJackpot.points} Points
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/40">
                      +{latestJackpot.stars} ★ Attempt #{latestJackpot.attempt}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={dismissJackpot}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer"
                aria-label="Close Jackpot"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/** Daily Changing Class-Specific Question, GK & Moral Story Spotlight */
export const DailyChallengeWidget: React.FC<{
  category: EducationCategory;
  classLevel: ClassLevel;
  stream?: PucStream;
}> = ({ category, classLevel, stream }) => {
  const { rewardedIds, awardQuestionReward } = useApp();
  const daily = useMemo(
    () => getDailyChallengeForStudent(category, classLevel, stream),
    [category, classLevel, stream]
  );

  const [qPick, setQPick] = useState<number | null>(null);
  const [qAttempts, setQAttempts] = useState(0);
  const [qMsg, setQMsg] = useState<string | null>(null);

  const [gkPick, setGkPick] = useState<number | null>(null);
  const [gkAttempts, setGkAttempts] = useState(0);
  const [gkMsg, setGkMsg] = useState<string | null>(null);

  const qRewardId = `daily-q-${daily.question.id}`;
  const gkRewardId = `daily-gk-${daily.gk.id}`;
  const qDone = rewardedIds.includes(qRewardId);
  const gkDone = rewardedIds.includes(gkRewardId);

  const handleDailyQuestionAnswer = (idx: number) => {
    setQPick(idx);
    const nextAttempt = qAttempts + 1;
    setQAttempts(nextAttempt);
    if (idx === daily.question.correctIndex) {
      const res = awardQuestionReward(qRewardId, nextAttempt, 'Daily Class Question Solved!');
      if (res.duplicate) {
        setQMsg('Already answered correctly today! Duplicate reward protection active.');
      } else {
        setQMsg(`Correct on Attempt #${nextAttempt}! Earned +${res.points} Points & +${res.stars} Stars.`);
      }
    } else {
      playErrorTone();
      setQMsg(`Not quite! Hint: ${daily.question.hint}`);
    }
  };

  const handleDailyGkAnswer = (idx: number) => {
    setGkPick(idx);
    const nextAttempt = gkAttempts + 1;
    setGkAttempts(nextAttempt);
    if (idx === daily.gk.correctIndex) {
      const res = awardQuestionReward(gkRewardId, nextAttempt, 'Daily GK Spotlight Solved!');
      if (res.duplicate) {
        setGkMsg('Daily GK already claimed today! Duplicate reward protection active.');
      } else {
        setGkMsg(`Great GK! Earned +${res.points} Points & +${res.stars} Stars.`);
      }
    } else {
      playErrorTone();
      setGkMsg('Try another option to unlock today’s GK stars!');
    }
  };

  return (
    <section className="rounded-3xl bg-white border border-indigo-100 p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
            Daily Refresh • {daily.dateKey} • {classLevel}
          </span>
          <h3 className="font-display font-extrabold text-xl text-slate-900">
            Today’s Class Question, GK &amp; Moral Reflection
          </h3>
        </div>
        <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold">
          10 pts / correct • 1st try: 3★ | 2nd: 2★ | 3rd+: 1★
        </span>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* 1. Daily Question */}
        <div className="p-5 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-3 flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-sky-800">{daily.question.subject}</span>
              {qDone && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Reward Claimed ✓
                </span>
              )}
            </div>
            <p className="font-bold text-sm text-slate-900">{daily.question.question}</p>
            <div className="space-y-2">
              {daily.question.options.map((opt, idx) => {
                const picked = qPick === idx;
                const isRight = idx === daily.question.correctIndex;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleDailyQuestionAnswer(idx)}
                    className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      picked && isRight
                        ? 'bg-emerald-100 border-emerald-500 text-emerald-950 font-bold'
                        : picked
                        ? 'bg-rose-100 border-rose-400 text-rose-900'
                        : 'bg-white border-slate-200 hover:border-sky-400 text-slate-800'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
          {qMsg && (
            <p className="text-[11px] font-semibold text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200">
              {qMsg}
            </p>
          )}
        </div>

        {/* 2. Daily GK Capsule */}
        <div className="p-5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3 flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-emerald-800">Daily GK Fact</span>
              {gkDone && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Reward Claimed ✓
                </span>
              )}
            </div>
            <p className="text-xs text-emerald-950 bg-white/80 p-2.5 rounded-xl border border-emerald-200 leading-relaxed">
              💡 {daily.gk.fact}
            </p>
            <p className="font-bold text-xs text-slate-900">{daily.gk.question}</p>
            <div className="space-y-1.5">
              {daily.gk.options.map((opt, idx) => {
                const picked = gkPick === idx;
                const isRight = idx === daily.gk.correctIndex;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleDailyGkAnswer(idx)}
                    className={`w-full text-left px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                      picked && isRight
                        ? 'bg-emerald-100 border-emerald-500 text-emerald-950 font-bold'
                        : picked
                        ? 'bg-rose-100 border-rose-400 text-rose-900'
                        : 'bg-white border-slate-200 hover:border-emerald-400 text-slate-800'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
          {gkMsg && (
            <p className="text-[11px] font-semibold text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200">
              {gkMsg}
            </p>
          )}
        </div>

        {/* 3. Daily Moral Spotlight */}
        <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-amber-800">
              <span className="inline-flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5" /> Daily Moral Story
              </span>
              {daily.moral.language && <span>{daily.moral.language}</span>}
            </div>
            <div className="text-3xl">{daily.moral.emoji}</div>
            <h4 className="font-display font-bold text-base text-slate-900">{daily.moral.title}</h4>
            <p className="text-xs text-slate-700 leading-relaxed">{daily.moral.summary}</p>
          </div>
          <div className="p-3 rounded-xl bg-white border border-amber-200 text-xs text-amber-950 font-semibold">
            Takeaway: {daily.moral.moral}
          </div>
        </div>
      </div>
    </section>
  );
};

/** Daily / Weekly / Overall Star-Based Privacy-Conscious Leaderboard */
export const StarLeaderboard: React.FC<{ levelTitle: string; hideBadges?: boolean }> = ({
  levelTitle,
  hideBadges = false,
}) => {
  const { student, dailyStarsEarned, weeklyStarsEarned, earnedBadgeIds } = useApp();
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'overall'>('overall');

  const rows = useMemo(() => {
    const selfStars =
      period === 'daily' ? dailyStarsEarned : period === 'weekly' ? weeklyStarsEarned : student.stars;

    const samplePeers = [
      { id: 'p1', name: 'Riya Deshmukh', daily: 9, weekly: 34, overall: 78, xp: 1580, badges: 5 },
      { id: 'p2', name: 'Karthik Gowda', daily: 6, weekly: 28, overall: 62, xp: 1320, badges: 4 },
      { id: 'p3', name: 'Neha Kulkarni', daily: 5, weekly: 21, overall: 51, xp: 1090, badges: 3 },
      { id: 'p4', name: 'Siddharth Nair', daily: 3, weekly: 16, overall: 39, xp: 890, badges: 3 },
    ];

    const list = [
      {
        id: 'self',
        displayName: `${maskDisplayName(student.name)} (You)`,
        stars: selfStars,
        points: student.xp,
        badgesCount: earnedBadgeIds.length,
        isSelf: true,
      },
      ...samplePeers.map((p) => ({
        id: p.id,
        displayName: maskDisplayName(p.name),
        stars: period === 'daily' ? p.daily : period === 'weekly' ? p.weekly : p.overall,
        points: p.xp,
        badgesCount: p.badges,
        isSelf: false,
      })),
    ];

    return list.sort((a, b) => b.stars - a.stars || b.points - a.points);
  }, [period, student.name, student.stars, student.xp, dailyStarsEarned, weeklyStarsEarned, earnedBadgeIds.length]);

  return (
    <section className="bg-white rounded-3xl border border-indigo-100 p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Crown className="w-5 h-5 text-amber-500" />
          <div>
            <h3 className="font-display font-extrabold text-lg text-slate-900">
              Star Leaderboard ({levelTitle})
            </h3>
            <p className="text-[11px] text-slate-500 inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Privacy-masked student handles • Peer rows are local samples until backend leaderboard sync (`GET /api/leaderboards`) is connected.
            </p>
          </div>
        </div>

        <div className="flex gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
          {(['daily', 'weekly', 'overall'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setPeriod(tab)}
              className={`px-3 py-1.5 rounded-lg capitalize transition cursor-pointer ${
                period === tab ? 'bg-indigo-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-2.5 px-3">Rank</th>
              <th className="py-2.5 px-3">Learner (Privacy Masked)</th>
              <th className="py-2.5 px-3">{period.toUpperCase()} Stars</th>
              <th className="py-2.5 px-3">Total Points</th>
              {!hideBadges && <th className="py-2.5 px-3">Badges</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r, idx) => (
              <tr key={r.id} className={r.isSelf ? 'bg-amber-50/80 font-bold' : ''}>
                <td className="py-3 px-3">#{idx + 1}</td>
                <td className="py-3 px-3 text-slate-900">{r.displayName}</td>
                <td className="py-3 px-3 text-amber-700 font-extrabold inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  {r.stars}
                </td>
                <td className="py-3 px-3 text-indigo-700">{r.points} pts</td>
                {!hideBadges && <td className="py-3 px-3">{r.badgesCount} unlocked</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

/** Virtual Rewards & Animated Achievement Badges Shelf */
export const VirtualRewardsPanel: React.FC = () => {
  const { student, earnedBadgeIds } = useApp();

  return (
    <section className="bg-white rounded-3xl border border-amber-200/80 p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-500" />
          <h3 className="font-display font-extrabold text-lg text-slate-900">
            Virtual Rewards &amp; Achievement Badges
          </h3>
        </div>
        <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
          {earnedBadgeIds.length} / {BADGE_CATALOG.length} Unlocked • {student.stars} ★ • {student.xp} pts
        </span>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {BADGE_CATALOG.map((badge) => {
          const unlocked = earnedBadgeIds.includes(badge.id);
          return (
            <motion.div
              key={badge.id}
              whileHover={{ scale: unlocked ? 1.03 : 1 }}
              className={`p-4 rounded-2xl border-2 transition flex items-start gap-3 ${
                unlocked
                  ? 'bg-gradient-to-br from-amber-50 via-white to-emerald-50 border-amber-300 shadow-xs'
                  : 'bg-slate-50 border-slate-200 opacity-65'
              }`}
            >
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 ${
                  unlocked ? 'bg-amber-100 shadow-inner' : 'bg-slate-200 grayscale'
                }`}
              >
                {unlocked ? badge.emoji : <Lock className="w-5 h-5 text-slate-400" />}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-display font-bold text-sm text-slate-900">{badge.title}</span>
                  {unlocked && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                </div>
                <p className="text-[11px] text-slate-600 leading-snug">{badge.description}</p>
                <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                  {badge.tier} • {badge.requirementLabel}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
};
