import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { LandingPage } from './pages/LandingPage';
import { StudentAuthPage } from './pages/auth/StudentAuthPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { JackpotOverlay } from './components/GamificationHub';

const EarlyDashboard = lazy(() =>
  import('./pages/dashboards/EarlyDashboard').then((m) => ({ default: m.EarlyDashboard }))
);
const SchoolDashboard = lazy(() =>
  import('./pages/dashboards/SchoolDashboard').then((m) => ({ default: m.SchoolDashboard }))
);
const PucDashboard = lazy(() =>
  import('./pages/dashboards/PucDashboard').then((m) => ({ default: m.PucDashboard }))
);
const SubjectProgressPage = lazy(() =>
  import('./pages/dashboards/SubjectProgressPage').then((m) => ({ default: m.SubjectProgressPage }))
);
const GuardianWeeklyReportPage = lazy(() =>
  import('./pages/dashboards/GuardianWeeklyReportPage').then((m) => ({
    default: m.GuardianWeeklyReportPage,
  }))
);
const AiTutorStudio = lazy(() =>
  import('./pages/AiTutorStudio').then((m) => ({ default: m.AiTutorStudio }))
);

const PageLoader: React.FC = () => (
  <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 text-slate-700">
    <div className="w-10 h-10 rounded-full border-4 border-indigo-200 border-t-indigo-700 animate-spin" />
    <span className="font-display font-bold text-sm">Loading ANVIKSHA Learning Universe...</span>
  </div>
);

const StudentDashboardRouter: React.FC = () => {
  const { role, student } = useApp();

  if (role !== 'student') {
    const params = new URLSearchParams({
      category: student.category || 'school',
      class: student.classLevel || 'Class 8',
    });
    if (student.stream) params.set('stream', student.stream);
    return <Navigate to={`/login/student?${params.toString()}`} replace />;
  }

  if (student.category === 'early') {
    return <EarlyDashboard />;
  }
  if (student.category === 'puc') {
    return <PucDashboard />;
  }
  return <SchoolDashboard />;
};

const RequireStudentSubjectProgress: React.FC = () => {
  const { role } = useApp();
  if (role !== 'student') {
    return <Navigate to="/login/student" replace />;
  }
  return <SubjectProgressPage />;
};

const RequireStudentGuardianReport: React.FC = () => {
  const { role } = useApp();
  if (role !== 'student') {
    return <Navigate to="/login/student" replace />;
  }
  return <GuardianWeeklyReportPage />;
};

const RequireStudentAiTutor: React.FC = () => {
  const { role } = useApp();
  if (role !== 'student') {
    return <Navigate to="/login/student" replace />;
  }
  return <AiTutorStudio />;
};

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login/student" element={<StudentAuthPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="/student-dashboard" element={<StudentDashboardRouter />} />
            <Route path="/student-dashboard/subject-progress" element={<RequireStudentSubjectProgress />} />
            <Route path="/student-dashboard/guardian-report" element={<RequireStudentGuardianReport />} />
            <Route path="/student-dashboard/ai-tutor" element={<RequireStudentAiTutor />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <JackpotOverlay />
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
