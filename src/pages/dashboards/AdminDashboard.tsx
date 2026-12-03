import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  BookOpen,
  Megaphone,
  BarChart3,
  Plus,
  LogOut,
  CheckCircle2,
  Search,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const INITIAL_DIRECTORY = [
  { id: 'STU-101', name: 'Diya Rao', stage: 'Early (UKG)', board: 'Karnataka State Board', status: 'Active' },
  { id: 'STU-102', name: 'Aarav Sharma', stage: 'School (Class 8)', board: 'CBSE', status: 'Active' },
  { id: 'STU-103', name: 'Rohan Kulkarni', stage: 'PUC (2nd PUC - Science)', board: 'Karnataka State Board', status: 'Active' },
  { id: 'STU-104', name: 'Sneha Nair', stage: 'PUC (1st PUC - Commerce)', board: 'CBSE', status: 'Active' },
];

export const AdminDashboard: React.FC = () => {
  const { admin, logout } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'overview' | 'curriculum' | 'users' | 'announcements'>('overview');
  const [search, setSearch] = useState('');
  const [announcements, setAnnouncements] = useState([
    '2nd PUC Model Question Papers (2026 Blueprint) published across Science & Commerce.',
    'New Kannada Phonics interactive audio lessons added to Nursery & LKG.',
  ]);
  const [newNotice, setNewNotice] = useState('');

  const [modules, setModules] = useState([
    { title: 'Alphabet Wonderland (A–Z)', stage: 'Nursery – Class 5', subject: 'English', status: 'Published' },
    { title: 'Force, Pressure & Laws of Motion', stage: 'Classes 6 – 10', subject: 'Science (Physics)', status: 'Published' },
    { title: 'Electrostatics & Gauss’s Law', stage: '1st & 2nd PUC', subject: 'Physics (Science)', status: 'Published' },
    { title: 'Accounting for Partnership Firms', stage: '1st & 2nd PUC', subject: 'Accountancy (Commerce)', status: 'Published' },
  ]);
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [newModuleStage, setNewModuleStage] = useState('Classes 6 – 10');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="font-display font-extrabold text-lg text-white block leading-none">
                ANVIKSHA Admin
              </span>
              <span className="text-[11px] text-amber-400 font-semibold">{admin.roleTitle}</span>
            </div>
          </Link>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex gap-1">
              {[
                { id: 'overview' as const, label: 'Overview', icon: BarChart3 },
                { id: 'curriculum' as const, label: 'Curriculum Manager', icon: BookOpen },
                { id: 'users' as const, label: 'Learners Directory', icon: Users },
                { id: 'announcements' as const, label: 'Announcements', icon: Megaphone },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
                      tab === t.id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" /> {t.label}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-950 text-rose-400 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Exit
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Mobile Tab Switcher */}
        <div className="flex sm:hidden gap-2 overflow-x-auto pb-2">
          {(['overview', 'curriculum', 'users', 'announcements'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize shrink-0 ${
                tab === t ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { label: 'Total Active Learners', val: '4,820', sub: 'Nursery to 2nd PUC' },
                { label: 'Published Lessons', val: `${modules.length + 142}`, sub: 'Across 3 Boards' },
                { label: 'Mock Tests Attempted', val: '1,290', sub: 'This month' },
                { label: 'Connected Parents', val: '3,110', sub: 'Monitoring active' },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
                  <div className="text-xs text-slate-400 font-semibold">{kpi.label}</div>
                  <div className="font-display text-3xl font-extrabold text-amber-400 mt-1">{kpi.val}</div>
                  <div className="text-[11px] text-slate-500 mt-1">{kpi.sub}</div>
                </div>
              ))}
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
              <h2 className="font-display font-bold text-lg text-white">Enrollment Distribution by Stage</h2>
              <div className="space-y-3 text-xs">
                {[
                  { label: 'Early Learning (Nursery – Class 5)', pct: 32, color: 'bg-amber-400' },
                  { label: 'School Learning (Classes 6 – 10)', pct: 44, color: 'bg-indigo-500' },
                  { label: 'Higher Secondary (1st & 2nd PUC)', pct: 24, color: 'bg-emerald-500' },
                ].map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between font-semibold">
                      <span>{row.label}</span>
                      <span>{row.pct}%</span>
                    </div>
                    <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
                      <div className={`h-full ${row.color} rounded-full`} style={{ width: `${row.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'curriculum' && (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6">
            <h2 className="font-display font-bold text-xl">Curriculum &amp; Content Manager (Mock)</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newModuleTitle.trim()) return;
                setModules((p) => [
                  { title: newModuleTitle, stage: newModuleStage, subject: 'Custom Module', status: 'Published' },
                  ...p,
                ]);
                setNewModuleTitle('');
              }}
              className="flex flex-wrap gap-3"
            >
              <input
                type="text"
                value={newModuleTitle}
                onChange={(e) => setNewModuleTitle(e.target.value)}
                placeholder="New lesson or chapter title..."
                className="flex-1 min-w-[220px] px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
              <select
                value={newModuleStage}
                onChange={(e) => setNewModuleStage(e.target.value)}
                className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              >
                <option>Nursery – Class 5</option>
                <option>Classes 6 – 10</option>
                <option>1st &amp; 2nd PUC</option>
              </select>
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm inline-flex items-center gap-1 cursor-pointer">
                <Plus className="w-4 h-4" /> Publish Module
              </button>
            </form>

            <div className="space-y-3">
              {modules.map((m, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm text-white">{m.title}</div>
                    <div className="text-xs text-slate-400">{m.stage} • {m.subject}</div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {m.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display font-bold text-xl">Learners Directory</h2>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search learner..."
                  className="pl-9 pr-4 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-3">ID</th>
                    <th className="py-3 px-3">Name</th>
                    <th className="py-3 px-3">Stage / Class</th>
                    <th className="py-3 px-3">Board</th>
                    <th className="py-3 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {INITIAL_DIRECTORY.filter((u) =>
                    `${u.name} ${u.stage}`.toLowerCase().includes(search.toLowerCase())
                  ).map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 px-3 font-mono text-slate-400">{u.id}</td>
                      <td className="py-3 px-3 font-bold text-white">{u.name}</td>
                      <td className="py-3 px-3">{u.stage}</td>
                      <td className="py-3 px-3 text-slate-400">{u.board}</td>
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
                          {u.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'announcements' && (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5">
            <h2 className="font-display font-bold text-xl">Platform-Wide Ticker Announcements</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newNotice.trim()) return;
                setAnnouncements((p) => [newNotice, ...p]);
                setNewNotice('');
              }}
              className="flex gap-3"
            >
              <input
                type="text"
                value={newNotice}
                onChange={(e) => setNewNotice(e.target.value)}
                placeholder="Publish announcement..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
              />
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm cursor-pointer">
                Broadcast
              </button>
            </form>
            <div className="space-y-2.5">
              {announcements.map((a, i) => (
                <div key={i} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-sm text-slate-200">
                  📢 {a}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
