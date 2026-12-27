
import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertCircle, CheckCircle2, Clock3, Flame, Trophy, Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient, getApiError } from '../../api/client';
import type { WorkoutType } from '../../types';
import { RpeSlider } from './RpeSlider';

interface Props {
  workoutTypes: WorkoutType[];
  onLogSuccess: () => void;
}

const inputClass =
  'w-full rounded-xl border border-white/10 bg-[#0c1420] px-3.5 py-3 text-sm text-white outline-none transition focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10';

export const WorkoutLogForm: React.FC<Props> = ({ workoutTypes, onLogSuccess }) => {
  const { activeSport } = useAuth();
  const [selectedWorkoutTypeId, setSelectedWorkoutTypeId] = useState('');
  const [primaryValue, setPrimaryValue] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [rpe, setRpe] = useState(6);
  const [performedAt, setPerformedAt] = useState(new Date().toLocaleDateString('en-CA'));
  const [customValues, setCustomValues] = useState<Record<string, string | number | boolean>>({});
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pbAlert, setPbAlert] = useState<string | null>(null);

  useEffect(() => {
    if (workoutTypes.length && !workoutTypes.some((type) => type.id === selectedWorkoutTypeId)) {
      setSelectedWorkoutTypeId(workoutTypes[0].id);
    }
  }, [workoutTypes, selectedWorkoutTypeId]);

  const selectedWorkoutType = workoutTypes.find((type) => type.id === selectedWorkoutTypeId);
  const calculatedTrainingLoad = useMemo(
    () => Math.round((Number(durationMinutes) || 0) * rpe),
    [durationMinutes, rpe],
  );

  const updateCustomValue = (key: string, value: string | number | boolean) => {
    setCustomValues((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedWorkoutTypeId || !activeSport) return;

    const metricValue = Number(primaryValue);
    const duration = Number(durationMinutes);

    if (!Number.isFinite(metricValue)) {
      setError('Enter a valid number for the primary metric.');
      return;
    }

    if (!Number.isFinite(duration) || duration <= 0 || duration > 480) {
      setError('Session duration must be between 1 and 480 minutes.');
      return;
    }

    setError(null);
    setPbAlert(null);
    setIsLoading(true);

    const typedCustomValues: Record<string, string | number | boolean> = {};

    selectedWorkoutType?.customFields?.forEach((field) => {
      const value = customValues[field.name];
      if (value === undefined || value === '') return;

      if (field.type === 'number') {
        const parsed = Number(value);
        if (Number.isFinite(parsed)) typedCustomValues[field.name] = parsed;
      } else if (field.type === 'boolean') {
        typedCustomValues[field.name] = Boolean(value);
      } else {
        typedCustomValues[field.name] = String(value);
      }
    });

    try {
      const payload = {
        workoutTypeId: selectedWorkoutTypeId,
        performedAt: new Date(`${performedAt}T12:00:00`).toISOString(),
        primaryValue: metricValue,
        durationMinutes: duration,
        rpe,
        customValues: typedCustomValues,
        notes: notes.trim() || null,
      };

      const response = await apiClient.post('/workout-logs', payload);
      const result = response.data?.data ?? {};

      if (result.isNewPB) {
        setPbAlert(
          `New personal best! ${result.log?.primaryValue ?? metricValue} ${selectedWorkoutType?.primaryMetricUnit || ''}`,
        );
      }

      setPrimaryValue('');
      setNotes('');
      setCustomValues({});
      onLogSuccess();
    } catch (err) {
      setError(getApiError(err, 'Failed to record workout session.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#152332] to-[#101722]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] p-5 md:p-6">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-300">
            <Activity size={21} />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Record training session</h2>
            <p className="mt-1 text-xs text-slate-500">Log the actual workout you completed.</p>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-400/15 bg-emerald-400/[0.07] px-4 py-2 text-right">
          <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">Session load</span>
          <span className="text-xl font-black text-emerald-300">{calculatedTrainingLoad} <small className="text-xs font-medium text-slate-400">AU</small></span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 p-5 md:p-6">
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300">
            <AlertCircle size={17} /> {error}
          </div>
        )}

        {pbAlert && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm font-semibold text-amber-200">
            <Trophy size={18} /> {pbAlert}
          </div>
        )}

        <div>
          <label className="mb-2 block text-xs font-semibold text-slate-400">WORKOUT TEMPLATE</label>
          <select className={inputClass} value={selectedWorkoutTypeId} onChange={(e) => {
            setSelectedWorkoutTypeId(e.target.value);
            setCustomValues({});
            setPrimaryValue('');
          }} required>
            {workoutTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name} — {type.primaryMetricName} ({type.primaryMetricUnit})
              </option>
            ))}
          </select>
          {selectedWorkoutType?.description && (
            <p className="mt-2 text-xs text-slate-500">{selectedWorkoutType.description}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-xs font-semibold text-emerald-300">
              {selectedWorkoutType?.primaryMetricName || 'Performance value'} ({selectedWorkoutType?.primaryMetricUnit || 'unit'})
            </label>
            <input className={inputClass} type="number" step="any" value={primaryValue} onChange={(e) => setPrimaryValue(e.target.value)} placeholder="Enter result" required />
          </div>
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-400">SESSION DATE</label>
            <input className={inputClass} type="date" value={performedAt} onChange={(e) => setPerformedAt(e.target.value)} required />
          </div>
          <div>
            <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-400">
              <Clock3 size={14} /> DURATION (MINUTES)
            </label>
            <input className={inputClass} type="number" min={1} max={480} value={durationMinutes} onChange={(e) => setDurationMinutes(e.target.value)} required />
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-black/10 p-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Calculated training load</span>
            <p className="mt-2 flex items-center gap-2 text-lg font-extrabold text-emerald-300">
              <Flame size={17} /> {calculatedTrainingLoad} AU
            </p>
            <p className="mt-1 text-[10px] text-slate-500">Duration × session RPE</p>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.06] bg-black/10 p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Session effort</h3>
              <p className="mt-1 text-xs text-slate-500">Rate how hard the session felt.</p>
            </div>
            <span className="rounded-lg bg-emerald-400/10 px-3 py-1.5 text-sm font-black text-emerald-300">{rpe}/10</span>
          </div>
          <RpeSlider value={rpe} onChange={setRpe} />
        </div>

        {!!selectedWorkoutType?.customFields?.length && (
          <div>
            <div className="mb-3">
              <h3 className="text-sm font-bold text-white">Additional session metrics</h3>
              <p className="mt-1 text-xs text-slate-500">Fields configured in this workout template.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {selectedWorkoutType.customFields.map((field) => (
                <div key={field.name} className="rounded-xl border border-white/[0.06] bg-black/10 p-3">
                  <label className="mb-2 block text-xs font-semibold text-slate-300">
                    {field.name} {field.unit ? `(${field.unit})` : ''}
                  </label>

                  {field.type === 'boolean' ? (
                    <label className="flex cursor-pointer items-center gap-3 py-2 text-sm text-slate-300">
                      <input
                        type="checkbox"
                        checked={Boolean(customValues[field.name] ?? false)}
                        onChange={(e) => updateCustomValue(field.name, e.target.checked)}
                        className="h-4 w-4 accent-emerald-400"
                      />
                      Yes / completed
                    </label>
                  ) : (
                    <input
                      className={inputClass}
                      type={field.type === 'number' ? 'number' : 'text'}
                      step={field.type === 'number' ? 'any' : undefined}
                      value={String(customValues[field.name] ?? '')}
                      onChange={(e) => updateCustomValue(field.name, e.target.value)}
                      placeholder={`Enter ${field.name.toLowerCase()}`}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="mb-2 block text-xs font-semibold text-slate-400">SESSION NOTES (OPTIONAL)</label>
          <textarea className={inputClass} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="How did the session feel? Conditions, technique, recovery notes..." />
        </div>

        <button type="submit" disabled={isLoading || !primaryValue || !selectedWorkoutTypeId} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 py-3.5 text-sm font-extrabold text-[#07130f] shadow-lg shadow-emerald-400/10 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50">
          {isLoading ? <Activity size={17} className="animate-pulse" /> : <Zap size={17} />}
          {isLoading ? 'Saving session...' : 'Save training session'}
        </button>
      </form>
    </section>
  );
};
