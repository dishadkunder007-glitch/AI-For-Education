import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Mail, Lock, User, Phone, Users, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ParentAuthPage: React.FC = () => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  const [email, setEmail] = useState('meera.parent@anviksha.edu.in');
  const [password, setPassword] = useState('Parent@123');
  const [parentName, setParentName] = useState('');
  const [contactNumber, setContactNumber] = useState('');

  const { loginAsParent } = useApp();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginAsParent({
      name: mode === 'register' && parentName ? parentName : 'Meera Sharma',
      email,
      contactNumber: contactNumber || '+91 98450 11223',
    });
    navigate('/parent-dashboard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 flex flex-col justify-center py-10 px-4">
      <div className="max-w-md w-full mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-emerald-700 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>

        <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-700 to-teal-700 px-7 py-6 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
                <Users className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <h1 className="font-display font-extrabold text-xl">Parent Portal</h1>
                <p className="text-xs text-emerald-100">Monitor Progress &amp; Study Goals</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`py-3.5 text-sm font-bold cursor-pointer ${
                mode === 'login' ? 'bg-white text-emerald-700 border-b-2 border-emerald-700' : 'text-slate-500'
              }`}
            >
              Parent Login
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`py-3.5 text-sm font-bold cursor-pointer ${
                mode === 'register' ? 'bg-white text-emerald-700 border-b-2 border-emerald-700' : 'text-slate-500'
              }`}
            >
              Create Parent Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-7 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Parent Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      placeholder="e.g., Meera Sharma"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Contact Number</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="tel"
                      required
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="+91 98450 00000"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="parent@example.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-3 text-slate-400 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'login' && (
              <div className="text-right">
                <button
                  type="button"
                  onClick={() => {
                    setForgotOpen(true);
                    setForgotSent(false);
                  }}
                  className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-md transition cursor-pointer"
            >
              {mode === 'login' ? 'Login to Parent Portal' : 'Create Parent Account'}
            </button>
          </form>
        </div>

        <div className="mt-5 flex justify-center gap-4 text-xs text-slate-500">
          <Link to="/login/student" className="hover:text-emerald-700 font-semibold">Student Login</Link>
          <span>•</span>
          <Link to="/login/admin" className="hover:text-emerald-700 font-semibold">Admin Login</Link>
        </div>
      </div>

      {forgotOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-4">
            <h3 className="font-display font-bold text-lg">Parent Password Recovery</h3>
            {forgotSent ? (
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> Recovery instructions simulated for {email}.
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setForgotSent(true)}
                className="w-full py-2.5 rounded-xl bg-emerald-700 text-white font-bold text-sm cursor-pointer"
              >
                Send Recovery Link to {email}
              </button>
            )}
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="w-full py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
