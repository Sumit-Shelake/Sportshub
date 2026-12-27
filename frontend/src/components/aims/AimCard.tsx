
import React, { useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Edit2,
  LoaderCircle,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  Trash2,
} from 'lucide-react';
import type { Aim } from '../../types';
import { apiClient, getApiError } from '../../api/client';

interface AimCardProps {
  aim: Aim;
  onEdit: (aim: Aim) => void;
  onRefresh: () => unknown;
}

const formatValue = (value: number, unit: string) =>
  `${Number(value.toFixed(2))} ${unit}`;

export const AimCard: React.FC<AimCardProps> = ({
  aim,
  onEdit,
  onRefresh,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const progress = Math.min(
    100,
    Math.max(0, Number(aim.progressPercent) || 0),
  );

  const daysRemaining = aim.deadline
    ? Math.ceil(
        (new Date(aim.deadline).getTime() - Date.now()) /
          (1000 * 60 * 60 * 24),
      )
    : null;

  const isOverdue = daysRemaining !== null && daysRemaining < 0;
  const isDueSoon =
    daysRemaining !== null && daysRemaining >= 0 && daysRemaining <= 7;

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Delete "${aim.title}"? This will remove this performance target.`,
    );

    if (!confirmed) return;

    setError(null);
    setIsDeleting(true);

    try {
      await apiClient.delete(`/aims/${aim.id}`);
      await onRefresh();
    } catch (err: unknown) {
      setError(getApiError(err, 'Could not delete this target.'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <article className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 transition hover:border-slate-700">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-sky-500/20 bg-sky-500/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-300">
              {aim.metricName} · {aim.unit}
            </span>
            {aim.isAchieved && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                Achieved
              </span>
            )}
          </div>

          <h3 className="break-words text-base font-bold text-white">
            {aim.title}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(aim)}
            aria-label={`Edit ${aim.title}`}
            title="Edit target"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            aria-label={`Delete ${aim.title}`}
            title="Delete target"
            className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
          >
            {isDeleting ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-slate-950/70 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Baseline
          </p>
          <p className="mt-1 break-words text-sm font-bold text-slate-200">
            {formatValue(aim.baselineValue, aim.unit)}
          </p>
        </div>
        <div className="rounded-xl bg-slate-950/70 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Current best
          </p>
          <p className="mt-1 break-words text-sm font-bold text-sky-300">
            {formatValue(aim.currentBestValue, aim.unit)}
          </p>
        </div>
        <div className="rounded-xl bg-emerald-500/5 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
            Target
          </p>
          <p className="mt-1 break-words text-sm font-bold text-emerald-300">
            {formatValue(aim.targetValue, aim.unit)}
          </p>
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400">
            Goal progress
          </span>
          <span className="text-sm font-black text-white">
            {Math.round(progress)}%
          </span>
        </div>

        <div
          className="h-2.5 overflow-hidden rounded-full bg-slate-800"
          role="progressbar"
          aria-valuenow={Math.round(progress)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${aim.title} progress`}
        >
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              aim.isAchieved ? 'bg-emerald-400' : 'bg-sky-400'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-500">
          {aim.direction === 'LOWER_IS_BETTER' ? (
            <TrendingDown className="h-3.5 w-3.5" />
          ) : (
            <TrendingUp className="h-3.5 w-3.5" />
          )}
          {aim.direction === 'LOWER_IS_BETTER'
            ? 'Lower value indicates improvement'
            : 'Higher value indicates improvement'}
        </div>
      </div>

      {aim.deadline && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-4">
          <span className="inline-flex items-center gap-2 text-xs text-slate-400">
            <CalendarDays className="h-3.5 w-3.5" />
            {new Date(aim.deadline).toLocaleDateString(undefined, {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </span>

          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
              aim.isAchieved
                ? 'text-emerald-300'
                : isOverdue
                  ? 'text-rose-300'
                  : isDueSoon
                    ? 'text-amber-300'
                    : 'text-slate-400'
            }`}
          >
            {aim.isAchieved ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <Clock3 className="h-3.5 w-3.5" />
            )}
            {aim.isAchieved
              ? 'Target completed'
              : isOverdue
                ? 'Deadline passed'
                : daysRemaining === 0
                  ? 'Due today'
                  : `${daysRemaining} days remaining`}
          </span>
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 p-2.5 text-xs text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}
    </article>
  );
};
