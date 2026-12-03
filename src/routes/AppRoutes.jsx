import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from '../components/layout/DashboardLayout';
import FacultyQuizPage from '../features/assessment/pages/FacultyQuizPage';
import StudentQuizPage from '../features/assessment/pages/StudentQuizPage';
import QuizResultPage from '../features/assessment/pages/QuizResultPage';
import StudentProgress from '../features/progress/pages/StudentProgress';
import FacultyAnalytics from '../features/progress/pages/FacultyAnalytics';
import ParentProgress from '../features/progress/pages/ParentProgress';
import OfflineLibrary from '../features/offline-resources/pages/OfflineLibrary';
import ParentControls from '../features/safety/pages/ParentControls';

/**
 * Modular route definitions for Member 4's ANVIKSHYA modules.
 * Can be mounted standalone or nested inside the team's main router.
 */
export function AppRoutes({ aiAdapter } = {}) {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<Navigate to="/assessment/student" replace />} />

        {/* Assessment and Quiz Engine */}
        <Route path="/assessment/faculty" element={<FacultyQuizPage aiAdapter={aiAdapter} />} />
        <Route path="/assessment/student" element={<StudentQuizPage />} />
        <Route
          path="/assessment/results/:attemptId"
          element={<QuizResultPage aiAdapter={aiAdapter} />}
        />
        <Route path="/assessment/results" element={<QuizResultPage aiAdapter={aiAdapter} />} />

        {/* Student Progress Tracking */}
        <Route path="/progress/student" element={<StudentProgress />} />
        <Route path="/progress/faculty" element={<FacultyAnalytics />} />
        <Route path="/progress/parent" element={<ParentProgress />} />

        {/* Offline Learning Resources */}
        <Route path="/offline-resources" element={<OfflineLibrary />} />

        {/* Safety and Parental Controls */}
        <Route path="/safety/parent-controls" element={<ParentControls />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/assessment/student" replace />} />
      </Route>
    </Routes>
  );
}

export default AppRoutes;
