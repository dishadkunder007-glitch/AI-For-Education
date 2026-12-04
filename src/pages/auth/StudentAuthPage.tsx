import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  GraduationCap,
  Mail,
  Lock,
  User,
  Calendar,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ApiRequestError, BackendUnavailableError } from '../../services/apiClient';
import {
  BoardType,
  ClassLevel,
  EducationCategory,
  PreferredLanguage,
  PucScienceCombo,
  PucStream,
} from '../../types';
import { isPrePrimary } from '../../data/earlyData';

const CLASSES_BY_CAT: Record<EducationCategory, ClassLevel[]> = {
  early: ['Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5'],
  school: ['Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'],
  puc: ['1st PUC', '2nd PUC'],
};

const CATEGORY_LABEL_MAP: Record<EducationCategory, string> = {
  early: 'Nursery to Class 5',
  school: 'Class 6 to Class 10',
  puc: 'PUC',
};

function resolveInitialCategory(paramCat: string | null): EducationCategory {
  if (paramCat === 'early' || paramCat === 'school' || paramCat === 'puc') return paramCat;
  try {
    const savedCat = sessionStorage.getItem('anviksha_selected_category');
    if (savedCat === 'early' || savedCat === 'school' || savedCat === 'puc') return savedCat;
  } catch {
    // ignore storage errors
  }
  return 'school';
}

export const StudentAuthPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramCategory = searchParams.get('category');
  const paramClass = searchParams.get('class') as ClassLevel | null;
  const paramStream = searchParams.get('stream') as PucStream | null;

  const initialCat = resolveInitialCategory(paramCategory);
  const initialClass =
    paramClass && CLASSES_BY_CAT[initialCat].includes(paramClass)
      ? paramClass
      : CLASSES_BY_CAT[initialCat][0];

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('aarav.student@anviksha.edu.in');
  const [loginPassword, setLoginPassword] = useState('Anviksha@123');

  // Register fields (initialized from selected category & URL query params)
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [ageOrDob, setAgeOrDob] = useState('');
  const [category, setCategory] = useState<EducationCategory>(initialCat);
  const [classLevel, setClassLevel] = useState<ClassLevel>(initialClass);
  const [board, setBoard] = useState<BoardType>(
    initialCat === 'puc' ? 'Karnataka State Board' : 'CBSE'
  );
  const [stream, setStream] = useState<PucStream>(paramStream || 'Science');
  const [scienceCombo, setScienceCombo] = useState<PucScienceCombo>('PCMB');
  const [language, setLanguage] = useState<PreferredLanguage>('English');
  // Under-18 Guardian-assisted registration & consent (replaces standalone Parent Portal)
  const [guardianAssisted, setGuardianAssisted] = useState(true);
  const [guardianName, setGuardianName] = useState('');
  const [guardianRelation, setGuardianRelation] = useState('Mother');
  const [guardianContact, setGuardianContact] = useState('');
  const [guardianConsentAccepted, setGuardianConsentAccepted] = useState(false);

  const inferredUnder18 = React.useMemo(() => {
    const trimmed = ageOrDob.trim();
    const ageNum = Number(trimmed);
    if (!Number.isNaN(ageNum) && ageNum > 0 && ageNum < 18) return true;
    const yearMatch = trimmed.match(/\b(19\d\d|20\d\d)\b/);
    if (yearMatch) {
      const birthYear = Number(yearMatch[1]);
      if (new Date().getFullYear() - birthYear < 18) return true;
    }
    return category === 'early' || category === 'school' || guardianAssisted;
  }, [ageOrDob, category, guardianAssisted]);

  useEffect(() => {
    if (paramCategory === 'early' || paramCategory === 'school' || paramCategory === 'puc') {
      setCategory(paramCategory);
      try {
        sessionStorage.setItem('anviksha_selected_category', paramCategory);
      } catch {
        // ignore storage errors
      }
      const nextCls =
        paramClass && CLASSES_BY_CAT[paramCategory].includes(paramClass)
          ? paramClass
          : CLASSES_BY_CAT[paramCategory][0];
      setClassLevel(nextCls);
      if (paramCategory === 'puc') setBoard('Karnataka State Board');
    }
    if (paramStream) setStream(paramStream);
  }, [paramCategory, paramClass, paramStream]);

  const {
    loginAsStudent,
    registerStudent,
    authenticateWithBackend,
    registerWithBackend,
    authenticateWithGoogle,
    updateStudentPreferences,
  } = useApp();
  const navigate = useNavigate();
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [backendOfflineOffer, setBackendOfflineOffer] = useState(false);
  const [pendingGoogleAuth, setPendingGoogleAuth] = useState<{
    credential: string;
    email: string;
    name: string;
  } | null>(null);

  const handleCategoryChange = (cat: EducationCategory) => {
    setCategory(cat);
    const defaultCls = CLASSES_BY_CAT[cat][0];
    setClassLevel(defaultCls);
    if (cat === 'puc') setBoard('Karnataka State Board');
    try {
      sessionStorage.setItem('anviksha_selected_category', cat);
    } catch {
      // ignore storage errors
    }
    setSearchParams({ category: cat }, { replace: true });
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setBackendOfflineOffer(false);
    setAuthSubmitting(true);
    const targetCategory = category;
    const targetClass = classLevel;
    const targetStream = targetCategory === 'puc' ? stream : undefined;
    const targetLang = isPrePrimary(targetClass) ? 'English' : language;

    try {
      await authenticateWithBackend({
        email: loginEmail,
        password: loginPassword,
        category: targetCategory,
        classLevel: targetClass,
        board,
        stream: targetStream,
        scienceCombo: targetStream === 'Science' ? scienceCombo : undefined,
        language: targetLang,
      });
      navigate('/student-dashboard');
    } catch (err) {
      if (err instanceof BackendUnavailableError) {
        setAuthError(err.message);
        setBackendOfflineOffer(true);
      } else if (err instanceof ApiRequestError) {
        setAuthError(err.message);
      } else {
        setAuthError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleOfflineFallback = () => {
    const targetStream = category === 'puc' ? stream : undefined;
    const targetLang = isPrePrimary(classLevel) ? 'English' : language;
    if (mode === 'register') {
      registerStudent({
        name: fullName || 'New Learner',
        email: regEmail,
        ageOrDob,
        isUnder18: inferredUnder18,
        guardianAssisted,
        guardianName: inferredUnder18 ? guardianName : undefined,
        guardianRelation: inferredUnder18 ? guardianRelation : undefined,
        guardianContact: inferredUnder18 ? guardianContact : undefined,
        guardianConsentAccepted: inferredUnder18 ? guardianConsentAccepted : false,
        category,
        classLevel,
        board,
        stream: targetStream,
        scienceCombo: targetStream === 'Science' ? scienceCombo : undefined,
        language: targetLang,
        onboarded: true,
      });
    } else {
      loginAsStudent({
        email: loginEmail,
        category,
        classLevel,
        board,
        stream: targetStream,
        scienceCombo: targetStream === 'Science' ? scienceCombo : undefined,
        language: targetLang,
        onboarded: true,
      });
      updateStudentPreferences({
        category,
        classLevel,
        board,
        stream: targetStream,
        scienceCombo: targetStream === 'Science' ? scienceCombo : undefined,
        language: targetLang,
        onboarded: true,
      });
    }
    navigate('/student-dashboard');
  };

  const handleGoogleCredential = async (
    credential: string,
    includeRegistrationFields: boolean
  ) => {
    setAuthError(null);
    setBackendOfflineOffer(false);
    setAuthSubmitting(true);
    const targetStream = category === 'puc' ? stream : undefined;
    const targetLang = isPrePrimary(classLevel) ? 'English' : language;

    try {
      const res = await authenticateWithGoogle({
        credential,
        ...(includeRegistrationFields
          ? {
            ageOrDob: ageOrDob || undefined,
            isUnder18: inferredUnder18,
            guardianAssisted,
            guardianName: inferredUnder18 ? guardianName || undefined : undefined,
            guardianRelation: inferredUnder18 ? guardianRelation : undefined,
            guardianContact: inferredUnder18 ? guardianContact || undefined : undefined,
            guardianConsentAccepted: inferredUnder18 ? guardianConsentAccepted : true,
            category,
            classLevel,
            board,
            stream: targetStream,
            scienceCombo: targetStream === 'Science' ? scienceCombo : undefined,
            language: targetLang,
          }
          : {}),
      });

      if (res.requiresOnboarding) {
        setPendingGoogleAuth({
          credential,
          email: res.googleProfile.email,
          name: res.googleProfile.name,
        });
        if (!fullName) setFullName(res.googleProfile.name);
        setRegEmail(res.googleProfile.email);
        return;
      }

      navigate('/student-dashboard');
    } catch (err) {
      if (err instanceof BackendUnavailableError) {
        setAuthError(err.message);
        setBackendOfflineOffer(true);
      } else if (err instanceof ApiRequestError) {
        setAuthError(err.message);
      } else {
        setAuthError('Unable to verify Google Sign-In right now. Please try again.');
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleCompleteGoogleOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingGoogleAuth) return;
    if (inferredUnder18 && !guardianConsentAccepted) return;
    await handleGoogleCredential(pendingGoogleAuth.credential, true);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inferredUnder18 && !guardianConsentAccepted) return;
    setAuthError(null);
    setBackendOfflineOffer(false);
    setAuthSubmitting(true);
    const targetStream = category === 'puc' ? stream : undefined;
    const targetLang = isPrePrimary(classLevel) ? 'English' : language;

    try {
      await registerWithBackend({
        name: fullName || 'New Learner',
        email: regEmail,
        password: regPassword,
        ageOrDob,
        isUnder18: inferredUnder18,
        guardianAssisted,
        guardianName: inferredUnder18 ? guardianName : undefined,
        guardianRelation: inferredUnder18 ? guardianRelation : undefined,
        guardianContact: inferredUnder18 ? guardianContact : undefined,
        guardianConsentAccepted: inferredUnder18 ? guardianConsentAccepted : false,
        category,
        classLevel,
        board,
        stream: targetStream,
        scienceCombo: targetStream === 'Science' ? scienceCombo : undefined,
        language: targetLang,
        onboarded: true,
      });
      navigate('/student-dashboard');
    } catch (err) {
      if (err instanceof BackendUnavailableError) {
        setAuthError(err.message);
        setBackendOfflineOffer(true);
      } else if (err instanceof ApiRequestError) {
        setAuthError(err.message);
      } else {
        setAuthError('Unable to create account right now. Please try again.');
      }
    } finally {
      setAuthSubmitting(false);
    }
  };

  const hideLanguageForPrePrimary = isPrePrimary(classLevel);
  const categoryDisplayName = CATEGORY_LABEL_MAP[category];

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-amber-50 flex flex-col justify-center py-10 px-4 sm:px-6">
      <div className="max-w-xl w-full mx-auto">
        <Link
          to="/onboarding"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-700 mb-6 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Select Category
        </Link>

        <div className="bg-white rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden">
          <div className="bg-gradient-to-r from-indigo-700 via-blue-700 to-indigo-800 px-8 py-6 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center">
                <GraduationCap className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <h1 className="font-display font-extrabold text-xl">{categoryDisplayName} Portal</h1>
                <p className="text-xs text-indigo-100">
                  Sign in or register to continue to {categoryDisplayName} ({classLevel})
                </p>
              </div>
            </div>
            <span className="text-[11px] font-semibold bg-white/15 px-3 py-1 rounded-full">
              Auth Required
            </span>
          </div>

          <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50/70">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`py-3.5 text-sm font-bold transition cursor-pointer ${mode === 'login'
                ? 'bg-white text-indigo-700 border-b-2 border-indigo-700'
                : 'text-slate-500 hover:text-slate-800'
                }`}
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`py-3.5 text-sm font-bold transition cursor-pointer ${mode === 'register'
                ? 'bg-white text-indigo-700 border-b-2 border-indigo-700'
                : 'text-slate-500 hover:text-slate-800'
                }`}
            >
              Create Account
            </button>
          </div>

          <div className="p-7 sm:p-8">
            {authError && (
              <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-2">
                <div className="font-semibold">{authError}</div>
                {backendOfflineOffer && (
                  <button
                    type="button"
                    onClick={handleOfflineFallback}
                    className="px-3 py-1.5 rounded-xl bg-white border border-rose-300 text-rose-900 font-bold hover:bg-rose-100 cursor-pointer"
                  >
                    Continue in Offline Local Mode
                  </button>
                )}
              </div>
            )}

            {pendingGoogleAuth ? (
              <form onSubmit={handleCompleteGoogleOnboarding} className="space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
                  <div className="text-xs text-emerald-950">
                    <div className="font-bold">Google Account Verified</div>
                    <div>
                      {pendingGoogleAuth.name} ({pendingGoogleAuth.email})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingGoogleAuth(null)}
                    className="text-xs font-bold text-indigo-700 hover:underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Age or Date of Birth</label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={ageOrDob}
                      onChange={(e) => setAgeOrDob(e.target.value)}
                      placeholder="e.g., 14 yrs or 2012-05-10"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Education Category</label>
                    <select
                      value={category}
                      onChange={(e) => handleCategoryChange(e.target.value as EducationCategory)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="early">Nursery to Class 5</option>
                      <option value="school">Classes 6 to 10</option>
                      <option value="puc">PUC (1st &amp; 2nd PUC)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Class / Standard</label>
                    <select
                      value={classLevel}
                      onChange={(e) => setClassLevel(e.target.value as ClassLevel)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      {CLASSES_BY_CAT[category].map((cls) => (
                        <option key={cls} value={cls}>{cls}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {category === 'puc' && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">PUC Stream</label>
                      <select
                        value={stream}
                        onChange={(e) => setStream(e.target.value as PucStream)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option value="Science">Science</option>
                        <option value="Commerce">Commerce</option>
                        <option value="Arts / Humanities">Arts / Humanities</option>
                      </select>
                    </div>
                    {stream === 'Science' && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Science Combination</label>
                        <select
                          value={scienceCombo}
                          onChange={(e) => setScienceCombo(e.target.value as PucScienceCombo)}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                        >
                          <option value="PCMB">PCMB (Biology + Math)</option>
                          <option value="PCMC">PCMC (Comp Sci + Math)</option>
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {!hideLanguageForPrePrimary && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Board</label>
                      <select
                        value={board}
                        onChange={(e) => setBoard(e.target.value as BoardType)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option value="Karnataka State Board">Karnataka State Board</option>
                        <option value="CBSE">CBSE</option>
                        <option value="ICSE">ICSE</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Preferred Language</label>
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value as PreferredLanguage)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option value="English">English</option>
                        <option value="Kannada">Kannada</option>
                        <option value="Telugu">Telugu</option>
                        <option value="Tamil">Tamil</option>
                        <option value="Hindi">Hindi</option>
                        <option value="Malayalam">Malayalam</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-indigo-950">
                      Parent / Guardian-Assisted Setup (Under-18 Consent)
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={guardianAssisted}
                        onChange={(e) => setGuardianAssisted(e.target.checked)}
                        className="rounded border-indigo-300 text-indigo-600"
                      />
                      Guardian assisting registration
                    </label>
                  </div>

                  {inferredUnder18 && (
                    <div className="space-y-3">
                      <div className="grid sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          required={inferredUnder18}
                          value={guardianName}
                          onChange={(e) => setGuardianName(e.target.value)}
                          placeholder="Parent / Guardian Name"
                          className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                        />
                        <select
                          value={guardianRelation}
                          onChange={(e) => setGuardianRelation(e.target.value)}
                          className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                        >
                          <option value="Mother">Mother</option>
                          <option value="Father">Father</option>
                          <option value="Legal Guardian">Legal Guardian</option>
                        </select>
                        <input
                          type="text"
                          required={inferredUnder18}
                          value={guardianContact}
                          onChange={(e) => setGuardianContact(e.target.value)}
                          placeholder="Guardian Email / Phone"
                          className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                        />
                      </div>

                      <label className="flex items-start gap-2 text-[11px] text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          required={inferredUnder18}
                          checked={guardianConsentAccepted}
                          onChange={(e) => setGuardianConsentAccepted(e.target.checked)}
                          className="mt-0.5 rounded border-indigo-300 text-indigo-600"
                        />
                        <span>
                          I confirm I am the parent/legal guardian of this under-18 student and consent to creating their personalized ANVIKSHA learning account.
                        </span>
                      </label>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-700 to-blue-600 disabled:opacity-60 text-white font-bold text-sm shadow-md inline-flex items-center justify-center gap-2 hover:from-indigo-800 hover:to-blue-700 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />{' '}
                  {authSubmitting ? 'Finishing Google Setup...' : 'Finish Google Sign-Up & Personalize Learning'}
                </button>
              </form>
            ) : mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                {/* Preserve / allow choosing class & stream right on login when entering 6-10 / PUC */}
                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200 text-xs">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Stage</label>
                    <select
                      value={category}
                      onChange={(e) => handleCategoryChange(e.target.value as EducationCategory)}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white font-semibold"
                    >
                      <option value="early">Nursery – Class 5</option>
                      <option value="school">Classes 6 – 10</option>
                      <option value="puc">PUC (1st &amp; 2nd)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Class</label>
                    <select
                      value={classLevel}
                      onChange={(e) => setClassLevel(e.target.value as ClassLevel)}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white font-semibold"
                    >
                      {CLASSES_BY_CAT[category].map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  {!hideLanguageForPrePrimary && (
                    <div className="col-span-2">
                      <label className="block font-bold text-slate-600 mb-1">Academic Board</label>
                      <select
                        value={board}
                        onChange={(e) => setBoard(e.target.value as BoardType)}
                        className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white font-semibold"
                      >
                        <option value="Karnataka State Board">Karnataka State Board</option>
                        <option value="CBSE">CBSE</option>
                        <option value="ICSE">ICSE</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  )}
                  {category === 'puc' && (
                    <div className="col-span-2 grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">PUC Stream</label>
                        <select
                          value={stream}
                          onChange={(e) => setStream(e.target.value as PucStream)}
                          className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white font-semibold"
                        >
                          <option value="Science">Science</option>
                          <option value="Commerce">Commerce</option>
                          <option value="Arts / Humanities">Arts / Humanities</option>
                        </select>
                      </div>
                      {stream === 'Science' && (
                        <div>
                          <label className="block font-bold text-slate-600 mb-1">Combination</label>
                          <select
                            value={scienceCombo}
                            onChange={(e) => setScienceCombo(e.target.value as PucScienceCombo)}
                            className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white font-semibold"
                          >
                            <option value="PCMB">PCMB (Biology)</option>
                            <option value="PCMC">PCMC (Comp Sci)</option>
                          </select>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Email Address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="student@example.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-3 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Toggle Password Visibility"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotOpen(true);
                      setForgotSent(false);
                    }}
                    className="font-semibold text-indigo-700 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 rounded-xl bg-indigo-700 hover:bg-indigo-800 disabled:opacity-60 text-white font-bold text-sm shadow-md shadow-indigo-700/20 transition cursor-pointer"
                >
                  {authSubmitting ? 'Signing in...' : `Login to ${classLevel} Dashboard`}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g., Diya Rao"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Age or Date of Birth</label>
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        required
                        value={ageOrDob}
                        onChange={(e) => setAgeOrDob(e.target.value)}
                        placeholder="e.g., 14 yrs or 2012-05-10"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="student@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Create password"
                        className="w-full px-3.5 pr-10 py-2.5 rounded-xl border border-slate-300 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-2.5 text-slate-400 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Education Category</label>
                    <select
                      value={category}
                      onChange={(e) => handleCategoryChange(e.target.value as EducationCategory)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="early">Nursery to Class 5</option>
                      <option value="school">Classes 6 to 10</option>
                      <option value="puc">PUC (1st &amp; 2nd PUC)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Class / Standard</label>
                    <select
                      value={classLevel}
                      onChange={(e) => setClassLevel(e.target.value as ClassLevel)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      {CLASSES_BY_CAT[category].map((cls) => (
                        <option key={cls} value={cls}>{cls}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {category === 'puc' && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">PUC Stream</label>
                      <select
                        value={stream}
                        onChange={(e) => setStream(e.target.value as PucStream)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option value="Science">Science</option>
                        <option value="Commerce">Commerce</option>
                        <option value="Arts / Humanities">Arts / Humanities</option>
                      </select>
                    </div>
                    {stream === 'Science' && (
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">Science Combination</label>
                        <select
                          value={scienceCombo}
                          onChange={(e) => setScienceCombo(e.target.value as PucScienceCombo)}
                          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                        >
                          <option value="PCMB">PCMB (Biology + Math)</option>
                          <option value="PCMC">PCMC (Comp Sci + Math)</option>
                        </select>
                      </div>
                    )}
                  </div>
                )}

                {!hideLanguageForPrePrimary && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Board</label>
                      <select
                        value={board}
                        onChange={(e) => setBoard(e.target.value as BoardType)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option value="Karnataka State Board">Karnataka State Board</option>
                        <option value="CBSE">CBSE</option>
                        <option value="ICSE">ICSE</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Preferred Language</label>
                      <select
                        value={language}
                        onChange={(e) => setLanguage(e.target.value as PreferredLanguage)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                      >
                        <option value="English">English</option>
                        <option value="Kannada">Kannada</option>
                        <option value="Telugu">Telugu</option>
                        <option value="Tamil">Tamil</option>
                        <option value="Hindi">Hindi</option>
                        <option value="Malayalam">Malayalam</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                )}

                {/* Parent / Guardian-Assisted Registration & Under-18 Consent */}
                <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-indigo-950">
                      Parent / Guardian-Assisted Setup (Under-18 Consent)
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={guardianAssisted}
                        onChange={(e) => setGuardianAssisted(e.target.checked)}
                        className="rounded border-indigo-300 text-indigo-600"
                      />
                      Guardian assisting registration
                    </label>
                  </div>

                  {inferredUnder18 && (
                    <div className="space-y-3">
                      <div className="grid sm:grid-cols-3 gap-2.5">
                        <input
                          type="text"
                          required={inferredUnder18}
                          value={guardianName}
                          onChange={(e) => setGuardianName(e.target.value)}
                          placeholder="Parent / Guardian Name"
                          className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                        />
                        <select
                          value={guardianRelation}
                          onChange={(e) => setGuardianRelation(e.target.value)}
                          className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                        >
                          <option value="Mother">Mother</option>
                          <option value="Father">Father</option>
                          <option value="Legal Guardian">Legal Guardian</option>
                        </select>
                        <input
                          type="text"
                          required={inferredUnder18}
                          value={guardianContact}
                          onChange={(e) => setGuardianContact(e.target.value)}
                          placeholder="Guardian Email / Phone"
                          className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                        />
                      </div>

                      <label className="flex items-start gap-2 text-[11px] text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          required={inferredUnder18}
                          checked={guardianConsentAccepted}
                          onChange={(e) => setGuardianConsentAccepted(e.target.checked)}
                          className="mt-0.5 rounded border-indigo-300 text-indigo-600"
                        />
                        <span>
                          I confirm I am the parent/legal guardian of this under-18 student and consent to creating their personalized ANVIKSHA learning account.
                        </span>
                      </label>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-700 to-blue-600 disabled:opacity-60 text-white font-bold text-sm shadow-md inline-flex items-center justify-center gap-2 hover:from-indigo-800 hover:to-blue-700 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />{' '}
                  {authSubmitting ? 'Creating Account...' : 'Create Account & Personalize Learning'}
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="mt-5 flex justify-center gap-4 text-xs text-slate-500">
          <span>Under-18 learners register with guardian consent directly inside Student Portal.</span>
        </div>
      </div>

      {forgotOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-display font-bold text-lg text-slate-900">Reset Student Password</h3>
            {forgotSent ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-start gap-2">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <span>A password reset link has been simulated for <strong>{forgotEmail}</strong>.</span>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setForgotSent(true);
                }}
                className="space-y-3"
              >
                <p className="text-xs text-slate-600">
                  Enter your registered email address to receive password recovery instructions.
                </p>
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-indigo-700 text-white font-bold text-sm cursor-pointer">
                  Send Reset Link
                </button>
              </form>
            )}
            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="w-full py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
