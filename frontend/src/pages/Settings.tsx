import React from 'react';
import { ShieldCheck, Settings2, UserRound, LockKeyhole } from 'lucide-react';
import { PrivacySettings } from '../components/profile/PrivacySettings';
import { useAuth } from '../context/AuthContext';

export const Settings: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
          Account preferences
        </p>
        <h1 className="mt-2 text-2xl md:text-3xl font-black text-white">
          Settings & Privacy
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Manage your account information and control your training data.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 md:p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-400">
            <UserRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-bold text-white">Account</h2>
            <p className="text-xs text-slate-400">Your SportsHub identity</p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <p className="text-xs text-slate-500">Athlete name</p>
            <p className="mt-1 font-semibold text-white">{user?.name || 'Not available'}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <p className="text-xs text-slate-500">Email address</p>
            <p className="mt-1 break-all font-semibold text-white">{user?.email || 'Not available'}</p>
          </div>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          To edit your athlete profile, open Athlete Profile and use the edit button.
        </p>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 md:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-blue-500/10 p-3 text-blue-400">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-bold text-white">Privacy & data ownership</h2>
            <p className="text-xs text-slate-400">
              Export your records or manage your account.
            </p>
          </div>
        </div>

        <PrivacySettings />
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex items-center gap-3">
          <LockKeyhole className="h-5 w-5 text-emerald-400" />
          <div>
            <h2 className="text-sm font-bold text-white">Account security</h2>
            <p className="mt-1 text-xs text-slate-400">
              Your account uses authenticated API requests. Keep your login credentials private.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};