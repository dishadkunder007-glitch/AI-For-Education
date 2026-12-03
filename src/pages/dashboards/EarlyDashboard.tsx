import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Settings,
  Star,
  Flame,
  Volume2,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Trophy,
  LogOut,
  Bot,
  GraduationCap,
  X,
  Play,
  Gamepad2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { EARLY_CARDS, EARLY_CATEGORIES, mapEarlyClassToGroup } from '../../data/earlyData';
import { ClassLevel, EarlyLearningCard } from '../../types';
import { DrawingPad } from '../../components/kids/DrawingPad';

const EARLY_CLASSES: ClassLevel[] = ['Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5'];

function speakFriendly(text: string) {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 0.92;
    utter.pitch = 1.15;
    window.speechSynthesis.speak(utter);
  }
}

export const EarlyDashboard: React.FC = () => {
  const {
    student,
    completedEarlyIds,
    toggleCompleteEarly,
    updateStudentPreferences,
    logout,
  } = useApp();
  const navigate = useNavigate();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeCard, setActiveCard] = useState<EarlyLearningCard | null>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showDrawingStudio, setShowDrawingStudio] = useState(false);
  const [anviReply, setAnviReply] = useState<string>(
    'Hi! Tap any card to learn with me, or tap "Read Aloud" to hear stories and phonics!'
  );

  // Mini Balloon-Pop Math/Word Game state
  const [gameTarget, setGameTarget] = useState(5);
  const [gameScore, setGameScore] = useState(0);

  const classGroup = mapEarlyClassToGroup(student.classLevel);

  const classCards = useMemo(() => {
    return EARLY_CARDS.filter((c) => {
      const matchesClass = c.classGroups.includes(classGroup);
      const matchesCat = selectedCategory === 'All' || c.category === selectedCategory;
      return matchesClass && matchesCat;
    });
  }, [classGroup, selectedCategory]);

  const classBadgeMessage = useMemo(() => {
    switch (classGroup) {
      case 'Nursery':
        return 'Alphabet Recognition, Colours, Shapes & Sounds';
      case 'LKG':
        return 'Phonics, Counting 1–20, Basic Words & Patterns';
      case 'UKG':
        return 'Early Reading, Writing Readiness & Basic Math';
      case 'Class 1-2':
        return 'Foundational Literacy, Numeracy & Regional Language';
      case 'Class 3-5':
        return 'Structured English, Math, Simple Science & EVS';
    }
  }, [classGroup]);

  const openActivity = (card: EarlyLearningCard) => {
    setActiveCard(card);
    setSlideIdx(0);
    setQuizFeedback(null);
  };

  const handleBalloonTap = (val: number) => {
    if (val === gameTarget) {
      setGameScore((s) => s + 1);
      speakFriendly('Yay! Super job!');
      setGameTarget(Math.floor(Math.random() * 8) + 2);
    } else {
      speakFriendly('Oops! Try counting again!');
    }
  };

  const currentSlide = activeCard?.slides[slideIdx];
  const progressPct = activeCard
    ? Math.round(((slideIdx + 1) / activeCard.slides.length) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 via-sky-50/70 to-emerald-50/60 pb-16">
      {/* Top Playful Navigation */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b-4 border-amber-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-pink-500 flex items-center justify-center text-white shadow-md">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <span className="font-playful font-bold text-xl text-slate-900 block leading-none">
                ANVIKSHA Kids
              </span>
              <span className="text-[11px] font-bold text-orange-600">Play &amp; Learn World</span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Stars & Streak Pills */}
            <div className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-100 border-2 border-amber-300 text-amber-900 font-playful font-bold text-sm">
              <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
              {student.stars} Stars
            </div>
            <div className="hidden md:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-orange-100 border-2 border-orange-300 text-orange-900 font-playful font-bold text-sm">
              <Flame className="w-4 h-4 fill-orange-500 text-orange-500" />
              {student.streakDays} Day Streak
            </div>

            {/* Selected Class Pill */}
            <button
              onClick={() => setShowSettings(true)}
              className="px-3.5 py-1.5 rounded-full bg-sky-100 border-2 border-sky-300 text-sky-900 font-playful font-bold text-xs sm:text-sm hover:bg-sky-200 transition cursor-pointer"
            >
              {student.classLevel} ▾
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setShowNotifs((v) => !v)}
                className="p-2.5 rounded-2xl bg-violet-100 text-violet-700 hover:bg-violet-200 transition cursor-pointer relative"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                <span className="w-2.5 h-2.5 bg-rose-500 rounded-full absolute top-1.5 right-1.5" />
              </button>
              {showNotifs && (
                <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-3xl shadow-xl border-2 border-violet-200 p-4 z-50 space-y-2 text-xs">
                  <div className="font-playful font-bold text-sm text-slate-900">Your Happy Alerts!</div>
                  <div className="p-2.5 rounded-2xl bg-amber-50 text-amber-900">🌟 Daily Challenge: Complete 1 story to earn 15 bonus stars!</div>
                  <div className="p-2.5 rounded-2xl bg-emerald-50 text-emerald-900">🎨 New Rainbow Colors added to Creative Studio!</div>
                </div>
              )}
            </div>

            {/* Settings */}
            <button
              onClick={() => setShowSettings(true)}
              className="p-2.5 rounded-2xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition cursor-pointer"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>

            {/* Student Profile + Logout */}
            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="p-2.5 rounded-2xl bg-rose-100 text-rose-700 hover:bg-rose-200 transition cursor-pointer"
              title="Exit to Home"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
        {/* WELCOME BANNER + ANVI BOT (ThinkCraft MeBot & TinyMinds inspired) */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-[2rem] bg-gradient-to-r from-sky-500 via-indigo-500 to-purple-500 text-white p-6 sm:p-8 shadow-xl relative overflow-hidden"
        >
          <div className="grid lg:grid-cols-12 gap-6 items-center relative z-10">
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur px-3.5 py-1 rounded-full text-xs font-bold">
                <Sparkles className="w-4 h-4 text-amber-300" />
                {student.classLevel} • {student.board} • {student.language}
              </div>
              <h1 className="font-playful text-3xl sm:text-4xl font-bold leading-tight">
                Hello, Young Learner! 👋 Welcome, {student.name}!
              </h1>
              <p className="text-sky-100 text-sm sm:text-base max-w-xl">
                Focus Track for <strong>{student.classLevel}</strong>: {classBadgeMessage}. Pick an adventure card below to play, listen, and win shiny stars!
              </p>

              {/* Quick Class Switcher Pills for Demoing Class-Specific Content */}
              <div className="pt-2 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-amber-200">Switch Class View:</span>
                {(['Nursery', 'LKG', 'UKG', 'Class 1', 'Class 3'] as ClassLevel[]).map((cls) => (
                  <button
                    key={cls}
                    onClick={() =>
                      updateStudentPreferences({
                        category: 'early',
                        classLevel: cls,
                        board: student.board,
                        language: student.language,
                      })
                    }
                    className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                      student.classLevel === cls
                        ? 'bg-amber-400 text-slate-900 shadow'
                        : 'bg-white/20 text-white hover:bg-white/30'
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>
            </div>

            {/* Anvi Mascot AI Buddy */}
            <div className="lg:col-span-5 bg-white/15 backdrop-blur-md border-2 border-white/25 rounded-3xl p-4 space-y-3">
              <div className="flex items-center gap-3">
                <motion.div
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 2.5, repeat: Infinity }}
                  className="w-12 h-12 rounded-2xl bg-amber-300 text-slate-900 flex items-center justify-center shadow"
                >
                  <Bot className="w-7 h-7" />
                </motion.div>
                <div>
                  <div className="font-playful font-bold text-base">Anvi Buddy (AI Friend)</div>
                  <div className="text-[11px] text-amber-200">Voice &amp; Story Helper</div>
                </div>
              </div>
              <p className="text-xs sm:text-sm bg-slate-900/25 rounded-2xl p-3 leading-relaxed">
                “{anviReply}”
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    const msg = `Hello ${student.name}! You are in ${student.classLevel}. Let us explore ${classBadgeMessage}!`;
                    setAnviReply(msg);
                    speakFriendly(msg);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-900 font-bold text-xs inline-flex items-center gap-1 cursor-pointer hover:bg-amber-300"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Hear Anvi
                </button>
                <button
                  onClick={() => setShowDrawingStudio((v) => !v)}
                  className="px-3 py-1.5 rounded-xl bg-pink-500 text-white font-bold text-xs cursor-pointer hover:bg-pink-400"
                >
                  🎨 {showDrawingStudio ? 'Hide Drawing Pad' : 'Open Drawing Pad'}
                </button>
              </div>
            </div>
          </div>
        </motion.section>

        {/* OPTIONAL DRAWING STUDIO TOGGLE */}
        {showDrawingStudio && <DrawingPad onStarEarn={() => toggleCompleteEarly(`draw-${Date.now()}`, 5)} />}

        {/* CATEGORY FILTER PILLS (All 8 Required Categories) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-playful text-2xl font-bold text-slate-900">
              Explore {student.classLevel} Adventures
            </h2>
            <span className="text-xs font-bold text-indigo-700 bg-indigo-100 px-3 py-1 rounded-full">
              {completedEarlyIds.length} Completed
            </span>
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-2">
            {EARLY_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-2xl font-playful font-bold text-sm shrink-0 border-2 transition cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-indigo-600 text-white border-indigo-700 shadow-md'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-amber-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </section>

        {/* LEARNING CARDS GRID (Class-Specific) */}
        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {classCards.map((card) => {
            const isDone = completedEarlyIds.includes(card.id);
            return (
              <motion.div
                key={card.id}
                whileHover={{ scale: 1.02 }}
                className={`rounded-3xl ${card.color} border-4 ${card.borderColor} p-6 kids-card-3d flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-start justify-between mb-4">
                    <span className="text-5xl animate-float-slow">{card.emoji}</span>
                    <div className="flex flex-col items-end gap-1">
                      <span className="px-2.5 py-0.5 rounded-full bg-white/80 text-slate-800 text-[11px] font-bold">
                        {card.category}
                      </span>
                      {isDone && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-[11px] font-bold">
                          <CheckCircle2 className="w-3 h-3" /> Done!
                        </span>
                      )}
                    </div>
                  </div>
                  <h3 className="font-playful text-xl font-bold text-slate-900 mb-1.5">
                    {card.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed mb-4">
                    {card.subtitle}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-black/10">
                  <span className="text-xs font-bold text-amber-800">
                    ⭐ +{card.starsReward} Stars • {card.duration}
                  </span>
                  <button
                    onClick={() => openActivity(card)}
                    className="px-4 py-2 rounded-2xl bg-slate-900 text-white font-playful font-bold text-xs inline-flex items-center gap-1.5 hover:bg-indigo-700 transition cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> Play &amp; Learn
                  </button>
                </div>
              </motion.div>
            );
          })}
        </section>

        {/* INTERACTIVE MINI-GAME + DAILY CHALLENGE + REWARDS ROW */}
        <section className="grid lg:grid-cols-3 gap-6">
          {/* Interactive Balloon Counting / Number Game */}
          <div className="bg-white rounded-3xl border-4 border-sky-300 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Gamepad2 className="w-6 h-6 text-sky-600" />
                <h3 className="font-playful text-xl font-bold text-slate-900">Balloon Pop Game</h3>
              </div>
              <span className="px-3 py-1 rounded-full bg-sky-100 text-sky-800 text-xs font-bold">
                Score: {gameScore}
              </span>
            </div>
            <p className="text-sm text-slate-600">
              Pop the balloon with number <strong className="text-2xl text-indigo-700 font-playful">{gameTarget}</strong>!
            </p>
            <div className="grid grid-cols-4 gap-3 pt-2">
              {[gameTarget, gameTarget + 2, Math.max(1, gameTarget - 1), gameTarget + 4].map((num, idx) => (
                <motion.button
                  key={idx}
                  whileTap={{ scale: 0.85 }}
                  whileHover={{ y: -5 }}
                  onClick={() => handleBalloonTap(num)}
                  className="h-16 rounded-full bg-gradient-to-b from-rose-400 to-pink-600 text-white font-playful font-bold text-xl shadow-md cursor-pointer"
                >
                  🎈{num}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Daily Learning Challenge */}
          <div className="bg-white rounded-3xl border-4 border-emerald-300 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-emerald-600" />
              <h3 className="font-playful text-xl font-bold text-slate-900">Daily Learning Challenge</h3>
            </div>
            <p className="text-sm text-slate-600">
              Finish 1 {student.classLevel} lesson + draw a happy sun on the Doodle Pad!
            </p>
            <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-200 space-y-2 text-xs font-bold text-emerald-900">
              <div className="flex justify-between">
                <span>1. Complete any lesson</span>
                <span>{completedEarlyIds.length > 0 ? '✅ Done' : '⏳ Pending'}</span>
              </div>
              <div className="flex justify-between">
                <span>2. Try Balloon Pop Game</span>
                <span>{gameScore > 0 ? '✅ Done' : '⏳ Pending'}</span>
              </div>
            </div>
          </div>

          {/* Rewards & Achievements */}
          <div className="bg-white rounded-3xl border-4 border-amber-300 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-6 h-6 text-amber-500" />
              <h3 className="font-playful text-xl font-bold text-slate-900">Sticker Shelf</h3>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { badge: '🌟', label: 'Star Starter', unlocked: true },
                { badge: '🦉', label: 'Wise Reader', unlocked: completedEarlyIds.length >= 1 },
                { badge: '🚀', label: 'Math Whiz', unlocked: gameScore >= 2 },
              ].map((b) => (
                <div
                  key={b.label}
                  className={`p-3 rounded-2xl border-2 ${
                    b.unlocked ? 'bg-amber-50 border-amber-300' : 'bg-slate-50 border-slate-200 opacity-45'
                  }`}
                >
                  <div className="text-3xl mb-1">{b.badge}</div>
                  <div className="text-[11px] font-bold text-slate-800">{b.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* DEDICATED LEARNING ACTIVITY MODAL / PAGE */}
      <AnimatePresence>
        {activeCard && currentSlide && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.92, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 20 }}
              className="bg-white rounded-[2rem] border-4 border-amber-300 max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-6 max-h-[92vh] overflow-y-auto"
            >
              {/* Header + Progress Indicator */}
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-indigo-600 uppercase">{activeCard.category}</span>
                  <h2 className="font-playful text-2xl font-bold text-slate-900">{activeCard.title}</h2>
                </div>
                <button
                  onClick={() => setActiveCard(null)}
                  className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Progress Bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-bold text-slate-600">
                  <span>Slide {slideIdx + 1} of {activeCard.slides.length}</span>
                  <span>{progressPct}%</span>
                </div>
                <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-emerald-500 transition-all rounded-full"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* Learning Illustration */}
              <div className={`rounded-3xl ${currentSlide.visualBg} p-8 text-center space-y-3 border-2 border-slate-200`}>
                <motion.div
                  animate={{ scale: [1, 1.08, 1] }}
                  transition={{ duration: 2.2, repeat: Infinity }}
                  className="text-7xl"
                >
                  {currentSlide.visualEmoji}
                </motion.div>
                <div className="inline-block px-4 py-1.5 rounded-full bg-white shadow-sm font-playful font-bold text-lg text-slate-900">
                  {currentSlide.highlightWord}
                </div>
              </div>

              {/* Explanation + Audio Button */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-playful text-xl font-bold text-slate-900">{currentSlide.title}</h3>
                  <button
                    onClick={() => speakFriendly(currentSlide.speakText)}
                    className="px-4 py-2 rounded-2xl bg-sky-500 hover:bg-sky-600 text-white font-playful font-bold text-sm inline-flex items-center gap-2 shadow cursor-pointer shrink-0"
                  >
                    <Volume2 className="w-4 h-4" /> Listen Audio
                  </button>
                </div>
                <p className="text-slate-700 text-base leading-relaxed">{currentSlide.text}</p>
              </div>

              {/* Interactive Mini-Activity */}
              {currentSlide.miniQuiz && (
                <div className="bg-amber-50 rounded-3xl border-2 border-amber-200 p-5 space-y-3">
                  <div className="font-playful font-bold text-base text-slate-900">
                    🎯 Quick Fun Activity: {currentSlide.miniQuiz.question}
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {currentSlide.miniQuiz.options.map((opt) => (
                      <button
                        key={opt.label}
                        onClick={() => {
                          if (opt.isCorrect) {
                            setQuizFeedback(currentSlide.miniQuiz!.successMessage);
                            speakFriendly(currentSlide.miniQuiz!.successMessage);
                          } else {
                            setQuizFeedback('Nice try! Tap another picture!');
                            speakFriendly('Nice try! Tap another picture!');
                          }
                        }}
                        className="p-3 rounded-2xl bg-white border-2 border-amber-200 hover:border-indigo-400 text-center transition cursor-pointer"
                      >
                        <div className="text-3xl mb-1">{opt.emoji}</div>
                        <div className="font-playful font-bold text-xs text-slate-800">{opt.label}</div>
                      </button>
                    ))}
                  </div>
                  {quizFeedback && (
                    <div className="p-2.5 rounded-xl bg-white text-emerald-700 font-bold text-sm text-center">
                      {quizFeedback}
                    </div>
                  )}
                </div>
              )}

              {/* Previous / Next / Mark Completed */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                <button
                  disabled={slideIdx === 0}
                  onClick={() => {
                    setSlideIdx((i) => i - 1);
                    setQuizFeedback(null);
                  }}
                  className="px-4 py-2.5 rounded-2xl border-2 border-slate-200 font-playful font-bold text-sm disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> Previous
                </button>

                <div className="flex items-center gap-2">
                  {slideIdx < activeCard.slides.length - 1 ? (
                    <button
                      onClick={() => {
                        setSlideIdx((i) => i + 1);
                        setQuizFeedback(null);
                      }}
                      className="px-5 py-2.5 rounded-2xl bg-indigo-600 text-white font-playful font-bold text-sm inline-flex items-center gap-1 cursor-pointer"
                    >
                      Next <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        toggleCompleteEarly(activeCard.id, activeCard.starsReward);
                        speakFriendly(`Hooray! You earned ${activeCard.starsReward} stars!`);
                        setActiveCard(null);
                      }}
                      className="px-6 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-playful font-bold text-sm inline-flex items-center gap-1.5 shadow-md cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Mark as Completed (+{activeCard.starsReward} ⭐)
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SETTINGS & CLASS SWITCH MODAL */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-playful text-xl font-bold">Student Settings</h3>
              <button onClick={() => setShowSettings(false)} className="p-1.5 rounded-full bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2">Change Class (Nursery – Class 5)</label>
              <div className="grid grid-cols-4 gap-2">
                {EARLY_CLASSES.map((cls) => (
                  <button
                    key={cls}
                    onClick={() => {
                      updateStudentPreferences({
                        category: 'early',
                        classLevel: cls,
                        board: student.board,
                        language: student.language,
                      });
                      setShowSettings(false);
                    }}
                    className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      student.classLevel === cls
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>
            </div>
            <button
              onClick={() => navigate('/onboarding')}
              className="w-full py-2.5 rounded-xl bg-indigo-50 text-indigo-700 font-bold text-sm cursor-pointer"
            >
              Open Full Onboarding Wizard (Switch to 6–10 or PUC)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
