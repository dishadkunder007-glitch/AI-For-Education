import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  SkipBack,
  SkipForward,
  Sparkles,
  Film,
} from 'lucide-react';
import { MORAL_STORIES } from '../../data/earlyData';

const SPEEDS = [0.5, 1, 1.5, 2] as const;

export const MoralStoriesLibrary: React.FC = () => {
  const [langFilter, setLangFilter] = useState<'All' | 'English' | 'Kannada'>('All');
  const [activeIndex, setActiveIndex] = useState(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);
  const [volume, setVolume] = useState(0.9);
  const [muted, setMuted] = useState(false);
  const playerRef = useRef<HTMLDivElement | null>(null);

  const filteredStories = useMemo(() => {
    return MORAL_STORIES.filter((s) => {
      if (langFilter !== 'All' && s.language !== langFilter) return false;
      return true;
    });
  }, [langFilter]);

  const story = filteredStories[activeIndex] || filteredStories[0] || MORAL_STORIES[0];
  const sceneDuration = story.durationSec / story.scenes.length;
  const sceneIdx = Math.min(story.scenes.length - 1, Math.floor(elapsed / sceneDuration));
  const currentScene = story.scenes[sceneIdx];

  useEffect(() => {
    if (!isPlaying) return;
    const id = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 0.25 * speed;
        if (next >= story.durationSec) {
          setIsPlaying(false);
          return story.durationSec;
        }
        return next;
      });
    }, 250);
    return () => clearInterval(id);
  }, [isPlaying, speed, story.durationSec]);

  // Speak scene narration whenever scene changes while playing
  useEffect(() => {
    if (!isPlaying || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (!muted && volume > 0) {
      const utter = new SpeechSynthesisUtterance(currentScene.narration);
      utter.rate = speed;
      utter.volume = volume;
      window.speechSynthesis.speak(utter);
    }
  }, [sceneIdx, isPlaying, speed, muted, volume, currentScene.narration]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const selectStory = (idx: number) => {
    setActiveIndex(idx);
    setElapsed(0);
    setIsPlaying(true);
  };

  const toggleFullscreen = () => {
    if (!playerRef.current) return;
    if (!document.fullscreenElement) {
      playerRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const formatSec = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = Math.floor(s % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center">
            <Film className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-playful text-2xl font-bold text-slate-900">Moral Stories Video Library</h2>
            <p className="text-xs text-slate-500">
              Interactive animated storybooks with English &amp; Kannada narration (hosted MP4 video streams require CDN integration).
            </p>
          </div>
        </div>

        {/* Language Filter (Age filter removed per Part 1 #3) */}
        <div className="flex flex-wrap gap-2">
          {(['All', 'English', 'Kannada'] as const).map((lang) => (
            <button
              key={lang}
              onClick={() => {
                setLangFilter(lang);
                setActiveIndex(0);
                setElapsed(0);
                setIsPlaying(false);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                langFilter === lang ? 'bg-amber-500 text-white' : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              {lang}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Story Video Player */}
      <div ref={playerRef} className="bg-slate-950 rounded-[2rem] overflow-hidden shadow-2xl border-4 border-purple-300">
        {/* Animated Stage */}
        <div className={`relative h-72 sm:h-84 bg-gradient-to-br ${currentScene.bgGradient} flex flex-col items-center justify-center p-6 text-center`}>
          <div className="absolute top-4 left-4 flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-white/90 text-slate-900 text-xs font-bold">
              {story.language} • {story.ageGroup} • {story.difficulty}
            </span>
          </div>

          <motion.div
            key={`${story.id}-${sceneIdx}`}
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: isPlaying ? [1, 1.07, 1] : 1, opacity: 1 }}
            transition={{ duration: 1.5, repeat: isPlaying ? Infinity : 0 }}
            className="text-6xl sm:text-7xl mb-5 select-none"
          >
            {currentScene.emojiScene}
          </motion.div>

          <p className="max-w-2xl bg-slate-900/80 text-white px-5 py-3 rounded-2xl text-sm sm:text-base font-medium shadow-lg">
            {currentScene.caption}
          </p>
        </div>

        {/* Player Control Bar */}
        <div className="bg-slate-900 text-white p-4 space-y-3">
          {/* Seek Progress Bar */}
          <div className="flex items-center gap-3 text-xs font-mono">
            <span>{formatSec(elapsed)}</span>
            <input
              type="range"
              min={0}
              max={story.durationSec}
              step={0.5}
              value={elapsed}
              onChange={(e) => setElapsed(Number(e.target.value))}
              className="flex-1 accent-amber-400 cursor-pointer"
              aria-label="Story progress"
            />
            <span>{formatSec(story.durationSec)}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => selectStory((activeIndex - 1 + filteredStories.length) % filteredStories.length)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 cursor-pointer"
                title="Previous Story"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (elapsed >= story.durationSec) setElapsed(0);
                  setIsPlaying((p) => !p);
                }}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-playful font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                {isPlaying ? 'Pause' : 'Play Story'}
              </button>
              <button
                type="button"
                onClick={() => selectStory((activeIndex + 1) % filteredStories.length)}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 cursor-pointer"
                title="Next Story"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Volume */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="p-1.5 rounded-lg bg-slate-800 cursor-pointer"
                >
                  {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.1}
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    setMuted(false);
                    setVolume(Number(e.target.value));
                  }}
                  className="w-16 accent-sky-400 cursor-pointer"
                  aria-label="Volume"
                />
              </div>

              {/* Speed */}
              <div className="flex items-center gap-1">
                {SPEEDS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeed(sp)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      speed === sp ? 'bg-purple-500 text-white' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 cursor-pointer"
                title="Fullscreen"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Moral Lesson Card */}
      <div className="p-5 rounded-3xl bg-gradient-to-r from-emerald-50 to-amber-50 border-2 border-emerald-300 flex items-start gap-3">
        <Sparkles className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <div className="font-playful font-bold text-base text-emerald-950">
            Moral Lesson of "{story.title}":
          </div>
          <p className="text-sm text-emerald-800 font-semibold mt-0.5">{story.moral}</p>
        </div>
      </div>

      {/* Story Thumbnails Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {filteredStories.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => selectStory(idx)}
            className={`text-left rounded-3xl bg-white border-2 overflow-hidden shadow-sm hover:shadow-md transition cursor-pointer ${
              item.id === story.id ? 'border-purple-600 ring-2 ring-purple-300' : 'border-slate-200'
            }`}
          >
            <div className={`h-24 bg-gradient-to-br ${item.thumbnailBg} flex items-center justify-center text-4xl`}>
              {item.thumbnailEmoji}
            </div>
            <div className="p-4 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold text-purple-700">
                <span>{item.language}</span>
                <span>{item.ageGroup} • {item.difficulty}</span>
              </div>
              <h4 className="font-playful font-bold text-sm text-slate-900 line-clamp-1">{item.title}</h4>
              <p className="text-xs text-slate-600 line-clamp-2">{item.description}</p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
