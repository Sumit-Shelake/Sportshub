import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft, Award, CalendarDays, Clock3, Dumbbell,
  Gauge, TrendingUp, Activity,
} from 'lucide-react';

import { apiClient, getApiError } from '../api/client';
import type { WorkoutSheetData } from '../types';

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

const formatNumber = (value: number | null | undefined) =>
  value == null ? '—' : Number(value).toLocaleString(undefined, {
    maximumFractionDigits: 2,
  });

export const WorkoutSheet: React.FC = () => {
  const { workoutTypeId } = useParams<{ workoutTypeId: string }>();

  const { data: sheet, isLoading, isError, error, refetch } =
    useQuery<WorkoutSheetData>({
      queryKey: ['workout-sheet', workoutTypeId],
      queryFn: async () => {
        const response = await apiClient.get(
          `/analytics/workout-sheet/${workoutTypeId}`
        );

        const result = response.data?.data;
        return result?.workoutSheet ?? result;
      },
      enabled: !!workoutTypeId,
    });

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center text-sm text-slate-400">
        Loading individual workout sheet...
      </div>
    );
  }

  if (isError || !sheet) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
        <p className="text-sm text-red-300">
          {getApiError(error, 'Could not load this workout sheet.')}
        </p>
        <button
          onClick={() => refetch()}
          className="mt-4 rounded-lg bg-slate-800 px-4 py-2 text-sm text-white"
        >
          Try again
        </button>
        <div className="mt-4">
          <Link to="/workout-builder" className="text-sm text-emerald-400">
            Back to Workout Builder
          </Link>
        </div>
      </div>
    );
  }

  const workout = sheet.workoutType;
  const logs = [...(sheet.logs || [])].sort(
    (a, b) => new Date(b.performedAt).getTime() - new Date(a.performedAt).getTime()
  );

  const trend = sheet.trend || [];
  const values = trend.map((point) => Number(point.value)).filter(Number.isFinite);
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 0;
  const range = max - min || 1;

  const chartPoints = trend.map((point, index) => {
    const x = trend.length <= 1 ? 50 : 8 + (index / (trend.length - 1)) * 84;
    const y = 90 - ((Number(point.value) - min) / range) * 72;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/workout-builder"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-emerald-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Workout Builder
        </Link>

        <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
              Individual workout sheet
            </p>
            <h1 className="mt-2 text-2xl font-black text-white md:text-3xl">
              {workout.name}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {workout.description || 'Performance history and progress for this template.'}
            </p>
          </div>

          <Link
            to="/log"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400"
          >
            <Dumbbell className="h-4 w-4" />
            Log workout
          </Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon={<Award className="h-4 w-4" />}
          label="Current best"
          value={`${formatNumber(sheet.currentBest)} ${workout.primaryMetricUnit}`}
        />
        <Stat
          icon={<Activity className="h-4 w-4" />}
          label="Total sessions"
          value={formatNumber(sheet.totalSessions)}
        />
        <Stat
          icon={<TrendingUp className="h-4 w-4" />}
          label="Improvement"
          value={sheet.improvementPercent == null ? '—' : `${formatNumber(sheet.improvementPercent)}%`}
        />
        <Stat
          icon={<Gauge className="h-4 w-4" />}
          label="Efficiency index"
          value={formatNumber(sheet.efficiencyIndex)}
        />
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-bold text-white">Performance trend</h2>
            <p className="mt-1 text-xs text-slate-500">
              {workout.primaryMetricName} · {workout.primaryMetricUnit}
            </p>
          </div>
          <span className="text-xs text-slate-500">
            {trend.length} recorded data points
          </span>
        </div>

        {trend.length > 0 ? (
          <>
            <div className="mt-5 h-52 w-full">
              <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible" preserveAspectRatio="none">
                {[20, 40, 60, 80].map((y) => (
                  <line
                    key={y}
                    x1="5"
                    y1={y}
                    x2="95"
                    y2={y}
                    stroke="currentColor"
                    className="text-slate-800"
                    strokeWidth="0.5"
                    strokeDasharray="2 2"
                  />
                ))}
                {trend.length > 1 && (
                  <polyline
                    points={chartPoints}
                    fill="none"
                    stroke="#34d399"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                )}
                {trend.map((point, index) => {
                  const x = trend.length <= 1 ? 50 : 8 + (index / (trend.length - 1)) * 84;
                  const y = 90 - ((Number(point.value) - min) / range) * 72;
                  return (
                    <circle
                      key={point.id || `${point.date}-${index}`}
                      cx={x}
                      cy={y}
                      r="1.8"
                      fill={point.isPb ? '#fbbf24' : '#34d399'}
                      stroke="#0f172a"
                      strokeWidth="0.8"
                    />
                  );
                })}
              </svg>
            </div>
            <div className="mt-2 flex justify-between text-[10px] text-slate-500">
              <span>{formatDate(trend[0].date)}</span>
              <span>{formatDate(trend[trend.length - 1].date)}</span>
            </div>
          </>
        ) : (
          <p className="py-12 text-center text-sm text-slate-500">
            Log sessions to see your performance trend here.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-white">Personal best timeline</h2>
            <p className="mt-1 text-xs text-slate-500">Your recorded best performances</p>
          </div>
          <Award className="h-5 w-5 text-amber-400" />
        </div>

        {sheet.pbTimeline?.length ? (
          <div className="space-y-3">
            {sheet.pbTimeline.map((item, index) => (
              <div
                key={`${item.performedAt}-${index}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-amber-500/10 p-2 text-amber-400">
                    <Award className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {formatNumber(item.value)} {workout.primaryMetricUnit}
                    </p>
                    <p className="text-xs text-slate-500">{formatDate(item.performedAt)}</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                  Personal best
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-6 text-center text-sm text-slate-500">
            No personal best recorded yet.
          </p>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
        <div className="flex items-center justify-between border-b border-slate-800 p-5">
          <div>
            <h2 className="font-bold text-white">Session history</h2>
            <p className="mt-1 text-xs text-slate-500">
              Individual records for this workout template
            </p>
          </div>
          <CalendarDays className="h-5 w-5 text-slate-400" />
        </div>

        {logs.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No sessions logged for this template yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-950/70 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Result</th>
                  <th className="px-5 py-3">Duration</th>
                  <th className="px-5 py-3">RPE</th>
                  <th className="px-5 py-3">Training load</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {logs.map((log) => (
                  <tr key={log.id} className="text-slate-300">
                    <td className="whitespace-nowrap px-5 py-4">
                      {formatDate(log.performedAt)}
                    </td>
                    <td className="px-5 py-4 font-semibold text-white">
                      {formatNumber(log.primaryValue)} {workout.primaryMetricUnit}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="h-3.5 w-3.5 text-slate-500" />
                        {log.durationMinutes} min
                      </span>
                    </td>
                    <td className="px-5 py-4">{log.rpe ?? '—'}</td>
                    <td className="px-5 py-4">{formatNumber(log.trainingLoad)}</td>
                    <td className="px-5 py-4">
                      {log.isPersonalBest ? (
                        <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold text-amber-400">
                          PB
                        </span>
                      ) : (
                        <span className="text-xs text-slate-500">Recorded</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

const Stat: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
}> = ({ icon, label, value }) => (
  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
    <div className="flex items-center gap-2 text-emerald-400">
      {icon}
      <span className="text-xs text-slate-400">{label}</span>
    </div>
    <p className="mt-3 break-words text-xl font-black text-white">{value}</p>
  </div>
);