import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bot,
  Sparkles,
  Gamepad2,
  BookOpen,
  TrendingUp,
  RefreshCw,
  ClipboardCheck,
  Users,
  CheckCircle2,
  ChevronDown,
  GraduationCap,
  Layers,
  Award,
  Send,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  FileText,
  Video,
  HelpCircle,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { HeroIllustration } from '../components/HeroIllustration';
import { useApp } from '../context/AppContext';
import { ClassLevel, EducationCategory } from '../types';

const FEATURES = [
  {
    title: 'AI Learning Assistant',
    desc: 'Instant, age-adapted explanations, step-by-step derivations, and friendly reading support.',
    icon: Bot,
    color: 'bg-indigo-100 text-indigo-700',
  },
  {
    title: 'Personalized Learning',
    desc: 'Every interface transforms for Nursery–5, Class 6–10, or PUC based on board and stream.',
    icon: Sparkles,
    color: 'bg-amber-100 text-amber-700',
  },
  {
    title: 'Interactive Quizzes',
    desc: 'Tap-to-play picture quizzes for kids and analytical MCQ drills for high school & PUC.',
    icon: Gamepad2,
    color: 'bg-emerald-100 text-emerald-700',
  },
  {
    title: 'Chapter-wise Resources',
    desc: 'Structured PDFs, videos, textbook summaries, flashcards, and formulas neatly organized.',
    icon: BookOpen,
    color: 'bg-sky-100 text-sky-700',
  },
  {
    title: 'Progress Tracking',
    desc: 'Live mastery rings, completed chapter logs, daily streaks, and subject performance charts.',
    icon: TrendingUp,
    color: 'bg-violet-100 text-violet-700',
  },
  {
    title: 'Smart Revision',
    desc: 'High-yield flashcards, formula sheets, and quick-recap cards before unit tests & boards.',
    icon: RefreshCw,
    color: 'bg-rose-100 text-rose-700',
  },
  {
    title: 'Practice Tests',
    desc: 'Board exam blueprints, previous year questions, and timed PUC CBT/OMR mock simulators.',
    icon: ClipboardCheck,
    color: 'bg-teal-100 text-teal-700',
  },
  {
    title: 'Parent Monitoring',
    desc: 'Dedicated parent portal to review study hours, test scores, and daily screen-time limits.',
    icon: Users,
    color: 'bg-orange-100 text-orange-700',
  },
];

const FAQS = [
  {
    q: 'Which classes and boards does ANVIKSHA support?',
    a: 'ANVIKSHA supports Nursery, LKG, UKG, Classes 1 to 10, and 1st & 2nd PUC across Karnataka State Board, CBSE, ICSE, and other curricula in English, Kannada, and Hindi.',
  },
  {
    q: 'Are the dashboards really different for Nursery–5, 6–10, and PUC?',
    a: 'Yes! Early Learners get a playful, colourful world with audio stories, phonics, and drawing activities; Classes 6–10 get an academic workspace with Physics/Chemistry/Biology labs and chapter notes; PUC students get stream-specific Science/Commerce/Arts hubs and entrance mock tests.',
  },
  {
    q: 'How can parents monitor their child’s learning?',
    a: 'Parents have a dedicated Parent Portal login where they can track weekly study hours, quiz accuracy, completed chapters, and set healthy daily study goals.',
  },
  {
    q: 'Can students switch their class, board, or language later?',
    a: 'Yes, students can update their Education Category, Class, Board, Stream (for PUC), and Preferred Language anytime from their dashboard Settings or onboarding wizard.',
  },
];

export const LandingPage: React.FC = () => {
  const [previewTab, setPreviewTab] = useState<EducationCategory>('early');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [contactSent, setContactSent] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });

  const { role, loginAsStudent, updateStudentPreferences } = useApp();
  const navigate = useNavigate();

  const handleExploreLevel = (category: EducationCategory, classLevel: ClassLevel) => {
    // Parts 3.1 & 4.1: Classes 6-10 and PUC strictly require authentication before accessing protected learning content
    if ((category === 'school' || category === 'puc') && role !== 'student') {
      const params = new URLSearchParams({ category, class: classLevel });
      if (category === 'puc') params.set('stream', 'Science');
      navigate(`/login/student?${params.toString()}`);
      return;
    }

    loginAsStudent({
      name: category === 'early' ? 'Diya Rao' : category === 'school' ? 'Aarav Sharma' : 'Rohan Kulkarni',
      category,
      classLevel,
      board: category === 'puc' ? 'Karnataka State Board' : 'CBSE',
      stream: category === 'puc' ? 'Science' : undefined,
      language: 'English',
      onboarded: true,
    });
    updateStudentPreferences({
      category,
      classLevel,
      board: category === 'puc' ? 'Karnataka State Board' : 'CBSE',
      stream: category === 'puc' ? 'Science' : undefined,
      language: 'English',
      onboarded: true,
    });
    navigate('/student-dashboard');
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactSent(true);
    setContactForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      {/* HERO SECTION */}
      <section id="home" className="relative overflow-hidden pt-10 pb-20 lg:pt-16 lg:pb-28 bg-gradient-to-b from-indigo-50/70 via-white to-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-100/80 border border-indigo-200 text-indigo-800 text-xs font-bold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              ONE PLATFORM. EVERY LEARNER. PERSONALIZED EDUCATION.
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight text-slate-900 leading-[1.12]">
              Every Student Deserves a{' '}
              <span className="bg-gradient-to-r from-indigo-700 via-blue-600 to-amber-500 bg-clip-text text-transparent">
                Smarter Way
              </span>{' '}
              to Learn.
            </h1>

            <p className="text-lg text-slate-600 leading-relaxed max-w-xl">
              Discover personalized learning, interactive lessons and AI-powered educational experiences designed for every stage of your academic journey.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/onboarding"
                className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-700 to-blue-600 text-white font-bold text-base shadow-lg shadow-indigo-600/25 hover:shadow-xl hover:-translate-y-0.5 transition inline-flex items-center gap-2"
              >
                Get Started
                <ArrowRight className="w-5 h-5" />
              </Link>
              <a
                href="#programs"
                className="px-7 py-3.5 rounded-2xl bg-white border border-slate-300 text-slate-800 font-bold text-base hover:bg-slate-50 hover:border-indigo-300 transition inline-flex items-center gap-2"
              >
                Explore Learning
              </a>
            </div>

            <div className="pt-4 grid grid-cols-3 gap-4 max-w-lg border-t border-slate-200/80">
              <div>
                <div className="font-display font-extrabold text-2xl text-indigo-700">N – PUC</div>
                <div className="text-xs text-slate-500 font-medium">All Academic Stages</div>
              </div>
              <div>
                <div className="font-display font-extrabold text-2xl text-amber-600">3+ Boards</div>
                <div className="text-xs text-slate-500 font-medium">State, CBSE &amp; ICSE</div>
              </div>
              <div>
                <div className="font-display font-extrabold text-2xl text-emerald-600">3 Portals</div>
                <div className="text-xs text-slate-500 font-medium">Student, Parent, Admin</div>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <HeroIllustration />
          </motion.div>
        </div>
      </section>

      {/* LEARNING CATEGORIES SECTION (3 CARDS) */}
      <section id="programs" className="py-20 bg-white border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Learning Programs
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 mt-2">
              Tailored Worlds for Every Age Group
            </h2>
            <p className="text-slate-600 mt-3">
              ANVIKSHA adapts its interface, visuals, and academic tools to match how learners grow from Nursery to 2nd PUC.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Card 1: Early Learning */}
            <motion.div
              whileHover={{ y: -6 }}
              className="rounded-3xl bg-gradient-to-b from-amber-50 to-orange-50/50 border-2 border-amber-200 p-7 flex flex-col justify-between shadow-sm hover:shadow-xl transition"
            >
              <div>
                <div className="h-40 rounded-2xl bg-gradient-to-br from-amber-200/80 via-yellow-100 to-orange-200 flex items-center justify-center mb-6 relative overflow-hidden">
                  <div className="text-6xl animate-float-slow">🎨🧸</div>
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/90 text-amber-800 text-xs font-bold">
                    Ages 3–10
                  </span>
                </div>
                <span className="inline-block px-3 py-1 rounded-full bg-amber-200/70 text-amber-900 text-xs font-bold mb-3">
                  Nursery to Class 5
                </span>
                <h3 className="font-display text-2xl font-extrabold text-slate-900 mb-2">
                  Early Learning
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed mb-6">
                  Interactive learning, stories, games, foundational literacy and numeracy. Features phonics audio, rhymes, and drawing studio.
                </p>
              </div>
              <button
                onClick={() => handleExploreLevel('early', 'LKG')}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm shadow-md shadow-amber-500/20 transition inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                Explore Early Learning <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>

            {/* Card 2: School Learning */}
            <motion.div
              whileHover={{ y: -6 }}
              className="rounded-3xl bg-gradient-to-b from-indigo-50 to-sky-50/50 border-2 border-indigo-200 p-7 flex flex-col justify-between shadow-sm hover:shadow-xl transition"
            >
              <div>
                <div className="h-40 rounded-2xl bg-gradient-to-br from-indigo-200/80 via-blue-100 to-sky-200 flex items-center justify-center mb-6 relative overflow-hidden">
                  <div className="text-6xl animate-float-gentle">🔬📐</div>
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/90 text-indigo-800 text-xs font-bold">
                    State • CBSE • ICSE
                  </span>
                </div>
                <span className="inline-block px-3 py-1 rounded-full bg-indigo-200/70 text-indigo-900 text-xs font-bold mb-3">
                  Classes 6 to 10
                </span>
                <h3 className="font-display text-2xl font-extrabold text-slate-900 mb-2">
                  School Learning
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed mb-6">
                  Subject-wise lessons, notes, quizzes, practice questions and exam preparation across Math, Physics, Chemistry, Biology &amp; Languages.
                </p>
              </div>
              <button
                onClick={() => handleExploreLevel('school', 'Class 8')}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-600/20 transition inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                Explore School Learning <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>

            {/* Card 3: Higher Secondary Learning */}
            <motion.div
              whileHover={{ y: -6 }}
              className="rounded-3xl bg-gradient-to-b from-violet-50 to-purple-50/50 border-2 border-violet-200 p-7 flex flex-col justify-between shadow-sm hover:shadow-xl transition"
            >
              <div>
                <div className="h-40 rounded-2xl bg-gradient-to-br from-violet-200/80 via-purple-100 to-fuchsia-200 flex items-center justify-center mb-6 relative overflow-hidden">
                  <div className="text-6xl animate-float-slow">🎓⚛️</div>
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/90 text-violet-800 text-xs font-bold">
                    Board + Entrance
                  </span>
                </div>
                <span className="inline-block px-3 py-1 rounded-full bg-violet-200/70 text-violet-900 text-xs font-bold mb-3">
                  1st PUC and 2nd PUC
                </span>
                <h3 className="font-display text-2xl font-extrabold text-slate-900 mb-2">
                  Higher Secondary Learning
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed mb-6">
                  Stream-based learning (Science, Commerce, Arts), detailed notes, mock tests, derivations, and competitive academic preparation.
                </p>
              </div>
              <button
                onClick={() => handleExploreLevel('puc', '2nd PUC')}
                className="w-full py-3 rounded-xl bg-violet-700 hover:bg-violet-800 text-white font-bold text-sm shadow-md shadow-violet-700/20 transition inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                Explore Higher Secondary <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section id="features" className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Platform Capabilities
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 mt-2">
              Everything Learners &amp; Parents Need
            </h2>
            <p className="text-slate-600 mt-3">
              Built with intelligent guidance, interactive activities, and measurable progress analytics.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-indigo-200 transition"
                >
                  <div className={`w-12 h-12 rounded-xl ${f.color} flex items-center justify-center mb-4`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-display font-bold text-lg text-slate-900 mb-2">{f.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ABOUT & VISION SECTION */}
      <section id="about" className="py-20 bg-white border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              About ANVIKSHA
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
              Making Quality, Personalized Education Accessible Across Every Stage
            </h2>
            <p className="text-slate-600 leading-relaxed">
              ANVIKSHA bridges foundational curiosity and higher-secondary excellence under one unified platform. Whether a 4-year-old is discovering letter sounds in Kannada and English, a Class 9 student is mastering Physics laws, or a 2nd PUC scholar is preparing for board exams and KCET, ANVIKSHA meets them with the exact right interface.
            </p>
            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <div className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-sm text-slate-900">Curriculum Aligned</div>
                  <div className="text-xs text-slate-500">Karnataka State, CBSE &amp; ICSE blueprints</div>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-sm text-slate-900">Multilingual Access</div>
                  <div className="text-xs text-slate-500">English, Kannada, Hindi &amp; regional support</div>
                </div>
              </div>
            </div>
          </div>

          {/* Why Choose ANVIKSHA + How It Works */}
          <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl p-8 shadow-xl space-y-6">
            <h3 className="font-display text-2xl font-bold flex items-center gap-2">
              <Layers className="w-6 h-6 text-amber-400" />
              How ANVIKSHA Works
            </h3>
            <div className="space-y-4">
              {[
                { step: '01', title: 'Choose Your Stage & Board', desc: 'Select Nursery–5, Class 6–10, or PUC along with board, stream, and preferred language.' },
                { step: '02', title: 'Enter Your Tailored Dashboard', desc: 'Experience a playful studio, structured school hub, or rigorous PUC exam workspace.' },
                { step: '03', title: 'Learn, Practice & Track Growth', desc: 'Ask the AI Assistant, solve quizzes, earn streaks, and share insights with parents.' },
              ].map((item) => (
                <div key={item.step} className="flex gap-4 items-start bg-white/5 border border-white/10 rounded-2xl p-4">
                  <span className="font-display font-extrabold text-amber-400 text-lg">{item.step}</span>
                  <div>
                    <div className="font-bold text-base">{item.title}</div>
                    <div className="text-xs text-slate-300 mt-1">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE LEARNING EXPERIENCE PREVIEW */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              Why Choose ANVIKSHA?
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 mt-2">
              Preview Our Three Distinct Dashboards
            </h2>
            <p className="text-slate-600 mt-3">
              Switch tabs below to inspect how ANVIKSHA looks and behaves for each age group.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3 mb-8">
            {[
              { id: 'early' as EducationCategory, label: 'Nursery – Class 5 (Playful)' },
              { id: 'school' as EducationCategory, label: 'Classes 6 – 10 (Academic)' },
              { id: 'puc' as EducationCategory, label: '1st & 2nd PUC (Scholar & Exam)' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setPreviewTab(tab.id)}
                className={`px-5 py-2.5 rounded-full text-sm font-bold transition cursor-pointer ${previewTab === tab.id
                    ? 'bg-indigo-700 text-white shadow-md'
                    : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-lg">
            {previewTab === 'early' && (
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <div className="space-y-4">
                  <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                    Inspired by TinyMinds &amp; ThinkCraft
                  </span>
                  <h3 className="font-playful text-3xl font-bold text-slate-900">
                    Colourful Adventure World for Young Learners
                  </h3>
                  <p className="text-slate-600 text-sm leading-relaxed">
                    Class-specific cards for Nursery, LKG, UKG, Classes 1–2, and Classes 3–5. Includes voice read-aloud, phonics blending, rhymes, moral stories, balloon-pop math, and a magic doodle canvas!
                  </p>
                  <button
                    onClick={() => handleExploreLevel('early', 'Nursery')}
                    className="px-6 py-3 rounded-2xl bg-amber-500 text-white font-bold text-sm hover:bg-amber-600 transition cursor-pointer inline-flex items-center gap-2"
                  >
                    Launch Nursery–5 Demo <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-5 rounded-3xl bg-amber-100 border-2 border-amber-300 text-center kids-card-3d">
                    <div className="text-4xl mb-2">🍎</div>
                    <div className="font-playful font-bold text-slate-900">Alphabet A–Z</div>
                  </div>
                  <div className="p-5 rounded-3xl bg-sky-100 border-2 border-sky-300 text-center kids-card-3d">
                    <div className="text-4xl mb-2">🎨</div>
                    <div className="font-playful font-bold text-slate-900">Magic Drawing</div>
                  </div>
                  <div className="p-5 rounded-3xl bg-emerald-100 border-2 border-emerald-300 text-center kids-card-3d">
                    <div className="text-4xl mb-2">🦁</div>
                    <div className="font-playful font-bold text-slate-900">Animal Friends</div>
                  </div>
                  <div className="p-5 rounded-3xl bg-violet-100 border-2 border-violet-300 text-center kids-card-3d">
                    <div className="text-4xl mb-2">🎵</div>
                    <div className="font-playful font-bold text-slate-900">Rhymes Studio</div>
                  </div>
                </div>
              </div>
            )}

            {previewTab === 'school' && (
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <div className="space-y-4">
                  <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-bold">
                    Classes 6 to 10 • Structured Excellence
                  </span>
                  <h3 className="font-display text-3xl font-extrabold text-slate-900">
                    Organized Academic Workspace with Lab &amp; Board Tools
                  </h3>
                  <p className="text-slate-600 text-sm leading-relaxed">
                    Sidebar navigation with 12 sections including Subject Mastery (Physics, Chemistry, Biology, Math, Social, Kannada, Hindi, English), Filterable Resource Hub, Chapter Quizzes, Study Planner, Focus Timer, and AI Tutor.
                  </p>
                  <button
                    onClick={() => handleExploreLevel('school', 'Class 9')}
                    className="px-6 py-3 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 transition cursor-pointer inline-flex items-center gap-2"
                  >
                    Launch Class 6–10 Demo <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-3">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Class 9 • CBSE</span>
                    <span className="text-emerald-400 font-semibold">74% Syllabus Complete</span>
                  </div>
                  <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full w-3/4 bg-gradient-to-r from-indigo-500 to-emerald-400 rounded-full" />
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 text-xs">
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10">Physics Labs</div>
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10">Formula Bank</div>
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10">Board PYQs</div>
                  </div>
                </div>
              </div>
            )}

            {previewTab === 'puc' && (
              <div className="grid md:grid-cols-2 gap-8 items-center">
                <div className="space-y-4">
                  <span className="px-3 py-1 rounded-full bg-violet-100 text-violet-800 text-xs font-bold">
                    1st &amp; 2nd PUC • Science, Commerce &amp; Arts
                  </span>
                  <h3 className="font-display text-3xl font-extrabold text-slate-900">
                    Stream-Focused Pre-University &amp; Competitive Prep
                  </h3>
                  <p className="text-slate-600 text-sm leading-relaxed">
                    Tailored subjects for PCMB/PCMC, Commerce (Accountancy, BST, Economics), and Humanities. Includes timed CBT/OMR Mock Exam Simulator, 5-mark Derivations, Lab Manuals, and KCET/NEET/CA Foundation prep.
                  </p>
                  <button
                    onClick={() => handleExploreLevel('puc', '2nd PUC')}
                    className="px-6 py-3 rounded-xl bg-violet-700 text-white font-bold text-sm hover:bg-violet-800 transition cursor-pointer inline-flex items-center gap-2"
                  >
                    Launch PUC Demo <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                <div className="bg-gradient-to-br from-slate-900 to-violet-950 text-white rounded-2xl p-6 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">2nd PUC Mock Simulator</span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-xs">KCET / Board Mode</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-white/10">Derivations &amp; Proofs</div>
                    <div className="p-3 rounded-xl bg-white/10">10-Year Question Bank</div>
                    <div className="p-3 rounded-xl bg-white/10">Practical Viva Prep</div>
                    <div className="p-3 rounded-xl bg-white/10">Rank &amp; Accuracy Analytics</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* EDUCATIONAL RESOURCES SECTION */}
      <section id="resources" className="py-20 bg-white border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">
                Educational Resources
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 mt-2">
                Curated Library Across All Standards
              </h2>
            </div>
            <Link to="/onboarding" className="text-indigo-700 font-bold text-sm inline-flex items-center gap-1 hover:underline">
              Access Full Library <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: 'Chapter PDFs & Notes', count: '420+ Files', icon: FileText, color: 'text-blue-600 bg-blue-50' },
              { title: 'Animated Concept Videos', count: '180+ Lessons', icon: Video, color: 'text-rose-600 bg-rose-50' },
              { title: 'Mock Tests & PYQs', count: '95+ Papers', icon: Award, color: 'text-amber-600 bg-amber-50' },
              { title: 'Interactive Flashcards', count: '1,200+ Cards', icon: HelpCircle, color: 'text-emerald-600 bg-emerald-50' },
            ].map((res) => {
              const Icon = res.icon;
              return (
                <div key={res.title} className="p-6 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:shadow-md transition">
                  <div className={`w-11 h-11 rounded-xl ${res.color} flex items-center justify-center mb-4`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="font-display font-bold text-lg text-slate-900">{res.title}</div>
                  <div className="text-xs font-semibold text-indigo-600 mt-1">{res.count}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">FAQ</span>
            <h2 className="font-display text-3xl font-extrabold text-slate-900 mt-2">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, idx) => (
              <div key={idx} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between font-bold text-slate-900 hover:bg-slate-50 transition cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-5 h-5 text-slate-500 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === idx && (
                  <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT SECTION */}
      <section id="contact" className="py-20 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-12">
          <div className="space-y-6">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600">Contact Us</span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900">
              Have Questions? Reach Out to ANVIKSHA
            </h2>
            <p className="text-slate-600">
              Whether you are a student, parent, or school administrator, our academic support team is happy to assist you.
            </p>
            <div className="space-y-4 pt-2 text-sm text-slate-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                  <MapPin className="w-5 h-5" />
                </div>
                <span>ANVIKSHA Academic Hub, Bengaluru &amp; Davanagere, Karnataka</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                  <Phone className="w-5 h-5" />
                </div>
                <span>+91 80012 34567</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                  <Mail className="w-5 h-5" />
                </div>
                <span>hello@anviksha.edu.in</span>
              </div>
            </div>
          </div>

          <form onSubmit={handleContactSubmit} className="bg-slate-50 rounded-3xl p-7 border border-slate-200 space-y-4">
            <h3 className="font-display font-bold text-xl text-slate-900">Send a Message</h3>
            {contactSent && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
                Thank you! Your inquiry has been received (demo submission).
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={contactForm.name}
                onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                placeholder="Enter your name"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Message</label>
              <textarea
                rows={4}
                required
                value={contactForm.message}
                onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                placeholder="Tell us about your class, board, or inquiry..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Send className="w-4 h-4" /> Send Inquiry
            </button>
          </form>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-slate-900 text-slate-300 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-slate-800">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-white">
              <GraduationCap className="w-7 h-7 text-amber-400" />
              <span className="font-display font-extrabold text-xl">ANVIKSHA</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              One Platform. Every Learner. Personalized Education from Nursery to Class 10 and PUC.
            </p>
          </div>
          <div>
            <h4 className="font-bold text-white text-sm mb-3">Learning Stages</h4>
            <ul className="space-y-2 text-xs">
              <li><button onClick={() => handleExploreLevel('early', 'Nursery')} className="hover:text-white cursor-pointer">Nursery to Class 5</button></li>
              <li><button onClick={() => handleExploreLevel('school', 'Class 8')} className="hover:text-white cursor-pointer">Classes 6 to 10</button></li>
              <li><button onClick={() => handleExploreLevel('puc', '2nd PUC')} className="hover:text-white cursor-pointer">1st &amp; 2nd PUC</button></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white text-sm mb-3">Portals</h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/login/student" className="hover:text-white">Student Login &amp; Register</Link></li>
              <li><Link to="/login/parent" className="hover:text-white">Parent Portal</Link></li>
              <li><Link to="/login/admin" className="hover:text-white inline-flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5" /> Admin Portal</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white text-sm mb-3">Supported Boards</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>Karnataka State Board &amp; PU</li>
              <li>CBSE (NCERT Aligned)</li>
              <li>ICSE / ISC</li>
              <li>English • ಕನ್ನಡ • हिन्दी</li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-2">
          <span>© {new Date().getFullYear()} ANVIKSHA Education Platform. Frontend Demonstration Build.</span>
          <span>Designed for Nursery to 2nd PUC Learners</span>
        </div>
      </footer>
    </div>
  );
};
