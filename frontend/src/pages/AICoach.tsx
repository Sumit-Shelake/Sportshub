
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  Clock3,
  RefreshCw,
  ShieldAlert,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ReadinessCard } from '../components/analytics/ReadinessCard';
import type { DailyReadiness } from '../types';

const formatDate = (value?: string) => {
  if (!value) return new Date().toLocaleDateString();
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? new Date().toLocaleDateString()
    : date.toLocaleDateString(undefined, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
};

const intensityAdvice: Record<string, string> = {
  REST: 'Keep today recovery-focused. Prioritise rest, gentle mobility and sleep.',
  LIGHT: 'Keep effort easy. Technique work, mobility or a relaxed session may fit.',
  MODERATE: 'A controlled training session may be appropriate. Avoid turning every session into a test.',
  HARD: 'A harder session may be considered if you feel well and your warm-up feels normal.',
  MAX: 'The readiness engine suggests a high-output day. Build up progressively and stop if you feel unwell.',
};

export const AICoach: React.FC = () => {
  const { activeSport } = useAuth();

  const readinessQuery = useQuery({
    queryKey: ['daily-readiness', activeSport?.id],
    queryFn: async () => {
      const response = await apiClient.get('/analytics/daily-readiness', {
        params: activeSport?.id ? { sportId: activeSport.id } : {},
      });
      return response.data?.data as DailyReadiness | null;
    },
    enabled: true,
    staleTime: 60_000,
    retry: 1,
  });

  const readiness = readinessQuery.data ?? null;
  const intensity = readiness?.suggestedIntensity ?? 'MODERATE';
  const score = Number(readiness?.readinessScore ?? 0);
  const breakdown = readiness?.breakdown;

  return (
    <div className="space-y-7 pb-8">
      <section className="relative overflow-hidden rounded-3xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 via-dark-900 to-dark-900 p-6 md:p-8">
        <div className="pointer-events-none absolute -right-12 -top-16 h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <BrainCircuit className="h-4 w-4" />
              ATHLETE PERFORMANCE ASSISTANT
            </div>
            <h1 className="text-3xl font-black tracking-tight text-white md:text-4xl">
              AI Coach
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
              Training guidance based on your logged workload, recent effort
              and active goals.
            </p>
            <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
              <CalendarDays className="h-4 w-4" />
              {formatDate(readiness?.date)}
              {activeSport?.name ? ` • ${activeSport.name}` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void readinessQuery.refetch()}
            disabled={readinessQuery.isFetching}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-dark-700 bg-dark-800 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-emerald-500/40 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${readinessQuery.isFetching ? 'animate-spin' : ''}`} />
            Refresh analysis
          </button>
        </div>
      </section>

      {readinessQuery.isLoading ? (
        <div className="animate-pulse rounded-3xl border border-dark-800 bg-dark-900 p-8">
          <div className="h-5 w-40 rounded bg-dark-800" />
          <div className="mt-4 h-8 w-64 rounded bg-dark-800" />
          <div className="mt-3 h-4 w-full max-w-xl rounded bg-dark-800" />
        </div>
      ) : readinessQuery.isError ? (
        <section className="rounded-2xl border border-red-500/20 bg-red-500/5 p-5">
          <div className="flex items-center gap-2 font-semibold text-red-300">
            <ShieldAlert className="h-5 w-5" />
            Could not load today's analysis
          </div>
          <p className="mt-2 text-sm text-slate-400">
            Check that the backend is running and your account is signed in.
            You can try refreshing the analysis.
          </p>
          <button
            type="button"
            onClick={() => void readinessQuery.refetch()}
            className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm font-semibold text-red-300 hover:bg-red-500/20"
          >
            Try again
          </button>
        </section>
      ) : (
        <>
          <ReadinessCard readiness={readiness} isLoading={false} />

          {readiness ? (
            <div className="grid gap-4 md:grid-cols-2">
              <section className="rounded-2xl border border-dark-800 bg-dark-900 p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
                  <Zap className="h-4 w-4 text-amber-400" />
                  Today's training direction
                </div>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-2xl font-black text-white">{intensity}</p>
                    <p className="mt-1 text-xs text-slate-500">Suggested intensity</p>
                  </div>
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-emerald-300">
                    <Activity className="h-6 w-6" />
                  </div>
                </div>
                <p className="mt-4 text-sm leading-6 text-slate-400">
                  {readiness.guidelineMessage || intensityAdvice[intensity]}
                </p>
                <p className="mt-3 text-xs leading-5 text-slate-500">
                  {intensityAdvice[intensity]}
                </p>
              </section>

              <section className="rounded-2xl border border-dark-800 bg-dark-900 p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
                  <TrendingUp className="h-4 w-4 text-sky-400" />
                  Training load context
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-dark-800/70 p-4">
                    <p className="text-xs text-slate-500">ACWR</p>
                    <p className="mt-1 text-2xl font-black text-white">
                      {Number(readiness.acwrValue || 0).toFixed(2)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-dark-800/70 p-4">
                    <p className="text-xs text-slate-500">Load zone</p>
                    <p className="mt-2 text-sm font-bold text-emerald-300">
                      {readiness.acwrZone || 'Not available'}
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-xs leading-5 text-slate-500">
                  Workload ratios are context signals, not a medical measure
                  of injury risk or a standalone readiness diagnosis.
                </p>
              </section>

              <section className="rounded-2xl border border-dark-800 bg-dark-900 p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
                  <Clock3 className="h-4 w-4 text-purple-400" />
                  Recent session
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-dark-800/70 p-4">
                    <p className="text-xs text-slate-500">Yesterday's RPE</p>
                    <p className="mt-1 text-2xl font-black text-white">
                      {breakdown?.yesterdayRpe ?? '—'}
                      <span className="ml-1 text-xs font-medium text-slate-500">/ 10</span>
                    </p>
                  </div>
                  <div className="rounded-xl bg-dark-800/70 p-4">
                    <p className="text-xs text-slate-500">Duration</p>
                    <p className="mt-1 text-2xl font-black text-white">
                      {breakdown?.yesterdayDuration ?? '—'}
                      <span className="ml-1 text-xs font-medium text-slate-500">min</span>
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-xs text-slate-500">
                  {breakdown?.yesterdayPbHit
                    ? 'A personal best was recorded in the latest session. Allow enough recovery after a high-effort effort.'
                    : 'Keep logging session duration and effort to improve the quality of future guidance.'}
                </p>
              </section>

              <section className="rounded-2xl border border-dark-800 bg-dark-900 p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
                  <Target className="h-4 w-4 text-emerald-400" />
                  Goal focus
                </div>
                <div className="mt-4 flex items-end justify-between gap-3">
                  <div>
                    <p className="text-3xl font-black text-white">
                      {breakdown?.activeAimCount ?? 0}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Active goals</p>
                  </div>
                  <CheckCircle2 className="mb-1 h-7 w-7 text-emerald-400" />
                </div>
                <p className="mt-4 text-sm leading-6 text-slate-400">
                  Keep your sessions connected to measurable goals. Review
                  goal progress in Performance Analytics and adjust targets
                  when your training data supports it.
                </p>
              </section>
            </div>
          ) : (
            <section className="rounded-2xl border border-dark-800 bg-dark-900 p-6">
              <h2 className="font-bold text-white">Your coaching data will appear here</h2>
              <p className="mt-2 text-sm text-slate-400">
                Start by adding a workout template and logging a few sessions.
                The readiness engine needs training history to provide useful
                context.
              </p>
            </section>
          )}
        </>
      )}

      <section className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <h2 className="text-sm font-bold text-amber-200">Training guidance, not medical advice</h2>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              This page provides training-context suggestions from recorded
              data. It cannot diagnose health conditions or confirm recovery.
              Consider sleep, soreness, stress and how you feel; stop exercise
              and seek qualified medical help if you experience concerning
              symptoms.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AICoach;
