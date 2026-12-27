
import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BrainCircuit,
  ChevronDown,
  ClipboardList,
  Dumbbell,
  Flame,
  Home,
  LogOut,
  Menu,
  Settings,
  Smartphone,
  UserRound,
  X,
  Hammer,
  Target,
  Trophy,
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import { SportModal } from '../sports/SportModal';

const navigation = [
  {
    label: 'Overview',
    path: '/',
    icon: Home,
    end: true,
    section: 'Workspace',
  },
  {
    label: 'Goals & Targets',
    path: '/goals',
    icon: Target,
    section: 'Workspace',
  },
  {
    label: 'Sports Management',
    path: '/sports',
    icon: Activity,
    section: 'Workspace',
  },
  {
    label: 'Workout Builder',
    path: '/workout-builder',
    icon: Hammer,
    section: 'Training',
  },
  {
    label: 'Training Log',
    path: '/log',
    icon: Dumbbell,
    section: 'Training',
  },
  {
    label: 'Master Training Sheet',
    path: '/master-training',
    icon: ClipboardList,
    section: 'Training',
  },
  {
    label: 'Performance',
    path: '/analytics',
    icon: BarChart3,
    section: 'Intelligence',
  },
  {
    label: 'AI Coach',
    path: '/ai-coach',
    icon: BrainCircuit,
    section: 'Intelligence',
  },
  {
    label: 'Athlete Profile',
    path: '/profile',
    icon: UserRound,
    section: 'Athlete',
  },
  {
    label: 'Achievements',
    path: '/profile',
    icon: Trophy,
    section: 'Athlete',
  },
  {
    label: 'Connected Devices',
    path: '/devices',
    icon: Smartphone,
    section: 'Athlete',
  },
  {
    label: 'Settings & Privacy',
    path: '/settings',
    icon: Settings,
    section: 'Account',
  },
];

const sections = ['Workspace', 'Training', 'Intelligence', 'Athlete', 'Account'];

export const AppLayout: React.FC = () => {
  const { user, activeSport, logout } = useAuth();
  const navigate = useNavigate();

  const [isSportModalOpen, setIsSportModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const closeMobileMenu = () => setMobileMenuOpen(false);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl border px-3 py-3 text-sm font-medium transition-all ${
      isActive
        ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-400 shadow-sm shadow-emerald-950/20'
        : 'border-transparent text-slate-400 hover:border-slate-700 hover:bg-slate-800 hover:text-white'
    }`;

  const renderNavigation = (mobile = false) => (
    <nav className="flex-1 space-y-5 overflow-y-auto p-4">
      {sections.map((section) => {
        const items = navigation.filter((item) => item.section === section);

        if (items.length === 0) return null;

        return (
          <div key={section}>
            <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              {section}
            </p>

            <div className="space-y-1">
              {items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={`${item.section}-${item.label}`}
                    to={item.path}
                    end={item.end}
                    onClick={mobile ? closeMobileMenu : undefined}
                    className={linkClass}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );

  const sportSelector = (
    <button
      onClick={() => setIsSportModalOpen(true)}
      className="flex w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-800 px-3 py-3 text-left text-sm transition hover:border-emerald-500/40"
    >
      <span className="flex min-w-0 items-center gap-2 text-slate-200">
        <Activity className="h-4 w-4 shrink-0 text-emerald-400" />
        <span className="truncate">
          {activeSport?.name || 'Select sport'}
        </span>
      </span>
      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-800 bg-slate-900 lg:flex">
        <div className="flex h-20 shrink-0 items-center gap-3 border-b border-slate-800 px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <Flame className="h-6 w-6" />
          </div>

          <span className="text-lg font-black tracking-wider">
            SPORTS<span className="text-emerald-400">HUB</span>
          </span>
        </div>

        <div className="shrink-0 border-b border-slate-800 p-4">
          <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
            Active sport
          </p>
          {sportSelector}
        </div>

        {renderNavigation()}

        <div className="shrink-0 border-t border-slate-800 p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-slate-800/70 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 font-bold text-emerald-400">
              {user?.name?.charAt(0)?.toUpperCase() || 'A'}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {user?.name || 'Athlete'}
              </p>
              <p className="truncate text-xs text-slate-400">
                {user?.email || 'SportsHub account'}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-800 bg-slate-950/90 px-4 backdrop-blur-xl md:px-7">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-300 transition hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 lg:hidden">
              <Flame className="h-5 w-5 text-emerald-400" />
              <span className="font-black tracking-wide">
                SPORTS<span className="text-emerald-400">HUB</span>
              </span>
            </div>

            <p className="hidden text-sm text-slate-400 lg:block">
              Athlete Training Workspace
            </p>
          </div>

          <button
            onClick={() => setIsSportModalOpen(true)}
            className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-emerald-400 transition hover:border-emerald-500/40"
          >
            <Activity className="h-4 w-4" />
            <span className="max-w-28 truncate">
              {activeSport?.name || 'Select sport'}
            </span>
            <ChevronDown className="h-3 w-3 text-slate-500" />
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1500px] p-4 pb-24 md:p-7 md:pb-24">
          <Outlet />
        </main>
      </div>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 bg-black/70"
            onClick={closeMobileMenu}
            aria-label="Close navigation overlay"
          />

          <aside className="absolute inset-y-0 left-0 flex w-[min(85vw,320px)] flex-col border-r border-slate-800 bg-slate-900 shadow-2xl">
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 px-5">
              <span className="font-black tracking-wider">
                SPORTS<span className="text-emerald-400">HUB</span>
              </span>

              <button
                onClick={closeMobileMenu}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="shrink-0 border-b border-slate-800 p-4">
              <p className="mb-2 px-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
                Active sport
              </p>
              {sportSelector}
            </div>

            {renderNavigation(true)}

            <div className="shrink-0 border-t border-slate-800 p-4">
              <p className="mb-3 truncate text-sm font-semibold text-white">
                {user?.name || 'Athlete'}
              </p>

              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-red-400 transition hover:bg-red-500/10"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-800 bg-slate-900/95 px-2 py-2 backdrop-blur-xl lg:hidden">
        <NavLink to="/" end className={mobileLinkClass}>
          <Home className="h-5 w-5" />
          <span>Home</span>
        </NavLink>

        <NavLink to="/goals" className={mobileLinkClass}>
          <Target className="h-5 w-5" />
          <span>Goals</span>
        </NavLink>

        <NavLink to="/workout-builder" className={mobileLinkClass}>
          <Hammer className="h-5 w-5" />
          <span>Builder</span>
        </NavLink>

        <NavLink to="/log" className={mobileLinkClass}>
          <Dumbbell className="h-5 w-5" />
          <span>Log</span>
        </NavLink>

        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg py-1 text-[10px] font-medium text-slate-400 transition hover:text-white"
        >
          <Menu className="h-5 w-5" />
          <span>More</span>
        </button>
      </nav>

      <SportModal
        isOpen={isSportModalOpen}
        onClose={() => setIsSportModalOpen(false)}
      />
    </div>
  );
};

const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg py-1 text-[10px] font-medium transition ${
    isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-white'
  }`;
