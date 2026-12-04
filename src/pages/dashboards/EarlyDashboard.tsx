import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Settings,
  Star,
  Flame,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  LogOut,
  GraduationCap,
  X,
  Play,
  Gamepad2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  EARLY_CARDS,
  getEarlyCategoriesForClass,
  isPrePrimary,
  mapEarlyClassToGroup,
} from '../../data/earlyData';
import { ClassLevel, EarlyLearningCard } from '../../types';
import { DrawingPad } from '../../components/kids/DrawingPad';
import { ThreeUniverseBackground } from '../../components/3d/ThreeUniverseBackground';
import {
  MascotId,
  SheruBhaiSvg,
} from '../../components/kids/CartoonMascots';
import { CompanionConfig, FloatingCompanionSystem } from '../../components/FloatingCompanionSystem';
import { getStageMascot } from '../../config/mascots';
import { CharacterMiniGameModal } from '../../components/kids/CharacterMiniGameModal';
import { MoralStoriesLibrary } from '../../components/kids/MoralStoriesLibrary';
import { AudioPlayerBar } from '../../components/kids/AudioPlayerBar';
import { PuzzleFeedback } from '../../components/kids/PuzzleFeedback';
import { playErrorTone, playSuccessChime } from '../../utils/soundEffects';
import { StarLeaderboard } from '../../components/GamificationHub';

const EARLY_CLASSES: ClassLevel[] = [
  'Nursery',
  'LKG',
  'UKG',
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
];

const EARLY_MASCOT = getStageMascot('early');

const CARTOON_COMPANIONS: CompanionConfig[] = [
  {
    id: EARLY_MASCOT.id,
    name: EARLY_MASCOT.name,
    role: EARLY_MASCOT.role,
    greeting: EARLY_MASCOT.introEn,
    messages: [
      EARLY_MASCOT.personalityLine,
      EARLY_MASCOT.introKn,
      'Tap Play Mini-Game to solve puzzles together!',
    ],
    initialPos: { xPct: 87, yPct: 16 },
    bubbleColor: 'border-amber-400',
    artType: EARLY_MASCOT.artType,
  },
  {
    id: 'rabbit',
    name: 'Rabbit',
    role: 'Garden Bunny',
    greeting: 'Hop, hop, hooray! Let us count crunchy carrots and explore together!',
    messages: [
      'My fluffy ears love listening to Moral Stories!',
      'Tap Play Mini-Game to solve my Garden Counting Puzzle!',
    ],
    initialPos: { xPct: 48, yPct: 75 },
    bubbleColor: 'border-pink-400',
    artType: 'rabbit',
  },
  {
    id: 'gajju',
    name: 'Gajju',
    role: 'Baby Elephant',
    greeting: 'Trumpet hooray! Let us match cards and splash through memory puzzles!',
    messages: [
      'Elephants never forget—practice flashcards to boost memory too!',
      'Tap Play Mini-Game to try my Jungle Memory Match!',
    ],
    initialPos: { xPct: 16, yPct: 24 },
    bubbleColor: 'border-sky-400',
    artType: 'gajju',
  },
  {
    id: 'mithu',
    name: 'Mithu',
    role: 'Talking Parrot',
    greeting: 'Squawk hello! Ready for colourful stories and fruit counting riddles?',
    messages: [
      'Try reading short words aloud—my wings love cheerful voices!',
      'Tap Play Mini-Game for my Fruit Math Riddle!',
    ],
    initialPos: { xPct: 72, yPct: 48 },
    bubbleColor: 'border-emerald-400',
    artType: 'mithu',
  },
  {
    id: 'tinku',
    name: 'Tinku',
    role: 'Bamboo Panda',
    greeting: 'Namaste little learner! Spot shapes and colours with me today!',
    messages: [
      'Triangles, circles, and squares are hiding all around us!',
      'Tap Play Mini-Game to solve my Shape Spotter puzzle!',
    ],
    initialPos: { xPct: 26, yPct: 76 },
    bubbleColor: 'border-teal-400',
    artType: 'tinku',
  },
  {
    id: 'sheru',
    name: 'Sheru bhai',
    role: 'Lion Mascot',
    greeting: 'Hello! Welcome to our learning jungle. Shall we learn something fun today?',
    messages: [
      'Roar-some job! Did you know lions can hear sounds from miles away?',
      'Tap Play Mini-Game below to try my Animal Safari Quiz!',
    ],
    initialPos: { xPct: 2, yPct: 68 },
    bubbleColor: 'border-amber-400',
    artType: 'sheru',
  },
];

export const EarlyDashboard: React.FC = () => {
  const {
    student,
    completedEarlyIds,
    toggleCompleteEarly,
    updateStudentPreferences,
    autoGameInviteCount,
    incrementAutoGameInvite,
    awardQuestionReward,
    logout,
  } = useApp();
  const [slideAttempts, setSlideAttempts] = useState(0);
  const navigate = useNavigate();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeCard, setActiveCard] = useState<EarlyLearningCard | null>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState<{
    status: 'correct' | 'wrong';
    msg: string;
    hint?: string;
  } | null>(null);

  const [showNotifs, setShowNotifs] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showDrawingStudio, setShowDrawingStudio] = useState(false);
  const [activeMascotGame, setActiveMascotGame] = useState<MascotId | null>(null);
  const [showAutoInvite, setShowAutoInvite] = useState(false);
  const autoInviteScheduledRef = useRef(false);

  // Mini Balloon-Pop Game state
  const [gameTarget, setGameTarget] = useState(5);
  const [gameScore, setGameScore] = useState(0);
  const [balloonFeedback, setBalloonFeedback] = useState<'correct' | 'wrong' | null>(null);

  const prePrimary = isPrePrimary(student.classLevel);
  const classGroup = mapEarlyClassToGroup(student.classLevel);
  const availableCategories = useMemo(
    () => getEarlyCategoriesForClass(student.classLevel),
    [student.classLevel]
  );

  // Automatic mini-game invitation: maximum 3 appearances per learner account, never interrupts open activities
  useEffect(() => {
    if (autoInviteScheduledRef.current || autoGameInviteCount >= 3 || activeCard || activeMascotGame) return;
    autoInviteScheduledRef.current = true;
    const timer = setTimeout(() => {
      setShowAutoInvite(true);
      incrementAutoGameInvite();
    }, 1800);
    return () => clearTimeout(timer);
    // Run once per mount if under limit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reset invalid category if class switches to Nursery/LKG/UKG
  useEffect(() => {
    if (!availableCategories.includes(selectedCategory)) {
      setSelectedCategory('All');
    }
    if (prePrimary && showDrawingStudio) {
      setShowDrawingStudio(false);
    }
  }, [availableCategories, selectedCategory, prePrimary, showDrawingStudio]);

  const classCards = useMemo(() => {
    return EARLY_CARDS.filter((c) => {
      if (prePrimary && (c.category === 'Environmental Studies' || c.category === 'Creative Activities')) {
        return false;
      }
      const matchesClass = c.classGroups.includes(classGroup);
      const matchesCat = selectedCategory === 'All' || c.category === selectedCategory;
      return matchesClass && matchesCat;
    });
  }, [classGroup, selectedCategory, prePrimary]);

  const classBadgeMessage = useMemo(() => {
    switch (classGroup) {
      case 'Nursery':
        return 'Alphabet Recognition, Colours, Shapes & Sounds';
      case 'LKG':
        return 'Phonics, Counting 1–20, Basic Words & Patterns';
      case 'UKG':
        return 'Early Reading, Writing Readiness & Basic Math';
      case 'Class 1-2':
        return 'Foundational Literacy, Numeracy & EVS';
      case 'Class 3-5':
        return 'Structured English, Math, Simple Science & EVS';
    }
  }, [classGroup]);

  const openActivity = (card: EarlyLearningCard) => {
    setShowAutoInvite(false);
    setActiveCard(card);
    setSlideIdx(0);
    setSlideAttempts(0);
    setQuizFeedback(null);
  };

  const handleBalloonTap = (val: number) => {
    if (val === gameTarget) {
      playSuccessChime();
      awardQuestionReward(
        `early-balloon-${new Date().toISOString().slice(0, 10)}-${gameTarget}`,
        1,
        'Balloon Pop Number Match!'
      );
      setBalloonFeedback('correct');
      setGameScore((s) => s + 1);
      setGameTarget(Math.floor(Math.random() * 8) + 2);
    } else {
      playErrorTone();
      setBalloonFeedback('wrong');
    }
  };

  const currentSlide = activeCard?.slides[slideIdx];
  const progressPct = activeCard
    ? Math.round(((slideIdx + 1) / activeCard.slides.length) * 100)
    : 0;

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-amber-50 via-sky-50/70 to-emerald-50/60 pb-16 overflow-x-hidden">
      {/* Subtle 3D Cartoon Learning Universe Ambient Background */}
      <ThreeUniverseBackground theme="cartoon" className="fixed inset-0 z-0 opacity-65" />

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
              <span className="text-[11px] font-bold text-orange-600">Cartoon Learning Universe</span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-100 border-2 border-amber-300 text-amber-900 font-playful font-bold text-sm">
              <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
              {student.stars} Stars
            </div>
            <div className="hidden md:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-orange-100 border-2 border-orange-300 text-orange-900 font-playful font-bold text-sm">
              <Flame className="w-4 h-4 fill-orange-500 text-orange-500" />
              {student.streakDays} Day Streak
            </div>

            <button
              onClick={() => setShowSettings(true)}
              className="px-3.5 py-1.5 rounded-full bg-sky-100 border-2 border-sky-300 text-sky-900 font-playful font-bold text-xs sm:text-sm hover:bg-sky-200 transition cursor-pointer"
            >
              {student.classLevel}
            </button>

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
                  <div className="p-2.5 rounded-2xl bg-amber-50 text-amber-900">
                    🦁 Sheru Bhai says: Complete 1 lesson today to earn bonus stars!
                  </div>
                  <div className="p-2.5 rounded-2xl bg-purple-50 text-purple-900">
                    🎬 New Moral Stories Video Library is ready in the Stories tab!
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setShowSettings(true)}
              className="p-2.5 rounded-2xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition cursor-pointer"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>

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

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
        {/* WELCOME BANNER + SHERU BHAI MAIN MASCOT (Switch Class View Removed!) */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-[2rem] bg-gradient-to-r from-sky-500 via-indigo-500 to-purple-500 text-white p-6 sm:p-8 shadow-xl relative overflow-hidden"
        >
          <div className="grid lg:grid-cols-12 gap-6 items-center relative z-10">
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur px-3.5 py-1 rounded-full text-xs font-bold">
                <Sparkles className="w-4 h-4 text-amber-300" />
                {student.classLevel}
                {!prePrimary && ` • ${student.board} • ${student.language}`}
              </div>
              <h1 className="font-playful text-3xl sm:text-4xl font-bold leading-tight">
                Hello, Young Learner! 👋 Welcome, {student.name}!
              </h1>
              <p className="text-sky-100 text-sm sm:text-base max-w-xl">
                Focus Track for <strong>{student.classLevel}</strong>: {classBadgeMessage}. Explore lessons, watch moral stories, and win glowing stars!
              </p>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  onClick={() => setSelectedCategory('Stories')}
                  className="px-4 py-2 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-playful font-bold text-xs shadow cursor-pointer"
                >
                  🎬 Watch Moral Stories
                </button>
                {!prePrimary && (
                  <button
                    onClick={() => setShowDrawingStudio((v) => !v)}
                    className="px-4 py-2 rounded-2xl bg-pink-500 hover:bg-pink-400 text-white font-playful font-bold text-xs shadow cursor-pointer"
                  >
                    🎨 {showDrawingStudio ? 'Hide Drawing Pad' : 'Open Drawing Pad'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/student-dashboard/guardian-report')}
                  className="px-4 py-2 rounded-2xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-playful font-bold text-xs shadow cursor-pointer"
                >
                  👨‍👩‍👧 Weekly Report (EN / ಕನ್ನಡ)
                </button>
              </div>
            </div>

            {/* Sheru Bhai Main Mascot Card */}
            <div className="lg:col-span-5 bg-white/15 backdrop-blur-md border-2 border-white/25 rounded-3xl p-4 flex items-center gap-4">
              <motion.button
                type="button"
                onClick={() => setActiveMascotGame('sheru')}
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                className="shrink-0 cursor-pointer hover:scale-105 transition"
                title="Play with Sheru Bhai!"
              >
                <SheruBhaiSvg className="w-24 h-24 drop-shadow-lg" />
              </motion.button>
              <div className="space-y-2">
                <div className="font-playful font-bold text-lg text-amber-200">
                  Sheru Bhai — Your Mascot!
                </div>
                <p className="text-xs text-white/90 leading-relaxed">
                  “Roar-hello {student.name}! Tap me anytime for a fun Animal &amp; GK Safari Quiz!”
                </p>
                <button
                  type="button"
                  onClick={() => setActiveMascotGame('sheru')}
                  className="px-3.5 py-1.5 rounded-xl bg-amber-400 text-slate-950 font-playful font-bold text-xs cursor-pointer hover:bg-amber-300"
                >
                  Play with Sheru Bhai →
                </button>
              </div>
            </div>
          </div>
        </motion.section>

        {/* FLOATING DRAGGABLE ANIMATED CARTOON CUTOUTS (Nursery-5th only) */}
        <FloatingCompanionSystem
          companions={CARTOON_COMPANIONS}
          variant="cutout"
          onActionClick={(id) => setActiveMascotGame(id as MascotId)}
          actionLabel="Play Mini-Game"
        />

        {/* DRAWING STUDIO (Only for Classes 1–5; removed for Nursery/LKG/UKG per Part 2.1) */}
        {!prePrimary && showDrawingStudio && (
          <DrawingPad onStarEarn={() => toggleCompleteEarly(`draw-${Date.now()}`, 5)} />
        )}

        {/* CATEGORY FILTER PILLS */}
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
            {availableCategories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-2xl font-playful font-bold text-sm shrink-0 border-2 transition cursor-pointer ${selectedCategory === cat
                    ? 'bg-indigo-600 text-white border-indigo-700 shadow-md'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-amber-300'
                  }`}
              >
                {cat === 'Stories' ? '🎬 Moral Stories' : cat}
              </button>
            ))}
          </div>
        </section>

        {/* STORIES SECTION -> MORAL STORIES VIDEO LIBRARY */}
        {selectedCategory === 'Stories' ? (
          <MoralStoriesLibrary />
        ) : (
          <>
            {/* LEARNING CARDS GRID */}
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

            {/* Also show Moral Stories Library below when viewing All */}
            {selectedCategory === 'All' && <MoralStoriesLibrary />}
          </>
        )}

        {/* INTERACTIVE MINI-GAME + LESSON CHALLENGE ROW */}
        <section className="grid md:grid-cols-2 gap-6">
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
            {balloonFeedback === 'correct' && (
              <PuzzleFeedback status="correct" message="Pop! Great counting!" />
            )}
            {balloonFeedback === 'wrong' && (
              <PuzzleFeedback
                status="wrong"
                message="Oops! Different number!"
                hint={`Look closely for the number ${gameTarget}!`}
                onRetry={() => setBalloonFeedback(null)}
              />
            )}
          </div>

          <div className="bg-white rounded-3xl border-4 border-emerald-300 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-emerald-600" />
              <h3 className="font-playful text-xl font-bold text-slate-900">Daily Learning Challenge</h3>
            </div>
            <p className="text-sm text-slate-600">
              Finish 1 {student.classLevel} lesson and watch a Moral Story today!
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
        </section>

        <StarLeaderboard levelTitle={student.classLevel} hideBadges />
      </main>

      {/* AUTOMATIC MINI-GAME INVITATION POPUP (MAX 3 TIMES PER ACCOUNT) */}
      <AnimatePresence>
        {showAutoInvite && !activeCard && !activeMascotGame && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className="fixed bottom-5 right-5 z-40 max-w-xs bg-white rounded-3xl border-4 border-amber-400 p-4 shadow-2xl space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <SheruBhaiSvg className="w-12 h-12 shrink-0" />
                <div>
                  <div className="font-playful font-bold text-sm text-slate-900">
                    Play a quick game with Sheru Bhai?
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Invite {autoGameInviteCount} of 3 max
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowAutoInvite(false)}
                className="p-1 rounded-full bg-slate-100 text-slate-500 cursor-pointer"
                aria-label="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setShowAutoInvite(false);
                  setActiveMascotGame('sheru');
                }}
                className="flex-1 py-2 rounded-xl bg-amber-400 text-slate-950 font-playful font-bold text-xs cursor-pointer"
              >
                Let’s Play!
              </button>
              <button
                onClick={() => setShowAutoInvite(false)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
              >
                Maybe Later
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CHARACTER MINI-GAME MODAL */}
      {activeMascotGame && (
        <CharacterMiniGameModal
          mascotId={activeMascotGame}
          onClose={() => setActiveMascotGame(null)}
          onWinStars={(attemptNo) =>
            awardQuestionReward(
              `mascot-minigame-${activeMascotGame}-${new Date().toISOString().slice(0, 10)}`,
              attemptNo,
              `${activeMascotGame} Mini-Game Complete!`
            )
          }
        />
      )}

      {/* DEDICATED LEARNING ACTIVITY MODAL */}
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
              className="bg-white rounded-[2rem] border-4 border-amber-300 max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto"
            >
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

              <div className={`rounded-3xl ${currentSlide.visualBg} p-7 text-center space-y-3 border-2 border-slate-200`}>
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

              <div className="space-y-3">
                <h3 className="font-playful text-xl font-bold text-slate-900">{currentSlide.title}</h3>
                <p className="text-slate-700 text-base leading-relaxed">{currentSlide.text}</p>
                <AudioPlayerBar text={currentSlide.speakText} mood={currentSlide.mood} />
              </div>

              {currentSlide.miniQuiz && (
                <div className="bg-amber-50 rounded-3xl border-2 border-amber-200 p-5 space-y-3">
                  <div className="font-playful font-bold text-base text-slate-900">
                    🎯 Quick Fun Puzzle: {currentSlide.miniQuiz.question}
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {currentSlide.miniQuiz.options.map((opt) => (
                      <button
                        key={opt.label}
                        onClick={() => {
                          const nextTry = slideAttempts + 1;
                          setSlideAttempts(nextTry);
                          if (opt.isCorrect) {
                            playSuccessChime();
                            awardQuestionReward(
                              `early-slide-${activeCard.id}-${currentSlide.id}`,
                              nextTry,
                              `${activeCard.title} Puzzle Solved!`
                            );
                            setQuizFeedback({
                              status: 'correct',
                              msg: currentSlide.miniQuiz!.successMessage,
                            });
                          } else {
                            playErrorTone();
                            setQuizFeedback({
                              status: 'wrong',
                              msg: 'Not quite! Let’s check again!',
                              hint: currentSlide.miniQuiz!.hint || 'Look closely at the pictures!',
                            });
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
                    <PuzzleFeedback
                      status={quizFeedback.status}
                      message={quizFeedback.msg}
                      hint={quizFeedback.hint}
                      onRetry={() => setQuizFeedback(null)}
                    />
                  )}
                </div>
              )}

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
                        playSuccessChime();
                        toggleCompleteEarly(activeCard.id, activeCard.starsReward);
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

      {/* SETTINGS MODAL (Hides Preferred Language for Nursery/LKG/UKG per Part 2.1) */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-playful text-xl font-bold">Student Preferences</h3>
              <button onClick={() => setShowSettings(false)} className="p-1.5 rounded-full bg-slate-100 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2">Class (Nursery – Class 5)</label>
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
                    className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${student.classLevel === cls
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>
            </div>
            {!prePrimary && (
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-2">Preferred Language</label>
                <div className="flex flex-wrap gap-2">
                  {(['English', 'Kannada', 'Hindi', 'Other'] as const).map((lang) => (
                    <button
                      key={lang}
                      onClick={() =>
                        updateStudentPreferences({
                          category: 'early',
                          classLevel: student.classLevel,
                          board: student.board,
                          language: lang,
                        })
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${student.language === lang ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 border-slate-200'
                        }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <button
              onClick={() => navigate('/onboarding')}
              className="w-full py-2.5 rounded-xl bg-indigo-50 text-indigo-700 font-bold text-sm cursor-pointer"
            >
              Open Full Onboarding Wizard
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
