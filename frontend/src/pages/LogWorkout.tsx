
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Activity, ArrowLeft, ArrowUpRight, ClipboardList, Dumbbell, Plus,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import type { WorkoutType, WorkoutLog } from '../types';
import { WorkoutLogForm } from '../components/logger/WorkoutLogForm';
import { RecentLogsList } from '../components/logger/RecentLogsList';

export const LogWorkout: React.FC = () => {
  const { activeSport } = useAuth();

  const {
    data: workoutTypes = [],
    refetch: refetchWorkoutTypes,
  } = useQuery<WorkoutType[]>({
    queryKey: ['workout-types', activeSport?.id],
    queryFn: async () => {
      if (!activeSport) return [];
      const response = await apiClient.get(`/workout-types?sportId=${activeSport.id}`);
      return response.data?.data?.workoutTypes ?? [];
    },
    enabled: !!activeSport,
  });

  const {
    data: logs = [],
    refetch: refetchLogs,
    isLoading,
  } = useQuery<WorkoutLog[]>({
    queryKey: ['workout-logs', activeSport?.id],
    queryFn: async () => {
      if (!activeSport) return [];
      const response = await apiClient.get(`/workout-logs?sportId=${activeSport.id}`);
      return response.data?.data?.logs ?? [];
    },
    enabled: !!activeSport,
  });

  const handleRefresh = () => {
    void refetchLogs();
    void refetchWorkoutTypes();
  };

  const totalMinutes = logs.reduce((sum, log) => sum + (log.durationMinutes || 0), 0);
  const totalLoad = logs.reduce((sum, log) => sum + (log.trainingLoad || 0), 0);
  const personalBests = logs.filter((log) => log.isPersonalBest).length;

  if (!activeSport) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 bg-[#101722] p-10 text-center">
        <Dumbbell size={30} className="mx-auto mb-3 text-slate-500" />
        <h2 className="text-lg font-bold text-white">Select your sport first</h2>
        <p className="mt-2 text-sm text-slate-400">Choose or create an athlete sport profile before logging sessions.</p>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#17332f] via-[#142330] to-[#101722] p-6 md:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-emerald-400/[0.08] blur-3xl" />

        <div className="relative">
          <Link to="/" className="mb-5 inline-flex items-center gap-2 text-xs font-semibold text-slate-400 transition hover:text-emerald-300">
            <ArrowLeft size={14} /> Overview
          </Link>

          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <Activity size={12} /> Training workspace
              </div>
              <h1 className="text-3xl font-black tracking-tight text-white">Training Log</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
                Record completed sessions, track your effort and build a reliable performance history for {activeSport.name}.
              </p>
            </div>

            <Link to="/" className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-xs font-bold text-slate-200 transition hover:bg-white/10">
              <ClipboardList size={15} /> Manage templates <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Total sessions', value: logs.length, icon: ClipboardList },
          { label: 'Training time', value: `${Math.round(totalMinutes / 60 * 10) / 10} hrs`, icon: Activity },
          { label: 'Total session load', value: `${totalLoad} AU`, icon: Dumbbell },
          { label: 'Personal bests', value: personalBests, icon: Plus },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="rounded-2xl border border-white/[0.07] bg-[#111b28] p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500">{item.label}</span>
                <Icon size={16} className="text-emerald-400" />
              </div>
              <p className="text-xl font-black text-white">{item.value}</p>
            </div>
          );
        })}
      </section>

      {workoutTypes.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-white/10 bg-[#101722] p-8 text-center">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-emerald-400/10 text-emerald-300">
            <Dumbbell size={22} />
          </div>
          <h2 className="text-lg font-bold text-white">Create your first workout template</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
            A template defines the metrics you want to track. Create one from the Overview page, then log your actual training sessions here.
          </p>
          <Link to="/" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-[#07130f] hover:bg-emerald-300">
            <Plus size={16} /> Go to Workout Builder
          </Link>
        </section>
      ) : (
        <WorkoutLogForm workoutTypes={workoutTypes} onLogSuccess={handleRefresh} />
      )}

      {isLoading ? (
        <div className="rounded-2xl border border-white/[0.07] bg-[#111b28] p-8 text-center text-sm text-slate-400">
          Loading training history...
        </div>
      ) : (
        <RecentLogsList logs={logs} onRefresh={handleRefresh} />
      )}
    </div>
  );
};
