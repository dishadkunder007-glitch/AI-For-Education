import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Clock,
  TrendingUp,
  Award,
  Bell,
  CheckCircle2,
  LogOut,
  GraduationCap,
  Sliders,
  Bot,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ParentDashboard: React.FC = () => {
  const { parent, student, completedChapterIds, completedEarlyIds, updateParentDailyLimit, logout } = useApp();
  const navigate = useNavigate();
  const [goalSaved, setGoalSaved] = useState(false);

  const weeklyHours = [
    { day: 'Mon', hrs: 1.5 },
    { day: 'Tue', hrs: 2.0 },
    { day: 'Wed', hrs: 1.2 },
    { day: 'Thu', hrs: 2.4 },
    { day: 'Fri', hrs: 1.8 },
    { day: 'Sat', hrs: 2.5 },
    { day: 'Sun', hrs: 1.1 },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display font-extrabold text-lg text-slate-900 block leading-none">
                ANVIKSHA Parent
              </span>
              <span className="text-[11px] text-emerald-700 font-semibold">Family Insights &amp; Controls</span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block text-xs font-semibold text-slate-600">
              Signed in as <strong>{parent.name}</strong>
            </span>
            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Child Overview Card */}
        <div className="rounded-3xl bg-gradient-to-r from-emerald-700 to-teal-800 text-white p-6 sm:p-8 shadow-lg flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/15 flex items-center justify-center">
              <GraduationCap className="w-9 h-9 text-amber-300" />
            </div>
            <div>
              <span className="text-xs font-bold text-emerald-200 uppercase">Linked Student Profile</span>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold">{student.name}</h1>
              <p className="text-xs sm:text-sm text-emerald-100">
                {student.classLevel} • {student.board} • {student.language}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="bg-white/10 rounded-2xl px-4 py-3">
              <div className="font-display text-2xl font-extrabold">{student.streakDays}d</div>
              <div className="text-[11px] text-emerald-100">Study Streak</div>
            </div>
            <div className="bg-white/10 rounded-2xl px-4 py-3">
              <div className="font-display text-2xl font-extrabold">
                {completedChapterIds.length + completedEarlyIds.length}
              </div>
              <div className="text-[11px] text-emerald-100">Modules Done</div>
            </div>
            <div className="bg-white/10 rounded-2xl px-4 py-3">
              <div className="font-display text-2xl font-extrabold">88%</div>
              <div className="text-[11px] text-emerald-100">Quiz Avg</div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Weekly Study Activity Bar Chart */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-600" /> Weekly Learning Activity (Hours)
              </h2>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                11.8 hrs this week
              </span>
            </div>

            <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
              {weeklyHours.map((d) => (
                <div key={d.day} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[11px] font-bold text-slate-500">{d.hrs}h</span>
                  <div
                    className="w-full max-w-[38px] rounded-t-xl bg-gradient-to-t from-emerald-600 to-teal-400 transition-all"
                    style={{ height: `${Math.round((d.hrs / 2.6) * 100)}%` }}
                  />
                  <span className="text-xs font-semibold text-slate-700">{d.day}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Daily Screen Time & Goal Controls */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5">
            <h2 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
              <Sliders className="w-5 h-5 text-emerald-600" /> Daily Study Limit
            </h2>
            <p className="text-xs text-slate-600">
              Adjust healthy screen-time and daily study targets for {student.name}.
            </p>
            <div className="space-y-2">
              <div className="flex justify-between text-sm font-bold text-slate-800">
                <span>Daily Limit</span>
                <span className="text-emerald-700">{parent.dailyLimitMinutes} mins / day</span>
              </div>
              <input
                type="range"
                min={30}
                max={180}
                step={15}
                value={parent.dailyLimitMinutes}
                onChange={(e) => {
                  updateParentDailyLimit(Number(e.target.value));
                  setGoalSaved(true);
                }}
                className="w-full accent-emerald-600"
              />
            </div>
            {goalSaved && (
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Study limit preference updated!
              </div>
            )}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="font-bold text-xs text-slate-800 flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-indigo-600" /> AI Weekly Insight
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {student.name} showed strong accuracy in Science &amp; Mathematics quizzes this week. Recommended next focus: 20 mins of Language revision.
              </p>
            </div>
          </div>
        </div>

        {/* Recent Scores & Notifications */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" /> Recent Assessments
            </h3>
            <div className="space-y-3 text-sm">
              {[
                { title: 'Force & Pressure Chapter Quiz', score: '9/10 (90%)', date: 'Yesterday' },
                { title: 'Rational Numbers Practice Set', score: '18/20 (90%)', date: '3 days ago' },
                { title: 'English Grammar Evaluation', score: '16/20 (80%)', date: 'Last week' },
              ].map((a) => (
                <div key={a.title} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900 text-xs sm:text-sm">{a.title}</div>
                    <div className="text-[11px] text-slate-500">{a.date}</div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">
                    {a.score}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
              <Bell className="w-5 h-5 text-indigo-600" /> Academic Alerts
            </h3>
            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-950">
                <strong>Milestone Unlocked:</strong> {student.name} achieved a {student.streakDays}-day continuous learning streak!
              </div>
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 flex items-center gap-2">
                <Clock className="w-4 h-4 shrink-0" />
                Upcoming unit mock test scheduled for this weekend.
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
