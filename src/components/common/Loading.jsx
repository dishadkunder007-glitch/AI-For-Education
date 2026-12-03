import React from 'react';
import { Loader2 } from 'lucide-react';

/**
 * Standard loading indicator for pages and async panels.
 */
export function Loading({ label = 'Loading...', fullScreen = false }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 text-slate-500 ${
        fullScreen ? 'min-h-screen' : 'py-12'
      }`}
    >
      <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export default Loading;
