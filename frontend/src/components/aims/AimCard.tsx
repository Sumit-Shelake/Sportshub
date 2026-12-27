
import React from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Edit2,
  Target,
  Trash2,
  Trophy,
} from 'lucide-react';

import type { Aim } from '../../types';
import { apiClient } from '../../api/client';

interface AimCardProps {
  aim: Aim;
  onEdit: (aim: Aim) => void;
  onRefresh: () => void;
}

export const AimCard: React.FC<AimCardProps> = ({
  aim,
  onEdit,
  onRefresh,
}) => {
  const daysRemaining = aim.deadline
    ? Math.ceil(
        (new Date(aim.deadline).getTime() - Date.now()) /
          (1000 * 60 * 60 * 24),
      )
    : null;

  const progress = Math.min(
    Math.max(Math.round(aim.progressPercent || 0), 0),
    100,
  );

  const handleDelete = async () => {
    if (!window.confirm(`Delete the goal "${aim.title}"?`)) return;

    try {
      await apiClient.delete(`/aims/${aim.id}`);
      onRefresh();
    } catch (error) {
      console.error('Failed to delete aim:', error);
      window.alert('Could not delete this goal. Please try again.');
    }
  };

  return (
    <article className="group rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#141f2c] to-[#101722] p-5 transition hover:border-emerald-400/25">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-emerald-400/15 bg-emerald-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-300">
              {aim.metricName} · {aim.unit}
            </span>

            {aim.isAchieved && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/20 bg-amber-400/10 px-2 py-1 text-[10px] font-bold text-amber-300">
                <CheckCircle2 size={12} />
                Achieved
              </span>
            )}
          </div>

          <h3 className="text-base font-bold text-white">{aim.title}</h3>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={() => onEdit(aim)}
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-white/[0.06] hover:text-emerald-300"
            aria-label={`Edit ${aim.title}`}
            title="Edit goal"
          >
            <Edit2 size={16} />
          </button>
          <button
            onClick={handleDelete}
            className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition hover:bg-red-400/10 hover:text-red-400"
            aria-label={`Delete ${aim.title}`}
            title="Delete goal"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-black/15 p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Baseline
          </span>
          <p className="mt-1 text-lg font-bold text-slate-200">
            {aim.baselineValue}
            <span className="ml-1 text-xs font-medium text-slate-500">{aim.unit}</span>
          </p>
        </div>

        <div className="rounded-xl bg-emerald-400/[0.06] p-3">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-emerald-300/70">
            Target
          </span>
          <p className="mt-1 text-lg font-bold text-emerald-300">
            {aim.targetValue}
            <span className="ml-1 text-xs font-medium text-emerald-300/60">{aim.unit}</span>
          </p>
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400">Goal progress</span>
          <span className="text-sm font-extrabold text-white">{progress}%</span>
        </div>

        <div
          className="h-2 overflow-hidden rounded-full bg-slate-800"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${aim.title} progress`}
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              aim.isAchieved ? 'bg-amber-400' : 'bg-emerald-400'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Trophy size={14} className="text-amber-400" />
          <span>Current best</span>
          <strong className="text-white">
            {aim.currentBestValue} {aim.unit}
          </strong>
        </div>

        {aim.deadline && (
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            {daysRemaining !== null && daysRemaining >= 0 ? (
              <Clock3 size={13} />
            ) : (
              <CalendarDays size={13} />
            )}
            <span>
              {daysRemaining !== null && daysRemaining >= 0
                ? `${daysRemaining} days left`
                : `Deadline: ${new Date(aim.deadline).toLocaleDateString()}`}
            </span>
          </div>
        )}
      </div>
    </article>
  );
};
