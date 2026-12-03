import React from 'react';
import { Inbox } from 'lucide-react';

/**
 * Standard empty state placeholder for lists, tables, and dashboards.
 */
export function EmptyState({
  title = 'No data yet',
  description = 'Items will appear here once available.',
  action = null,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center">
      <div className="mb-3 rounded-full bg-white p-3 text-slate-400 shadow-xs">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default EmptyState;
