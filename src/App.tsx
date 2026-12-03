import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { LandingPage } from './pages/LandingPage';
import { StudentAuthPage } from './pages/auth/StudentAuthPage';
import { ParentAuthPage } from './pages/auth/ParentAuthPage';
import { AdminAuthPage } from './pages/auth/AdminAuthPage';
import { OnboardingPage } from './pages/OnboardingPage';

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
const ParentDashboard = lazy(() =>
  import('./pages/dashboards/ParentDashboard').then((m) => ({ default: m.ParentDashboard }))
);
const AdminDashboard = lazy(() =>
  import('./pages/dashboards/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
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

const RequireParentAuth: React.FC = () => {
  const { role } = useApp();
  if (role !== 'parent') return <Navigate to="/login/parent" replace />;
  return <ParentDashboard />;
};

const RequireAdminAuth: React.FC = () => {
  const { role } = useApp();
  if (role !== 'admin') return <Navigate to="/login/admin" replace />;
  return <AdminDashboard />;
};

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login/student" element={<StudentAuthPage />} />
            <Route path="/login/parent" element={<ParentAuthPage />} />
            <Route path="/login/admin" element={<AdminAuthPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route path="/student-dashboard" element={<StudentDashboardRouter />} />
            <Route path="/student-dashboard/subject-progress" element={<RequireStudentSubjectProgress />} />
            <Route path="/parent-dashboard" element={<RequireParentAuth />} />
            <Route path="/admin-dashboard" element={<RequireAdminAuth />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
