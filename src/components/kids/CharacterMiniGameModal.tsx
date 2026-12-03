import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Star } from 'lucide-react';
import { MascotArtwork, MascotId, MASCOTS } from './CartoonMascots';
import { PuzzleFeedback } from './PuzzleFeedback';
import { playErrorTone, playSuccessChime } from '../../utils/soundEffects';

interface Props {
  mascotId: MascotId;
  onClose: () => void;
  onWinStars: (stars: number) => void;
}

const MEMORY_CARDS = ['🐱', '🐭', '🧀', '🐱', '🐭', '🧀'];

export const CharacterMiniGameModal: React.FC<Props> = ({ mascotId, onClose, onWinStars }) => {
  const mascot = MASCOTS.find((m) => m.id === mascotId) || MASCOTS[0];
  const [feedback, setFeedback] = useState<{ status: 'correct' | 'wrong'; msg: string; hint?: string } | null>(null);

  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);

  const handleChoice = (isCorrect: boolean, successMsg: string, hint: string) => {
    if (isCorrect) {
      playSuccessChime();
      setFeedback({ status: 'correct', msg: successMsg });
      onWinStars(5);
    } else {
      playErrorTone();
      setFeedback({ status: 'wrong', msg: 'Oops! Try another answer!', hint });
    }
  };

  const handleMemoryFlip = (idx: number) => {
    if (flipped.includes(idx) || matched.includes(idx) || flipped.length >= 2) return;
    const next = [...flipped, idx];
    setFlipped(next);
    if (next.length === 2) {
      const [a, b] = next;
      if (MEMORY_CARDS[a] === MEMORY_CARDS[b]) {
        playSuccessChime();
        const newMatched = [...matched, a, b];
        setMatched(newMatched);
        setFlipped([]);
        if (newMatched.length === MEMORY_CARDS.length) {
          setFeedback({ status: 'correct', msg: 'Woohoo! Tom and jerry matched all pairs! +5 Stars!' });
          onWinStars(5);
        }
      } else {
        playErrorTone();
        setTimeout(() => setFlipped([]), 650);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={`bg-white rounded-[2rem] border-4 ${mascot.borderColor} max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-5`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MascotArtwork id={mascot.id} className="w-16 h-20" />
            <div>
              <span className="text-[11px] font-bold uppercase text-indigo-600">{mascot.name} Mini-Game</span>
              <h3 className="font-playful text-xl font-bold text-slate-900">{mascot.gameTitle}</h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sheru bhai: Animal & GK */}
        {mascotId === 'sheru' && (
          <div className="space-y-3">
            <p className="font-playful font-bold text-base text-slate-800">
              Sheru bhai asks: Which animal is called the "Ship of the Desert"?
            </p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Camel', emoji: '🐪', ok: true },
                { label: 'Penguin', emoji: '🐧', ok: false },
                { label: 'Dolphin', emoji: '🐬', ok: false },
              ].map((o) => (
                <button
                  key={o.label}
                  onClick={() =>
                    handleChoice(
                      o.ok,
                      'Roar-some! A Camel walks easily across hot desert sand!',
                      'Think of an animal that lives in sandy deserts and stores water!'
                    )
                  }
                  className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-200 hover:border-amber-400 text-center cursor-pointer"
                >
                  <div className="text-4xl mb-1">{o.emoji}</div>
                  <div className="font-playful font-bold text-xs">{o.label}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Doraemon: Science Gadget Puzzle */}
        {mascotId === 'doraemon' && (
          <div className="space-y-3">
            <p className="font-playful font-bold text-base text-slate-800">
              Doraemon’s 4D Gadget Quiz: Which object will a magnet attract?
            </p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Iron Key', emoji: '🗝️', ok: true },
                { label: 'Wooden Toy', emoji: '🪵', ok: false },
                { label: 'Rubber Ball', emoji: '🏀', ok: false },
              ].map((o) => (
                <button
                  key={o.label}
                  onClick={() =>
                    handleChoice(
                      o.ok,
                      'Gadget Power! Magnets attract iron and steel!',
                      'Look for something made of metal (iron)!'
                    )
                  }
                  className="p-4 rounded-2xl bg-sky-50 border-2 border-sky-200 hover:border-sky-400 text-center cursor-pointer"
                >
                  <div className="text-4xl mb-1">{o.emoji}</div>
                  <div className="font-playful font-bold text-xs">{o.label}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tom and jerry: Memory Match */}
        {mascotId === 'tom-jerry' && (
          <div className="space-y-3">
            <p className="font-playful font-bold text-base text-slate-800">
              Flip two cards to match Tom, Jerry, and Yummy Cheese!
            </p>
            <div className="grid grid-cols-3 gap-3">
              {MEMORY_CARDS.map((emoji, idx) => {
                const isOpen = flipped.includes(idx) || matched.includes(idx);
                return (
                  <button
                    key={idx}
                    onClick={() => handleMemoryFlip(idx)}
                    className={`h-20 rounded-2xl border-2 text-3xl font-bold transition cursor-pointer ${
                      matched.includes(idx)
                        ? 'bg-emerald-100 border-emerald-400'
                        : isOpen
                        ? 'bg-indigo-100 border-indigo-400'
                        : 'bg-slate-100 border-slate-300 hover:bg-indigo-50'
                    }`}
                  >
                    {isOpen ? emoji : '❓'}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Shinchan: Fun Math & Word Game */}
        {mascotId === 'shinchan' && (
          <div className="space-y-3">
            <p className="font-playful font-bold text-base text-slate-800">
              Shinchan’s Math Riddle: I have 7 chocolates and eat 2. How many are left?
            </p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: '5 Chocolates', emoji: '🍫', ok: true },
                { label: '9 Chocolates', emoji: '🍬', ok: false },
                { label: '3 Chocolates', emoji: '🍪', ok: false },
              ].map((o) => (
                <button
                  key={o.label}
                  onClick={() =>
                    handleChoice(
                      o.ok,
                      'Hehe! 7 minus 2 equals 5 yummy chocolates!',
                      'Start at 7 fingers and fold down 2 fingers!'
                    )
                  }
                  className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-200 hover:border-rose-400 text-center cursor-pointer"
                >
                  <div className="text-4xl mb-1">{o.emoji}</div>
                  <div className="font-playful font-bold text-xs">{o.label}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Rabbit: Carrot Counting & Garden Puzzle */}
        {mascotId === 'rabbit' && (
          <div className="space-y-3">
            <p className="font-playful font-bold text-base text-slate-800">
              Rabbit’s Garden: Rabbit picked 4 carrots in the morning and 3 more at noon. How many carrots in total?
            </p>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: '7 Carrots', emoji: '🥕', ok: true },
                { label: '5 Carrots', emoji: '🥬', ok: false },
                { label: '9 Carrots', emoji: '🌽', ok: false },
              ].map((o) => (
                <button
                  key={o.label}
                  onClick={() =>
                    handleChoice(
                      o.ok,
                      'Hoppy Day! 4 + 3 = 7 crunchy orange carrots!',
                      'Count 3 steps forward from 4: 5, 6, 7!'
                    )
                  }
                  className="p-4 rounded-2xl bg-pink-50 border-2 border-pink-200 hover:border-pink-400 text-center cursor-pointer"
                >
                  <div className="text-4xl mb-1">{o.emoji}</div>
                  <div className="font-playful font-bold text-xs">{o.label}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {feedback && (
          <PuzzleFeedback
            status={feedback.status}
            message={feedback.msg}
            hint={feedback.hint}
            onRetry={() => setFeedback(null)}
          />
        )}

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 font-bold text-amber-700">
            <Star className="w-4 h-4 fill-amber-400 text-amber-500" /> Win +5 Bonus Stars!
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold cursor-pointer"
          >
            Back to Learning
          </button>
        </div>
      </motion.div>
    </div>
  );
};
