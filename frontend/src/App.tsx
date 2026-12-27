
import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';

import { queryClient } from './queryClient';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';

// Load pages only when their routes are visited.
const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })));
const Register = lazy(() => import('./pages/Register').then((m) => ({ default: m.Register })));
const Home = lazy(() => import('./pages/Home').then((m) => ({ default: m.Home })));
const LogWorkout = lazy(() => import('./pages/LogWorkout').then((m) => ({ default: m.LogWorkout })));
const Analytics = lazy(() => import('./pages/Analytics').then((m) => ({ default: m.Analytics })));
const Profile = lazy(() => import('./pages/Profile').then((m) => ({ default: m.Profile })));
const AICoach = lazy(() => import('./pages/AICoach').then((m) => ({ default: m.AICoach })));
const MasterTrainingSheet = lazy(() => import('./pages/MasterTrainingSheet').then((m) => ({ default: m.MasterTrainingSheet })));
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })));
const ConnectedDevices = lazy(() => import('./pages/ConnectedDevices').then((m) => ({ default: m.ConnectedDevices })));
const WorkoutBuilder = lazy(() => import('./pages/WorkoutBuilder').then((m) => ({ default: m.WorkoutBuilder })));
const WorkoutSheet = lazy(() => import('./pages/WorkoutSheet').then((m) => ({ default: m.WorkoutSheet })));
const Goals = lazy(() => import('./pages/Goals').then((m) => ({ default: m.Goals })));
const Sports = lazy(() => import('./pages/Sports').then((m) => ({ default: m.Sports })));

const PageLoader: React.FC = () => (
  <div className="flex min-h-[50vh] items-center justify-center">
    <div className="flex flex-col items-center gap-3">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
      <p className="text-sm text-slate-400">Loading SportsHub...</p>
    </div>
  </div>
);

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-dark-950">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Home />} />

                <Route path="goals" element={<Goals />} />
                <Route path="sports" element={<Sports />} />

                <Route path="log" element={<LogWorkout />} />
                <Route path="workout-builder" element={<WorkoutBuilder />} />
                <Route
                  path="workout-sheet/:workoutTypeId"
                  element={<WorkoutSheet />}
                />

                <Route path="master-training" element={<MasterTrainingSheet />} />
                <Route path="analytics" element={<Analytics />} />
                <Route path="ai-coach" element={<AICoach />} />

                <Route path="profile" element={<Profile />} />
                <Route path="devices" element={<ConnectedDevices />} />
                <Route path="settings" element={<Settings />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
