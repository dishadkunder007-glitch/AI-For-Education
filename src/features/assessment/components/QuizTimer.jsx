import React, { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { formatDuration } from '../utils/quizHelpers';

/**
 * UX countdown timer for standard and rapid-fire quiz modes.
 * NOTE: Browser timers are for user experience only; server-side submission
 * validation enforces authoritative time limits.
 */
export function QuizTimer({ initialSeconds = 300, onExpire, resetKey = 'default' }) {
  const [remaining, setRemaining] = useState(initialSeconds);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    setRemaining(initialSeconds);
  }, [initialSeconds, resetKey]);

  useEffect(() => {
    if (remaining <= 0) {
      if (onExpireRef.current) onExpireRef.current();
      return undefined;
    }

    const id = window.setInterval(() => {
      setRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => window.clearInterval(id);
  }, [remaining]);

  const isLow = remaining <= 10;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium ${
        isLow
          ? 'border-rose-300 bg-rose-50 text-rose-700'
          : 'border-slate-200 bg-white text-slate-700'
      }`}
    >
      <Clock className="h-4 w-4" />
      <span>{formatDuration(remaining)}</span>
    </div>
  );
}

export default QuizTimer;
