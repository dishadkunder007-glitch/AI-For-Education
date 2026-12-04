import React from 'react';
import { ArrowLeft, GraduationCap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GuardianWeeklyReportCard } from '../../components/guardian/GuardianWeeklyReportCard';

export const GuardianWeeklyReportPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 print:bg-white print:py-2">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <button
            type="button"
            onClick={() => navigate('/student-dashboard')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </button>

          <div className="inline-flex items-center gap-2 text-sm font-display font-extrabold text-indigo-800">
            <GraduationCap className="w-5 h-5" /> ANVIKSHA Guardian Bridge
          </div>
        </div>

        <GuardianWeeklyReportCard standalonePage />
      </div>
    </div>
  );
};
