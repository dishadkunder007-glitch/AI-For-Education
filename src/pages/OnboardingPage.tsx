import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  GraduationCap,
  Sparkles,
  BookOpen,
  Languages,
  Compass,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  BoardType,
  ClassLevel,
  EducationCategory,
  PreferredLanguage,
  PucStream,
} from '../types';

const CLASS_OPTIONS: Record<EducationCategory, ClassLevel[]> = {
  early: ['Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5'],
  school: ['Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'],
  puc: ['1st PUC', '2nd PUC'],
};

const BOARDS: { name: BoardType; desc: string }[] = [
  { name: 'Karnataka State Board', desc: 'KSEAB / Karnataka PU Department aligned' },
  { name: 'CBSE', desc: 'NCERT & Central Board syllabus' },
  { name: 'ICSE', desc: 'CISCE / ISC structured curriculum' },
  { name: 'Other', desc: 'Custom / International / Bridge track' },
];

const STREAMS: { name: PucStream; subjects: string; emoji: string }[] = [
  { name: 'Science', subjects: 'Physics, Chemistry, Mathematics, Biology / CS', emoji: '⚛️' },
  { name: 'Commerce', subjects: 'Accountancy, Business Studies, Economics, Statistics', emoji: '📊' },
  { name: 'Arts / Humanities', subjects: 'History, Political Science, Sociology, Economics', emoji: '🏛️' },
];

const LANGUAGES: { name: PreferredLanguage; native: string }[] = [
  { name: 'English', native: 'English' },
  { name: 'Kannada', native: 'ಕನ್ನಡ' },
  { name: 'Hindi', native: 'हिन्दी' },
  { name: 'Other', native: 'Regional / Bilingual' },
];

export const OnboardingPage: React.FC = () => {
  const { student, loginAsStudent, updateStudentPreferences } = useApp();
  const navigate = useNavigate();

  const [category, setCategory] = useState<EducationCategory>(student.category || 'early');
  const [classLevel, setClassLevel] = useState<ClassLevel>(student.classLevel || 'Nursery');
  const [board, setBoard] = useState<BoardType>(student.board || 'Karnataka State Board');
  const [stream, setStream] = useState<PucStream>(student.stream || 'Science');
  const [language, setLanguage] = useState<PreferredLanguage>(student.language || 'English');
  const [stepIndex, setStepIndex] = useState(0);

  // Dynamically include Stream step ONLY for PUC
  const steps =
    category === 'puc'
      ? ['Education Category', 'Select Class', 'Select Board', 'Select Stream', 'Preferred Language']
      : ['Education Category', 'Select Class', 'Select Board', 'Preferred Language'];

  const currentStepName = steps[stepIndex];
  const progressPercent = Math.round(((stepIndex + 1) / steps.length) * 100);

  const handleSelectCategory = (cat: EducationCategory) => {
    setCategory(cat);
    setClassLevel(CLASS_OPTIONS[cat][0]);
  };

  const handleFinish = () => {
    loginAsStudent({ name: student.name || 'Learner' });
    updateStudentPreferences({
      category,
      classLevel,
      board,
      stream: category === 'puc' ? stream : undefined,
      language,
      onboarded: true,
    });
    navigate('/student-dashboard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-amber-50 py-8 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-700">
            <ArrowLeft className="w-4 h-4" /> Back to Home
          </Link>
          <div className="flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-indigo-700" />
            <span className="font-display font-extrabold text-lg text-slate-900">ANVIKSHA Setup</span>
          </div>
        </div>

        {/* Stepper & Progress */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-200/80 p-6 sm:p-10">
          <div className="mb-8">
            <div className="flex items-center justify-between text-xs font-bold text-indigo-700 mb-2">
              <span>Step {stepIndex + 1} of {steps.length}: {currentStepName}</span>
              <span>{progressPercent}%</span>
            </div>
            <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-600 to-amber-500 transition-all duration-300 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <div className="hidden sm:flex justify-between mt-3">
              {steps.map((label, idx) => (
                <div
                  key={label}
                  className={`text-[11px] font-semibold flex items-center gap-1 ${
                    idx <= stepIndex ? 'text-indigo-700' : 'text-slate-400'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full inline-flex items-center justify-center text-[10px] ${
                      idx < stepIndex
                        ? 'bg-emerald-500 text-white'
                        : idx === stepIndex
                        ? 'bg-indigo-700 text-white'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {idx < stepIndex ? <Check className="w-3 h-3" /> : idx + 1}
                  </span>
                  {label}
                </div>
              ))}
            </div>
          </div>

          {/* Step Content */}
          <motion.div
            key={currentStepName}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.25 }}
            className="min-h-[300px]"
          >
            {currentStepName === 'Education Category' && (
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
                  Select Your Education Category
                </h2>
                <p className="text-sm text-slate-600 mb-6">
                  We will customize your entire dashboard, subjects, and learning activities to match your stage.
                </p>
                <div className="grid md:grid-cols-3 gap-5">
                  {[
                    {
                      id: 'early' as EducationCategory,
                      title: 'Nursery to Class 5',
                      emoji: '🎨',
                      desc: 'Playful phonics, counting, stories, rhymes & creative games',
                      style: 'from-amber-50 to-orange-100 border-amber-300',
                    },
                    {
                      id: 'school' as EducationCategory,
                      title: 'Classes 6 to 10',
                      emoji: '📘',
                      desc: 'Subject-wise notes, Science labs, quizzes & board prep',
                      style: 'from-indigo-50 to-sky-100 border-indigo-300',
                    },
                    {
                      id: 'puc' as EducationCategory,
                      title: 'PUC',
                      emoji: '🎓',
                      desc: '1st & 2nd PUC Science, Commerce, Arts & entrance tests',
                      style: 'from-violet-50 to-purple-100 border-violet-300',
                    },
                  ].map((card) => (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => handleSelectCategory(card.id)}
                      className={`text-left p-6 rounded-3xl border-2 bg-gradient-to-b ${card.style} transition cursor-pointer ${
                        category === card.id ? 'ring-4 ring-indigo-500/30 scale-[1.02]' : 'opacity-85 hover:opacity-100'
                      }`}
                    >
                      <div className="text-4xl mb-3">{card.emoji}</div>
                      <div className="font-display font-extrabold text-lg text-slate-900">{card.title}</div>
                      <div className="text-xs text-slate-600 mt-2 leading-relaxed">{card.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {currentStepName === 'Select Class' && (
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
                  Choose Your Class / Standard
                </h2>
                <p className="text-sm text-slate-600 mb-6">
                  Showing classes for{' '}
                  <strong className="text-indigo-700">
                    {category === 'early' ? 'Nursery to Class 5' : category === 'school' ? 'Classes 6 to 10' : 'PUC'}
                  </strong>
                  .
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  {CLASS_OPTIONS[category].map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setClassLevel(cls)}
                      className={`py-4 px-4 rounded-2xl border-2 font-bold text-sm transition cursor-pointer ${
                        classLevel === cls
                          ? 'bg-indigo-700 text-white border-indigo-700 shadow-lg'
                          : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {currentStepName === 'Select Board' && (
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
                  Select Your Academic Board
                </h2>
                <p className="text-sm text-slate-600 mb-6">
                  Chapters, blueprints, and language textbooks adapt to your board.
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  {BOARDS.map((b) => (
                    <button
                      key={b.name}
                      type="button"
                      onClick={() => setBoard(b.name)}
                      className={`p-5 rounded-2xl border-2 text-left transition cursor-pointer flex items-start gap-3 ${
                        board === b.name
                          ? 'border-indigo-700 bg-indigo-50/70'
                          : 'border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      <BookOpen className="w-5 h-5 text-indigo-700 mt-0.5 shrink-0" />
                      <div>
                        <div className="font-bold text-slate-900">{b.name}</div>
                        <div className="text-xs text-slate-500 mt-1">{b.desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {currentStepName === 'Select Stream' && (
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
                  Select Your PUC Stream
                </h2>
                <p className="text-sm text-slate-600 mb-6">
                  Choose your Pre-University specialization for {classLevel}.
                </p>
                <div className="grid md:grid-cols-3 gap-4">
                  {STREAMS.map((s) => (
                    <button
                      key={s.name}
                      type="button"
                      onClick={() => setStream(s.name)}
                      className={`p-5 rounded-2xl border-2 text-left transition cursor-pointer ${
                        stream === s.name
                          ? 'border-violet-700 bg-violet-50'
                          : 'border-slate-200 hover:border-violet-300'
                      }`}
                    >
                      <div className="text-3xl mb-2">{s.emoji}</div>
                      <div className="font-display font-extrabold text-slate-900">{s.name}</div>
                      <div className="text-xs text-slate-600 mt-1.5">{s.subjects}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {currentStepName === 'Preferred Language' && (
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
                  Select Preferred Learning Language
                </h2>
                <p className="text-sm text-slate-600 mb-6">
                  You can always switch languages inside your dashboard settings.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.name}
                      type="button"
                      onClick={() => setLanguage(lang.name)}
                      className={`p-5 rounded-2xl border-2 text-center transition cursor-pointer ${
                        language === lang.name
                          ? 'border-indigo-700 bg-indigo-50'
                          : 'border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      <Languages className="w-5 h-5 text-indigo-600 mx-auto mb-2" />
                      <div className="font-bold text-slate-900">{lang.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{lang.native}</div>
                    </button>
                  ))}
                </div>

                {/* Summary Pill */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center gap-3 text-xs">
                  <Compass className="w-4 h-4 text-indigo-700" />
                  <span className="font-bold text-slate-800">Your Selection:</span>
                  <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 font-semibold">{classLevel}</span>
                  <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 font-semibold">{board}</span>
                  {category === 'puc' && (
                    <span className="px-2.5 py-1 rounded-full bg-violet-100 text-violet-800 font-semibold">{stream}</span>
                  )}
                  <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 font-semibold">{language}</span>
                </div>
              </div>
            )}
          </motion.div>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between pt-8 mt-6 border-t border-slate-100">
            <button
              type="button"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm disabled:opacity-40 hover:bg-slate-50 transition cursor-pointer"
            >
              Previous
            </button>

            {stepIndex < steps.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.min(steps.length - 1, i + 1))}
                className="px-6 py-2.5 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-sm inline-flex items-center gap-2 shadow-md transition cursor-pointer"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="px-7 py-3 rounded-xl bg-gradient-to-r from-indigo-700 to-emerald-600 text-white font-bold text-sm inline-flex items-center gap-2 shadow-lg hover:opacity-95 transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" /> Launch My Dashboard
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
