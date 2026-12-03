import React from 'react';
import { ShieldCheck } from 'lucide-react';

/**
 * Age-appropriate content safety notice banner.
 */
export function ContentNotice({
  learningLevel = 'Primary',
  message = 'Learning materials and AI-generated explanations are filtered for age-appropriate safety.',
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm text-indigo-900">
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
      <div>
        <span className="font-semibold">Active Safety Level ({learningLevel}): </span>
        <span>{message}</span>
      </div>
    </div>
  );
}

export default ContentNotice;
