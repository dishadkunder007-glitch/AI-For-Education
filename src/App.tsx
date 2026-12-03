import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { LandingPage } from './pages/LandingPage';
import { StudentAuthPage } from './pages/auth/StudentAuthPage';
import { ParentAuthPage } from './pages/auth/ParentAuthPage';
import { AdminAuthPage } from './pages/auth/AdminAuthPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { EarlyDashboard } from './pages/dashboards/EarlyDashboard';
import { SchoolDashboard } from './pages/dashboards/SchoolDashboard';
import { PucDashboard } from './pages/dashboards/PucDashboard';
import { ParentDashboard } from './pages/dashboards/ParentDashboard';
import { AdminDashboard } from './pages/dashboards/AdminDashboard';

const StudentDashboardRouter: React.FC = () => {
  const { student } = useApp();

  if (student.category === 'early') {
    return <EarlyDashboard />;
  }
  if (student.category === 'puc') {
    return <PucDashboard />;
  }
  return <SchoolDashboard />;
};

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login/student" element={<StudentAuthPage />} />
          <Route path="/login/parent" element={<ParentAuthPage />} />
          <Route path="/login/admin" element={<AdminAuthPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/student-dashboard" element={<StudentDashboardRouter />} />
          <Route path="/parent-dashboard" element={<ParentDashboard />} />
          <Route path="/admin-dashboard" element={<AdminDashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
