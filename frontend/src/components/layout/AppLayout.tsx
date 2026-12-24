import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Home, PlusCircle, BarChart3, UserCheck, Flame, Settings, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { SportModal } from '../sports/SportModal';

export const AppLayout: React.FC = () => {
  const { user, activeSport, logout } = useAuth();
  const navigate = useNavigate();
  const [isSportModalOpen, setIsSportModalOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex flex-col min-h-screen bg-dark-950 pb-20 md:pb-0 md:pl-64">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-dark-900/80 backdrop-blur-md border-b border-dark-800 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold">
            <Flame className="w-5 h-5" />
          </div>
          <span className="font-extrabold tracking-wider text-lg text-white">
            SPORTS<span className="text-emerald-400">HUB</span>
          </span>
        </div>

        {/* Sport Switcher Button & Profile Logout */}
        <div className="flex items-center space-x-3">
          {activeSport && (
            <button
              onClick={() => setIsSportModalOpen(true)}
              className="bg-dark-800 hover:bg-dark-700 text-emerald-400 border border-dark-700 text-xs font-semibold rounded-lg px-3 py-1.5 flex items-center space-x-1.5 transition-colors"
            >
              <span>⚡ {activeSport.name}</span>
              <Settings className="w-3.5 h-3.5 text-slate-400" />
            </button>
          )}

          <button
            onClick={handleLogout}
            title="Sign Out"
            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-4 md:p-8 max-w-5xl w-full mx-auto">
        <Outlet />
      </main>

      {/* Sport Management Modal */}
      <SportModal
        isOpen={isSportModalOpen}
        onClose={() => setIsSportModalOpen(false)}
      />

      {/* Mobile-first Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-dark-900/95 backdrop-blur-lg border-t border-dark-800 px-6 py-2.5 flex items-center justify-around md:hidden">
        <NavLink
          to="/"
          className={({ isActive }) =>
            `flex flex-col items-center space-y-1 text-xs font-medium transition-colors ${
              isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
            }`
          }
        >
          <Home className="w-5 h-5" />
          <span>Home</span>
        </NavLink>

        <NavLink
          to="/log"
          className={({ isActive }) =>
            `flex flex-col items-center space-y-1 text-xs font-medium transition-colors ${
              isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
            }`
          }
        >
          <PlusCircle className="w-5 h-5" />
          <span>Log</span>
        </NavLink>

        <NavLink
          to="/analytics"
          className={({ isActive }) =>
            `flex flex-col items-center space-y-1 text-xs font-medium transition-colors ${
              isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
            }`
          }
        >
          <BarChart3 className="w-5 h-5" />
          <span>Analytics</span>
        </NavLink>

        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `flex flex-col items-center space-y-1 text-xs font-medium transition-colors ${
              isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
            }`
          }
        >
          <UserCheck className="w-5 h-5" />
          <span>Profile</span>
        </NavLink>
      </nav>
    </div>
  );
};