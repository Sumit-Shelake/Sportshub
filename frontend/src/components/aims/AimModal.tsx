
import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Target,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient, getApiError } from '../../api/client';
import type { Aim, Direction } from '../../types';
import { queryClient } from '../../queryClient';

interface AimModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialAim?: Aim | null;
}

const today = new Date().toISOString().slice(0, 10);

export const AimModal: React.FC<AimModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialAim,
}) => {
  const { activeSport } = useAuth();

  const [title, setTitle] = useState('');
  const [metricName, setMetricName] = useState('');
  const [unit, setUnit] = useState('');
  const [direction, setDirection] = useState<Direction>('LOWER_IS_BETTER');
  const [baselineValue, setBaselineValue] = useState('');
  const [targetValue, setTargetValue] = useState('');
  const [deadline, setDeadline] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    setTitle(initialAim?.title ?? '');
    setMetricName(initialAim?.metricName ?? '');
    setUnit(initialAim?.unit ?? '');
    setDirection(initialAim?.direction ?? 'LOWER_IS_BETTER');
    setBaselineValue(initialAim?.baselineValue?.toString() ?? '');
    setTargetValue(initialAim?.targetValue?.toString() ?? '');
    setDeadline(initialAim?.deadline?.slice(0, 10) ?? '');
    setError(null);
  }, [isOpen, initialAim]);

  if (!isOpen) return null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const cleanTitle = title.trim();
    const cleanMetric = metricName.trim();
    const cleanUnit = unit.trim();
    const baseline = Number(baselineValue);
    const target = Number(targetValue);

    if (!activeSport) {
      setError('Please add or select a sport profile first.');
      return;
    }

    if (!cleanTitle || !cleanMetric || !cleanUnit) {
      setError('Please complete the aim title, metric name and unit.');
      return;
    }

    if (
      baselineValue.trim() === '' ||
      targetValue.trim() === '' ||
      !Number.isFinite(baseline) ||
      !Number.isFinite(target)
    ) {
      setError('Enter valid numeric baseline and target values.');
      return;
    }

    if (baseline === target) {
      setError('Baseline and target must be different.');
      return;
    }

    if (direction === 'LOWER_IS_BETTER' && target >= baseline) {
      setError('For this metric, the target must be lower than the baseline.');
      return;
    }

    if (direction === 'HIGHER_IS_BETTER' && target <= baseline) {
      setError('For this metric, the target must be higher than the baseline.');
      return;
    }

    if (deadline && deadline < today) {
      setError('Choose a target deadline today or in the future.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const payload = {
        sportId: activeSport.id,
        title: cleanTitle,
        metricName: cleanMetric,
        unit: cleanUnit,
        direction,
        baselineValue: baseline,
        targetValue: target,
        deadline: deadline
          ? new Date(`${deadline}T00:00:00`).toISOString()
          : null,
      };

      if (initialAim) {
        await apiClient.patch(`/aims/${initialAim.id}`, payload);
      } else {
        await apiClient.post('/aims', payload);
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['aims'] }),
        queryClient.invalidateQueries({ queryKey: ['daily-readiness'] }),
        queryClient.invalidateQueries({ queryKey: ['aim-progress'] }),
        queryClient.invalidateQueries({ queryKey: ['analytics-aim-progress'] }),
      ]);

      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(getApiError(err, 'Could not save this performance target.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10';

  const labelClass =
    'mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-800 bg-slate-900 p-5 shadow-2xl sm:p-7">
        <div className="mb-6 flex items-start justify-between border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2 text-emerald-400">
              <Target className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Performance planning
              </span>
            </div>
            <h2 className="mt-2 text-xl font-bold text-white">
              {initialAim ? 'Edit performance target' : 'Create a new target'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Define a measurable outcome and a realistic deadline.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close target form"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!activeSport && (
          <p className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-300">
            Select a sport profile before creating a target.
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className={labelClass}>Target title</label>
            <input
              required
              maxLength={120}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. Complete 5K in 22 minutes"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Metric name</label>
              <input
                required
                maxLength={60}
                value={metricName}
                onChange={(event) => setMetricName(event.target.value)}
                placeholder="e.g. 5K time"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Unit</label>
              <input
                required
                maxLength={20}
                value={unit}
                onChange={(event) => setUnit(event.target.value)}
                placeholder="e.g. minutes, kg, seconds"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>How should this metric improve?</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={direction === 'LOWER_IS_BETTER'}
                onClick={() => setDirection('LOWER_IS_BETTER')}
                className={`flex min-h-14 items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold transition ${
                  direction === 'LOWER_IS_BETTER'
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                    : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-600'
                }`}
              >
                <TrendingDown className="h-4 w-4" />
                Lower is better
              </button>
              <button
                type="button"
                aria-pressed={direction === 'HIGHER_IS_BETTER'}
                onClick={() => setDirection('HIGHER_IS_BETTER')}
                className={`flex min-h-14 items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold transition ${
                  direction === 'HIGHER_IS_BETTER'
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                    : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-600'
                }`}
              >
                <TrendingUp className="h-4 w-4" />
                Higher is better
              </button>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Lower: race time, completion time. Higher: weight lifted,
              distance, repetitions.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Current baseline</label>
              <input
                required
                type="number"
                step="any"
                value={baselineValue}
                onChange={(event) => setBaselineValue(event.target.value)}
                placeholder="e.g. 25"
                className={inputClass}
              />
            </div>
            <div>
              <label className={`${labelClass} text-emerald-300`}>
                Target value
              </label>
              <input
                required
                type="number"
                step="any"
                value={targetValue}
                onChange={(event) => setTargetValue(event.target.value)}
                placeholder="e.g. 22"
                className={`${inputClass} border-emerald-500/30 focus:border-emerald-400`}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="h-3.5 w-3.5" />
                Target deadline (optional)
              </span>
            </label>
            <input
              type="date"
              min={today}
              value={deadline}
              onChange={(event) => setDeadline(event.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !activeSport}
              className="rounded-xl bg-emerald-400 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting
                ? 'Saving target...'
                : initialAim
                  ? 'Save changes'
                  : 'Create performance target'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
