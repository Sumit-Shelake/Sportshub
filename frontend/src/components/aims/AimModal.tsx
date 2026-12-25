import React, { useState } from 'react';
import { X, Target, Calendar, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react';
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

export const AimModal: React.FC<AimModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialAim,
}) => {
  const { activeSport } = useAuth();
  const [title, setTitle] = useState(initialAim?.title || '');
  const [metricName, setMetricName] = useState(initialAim?.metricName || '');
  const [unit, setUnit] = useState(initialAim?.unit || '');
  const [direction, setDirection] = useState<Direction>(initialAim?.direction || 'LOWER_IS_BETTER');
  const [baselineValue, setBaselineValue] = useState<string>(initialAim?.baselineValue?.toString() || '');
  const [targetValue, setTargetValue] = useState<string>(initialAim?.targetValue?.toString() || '');
  const [deadline, setDeadline] = useState(initialAim?.deadline ? initialAim.deadline.split('T')[0] : '');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSport) {
      setError('Koi active sport nahi mila. Pehle top bar se ek sport add/select karo.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const payload = {
        sportId: activeSport.id,
        title: title.trim(),
        metricName: metricName.trim(),
        unit: unit.trim(),
        direction,
        baselineValue: parseFloat(baselineValue),
        targetValue: parseFloat(targetValue),
        deadline: deadline ? new Date(deadline).toISOString() : null,
      };

      if (initialAim) {
        await apiClient.patch(`/aims/${initialAim.id}`, payload);
      } else {
        await apiClient.post('/aims', payload);
      }

      await queryClient.invalidateQueries({ queryKey: ['aims'] });
      await queryClient.invalidateQueries({ queryKey: ['daily-readiness'] });
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(getApiError(err, 'Failed to save Aim target.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-dark-900 border border-dark-800 w-full max-w-lg rounded-3xl p-6 md:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-dark-800 mb-6">
          <div className="flex items-center space-x-2.5 text-white font-bold text-lg">
            <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <Target className="w-5 h-5" />
            </div>
            <span>{initialAim ? 'Edit Performance Aim' : 'Set New Performance Aim'}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-dark-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center space-x-2.5 text-red-400 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              Aim Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Sub-11s 100m Sprint or 200kg Deadlift"
              className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Metric Name
              </label>
              <input
                type="text"
                required
                value={metricName}
                onChange={(e) => setMetricName(e.target.value)}
                placeholder="e.g. Time or Weight"
                className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Unit of Measure
              </label>
              <input
                type="text"
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="e.g. s, kg, m, reps"
                className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              Target Direction
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDirection('LOWER_IS_BETTER')}
                className={`p-3 rounded-xl border flex items-center justify-center space-x-2 text-xs font-bold transition-all ${
                  direction === 'LOWER_IS_BETTER'
                    ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                    : 'bg-dark-800 border-dark-700 text-slate-400 hover:text-white'
                }`}
              >
                <TrendingDown className="w-4 h-4" />
                <span>Lower is Better (Speed/Time)</span>
              </button>

              <button
                type="button"
                onClick={() => setDirection('HIGHER_IS_BETTER')}
                className={`p-3 rounded-xl border flex items-center justify-center space-x-2 text-xs font-bold transition-all ${
                  direction === 'HIGHER_IS_BETTER'
                    ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400'
                    : 'bg-dark-800 border-dark-700 text-slate-400 hover:text-white'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                <span>Higher is Better (Load/Reps)</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Baseline (Starting)
              </label>
              <input
                type="number"
                step="any"
                required
                value={baselineValue}
                onChange={(e) => setBaselineValue(e.target.value)}
                placeholder="e.g. 11.85"
                className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1.5">
                Target (Goal)
              </label>
              <input
                type="number"
                step="any"
                required
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                placeholder="e.g. 10.95"
                className="w-full bg-dark-800 border border-emerald-500/50 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center space-x-1">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span>Target Deadline (Optional)</span>
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="pt-3 flex space-x-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-dark-950 font-bold py-3 rounded-xl transition-all shadow-lg shadow-emerald-500/20 text-sm"
            >
              {isSubmitting ? 'Locking Aim...' : initialAim ? 'Update Aim' : 'Lock Aim Target'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 bg-dark-800 hover:bg-dark-700 text-slate-400 py-3 rounded-xl text-sm transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};