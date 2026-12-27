
import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Clock3,
  Dumbbell,
  Percent,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';

import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import type {
  AimProgressReport,
  WorkoutLog,
  WorkoutSheetData,
  WorkoutType,
} from '../types';

import { PerformanceChart } from '../components/analytics/PerformanceChart';
import { PbTimeline } from '../components/analytics/PbTimeline';
import { AimTrajectoryCard } from '../components/analytics/AimTrajectoryCard';
import { LogEditModal } from '../components/analytics/LogEditModal';

const MetricCard = ({
  label,
  value,
  detail,
  icon: Icon,
  accent = 'emerald',
}: {
  label: string;
  value: string;
  detail: string;
  icon: React.ElementType;
  accent?: 'emerald' | 'amber' | 'blue' | 'purple';
}) => {
  const colors = {
    emerald: 'text-emerald-300 bg-emerald-400/10',
    amber: 'text-amber-300 bg-amber-400/10',
    blue: 'text-blue-300 bg-blue-400/10',
    purple: 'text-purple-300 bg-purple-400/10',
  };

  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#111b28] p-4 md:p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-400">{label}</span>
        <span className={`grid h-9 w-9 place-items-center rounded-xl ${colors[accent]}`}>
          <Icon size={17} />
        </span>
      </div>
      <p className="text-2xl font-black tracking-tight text-white">{value}</p>
      <p className="mt-1 text-[10px] text-slate-500">{detail}</p>
    </div>
  );
};

const SectionHeading = ({
  title,
  description,
  icon: Icon,
}: {
  title: string;
  description: string;
  icon: React.ElementType;
}) => (
  <div className="mb-4 flex items-center gap-3">
    <div className="grid h-10 w-10 place-items-center rounded-xl border border-emerald-400/15 bg-emerald-400/10 text-emerald-300">
      <Icon size={19} />
    </div>
    <div>
      <h2 className="text-base font-bold text-white">{title}</h2>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    </div>
  </div>
);

export const Analytics: React.FC = () => {
  const { activeSport } = useAuth();
  const [selectedWorkoutTypeId, setSelectedWorkoutTypeId] = useState('');
  const [editingLog, setEditingLog] = useState<WorkoutLog | null>(null);

  const { data: workoutTypes = [], isLoading: isTypesLoading } = useQuery<WorkoutType[]>({
    queryKey: ['workout-types', activeSport?.id],
    queryFn: async () => {
      if (!activeSport) return [];
      const res = await apiClient.get(`/workout-types?sportId=${activeSport.id}`);
      return res.data?.data?.workoutTypes ?? [];
    },
    enabled: !!activeSport,
  });

  useEffect(() => {
    if (workoutTypes.length === 0) {
      setSelectedWorkoutTypeId('');
      return;
    }

    if (!workoutTypes.some((item) => item.id === selectedWorkoutTypeId)) {
      setSelectedWorkoutTypeId(workoutTypes[0].id);
    }
  }, [workoutTypes, selectedWorkoutTypeId]);

  const activeWorkoutTypeId = selectedWorkoutTypeId || workoutTypes[0]?.id;

  const {
    data: sheetData = null,
    refetch: refetchSheet,
    isLoading: isSheetLoading,
    isError: isSheetError,
  } = useQuery<WorkoutSheetData>({
    queryKey: ['workout-sheet', activeSport?.id, activeWorkoutTypeId],
    queryFn: async () => {
      if (!activeWorkoutTypeId) return null;
      const res = await apiClient.get(`/analytics/workout-sheet/${activeWorkoutTypeId}`);
      return res.data?.data ?? res.data ?? null;
    },
    enabled: !!activeSport && !!activeWorkoutTypeId,
  });

  const { data: aimReports = [], isLoading: isAimLoading } = useQuery<AimProgressReport[]>({
    queryKey: ['analytics-aim-progress', activeSport?.id],
    queryFn: async () => {
      if (!activeSport) return [];
      const res = await apiClient.get(`/analytics/aim-progress?sportId=${activeSport.id}`);
      return res.data?.data?.aims ?? [];
    },
    enabled: !!activeSport,
  });

  if (!activeSport) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 bg-[#101722] p-10 text-center">
        <BarChart3 size={30} className="mx-auto mb-3 text-slate-500" />
        <h2 className="text-lg font-bold text-white">Select a sport profile</h2>
        <p className="mt-2 text-sm text-slate-400">Choose an active sport to view your analytics.</p>
      </div>
    );
  }

  const improvement = sheetData?.improvementPercent ?? 0;
  const currentBest = sheetData?.currentBest;
  const unit = sheetData?.workoutType?.primaryMetricUnit || '';
  const logs = sheetData?.logs ?? [];

  return (
    <div className="space-y-8">
      <header className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#17332f] via-[#142330] to-[#101722] p-6 md:p-8">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-emerald-400/[0.08] blur-3xl" />
        <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              <BarChart3 size={13} /> Performance intelligence
            </div>
            <h1 className="text-3xl font-black tracking-tight text-white">
              {activeSport.name} Analytics
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
              Review your progress, personal records, workout trends and goal trajectories.
            </p>
          </div>

          {workoutTypes.length > 0 && (
            <div className="min-w-0 md:w-72">
              <label className="mb-2 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Select workout sheet
              </label>
              <select
                value={activeWorkoutTypeId || ''}
                onChange={(event) => setSelectedWorkoutTypeId(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0c1420] px-4 py-3 text-sm font-semibold text-white outline-none focus:border-emerald-400/50"
              >
                {workoutTypes.map((type) => (
                  <option key={type.id} value={type.id}>
                    {type.name} · {type.primaryMetricName}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </header>

      {isTypesLoading ? (
        <div className="rounded-2xl border border-white/[0.07] bg-[#111b28] p-8 text-center text-sm text-slate-400">
          Loading workout templates...
        </div>
      ) : workoutTypes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-[#101722] p-9 text-center">
          <Dumbbell size={30} className="mx-auto mb-3 text-slate-500" />
          <h2 className="text-lg font-bold text-white">No workout sheets yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
            Create a workout template and log sessions to unlock performance analytics.
          </p>
        </div>
      ) : isSheetLoading ? (
        <div className="rounded-2xl border border-white/[0.07] bg-[#111b28] p-10 text-center text-sm text-slate-400">
          Loading performance sheet...
        </div>
      ) : isSheetError || !sheetData ? (
        <div className="rounded-2xl border border-red-400/20 bg-red-400/[0.06] p-8 text-center">
          <p className="text-sm font-semibold text-red-300">Unable to load this workout sheet.</p>
          <button
            onClick={() => void refetchSheet()}
            className="mt-3 rounded-lg border border-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/5"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <MetricCard
              label="Personal best"
              value={currentBest !== null ? `${currentBest} ${unit}` : '—'}
              detail={sheetData.workoutType.primaryMetricName}
              icon={Trophy}
              accent="amber"
            />
            <MetricCard
              label="Improvement"
              value={`${improvement > 0 ? '+' : ''}${improvement}%`}
              detail="Since your first recorded session"
              icon={Percent}
              accent="emerald"
            />
            <MetricCard
              label="Efficiency index"
              value={String(sheetData.efficiencyIndex ?? '—')}
              detail="Workout sheet metric"
              icon={Zap}
              accent="blue"
            />
            <MetricCard
              label="Total sessions"
              value={String(sheetData.totalSessions ?? logs.length)}
              detail="Recorded for this template"
              icon={Clock3}
              accent="purple"
            />
          </section>

          <section>
            <PerformanceChart
              trend={sheetData.trend || []}
              metricName={sheetData.workoutType.primaryMetricName}
              unit={unit}
              direction={sheetData.workoutType.direction}
            />
          </section>

          <section className="grid gap-6 xl:grid-cols-2">
            <div>
              <SectionHeading
                icon={Trophy}
                title="Personal best milestones"
                description="Your record-breaking sessions over time"
              />
              <PbTimeline
                timeline={sheetData.pbTimeline || []}
                direction={sheetData.workoutType.direction}
              />
            </div>

            <div>
              <SectionHeading
                icon={Target}
                title="Goal trajectories"
                description="Progress and required improvement pace"
              />
              {isAimLoading ? (
                <div className="rounded-2xl border border-white/[0.07] bg-[#111b28] p-8 text-center text-sm text-slate-400">
                  Loading goal reports...
                </div>
              ) : aimReports.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 bg-[#101722] p-8 text-center">
                  <Target size={25} className="mx-auto mb-3 text-slate-600" />
                  <p className="text-sm font-semibold text-slate-300">No goal reports yet</p>
                  <p className="mt-1 text-xs text-slate-500">Create a performance goal to track your trajectory.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {aimReports.map((report) => (
                    <AimTrajectoryCard key={report.aimId} aimReport={report} />
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#111b28]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] p-5">
              <div>
                <h2 className="text-base font-bold text-white">Session history</h2>
                <p className="mt-1 text-xs text-slate-500">
                  {logs.length} recorded entries for {sheetData.workoutType.name}
                </p>
              </div>
              <span className="rounded-lg bg-emerald-400/10 px-3 py-1.5 text-xs font-bold text-emerald-300">
                <Activity size={13} className="mr-1 inline" /> Live records
              </span>
            </div>

            {logs.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No sessions have been recorded for this workout.
              </div>
            ) : (
              <div className="divide-y divide-white/[0.06]">
                {logs.map((log) => (
                  <div key={log.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-white/[0.02]">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-white">
                          {log.primaryValue} {unit}
                        </span>
                        {log.isPersonalBest && (
                          <span className="rounded-full border border-amber-400/20 bg-amber-400/10 px-2 py-0.5 text-[9px] font-bold text-amber-300">
                            ★ PERSONAL BEST
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {new Date(log.performedAt).toLocaleDateString()} · {log.durationMinutes} min · RPE {log.rpe} · {log.trainingLoad} AU
                      </p>
                    </div>

                    <button
                      onClick={() => setEditingLog(log)}
                      className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-emerald-400/30 hover:text-emerald-300"
                    >
                      Edit session <ArrowUpRight size={13} className="ml-1 inline" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <LogEditModal
        isOpen={!!editingLog}
        onClose={() => setEditingLog(null)}
        log={editingLog}
        onSuccess={() => {
          setEditingLog(null);
          void refetchSheet();
        }}
      />
    </div>
  );
};
