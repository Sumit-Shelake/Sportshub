import React, { useState } from 'react';
import { X, Dumbbell, Plus, Trash2, Link as LinkIcon, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../api/client';
import type { Aim, CustomFieldDefinition, Direction, WorkoutType } from '../../types';
import { queryClient } from '../../queryClient';

interface WorkoutTypeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  aims: Aim[];
  initialWorkoutType?: WorkoutType | null;
}

export const WorkoutTypeModal: React.FC<WorkoutTypeModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  aims,
  initialWorkoutType,
}) => {
  const { activeSport } = useAuth();
  const [name, setName] = useState(initialWorkoutType?.name || '');
  const [description, setDescription] = useState(initialWorkoutType?.description || '');
  const [primaryMetricName, setPrimaryMetricName] = useState(initialWorkoutType?.primaryMetricName || 'Score');
  const [primaryMetricUnit, setPrimaryMetricUnit] = useState(initialWorkoutType?.primaryMetricUnit || 'pts');
  const [direction, setDirection] = useState<Direction>(initialWorkoutType?.direction || 'HIGHER_IS_BETTER');
  const [linkedAimId, setLinkedAimId] = useState<string>(initialWorkoutType?.linkedAimId || '');
  const [customFields, setCustomFields] = useState<CustomFieldDefinition[]>(
    initialWorkoutType?.customFields || []
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleAddCustomField = () => {
    setCustomFields([
      ...customFields,
      { name: '', unit: '', type: 'number' },
    ]);
  };

  const handleRemoveCustomField = (index: number) => {
    setCustomFields(customFields.filter((_, i) => i !== index));
  };

  const handleCustomFieldChange = (index: number, key: keyof CustomFieldDefinition, value: string) => {
    const updated = [...customFields];
    updated[index] = { ...updated[index], [key]: value };
    setCustomFields(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSport) {
      setError('Active sport is not selected.');
      return;
    }

    if (!name.trim() || !primaryMetricName.trim() || !primaryMetricUnit.trim()) {
      setError('Please fill all required metric fields.');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const sanitizedCustomFields = customFields
        .filter((f) => f.name && f.name.trim() !== '')
        .map((f) => ({
          name: f.name.trim(),
          unit: f.unit ? f.unit.trim() : undefined,
          type: f.type || 'number',
        }));

      const payload = {
        sportId: activeSport.id,
        linkedAimId: linkedAimId && linkedAimId.trim() !== '' ? linkedAimId : null,
        name: name.trim(),
        description: description && description.trim() !== '' ? description.trim() : null,
        primaryMetricName: primaryMetricName.trim(),
        primaryMetricUnit: primaryMetricUnit.trim(),
        direction,
        customFields: sanitizedCustomFields.length > 0 ? sanitizedCustomFields : null,
      };

      console.log('Submitting workout template payload:', payload);

      if (initialWorkoutType) {
        await apiClient.patch(`/workout-types/${initialWorkoutType.id}`, payload);
      } else {
        await apiClient.post('/workout-types', payload);
      }

      // Invalidate cache across all pages
      await queryClient.invalidateQueries({ queryKey: ['workout-types'] });
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Failed to save workout template:', err);
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Failed to save workout template.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-dark-900 border border-dark-800 w-full max-w-lg rounded-3xl p-6 md:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-dark-800 mb-6">
          <div className="flex items-center space-x-2.5 text-white font-bold text-lg">
            <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400">
              <Dumbbell className="w-5 h-5" />
            </div>
            <span>{initialWorkoutType ? 'Edit Workout Template' : 'Build Custom Workout Type'}</span>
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
              Workout / Exercise Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Fly 30m Sprint, Back Squat 1RM, Free Kick Drill"
              className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Link to Aim (Optional) */}
          {aims.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center space-x-1.5">
                <LinkIcon className="w-3.5 h-3.5 text-emerald-400" />
                <span>Link with Performance Aim (Auto-Syncs PB)</span>
              </label>
              <select
                value={linkedAimId}
                onChange={(e) => {
                  const aimId = e.target.value;
                  setLinkedAimId(aimId);
                  const selectedAim = aims.find((a) => a.id === aimId);
                  if (selectedAim) {
                    setPrimaryMetricName(selectedAim.metricName);
                    setPrimaryMetricUnit(selectedAim.unit);
                    setDirection(selectedAim.direction);
                  }
                }}
                className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">None (Independent Workout)</option>
                {aims.map((aim) => (
                  <option key={aim.id} value={aim.id}>
                    🎯 {aim.title} ({aim.metricName} in {aim.unit})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Primary Metric Name
              </label>
              <input
                type="text"
                required
                value={primaryMetricName}
                onChange={(e) => setPrimaryMetricName(e.target.value)}
                placeholder="e.g. Split Time, Weight"
                className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Primary Unit
              </label>
              <input
                type="text"
                required
                value={primaryMetricUnit}
                onChange={(e) => setPrimaryMetricUnit(e.target.value)}
                placeholder="e.g. s, kg, m, reps"
                className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
              Personal Best (PB) Direction
            </label>
            <select
              value={direction}
              onChange={(e) => setDirection(e.target.value as Direction)}
              className="w-full bg-dark-800 border border-dark-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="LOWER_IS_BETTER">Lower is Better (e.g. Faster sprint, reduced lap time)</option>
              <option value="HIGHER_IS_BETTER">Higher is Better (e.g. Heavy lift, higher jump, more reps)</option>
            </select>
          </div>

          {/* Dynamic Custom Fields Section */}
          <div className="pt-3 border-t border-dark-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Custom Metric Fields (Optional)
              </label>
              <button
                type="button"
                onClick={handleAddCustomField}
                className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center space-x-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Metric</span>
              </button>
            </div>

            {customFields.length === 0 ? (
              <p className="text-xs text-slate-500 italic">
                No custom sub-metrics added (e.g. Rest Seconds, Reps, Heart Rate).
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {customFields.map((field, idx) => (
                  <div key={idx} className="flex items-center space-x-2">
                    <input
                      type="text"
                      placeholder="Field Name (e.g. Reps)"
                      value={field.name}
                      onChange={(e) => handleCustomFieldChange(idx, 'name', e.target.value)}
                      className="flex-1 bg-dark-800 border border-dark-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <input
                      type="text"
                      placeholder="Unit (e.g. count)"
                      value={field.unit || ''}
                      onChange={(e) => handleCustomFieldChange(idx, 'unit', e.target.value)}
                      className="w-24 bg-dark-800 border border-dark-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomField(idx)}
                      className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 flex space-x-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-blue-500 hover:bg-blue-400 disabled:opacity-50 text-dark-950 font-bold py-3 rounded-xl transition-all shadow-lg shadow-blue-500/20 text-sm"
            >
              {isSubmitting ? 'Saving Template...' : initialWorkoutType ? 'Update Template' : 'Create Workout Template'}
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