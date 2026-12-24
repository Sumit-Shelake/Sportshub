import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Protected Route Component
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

// Placeholder Views for upcoming phases
const HomePlaceholder = () => {
  const { user, activeSport } = useAuth();
  return (
    <div className="space-y-6">
      <div className="p-6 bg-dark-900 border border-dark-800 rounded-3xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-emerald-400 tracking-wider uppercase">
            ⚡ Active Sport: {activeSport?.name}
          </span>
          <h1 className="text-2xl font-extrabold text-white mt-1">
            Welcome, {user?.name || 'Athlete'}
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Your private performance readiness and ACWR tracking engine is active.
          </p>
        </div>
      </div>
    </div>
  );
};

const LogPlaceholder = () => <div className="text-white text-xl font-bold">10-Second Daily Logger (Phase 21)</div>;
const AnalyticsPlaceholder = () => <div className="text-white text-xl font-bold">ACWR & Readiness Science (Phase 22)</div>;
const ProfilePlaceholder = () => <div className="text-white text-xl font-bold">Digital Sports Resume & Settings (Phase 24)</div>;

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
              <Route index element={<HomePlaceholder />} />
              <Route path="log" element={<LogPlaceholder />} />
              <Route path="analytics" element={<AnalyticsPlaceholder />} />
              <Route path="profile" element={<ProfilePlaceholder />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;