import React, { useState, useEffect } from 'react';
import { PlusCircle, Clock, Zap, Trophy, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../api/client';
import type { WorkoutType } from '../../types';
import { RpeSlider } from './RpeSlider';

interface WorkoutLogFormProps {
  workoutTypes: WorkoutType[];
  onLogSuccess: () => void;
}

export const WorkoutLogForm: React.FC<WorkoutLogFormProps> = ({
  workoutTypes,
  onLogSuccess,
}) => {
  const { activeSport } = useAuth();
  const [selectedWorkoutTypeId, setSelectedWorkoutTypeId] = useState<string>('');
  const [primaryValue, setPrimaryValue] = useState<string>('');
  const [durationMinutes, setDurationMinutes] = useState<string>('45');
  const [rpe, setRpe] = useState<number>(6);
  const [performedAt, setPerformedAt] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<string>('');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pbAlert, setPbAlert] = useState<string | null>(null);

  // Auto-select first workout type if none selected
  useEffect(() => {
    if (workoutTypes.length > 0 && !selectedWorkoutTypeId) {
      setSelectedWorkoutTypeId(workoutTypes[0].id);
    }
  }, [workoutTypes, selectedWorkoutTypeId]);

  const selectedWorkoutType = workoutTypes.find((wt) => wt.id === selectedWorkoutTypeId);

  // Foster's Training Load (AU) = Duration * RPE
  const durationNum = parseFloat(durationMinutes) || 0;
  const calculatedTrainingLoad = Math.round(durationNum * rpe);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorkoutTypeId || !activeSport) return;

    setError(null);
    setPbAlert(null);
    setIsLoading(true);

    try {
      const payload = {
        workoutTypeId: selectedWorkoutTypeId,
        performedAt: new Date(performedAt).toISOString(),
        primaryValue: parseFloat(primaryValue),
        durationMinutes: durationNum,
        rpe,
        customValues,
        notes: notes || null,
      };

      const res = await apiClient.post('/workout-logs', payload);
      const result = res.data?.data ?? {};

      if (result.isNewPB) {
        setPbAlert(
          `🔥 NEW PERSONAL BEST! Logged ${result.log?.primaryValue ?? payload.primaryValue} ${selectedWorkoutType?.primaryMetricUnit}. Your record has been locked!`
        );
      }

      // Reset form primary input
      setPrimaryValue('');
      setNotes('');
      onLogSuccess();
    } catch (err: any) {
      setError(
        err.response?.data?.message || err.response?.data?.error || 'Failed to record workout session.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-dark-900 border border-dark-800 rounded-3xl p-6 md:p-8 shadow-2xl space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-dark-800">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <PlusCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">10-Second Daily Logger</h2>
            <p className="text-xs text-slate-400">Record performance value, duration & Foster's RPE load</p>
          </div>
        </div>

        {/* Live Foster's Internal Training Load Badge */}
        <div className="text-right">
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
            Session Load (Foster's AU)
          </span>
          <span className="text-lg font-extrabold text-emerald-400">
            {calculatedTrainingLoad} <span className="text-xs text-slate-400 font-normal">AU</span>
          </span>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center space-x-2.5 text-red-400 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {pbAlert && (
        <div className="p-4 rounded-xl bg-sports-purple/10 border border-sports-purple/30 flex items-center space-x-2.5 text-purple-300 text-sm font-semibold animate-pulse">
          <Trophy className="w-5 h-5 text-amber-400 flex-shrink-0" />
          <span>{pbAlert}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Workout Type Selector */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
            Select Exercise / Drill
          </label>
          <select
            value={selectedWorkoutTypeId}
            onChange={(e) => setSelectedWorkoutTypeId(e.target.value)}
            className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-3 text-sm text-white font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {workoutTypes.map((wt) => (
              <option key={wt.id} value={wt.id}>
                ⚡ {wt.name} ({wt.primaryMetricName} in {wt.primaryMetricUnit})
              </option>
            ))}
          </select>
        </div>

        {/* Primary Metric & Performed At Date */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1.5 flex items-center justify-between">
              <span>Primary Score ({selectedWorkoutType?.primaryMetricName || 'Value'})</span>
              <span className="text-[10px] text-slate-500 font-mono">[{selectedWorkoutType?.primaryMetricUnit || 'unit'}]</span>
            </label>
            <input
              type="number"
              step="any"
              required
              value={primaryValue}
              onChange={(e) => setPrimaryValue(e.target.value)}
              placeholder={`Enter ${selectedWorkoutType?.primaryMetricName || 'metric'} (e.g. 10.92 or 140)`}
              className="w-full bg-dark-800 border border-emerald-500/40 rounded-xl px-4 py-3 text-base font-bold text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              Performed Date
            </label>
            <input
              type="date"
              required
              value={performedAt}
              onChange={(e) => setPerformedAt(e.target.value)}
              className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Duration Input */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center space-x-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>Session Duration (Minutes)</span>
          </label>
          <input
            type="number"
            min={1}
            max={480}
            required
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
            placeholder="e.g. 60"
            className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        {/* RPE 1-10 Slider */}
        <RpeSlider value={rpe} onChange={(val) => setRpe(val)} />

        {/* Dynamic Custom Fields (if configured in template) */}
        {selectedWorkoutType?.customFields && selectedWorkoutType.customFields.length > 0 && (
          <div className="pt-3 border-t border-dark-800 space-y-3">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Sub-Metrics & Custom Data
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {selectedWorkoutType.customFields.map((field) => (
                <div key={field.name}>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    {field.name} {field.unit ? `(${field.unit})` : ''}
                  </label>
                  <input
                    type="text"
                    value={customValues[field.name] || ''}
                    onChange={(e) =>
                      setCustomValues({ ...customValues, [field.name]: e.target.value })
                    }
                    placeholder={`e.g. 5 reps / 120 bpm`}
                    className="w-full bg-dark-800 border border-dark-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Optional Notes */}
        <div>
          <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
            Coach / Athlete Notes (Optional)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Felt explosive off the blocks, slight wind resistance"
            className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading || !primaryValue}
          className="w-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-dark-950 font-bold py-3.5 rounded-2xl flex items-center justify-center space-x-2 transition-all shadow-lg shadow-emerald-500/20 active:scale-[0.98] text-sm"
        >
          <Zap className="w-4 h-4" />
          <span>{isLoading ? 'Recording Load & PB...' : 'Log Session (Calculate Load)'}</span>
        </button>
      </form>
    </div>
  );
};