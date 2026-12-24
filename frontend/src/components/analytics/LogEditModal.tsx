import React, { useState } from 'react';
import { X, Edit3, Trash2, AlertCircle } from 'lucide-react';
import type { WorkoutLog } from '../../types';
import { apiClient } from '../../api/client';
import { RpeSlider } from '../logger/RpeSlider';

interface LogEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  log: WorkoutLog | null;
  onSuccess: () => void;
}

export const LogEditModal: React.FC<LogEditModalProps> = ({
  isOpen,
  onClose,
  log,
  onSuccess,
}) => {
  if (!isOpen || !log) return null;

  const [primaryValue, setPrimaryValue] = useState<string>(log.primaryValue.toString());
  const [durationMinutes, setDurationMinutes] = useState<string>(log.durationMinutes.toString());
  const [rpe, setRpe] = useState<number>(log.rpe);
  const [notes, setNotes] = useState<string>(log.notes || '');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await apiClient.patch(`/workout-logs/${log.id}`, {
        primaryValue: parseFloat(primaryValue),
        durationMinutes: parseFloat(durationMinutes),
        rpe,
        notes: notes || null,
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to update log.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this log? Personal Bests and ACWR load will be automatically rolled back.')) return;

    try {
      await apiClient.delete(`/workout-logs/${log.id}`);
      onSuccess();
      onClose();
    } catch (err) {
      console.error('Failed to delete log:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-dark-900 border border-dark-800 w-full max-w-md rounded-3xl p-6 md:p-8 shadow-2xl relative">
        <div className="flex items-center justify-between pb-4 border-b border-dark-800 mb-6">
          <div className="flex items-center space-x-2 text-white font-bold text-lg">
            <Edit3 className="w-5 h-5 text-emerald-400" />
            <span>Edit Workout Session</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-dark-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center space-x-2 text-red-400 text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              Score ({log.workoutType?.primaryMetricName} in {log.workoutType?.primaryMetricUnit})
            </label>
            <input
              type="number"
              step="any"
              required
              value={primaryValue}
              onChange={(e) => setPrimaryValue(e.target.value)}
              className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              Duration (Minutes)
            </label>
            <input
              type="number"
              required
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <RpeSlider value={rpe} onChange={(val) => setRpe(val)} />

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              Notes
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="pt-3 flex space-x-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-dark-950 font-bold py-2.5 rounded-xl text-sm transition-all"
            >
              {isSubmitting ? 'Updating...' : 'Update & Recalculate PB'}
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="p-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl border border-red-500/30"
              title="Delete log"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};