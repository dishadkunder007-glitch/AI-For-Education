import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, CheckCircle2, Clock, Award } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getPucSubjectsForProfile, SCHOOL_SUBJECTS } from '../../data/curriculumData';

export const SubjectProgressPage: React.FC = () => {
  const { student, completedChapterIds, quizScores, studySecondsBySubject } = useApp();
  const navigate = useNavigate();

  const subjects =
    student.category === 'puc'
      ? getPucSubjectsForProfile(student.stream || 'Science', student.scienceCombo)
      : SCHOOL_SUBJECTS;

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('/student-dashboard')}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 font-bold text-xs inline-flex items-center gap-1.5 hover:bg-slate-100 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to {student.classLevel} Dashboard
          </button>
          <span className="px-3.5 py-1.5 rounded-full bg-indigo-100 text-indigo-800 text-xs font-bold">
            {student.name} • {student.classLevel} {student.category === 'puc' ? `(${student.stream})` : ''}
          </span>
        </div>

        <div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900">
            Individual Subject Progress
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Detailed subject-by-subject breakdown of completed &amp; pending chapters, quiz performance, average score, and study time.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {subjects.map((subj) => {
            const totalCh = subj.chapters.length;
            const completedList = subj.chapters.filter((c) => completedChapterIds.includes(c.id));
            const pendingList = subj.chapters.filter((c) => !completedChapterIds.includes(c.id));
            const completionPct = Math.round((completedList.length / Math.max(1, totalCh)) * 100);

            const subjectQuizVals = subj.chapters
              .map((c) => quizScores[c.id])
              .filter((v): v is number => v !== undefined);
            const avgQuizScore =
              subjectQuizVals.length > 0
                ? Math.round(subjectQuizVals.reduce((a, b) => a + b, 0) / subjectQuizVals.length)
                : 0;

            const studyMins = Math.round((studySecondsBySubject[subj.name] ?? 0) / 60);

            return (
              <div key={subj.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                <div className={`bg-gradient-to-r ${subj.color} text-white p-5 flex items-center justify-between`}>
                  <div>
                    <h2 className="font-display font-extrabold text-xl">{subj.name}</h2>
                    <div className="text-xs text-white/85">
                      {completedList.length} of {totalCh} chapters completed
                    </div>
                  </div>
                  <div className="font-display text-2xl font-extrabold">{completionPct}%</div>
                </div>

                <div className="p-6 space-y-5">
                  {/* Completion Progress Bar */}
                  <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full bg-gradient-to-r ${subj.color} rounded-full`} style={{ width: `${completionPct}%` }} />
                  </div>

                  {/* Stats Row */}
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      <div className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1">
                        <Award className="w-3.5 h-3.5 text-amber-500" /> Avg Quiz Score
                      </div>
                      <div className="font-display font-extrabold text-lg text-slate-900 mt-1">
                        {subjectQuizVals.length > 0 ? `${avgQuizScore}%` : 'No quiz yet'}
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      <div className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-indigo-600" /> Study Time
                      </div>
                      <div className="font-display font-extrabold text-lg text-slate-900 mt-1">
                        {studyMins} mins
                      </div>
                    </div>
                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                      <div className="text-[10px] font-bold text-slate-500 flex items-center justify-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 text-emerald-600" /> Quizzes Done
                      </div>
                      <div className="font-display font-extrabold text-lg text-slate-900 mt-1">
                        {subjectQuizVals.length}/{totalCh}
                      </div>
                    </div>
                  </div>

                  {/* Chapter-wise Performance Graph Bars */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-bold text-slate-700">Chapter-wise Performance</div>
                    {subj.chapters.map((c) => {
                      const done = completedChapterIds.includes(c.id);
                      const score = quizScores[c.id];
                      return (
                        <div key={c.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                              {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                              Ch {c.number}: {c.title}
                            </span>
                            <span className="font-bold text-indigo-700">
                              {score !== undefined ? `${score}% Quiz` : done ? 'Completed' : 'Pending'}
                            </span>
                          </div>
                          <div className="h-2 bg-white rounded-full overflow-hidden border border-slate-200">
                            <div
                              className={`h-full rounded-full ${
                                score !== undefined ? 'bg-emerald-500' : done ? 'bg-indigo-500' : 'bg-slate-300'
                              }`}
                              style={{ width: `${score !== undefined ? score : done ? 100 : 12}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="text-xs text-slate-500 flex flex-wrap justify-between gap-2 pt-2 border-t border-slate-100">
                    <span>Completed: {completedList.length}</span>
                    <span>Pending: {pendingList.length}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
