import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, GraduationCap } from 'lucide-react';
import { EducationCategory } from '../types';

const CATEGORY_CARDS: {
  id: EducationCategory;
  title: string;
  emoji: string;
  desc: string;
  style: string;
}[] = [
  {
    id: 'early',
    title: 'Nursery to Class 5',
    emoji: '🎨',
    desc: 'Cartoon Learning Universe with stories, phonics, and fun puzzles',
    style: 'from-amber-50 to-orange-100 border-amber-300',
  },
  {
    id: 'school',
    title: 'Class 6 to Class 10',
    emoji: '⚡',
    desc: 'Superhero Adventure Vertical Roadmap, 3D Mind Maps & PYQs',
    style: 'from-indigo-50 to-sky-100 border-indigo-300',
  },
  {
    id: 'puc',
    title: 'PUC',
    emoji: '🎓',
    desc: 'Professional Career Universe, Stream Prep & CBT Simulators',
    style: 'from-violet-50 to-purple-100 border-violet-300',
  },
];

export const OnboardingPage: React.FC = () => {
  const navigate = useNavigate();

  const handleSelectCategory = (cat: EducationCategory) => {
    try {
      sessionStorage.setItem('anviksha_selected_category', cat);
    } catch {
      // ignore storage errors
    }
    navigate(`/login/student?category=${cat}`);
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

        <div className="bg-white rounded-3xl shadow-xl border border-slate-200/80 p-6 sm:p-10">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
              Select Your Education Category
            </h2>
            <p className="text-sm text-slate-600 mb-6">
              Choose your learning stage to continue to login or registration.
            </p>

            <div className="grid md:grid-cols-3 gap-5">
              {CATEGORY_CARDS.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleSelectCategory(card.id)}
                  className={`text-left p-6 rounded-3xl border-2 bg-gradient-to-b ${card.style} hover:scale-[1.02] hover:shadow-lg transition cursor-pointer flex flex-col justify-between`}
                >
                  <div>
                    <div className="text-4xl mb-3">{card.emoji}</div>
                    <div className="font-display font-extrabold text-lg text-slate-900">{card.title}</div>
                    <div className="text-xs text-slate-600 mt-2 leading-relaxed">{card.desc}</div>
                  </div>
                  <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                    Continue to Login <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};
