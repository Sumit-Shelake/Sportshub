
import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  CalendarDays,
  Clock3,
  Dumbbell,
  RefreshCw,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';

type TrainingBucket = {
  period: string;
  sessions: number;
  totalDuration: number;
  totalLoad: number;
  averageRPE: number;
  personalBests: number;
};

type WorkoutTypeSummary = {
  workoutTypeId: string;
  workoutTypeName: string;
  sessions: number;
  totalDuration: number;
  totalLoad: number;
  averageRPE: number;
  personalBests: number;
};

type RecentSession = {
  id: string;
  performedAt: string;
  sportId: string;
  workoutTypeId: string;
  workoutTypeName: string;
  primaryValue: number;
  customValues?: Record<string, unknown> | null;
  durationMinutes: number;
  rpe: number;
  trainingLoad: number;
  isPersonalBest: boolean;
  notes?: string | null;
};

type MasterSheetData = {
  range: { from: string; to: string };
  totals: {
    totalSessions: number;
    totalDuration: number;
    totalLoad: number;
    averageRPE: number;
    personalBests: number;
    activeDays: number;
  };
  daily: TrainingBucket[];
  weekly: TrainingBucket[];
  monthly: TrainingBucket[];
  workoutTypes: WorkoutTypeSummary[];
  recentSessions: RecentSession[];
};

type Period = 'daily' | 'weekly' | 'monthly';

const formatNumber = (value: number) =>
  new Intl.NumberFormat().format(Math.round(value * 10) / 10);

const formatDuration = (minutes: number) => {
  const hours = Math.floor(minutes / 60);
  const remaining = Math.round(minutes % 60);
  if (hours === 0) return `${remaining} min`;
  return `${hours}h ${remaining}m`;
};

const formatDate = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const formatPeriod = (period: string, type: Period) => {
  if (type === 'monthly') {
    const [year, month] = period.split('-').map(Number);
    const date = new Date(year, month - 1, 1);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      year: '2-digit',
    });
  }

  if (type === 'weekly') return `Week of ${formatDate(period)}`;

  return formatDate(period);
};

const StatCard: React.FC<{
  label: string;
  value: string;
  helper: string;
  icon: React.ReactNode;
}> = ({ label, value, helper, icon }) => (
  <div className="rounded-2xl border border-dark-800 bg-dark-900 p-5">
    <div className="flex items-center justify-between">
      <p className="text-sm text-slate-400">{label}</p>
      <div className="rounded-xl bg-dark-800 p-2 text-emerald-400">{icon}</div>
    </div>
    <p className="mt-4 text-2xl font-black tracking-tight text-white">{value}</p>
    <p className="mt-1 text-xs text-slate-500">{helper}</p>
  </div>
);

const TrainingChart: React.FC<{
  data: TrainingBucket[];
  period: Period;
}> = ({ data, period }) => {
  const maxSessions = Math.max(...data.map((item) => item.sessions), 1);
  const maxLoad = Math.max(...data.map((item) => item.totalLoad), 1);

  if (!data.length) {
    return (
      <div className="flex min-h-48 items-center justify-center rounded-xl border border-dashed border-dark-700 text-sm text-slate-500">
        No training records in this period yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {data.slice(-12).map((item) => (
        <div key={item.period}>
          <div className="mb-2 flex items-center justify-between gap-3 text-xs">
            <span className="truncate text-slate-300">
              {formatPeriod(item.period, period)}
            </span>
            <span className="shrink-0 text-slate-500">
              {item.sessions} sessions · {formatDuration(item.totalDuration)}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-dark-800">
            <div
              className="h-full rounded-full bg-emerald-500"
              style={{ width: `${(item.sessions / maxSessions) * 100}%` }}
            />
          </div>
          <div className="mt-1 flex justify-between text-[11px] text-slate-600">
            <span>Training load: {formatNumber(item.totalLoad)}</span>
            <span>Avg RPE: {formatNumber(item.averageRPE)}/10</span>
          </div>
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-dark-800">
            <div
              className="h-full rounded-full bg-sky-500"
              style={{ width: `${(item.totalLoad / maxLoad) * 100}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

export const MasterTrainingSheet: React.FC = () => {
  const { activeSport } = useAuth();
  const [period, setPeriod] = useState<Period>('weekly');

  const query = useQuery({
    queryKey: ['master-training-sheet', activeSport?.id],
    queryFn: async () => {
      const response = await apiClient.get('/analytics/master-sheet', {
        params: activeSport?.id ? { sportId: activeSport.id } : {},
      });
      return response.data?.data as MasterSheetData;
    },
    staleTime: 60_000,
    retry: 1,
  });

  const sheet = query.data;

  const buckets = useMemo(() => {
    if (!sheet) return [];
    if (period === 'daily') return sheet.daily;
    if (period === 'monthly') return sheet.monthly;
    return sheet.weekly;
  }, [sheet, period]);

  const totals = sheet?.totals;

  return (
    <div className="space-y-7 pb-10">
      <section className="relative overflow-hidden rounded-3xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 via-dark-900 to-dark-900 p-6 md:p-8">
        <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-bold tracking-widest text-emerald-300">
              ATHLETE PERFORMANCE
            </p>
            <h1 className="text-3xl font-black tracking-tight text-white md:text-4xl">
              Master Training Sheet
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
              Your complete training history, workload and workout distribution
              in one place.
            </p>
            {sheet?.range && (
              <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                <CalendarDays className="h-4 w-4" />
                {formatDate(sheet.range.from)} – {formatDate(sheet.range.to)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => void query.refetch()}
            disabled={query.isFetching}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-dark-700 bg-dark-800 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-emerald-500/40 hover:text-emerald-300 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${query.isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </section>

      {query.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-32 animate-pulse rounded-2xl bg-dark-900" />
          ))}
        </div>
      ) : query.isError ? (
        <section className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6">
          <h2 className="font-bold text-red-300">Could not load training sheet</h2>
          <p className="mt-2 text-sm text-slate-400">
            Check your login and backend connection, then try again.
          </p>
          <button
            onClick={() => void query.refetch()}
            className="mt-4 rounded-lg bg-red-500/10 px-4 py-2 text-sm text-red-300"
          >
            Try again
          </button>
        </section>
      ) : !sheet || !totals ? (
        <section className="rounded-2xl border border-dark-800 bg-dark-900 p-8 text-center">
          <Activity className="mx-auto h-9 w-9 text-slate-500" />
          <h2 className="mt-3 font-bold text-white">No training data available</h2>
          <p className="mt-2 text-sm text-slate-400">
            Create a workout template and log your first session to start building
            your master training history.
          </p>
        </section>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              label="Total sessions"
              value={formatNumber(totals.totalSessions)}
              helper={`${formatNumber(totals.activeDays)} active training days`}
              icon={<Dumbbell className="h-5 w-5" />}
            />
            <StatCard
              label="Training duration"
              value={formatDuration(totals.totalDuration)}
              helper="Combined logged workout time"
              icon={<Clock3 className="h-5 w-5" />}
            />
            <StatCard
              label="Total training load"
              value={formatNumber(totals.totalLoad)}
              helper="Sum of recorded session loads"
              icon={<Activity className="h-5 w-5" />}
            />
            <StatCard
              label="Average RPE"
              value={`${formatNumber(totals.averageRPE)} / 10`}
              helper="Average perceived effort"
              icon={<TrendingUp className="h-5 w-5" />}
            />
            <StatCard
              label="Personal bests"
              value={formatNumber(totals.personalBests)}
              helper="Personal best sessions logged"
              icon={<Trophy className="h-5 w-5" />}
            />
            <StatCard
              label="Active days"
              value={formatNumber(totals.activeDays)}
              helper="Days with at least one session"
              icon={<Target className="h-5 w-5" />}
            />
          </section>

          <section className="rounded-2xl border border-dark-800 bg-dark-900 p-5 md:p-6">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">Training history</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Session count and workload across time
                </p>
              </div>
              <div className="flex rounded-xl bg-dark-800 p-1">
                {(['daily', 'weekly', 'monthly'] as Period[]).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setPeriod(item)}
                    className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize transition ${
                      period === item
                        ? 'bg-emerald-500 text-dark-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <TrainingChart data={buckets} period={period} />
          </section>

          <section className="rounded-2xl border border-dark-800 bg-dark-900 p-5 md:p-6">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-white">Workout breakdown</h2>
              <p className="mt-1 text-xs text-slate-500">
                Performance summary for each workout template
              </p>
            </div>
            {!sheet.workoutTypes?.length ? (
              <p className="rounded-xl bg-dark-800/60 p-5 text-sm text-slate-500">
                No workout template sessions found in this date range.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-dark-800 text-xs text-slate-500">
                      <th className="pb-3 pr-4 font-medium">Workout</th>
                      <th className="pb-3 pr-4 font-medium">Sessions</th>
                      <th className="pb-3 pr-4 font-medium">Duration</th>
                      <th className="pb-3 pr-4 font-medium">Load</th>
                      <th className="pb-3 pr-4 font-medium">Avg RPE</th>
                      <th className="pb-3 font-medium">PBs</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sheet.workoutTypes.map((item) => (
                      <tr key={item.workoutTypeId} className="border-b border-dark-800/70 last:border-0">
                        <td className="py-4 pr-4 font-semibold text-white">{item.workoutTypeName}</td>
                        <td className="py-4 pr-4 text-slate-300">{item.sessions}</td>
                        <td className="py-4 pr-4 text-slate-300">{formatDuration(item.totalDuration)}</td>
                        <td className="py-4 pr-4 text-slate-300">{formatNumber(item.totalLoad)}</td>
                        <td className="py-4 pr-4 text-slate-300">{formatNumber(item.averageRPE)}</td>
                        <td className="py-4 text-emerald-300">{item.personalBests}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-dark-800 bg-dark-900 p-5 md:p-6">
            <div className="mb-5">
              <h2 className="text-lg font-bold text-white">Recent training sessions</h2>
              <p className="mt-1 text-xs text-slate-500">
                Latest recorded sessions from your training history
              </p>
            </div>
            {!sheet.recentSessions?.length ? (
              <p className="rounded-xl bg-dark-800/60 p-5 text-sm text-slate-500">
                No sessions logged yet. Your recent workouts will appear here.
              </p>
            ) : (
              <div className="space-y-3">
                {sheet.recentSessions.map((session) => (
                  <div
                    key={session.id}
                    className="flex flex-col gap-3 rounded-xl border border-dark-800 bg-dark-950/50 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-white">{session.workoutTypeName}</p>
                        {session.isPersonalBest && (
                          <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                            PERSONAL BEST
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatDate(session.performedAt)}
                        {session.notes ? ` · ${session.notes}` : ''}
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-left sm:text-right">
                      <div>
                        <p className="text-sm font-bold text-white">{session.durationMinutes}m</p>
                        <p className="text-[10px] text-slate-500">Duration</p>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{session.rpe}/10</p>
                        <p className="text-[10px] text-slate-500">RPE</p>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">{formatNumber(session.trainingLoad)}</p>
                        <p className="text-[10px] text-slate-500">Load</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default MasterTrainingSheet;
