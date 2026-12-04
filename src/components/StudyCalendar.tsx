import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CalendarEvent } from '../types';

const EVENT_COLORS: Record<CalendarEvent['type'], string> = {
  study: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  exam: 'bg-rose-100 text-rose-800 border-rose-200',
  assignment: 'bg-amber-100 text-amber-900 border-amber-200',
  goal: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  revision: 'bg-violet-100 text-violet-800 border-violet-200',
  reminder: 'bg-sky-100 text-sky-800 border-sky-200',
};

const TYPE_LABELS: Record<CalendarEvent['type'], string> = {
  study: 'Daily Study Schedule',
  exam: 'Upcoming Examination',
  assignment: 'Assignment Deadline',
  goal: 'Study Goal',
  revision: 'Revision Plan',
  reminder: 'Chapter Reminder',
};

export const StudyCalendar: React.FC<{ subjectNames: string[] }> = ({ subjectNames }) => {
  const { calendarEvents, addCalendarEvent, toggleCalendarEvent } = useApp();

  const [viewDate, setViewDate] = useState(() => new Date());
  const [selectedIso, setSelectedIso] = useState(() => new Date().toISOString().slice(0, 10));

  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<CalendarEvent['type']>('study');
  const [newSubject, setNewSubject] = useState(subjectNames[0] || 'Mathematics');

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const monthName = viewDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const daysGrid = useMemo(() => {
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) cells.push(d);
    return cells;
  }, [year, month]);

  const toIso = (dayNum: number) => {
    const m = String(month + 1).padStart(2, '0');
    const d = String(dayNum).padStart(2, '0');
    return `${year}-${m}-${d}`;
  };

  const selectedEvents = calendarEvents.filter((e) => e.date === selectedIso);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addCalendarEvent({
      date: selectedIso,
      title: newTitle.trim(),
      type: newType,
      subject: newSubject,
    });
    setNewTitle('');
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* Monthly Calendar Grid */}
      <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-indigo-600" />
            <h2 className="font-display font-extrabold text-xl text-slate-900">{monthName}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewDate(new Date(year, month - 1, 1))}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer"
              aria-label="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                setViewDate(now);
                setSelectedIso(now.toISOString().slice(0, 10));
              }}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setViewDate(new Date(year, month + 1, 1))}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer"
              aria-label="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-slate-400">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        {/* Day Cells */}
        <div className="grid grid-cols-7 gap-2">
          {daysGrid.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} className="h-14" />;
            const iso = toIso(day);
            const dayEvents = calendarEvents.filter((e) => e.date === iso);
            const isSelected = iso === selectedIso;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => setSelectedIso(iso)}
                className={`h-14 rounded-2xl border p-1.5 flex flex-col items-center justify-between transition cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-700 text-white border-indigo-700 shadow'
                    : 'bg-slate-50 hover:bg-indigo-50/60 border-slate-200 text-slate-800'
                }`}
              >
                <span className="text-xs font-bold">{day}</span>
                {dayEvents.length > 0 && (
                  <div className="flex gap-1">
                    {dayEvents.slice(0, 3).map((ev) => (
                      <span
                        key={ev.id}
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected
                            ? 'bg-amber-300'
                            : ev.type === 'exam'
                            ? 'bg-rose-500'
                            : ev.type === 'assignment'
                            ? 'bg-amber-500'
                            : 'bg-indigo-600'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Schedule & Event Creator */}
      <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div>
          <span className="text-xs font-bold text-indigo-600 uppercase">Schedule for</span>
          <h3 className="font-display font-extrabold text-lg text-slate-900">{selectedIso}</h3>
        </div>

        <form onSubmit={handleAdd} className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
          <div className="text-xs font-bold text-slate-700">Add Study Event / Exam / Reminder</div>
          <input
            type="text"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g., Revise Chapter 2 Formulas"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as CalendarEvent['type'])}
              className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
            >
              {(Object.keys(TYPE_LABELS) as CalendarEvent['type'][]).map((k) => (
                <option key={k} value={k}>
                  {TYPE_LABELS[k]}
                </option>
              ))}
            </select>
            <select
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              className="px-2.5 py-2 rounded-xl border border-slate-300 text-xs bg-white"
            >
              {subjectNames.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
              <option value="All Subjects">All Subjects</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full py-2 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add to Calendar
          </button>
        </form>

        <div className="space-y-2.5 max-h-64 overflow-y-auto">
          {selectedEvents.length === 0 ? (
            <p className="text-xs text-slate-500">
              No scheduled items on {selectedIso}. Select another date or add a plan above!
            </p>
          ) : (
            selectedEvents.map((ev) => (
              <div
                key={ev.id}
                className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-start justify-between gap-2"
              >
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ev.completed}
                    onChange={() => toggleCalendarEvent(ev.id)}
                    className="mt-1 rounded text-indigo-600"
                  />
                  <div>
                    <div className={`text-xs font-bold ${ev.completed ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                      {ev.title}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${EVENT_COLORS[ev.type]}`}>
                        {TYPE_LABELS[ev.type]}
                      </span>
                      <span className="text-[10px] text-slate-500">{ev.subject}</span>
                    </div>
                  </div>
                </label>
                {ev.completed && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
              </div>
            ))
          )}
        </div>

        {/* Upcoming Overview Strip */}
        <div className="pt-3 border-t border-slate-100">
          <div className="text-[11px] font-bold text-slate-500 mb-2">All Upcoming Exams &amp; Deadlines</div>
          <div className="flex flex-wrap gap-1.5">
            {calendarEvents.slice(0, 4).map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => setSelectedIso(ev.date)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-[10px] font-semibold text-slate-700 cursor-pointer"
              >
                {ev.date.slice(5)}: {ev.title}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
