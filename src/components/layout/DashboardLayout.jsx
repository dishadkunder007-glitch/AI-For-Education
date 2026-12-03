import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  BookOpen,
  ClipboardCheck,
  Download,
  GraduationCap,
  Menu,
  ShieldCheck,
  TrendingUp,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import useOnlineStatus from '../../hooks/useOnlineStatus';

export const DEFAULT_NAV_ITEMS = [
  { label: 'Student Quiz', to: '/assessment/student', icon: ClipboardCheck },
  { label: 'Faculty Quiz Builder', to: '/assessment/faculty', icon: BookOpen },
  { label: 'Student Progress', to: '/progress/student', icon: TrendingUp },
  { label: 'Faculty Analytics', to: '/progress/faculty', icon: GraduationCap },
  { label: 'Parent Progress', to: '/progress/parent', icon: Users },
  { label: 'Offline Library', to: '/offline-resources', icon: Download },
  { label: 'Parent Controls', to: '/safety/parent-controls', icon: ShieldCheck },
];

/**
 * Reusable and customizable dashboard shell with responsive sidebar navigation.
 * Pass custom `navItems`, `brandTitle`, `brandSubtitle`, `headerActions`, or `sidebarFooter`
 * to adapt the layout without modifying core structure.
 */
export function DashboardLayout({
  navItems = DEFAULT_NAV_ITEMS,
  brandTitle = 'ANVIKSHYA',
  brandSubtitle = 'LOWDATA LEARN',
  headerActions = null,
  sidebarFooter = null,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isOnline = useOnlineStatus();

  const renderNavLinks = (onNavigate) => (
    <nav aria-label="Primary Navigation" className="flex-1 space-y-1 px-3 py-4">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            {Icon && <Icon className="h-4 w-4 shrink-0" />}
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="border-b border-slate-100 px-5 py-4">
          <div className="text-base font-bold tracking-tight text-indigo-700">{brandTitle}</div>
          {brandSubtitle && (
            <div className="text-xs font-medium tracking-wide text-slate-500">{brandSubtitle}</div>
          )}
        </div>
        {renderNavLinks(undefined)}
        {sidebarFooter && (
          <div className="border-t border-slate-100 p-4 text-xs text-slate-500">{sidebarFooter}</div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 flex w-64 flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <div className="text-base font-bold tracking-tight text-indigo-700">
                  {brandTitle}
                </div>
                {brandSubtitle && (
                  <div className="text-xs font-medium text-slate-500">{brandSubtitle}</div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavLinks(() => setMobileOpen(false))}
            {sidebarFooter && (
              <div className="border-t border-slate-100 p-4 text-xs text-slate-500">
                {sidebarFooter}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-slate-800 lg:hidden">{brandTitle}</span>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                isOnline ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
              }`}
            >
              {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {isOnline ? 'Online' : 'Offline'}
            </span>
            {headerActions}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
