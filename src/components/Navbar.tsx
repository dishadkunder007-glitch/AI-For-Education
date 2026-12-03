import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  GraduationCap,
  Menu,
  X,
  Phone,
  Mail,
  Sparkles,
  UserCheck,
  ShieldCheck,
  BookOpen,
  Megaphone,
  ArrowRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Navbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [programsDropdown, setProgramsDropdown] = useState(false);
  const [loginDropdown, setLoginDropdown] = useState(false);
  const { role, student, logout } = useApp();
  const navigate = useNavigate();

  const handleDashboardJump = () => {
    if (role === 'student') navigate('/student-dashboard');
    else if (role === 'parent') navigate('/parent-dashboard');
    else if (role === 'admin') navigate('/admin-dashboard');
  };

  return (
    <header className="sticky top-0 z-50 w-full shadow-sm">
      {/* GMU-Inspired Institutional Top Utility Bar */}
      <div className="bg-slate-900 text-slate-200 text-xs border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 overflow-hidden flex-1">
            <span className="inline-flex items-center gap-1.5 bg-amber-500/20 text-amber-300 font-semibold px-2 py-0.5 rounded shrink-0">
              <Megaphone className="w-3 h-3" />
              UPDATES
            </span>
            <div className="overflow-hidden relative flex-1">
              <div className="animate-ticker text-slate-300">
                <span className="mx-6">Admissions &amp; Onboarding Open: Nursery to 2nd PUC (State, CBSE &amp; ICSE)</span>
                <span className="mx-6">• New AI Learning Assistant &amp; PUC KCET/NEET Mock Test Simulator Live!</span>
                <span className="mx-6">• Parent Monitoring &amp; Multilingual Support (English, Kannada, Hindi)</span>
                <span className="mx-6">Admissions &amp; Onboarding Open: Nursery to 2nd PUC (State, CBSE &amp; ICSE)</span>
                <span className="mx-6">• New AI Learning Assistant &amp; PUC KCET/NEET Mock Test Simulator Live!</span>
              </div>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-5 shrink-0">
            <a href="tel:+918001234567" className="flex items-center gap-1 hover:text-white transition">
              <Phone className="w-3 h-3 text-amber-400" /> +91 80012 34567
            </a>
            <a href="mailto:hello@anviksha.edu.in" className="flex items-center gap-1 hover:text-white transition">
              <Mail className="w-3 h-3 text-amber-400" /> hello@anviksha.edu.in
            </a>
            <div className="h-3.5 w-px bg-slate-700" />
            <div className="flex items-center gap-3 font-medium">
              <Link to="/login/student" className="hover:text-amber-300 transition">Student Portal</Link>
              <Link to="/login/parent" className="hover:text-amber-300 transition">Parent Portal</Link>
              <Link to="/login/admin" className="hover:text-amber-300 transition">Admin</Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar (GMU structured academic look) */}
      <nav className="bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          {/* Logo & Brand */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-700 via-blue-700 to-amber-500 flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <span className="font-display font-extrabold text-xl tracking-tight text-slate-900 block leading-none">
                ANVIKSHA
              </span>
              <span className="text-[11px] font-semibold tracking-wider uppercase text-indigo-700">
                Nursery to Class 10 + PUC
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <div className="hidden lg:flex items-center gap-1 text-sm font-semibold text-slate-700">
            <a href="/#home" className="px-3.5 py-2 rounded-lg hover:bg-indigo-50 hover:text-indigo-700 transition">
              Home
            </a>
            <a href="/#about" className="px-3.5 py-2 rounded-lg hover:bg-indigo-50 hover:text-indigo-700 transition">
              About
            </a>

            {/* Learning Programs Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setProgramsDropdown(true)}
              onMouseLeave={() => setProgramsDropdown(false)}
            >
              <button
                onClick={() => setProgramsDropdown((v) => !v)}
                className="px-3.5 py-2 rounded-lg hover:bg-indigo-50 hover:text-indigo-700 transition inline-flex items-center gap-1"
              >
                Learning Programs
                <ChevronDown className="w-4 h-4" />
              </button>
              {programsDropdown && (
                <div className="absolute left-0 top-full pt-1 w-72 z-50">
                  <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-2">
                    <a
                      href="/#programs"
                      onClick={() => setProgramsDropdown(false)}
                      className="flex items-start gap-3 p-3 rounded-xl hover:bg-amber-50 transition"
                    >
                      <span className="text-xl">🎨</span>
                      <div>
                        <div className="font-bold text-slate-900 text-sm">Early Learning (Nursery – 5)</div>
                        <div className="text-xs text-slate-500">Playful stories, phonics &amp; games</div>
                      </div>
                    </a>
                    <a
                      href="/#programs"
                      onClick={() => setProgramsDropdown(false)}
                      className="flex items-start gap-3 p-3 rounded-xl hover:bg-indigo-50 transition"
                    >
                      <span className="text-xl">📘</span>
                      <div>
                        <div className="font-bold text-slate-900 text-sm">School Learning (Class 6 – 10)</div>
                        <div className="text-xs text-slate-500">State, CBSE &amp; ICSE subject mastery</div>
                      </div>
                    </a>
                    <a
                      href="/#programs"
                      onClick={() => setProgramsDropdown(false)}
                      className="flex items-start gap-3 p-3 rounded-xl hover:bg-violet-50 transition"
                    >
                      <span className="text-xl">🎓</span>
                      <div>
                        <div className="font-bold text-slate-900 text-sm">Higher Secondary (1st &amp; 2nd PUC)</div>
                        <div className="text-xs text-slate-500">Science, Commerce, Arts &amp; Entrance</div>
                      </div>
                    </a>
                  </div>
                </div>
              )}
            </div>

            <a href="/#features" className="px-3.5 py-2 rounded-lg hover:bg-indigo-50 hover:text-indigo-700 transition">
              Features
            </a>
            <a href="/#resources" className="px-3.5 py-2 rounded-lg hover:bg-indigo-50 hover:text-indigo-700 transition">
              Resources
            </a>
            <a href="/#contact" className="px-3.5 py-2 rounded-lg hover:bg-indigo-50 hover:text-indigo-700 transition">
              Contact
            </a>
          </div>

          {/* Action Buttons */}
          <div className="hidden lg:flex items-center gap-3">
            {role ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleDashboardJump}
                  className="px-4 py-2 rounded-xl bg-indigo-50 text-indigo-700 font-semibold text-sm hover:bg-indigo-100 transition inline-flex items-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  {role === 'student' ? `${student.classLevel} Dashboard` : `${role.toUpperCase()} Dashboard`}
                </button>
                <button
                  onClick={logout}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-medium hover:bg-slate-100 transition"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <>
                <div
                  className="relative"
                  onMouseEnter={() => setLoginDropdown(true)}
                  onMouseLeave={() => setLoginDropdown(false)}
                >
                  <button
                    onClick={() => setLoginDropdown((v) => !v)}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 font-semibold text-sm hover:bg-slate-50 transition inline-flex items-center gap-1.5"
                  >
                    Login
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  {loginDropdown && (
                    <div className="absolute right-0 top-full pt-1 w-60 z-50">
                      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-2">
                        <Link
                          to="/login/student"
                          onClick={() => setLoginDropdown(false)}
                          className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-indigo-50 text-slate-800 transition"
                        >
                          <BookOpen className="w-4 h-4 text-indigo-600" />
                          <div>
                            <div className="font-semibold text-sm">Student Login</div>
                            <div className="text-[11px] text-slate-500">Nursery to 2nd PUC</div>
                          </div>
                        </Link>
                        <Link
                          to="/login/parent"
                          onClick={() => setLoginDropdown(false)}
                          className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-emerald-50 text-slate-800 transition"
                        >
                          <UserCheck className="w-4 h-4 text-emerald-600" />
                          <div>
                            <div className="font-semibold text-sm">Parent Login</div>
                            <div className="text-[11px] text-slate-500">Track child’s progress</div>
                          </div>
                        </Link>
                        <Link
                          to="/login/admin"
                          onClick={() => setLoginDropdown(false)}
                          className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-slate-100 text-slate-800 transition"
                        >
                          <ShieldCheck className="w-4 h-4 text-slate-700" />
                          <div>
                            <div className="font-semibold text-sm">Admin Login</div>
                            <div className="text-[11px] text-slate-500">Authorized staff portal</div>
                          </div>
                        </Link>
                      </div>
                    </div>
                  )}
                </div>

                <Link
                  to="/onboarding"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-700 to-blue-600 text-white font-semibold text-sm shadow-md shadow-indigo-500/20 hover:shadow-lg hover:from-indigo-800 hover:to-blue-700 transition inline-flex items-center gap-1.5"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2">
            <a href="/#home" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg font-semibold text-slate-700 hover:bg-slate-50">
              Home
            </a>
            <a href="/#about" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg font-semibold text-slate-700 hover:bg-slate-50">
              About
            </a>
            <a href="/#programs" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg font-semibold text-slate-700 hover:bg-slate-50">
              Learning Programs
            </a>
            <a href="/#features" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg font-semibold text-slate-700 hover:bg-slate-50">
              Features
            </a>
            <a href="/#resources" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg font-semibold text-slate-700 hover:bg-slate-50">
              Resources
            </a>
            <a href="/#contact" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg font-semibold text-slate-700 hover:bg-slate-50">
              Contact
            </a>
            <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
              <Link to="/login/student" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl border border-slate-200 text-center text-sm font-semibold">
                Student Login
              </Link>
              <Link to="/login/parent" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl border border-slate-200 text-center text-sm font-semibold">
                Parent Login
              </Link>
              <Link to="/login/admin" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl border border-slate-200 text-center text-sm font-semibold">
                Admin Login
              </Link>
              <Link to="/onboarding" onClick={() => setMobileOpen(false)} className="px-3 py-2.5 rounded-xl bg-indigo-700 text-white text-center text-sm font-semibold">
                Get Started
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
};
