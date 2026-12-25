
import React from 'react';
import {
  Activity,
  Zap,
} from 'lucide-react';
import type { DailyReadiness } from '../../types';

interface ReadinessCardProps {
  readiness: DailyReadiness | null;
  isLoading: boolean;
}

const INTENSITY_CONFIG: Record<
  string,
  { label: string; badgeColor: string; bgGlow: string }
> = {
  REST: {
    label: 'Complete Rest / Active Recovery',
    badgeColor: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
    bgGlow: 'from-blue-500/5 to-transparent',
  },
  LIGHT: {
    label: 'Light Technical / Mobility Drill',
    badgeColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
    bgGlow: 'from-emerald-500/5 to-transparent',
  },
  MODERATE: {
    label: 'Moderate Working Capacity',
    badgeColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
    bgGlow: 'from-emerald-500/5 to-transparent',
  },
  HARD: {
    label: 'High Intensity / Targeted Output',
    badgeColor: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    bgGlow: 'from-amber-500/5 to-transparent',
  },
  MAX: {
    label: 'Maximal Effort / Peak Performance',
    badgeColor: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
    bgGlow: 'from-purple-500/5 to-transparent',
  },
};

export const ReadinessCard: React.FC<ReadinessCardProps> = ({
  readiness,
  isLoading,
}) => {
  if (isLoading) {
    return (
      <div className="p-6 bg-dark-900 border border-dark-800 rounded-3xl animate-pulse flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-4 w-32 bg-dark-800 rounded-md" />
          <div className="h-8 w-48 bg-dark-800 rounded-md" />
        </div>
        <div className="h-16 w-16 bg-dark-800 rounded-2xl" />
      </div>
    );
  }

  if (!readiness) {
    return (
      <div className="p-6 bg-dark-900 border border-dark-800 rounded-3xl">
        <h2 className="text-lg font-bold text-white">
          Daily Readiness
        </h2>
        <p className="text-sm text-slate-400 mt-2">
          No readiness data available. Start logging your workouts.
        </p>
      </div>
    );
  }

  const intensity =
    INTENSITY_CONFIG[readiness.suggestedIntensity] ??
    INTENSITY_CONFIG.MODERATE;

  const breakdown = readiness.breakdown ?? {
    yesterdayRpe: 0,
    yesterdayDuration: 0,
    yesterdayPbHit: false,
    activeAimCount: 0,
  };

  // API can return aimUrgency as an object instead of a string.
  const rawAimUrgency: unknown = readiness.aimUrgency;

  const aimData =
    rawAimUrgency !== null &&
    typeof rawAimUrgency === 'object'
      ? rawAimUrgency as {
          activeAims?: number;
          mostUrgentAim?: unknown;
          daysToDeadline?: number | null;
          progressPercent?: number;
        }
      : null;

  const urgencyLabel =
    typeof rawAimUrgency === 'string'
      ? rawAimUrgency
      : 'TRACKING';

  const activeAims =
    Number(aimData?.activeAims ?? breakdown.activeAimCount) || 0;

  const daysToDeadline = aimData?.daysToDeadline;

  const progressPercent = Number(aimData?.progressPercent);

  const mostUrgentAim =
    typeof aimData?.mostUrgentAim === 'string'
      ? aimData.mostUrgentAim
      : aimData?.mostUrgentAim &&
        typeof aimData.mostUrgentAim === 'object' &&
        'title' in aimData.mostUrgentAim &&
        typeof aimData.mostUrgentAim.title === 'string'
        ? aimData.mostUrgentAim.title
        : null;

  const rawScore = Number(readiness.readinessScore);
  const score = Number.isFinite(rawScore) ? rawScore : 0;

  const acwrValue = Number(readiness.acwrValue) || 0;

  let scoreColor =
    'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';

  if (score <= 4) {
    scoreColor =
      'text-red-400 border-red-500/30 bg-red-500/10';
  } else if (score <= 6) {
    scoreColor =
      'text-amber-400 border-amber-500/30 bg-amber-500/10';
  }

  return (
    <div
      className={`p-6 md:p-8 bg-gradient-to-br ${intensity.bgGlow} bg-dark-900 border border-dark-800 rounded-3xl shadow-2xl relative overflow-hidden space-y-6`}
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center flex-wrap gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              Dynamic Readiness Engine
            </span>

            <span
              className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${intensity.badgeColor}`}
            >
              {readiness.suggestedIntensity} INTENSITY
            </span>
          </div>

          <h2 className="text-xl md:text-2xl font-extrabold text-white">
            {intensity.label}
          </h2>

          <p className="text-sm text-slate-300 max-w-xl">
            {readiness.guidelineMessage ??
              'Maintain consistent training and monitor recovery.'}
          </p>
        </div>

        {/* Readiness Score */}
        <div className="flex items-center space-x-3 self-start md:self-auto">
          <div
            className={`w-16 h-16 md:w-20 md:h-20 rounded-2xl border flex flex-col items-center justify-center ${scoreColor}`}
          >
            <span className="text-2xl md:text-3xl font-black">
              {score}
            </span>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
              / 10 Score
            </span>
          </div>
        </div>
      </div>

      {/* Fatigue Breakdown */}
      <div className="pt-4 border-t border-dark-800 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">

        <div className="p-3 bg-dark-800/60 rounded-xl border border-dark-700/60">
          <span className="text-slate-400 block mb-0.5">
            ACWR Workload
          </span>
          <span className="font-extrabold text-white flex items-center gap-1">
            <Zap className="w-3.5 h-3.5 text-emerald-400" />
            {acwrValue.toFixed(2)} ({readiness.acwrZone ?? 'N/A'})
          </span>
        </div>

        <div className="p-3 bg-dark-800/60 rounded-xl border border-dark-700/60">
          <span className="text-slate-400 block mb-0.5">
            Yesterday Fatigue
          </span>
          <span className="font-extrabold text-white">
            RPE {breakdown.yesterdayRpe ?? 0} •{' '}
            {breakdown.yesterdayDuration ?? 0}m
          </span>
        </div>

        <div className="p-3 bg-dark-800/60 rounded-xl border border-dark-700/60">
          <span className="text-slate-400 block mb-0.5">
            Recent PB Exertion
          </span>
          <span
            className={`font-extrabold ${
              breakdown.yesterdayPbHit
                ? 'text-amber-400'
                : 'text-slate-300'
            }`}
          >
            {breakdown.yesterdayPbHit
              ? '🔥 High Exertion Hit'
              : 'Normal Load'}
          </span>
        </div>

        <div className="p-3 bg-dark-800/60 rounded-xl border border-dark-700/60">
          <span className="text-slate-400 block mb-0.5">
            Aim Target Urgency
          </span>

          <span className="font-extrabold text-white block">
            {urgencyLabel} Priority ({activeAims} active)
          </span>

          {typeof daysToDeadline === 'number' && (
            <span className="text-slate-400 block mt-1">
              {daysToDeadline} days to deadline
            </span>
          )}

          {Number.isFinite(progressPercent) && (
            <span className="text-emerald-400 block mt-1">
              {progressPercent}% progress
            </span>
          )}

          {mostUrgentAim && (
            <span className="text-slate-400 block mt-1 truncate">
              Goal: {mostUrgentAim}
            </span>
          )}
        </div>

      </div>
    </div>
  );
};
