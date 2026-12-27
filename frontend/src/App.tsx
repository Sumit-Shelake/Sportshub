import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';

import { queryClient } from './queryClient';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';

import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Home } from './pages/Home';
import { LogWorkout } from './pages/LogWorkout';
import { Analytics } from './pages/Analytics';
import { Profile } from './pages/Profile';
import { AICoach } from './pages/AICoach';
import { MasterTrainingSheet } from './pages/MasterTrainingSheet';
import { Settings } from './pages/Settings';
import { ConnectedDevices } from './pages/ConnectedDevices';
import { WorkoutBuilder } from './pages/WorkoutBuilder';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return <>{children}</>;
};

export const App: React.FC = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <BrowserRouter>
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
            <Route path="log" element={<LogWorkout />} />
            <Route path="workout-builder" element={<WorkoutBuilder />} />
            <Route path="master-training" element={<MasterTrainingSheet />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="ai-coach" element={<AICoach />} />
            <Route path="profile" element={<Profile />} />
            <Route path="devices" element={<ConnectedDevices />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;