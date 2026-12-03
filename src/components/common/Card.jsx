import React from 'react';

/**
 * Reusable surface card with optional header and footer slots.
 */
export function Card({ title, subtitle, actions, footer, children, className = '' }) {
  return (
    <section
      className={`rounded-xl border border-slate-200 bg-white shadow-xs transition-shadow duration-150 hover:shadow-sm ${className}`}
    >
      {(title || subtitle || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            {title && <h2 className="text-base font-semibold text-slate-900">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className="p-5">{children}</div>
      {footer && (
        <footer className="border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-sm text-slate-600 rounded-b-xl">
          {footer}
        </footer>
      )}
    </section>
  );
}

export default Card;
