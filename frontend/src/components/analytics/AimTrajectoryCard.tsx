
import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Target,
  TrendingUp,
} from 'lucide-react';
import type { AimProgressReport } from '../../types';

interface Props {
  aimReport: AimProgressReport;
}

export const AimTrajectoryCard: React.FC<Props> = ({ aimReport }) => {
  const progress = Math.min(Math.max(aimReport.progressPercent || 0, 0), 100);
  const isUrgent =
    aimReport.daysRemaining !== null &&
    aimReport.daysRemaining <= 14 &&
    !aimReport.isAchieved;

  return (
    <article className="rounded-2xl border border-white/[0.07] bg-[#111b28] p-5 transition hover:border-emerald-400/20">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/15 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
            <Target size={12} />
            {aimReport.metricName}
          </span>
          <h3 className="mt-3 text-sm font-bold text-white">{aimReport.title}</h3>
        </div>

        {aimReport.isAchieved ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-400/10 px-2.5 py-1.5 text-[10px] font-bold text-amber-300">
            <CheckCircle2 size={13} /> Achieved
          </span>
        ) : isUrgent ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-red-400/10 px-2.5 py-1.5 text-[10px] font-bold text-red-300">
            <AlertCircle size={13} /> Deadline near
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-400/10 px-2.5 py-1.5 text-[10px] font-bold text-blue-300">
            <TrendingUp size={13} /> In progress
          </span>
        )}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-black/15 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Current best</p>
          <p className="mt-1 text-lg font-black text-white">
            {aimReport.currentBestValue}
            <span className="ml-1 text-xs font-medium text-slate-500">{aimReport.unit}</span>
          </p>
        </div>
        <div className="rounded-xl bg-emerald-400/[0.06] p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300/70">Target</p>
          <p className="mt-1 text-lg font-black text-emerald-300">
            {aimReport.targetValue}
            <span className="ml-1 text-xs font-medium text-emerald-300/60">{aimReport.unit}</span>
          </p>
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400">Progress to target</span>
          <span className="text-sm font-black text-white">{progress}%</span>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-slate-800"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${aimReport.title} progress`}
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              aimReport.isAchieved ? 'bg-amber-400' : 'bg-emerald-400'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/[0.06] pt-4">
        <div>
          <p className="text-[10px] text-slate-500">Required weekly rate</p>
          <p className="mt-1 text-xs font-bold text-slate-200">
            {aimReport.requiredRatePerWeek !== null
              ? `${aimReport.requiredRatePerWeek} ${aimReport.unit}/week`
              : 'Flexible pace'}
          </p>
        </div>
        <div>
          <p className="text-[10px] text-slate-500">Time remaining</p>
          <p className={`mt-1 inline-flex items-center gap-1 text-xs font-bold ${
            isUrgent ? 'text-red-300' : 'text-slate-200'
          }`}>
            <Clock3 size={12} />
            {aimReport.daysRemaining !== null
              ? aimReport.daysRemaining >= 0
                ? `${aimReport.daysRemaining} days`
                : 'Deadline passed'
              : 'No deadline'}
          </p>
        </div>
      </div>

      {!aimReport.isAchieved && (
        <div className="mt-4 flex items-center gap-2 text-[10px] text-slate-500">
          <ArrowRight size={12} />
          Keep recording sessions to update this trajectory.
        </div>
      )}
    </article>
  );
};
