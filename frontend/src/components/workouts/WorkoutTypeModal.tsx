
import React, { useEffect, useState } from 'react';
import {
  X, Dumbbell, Plus, Trash2, Link2, AlertCircle, Save,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient, getApiError } from '../../api/client';
import type { Aim, CustomFieldDefinition, Direction, WorkoutType } from '../../types';
import { queryClient } from '../../queryClient';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  aims: Aim[];
  initialWorkoutType?: WorkoutType | null;
}

const inputClass =
  'w-full rounded-xl border border-white/10 bg-[#0c1420] px-3.5 py-3 text-sm text-white placeholder:text-slate-600 outline-none transition focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10';

export const WorkoutTypeModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onSuccess,
  aims,
  initialWorkoutType,
}) => {
  const { activeSport } = useAuth();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [primaryMetricName, setPrimaryMetricName] = useState('Score');
  const [primaryMetricUnit, setPrimaryMetricUnit] = useState('pts');
  const [direction, setDirection] = useState<Direction>('HIGHER_IS_BETTER');
  const [linkedAimId, setLinkedAimId] = useState('');
  const [customFields, setCustomFields] = useState<CustomFieldDefinition[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    setName(initialWorkoutType?.name || '');
    setDescription(initialWorkoutType?.description || '');
    setPrimaryMetricName(initialWorkoutType?.primaryMetricName || 'Score');
    setPrimaryMetricUnit(initialWorkoutType?.primaryMetricUnit || 'pts');
    setDirection(initialWorkoutType?.direction || 'HIGHER_IS_BETTER');
    setLinkedAimId(initialWorkoutType?.linkedAimId || '');
    setCustomFields(initialWorkoutType?.customFields || []);
    setError(null);
  }, [isOpen, initialWorkoutType]);

  if (!isOpen) return null;

  const addField = () => {
    setCustomFields((current) => [...current, { name: '', unit: '', type: 'number' }]);
  };

  const updateField = (
    index: number,
    key: keyof CustomFieldDefinition,
    value: string,
  ) => {
    setCustomFields((current) =>
      current.map((field, i) =>
        i === index ? { ...field, [key]: value } : field,
      ),
    );
  };

  const removeField = (index: number) => {
    setCustomFields((current) => current.filter((_, i) => i !== index));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!activeSport) {
      setError('Please select an active sport first.');
      return;
    }

    if (!name.trim() || !primaryMetricName.trim() || !primaryMetricUnit.trim()) {
      setError('Workout name, primary metric and unit are required.');
      return;
    }

    const invalidField = customFields.some((field) => !field.name.trim());
    if (invalidField) {
      setError('Please enter a name for every custom field.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const payload = {
      sportId: activeSport.id,
      linkedAimId: linkedAimId || null,
      name: name.trim(),
      description: description.trim() || null,
      primaryMetricName: primaryMetricName.trim(),
      primaryMetricUnit: primaryMetricUnit.trim(),
      direction,
      customFields: customFields.map((field) => ({
        name: field.name.trim(),
        unit: field.unit?.trim() || undefined,
        type: field.type || 'number',
      })),
    };

    try {
      if (initialWorkoutType) {
        await apiClient.patch(`/workout-types/${initialWorkoutType.id}`, payload);
      } else {
        await apiClient.post('/workout-types', payload);
      }

      await queryClient.invalidateQueries({ queryKey: ['workout-types'] });
      onSuccess();
      onClose();
    } catch (err) {
      setError(getApiError(err, 'Unable to save workout template.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/10 bg-[#111b28] p-5 shadow-2xl md:p-7">
        <div className="mb-6 flex items-start justify-between border-b border-white/[0.07] pb-5">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300">
              <Dumbbell size={21} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {initialWorkoutType ? 'Edit workout template' : 'Build a workout template'}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Define your own metrics and tracking fields.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white" aria-label="Close">
            <X size={19} />
          </button>
        </div>

        {error && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-300">
            <AlertCircle size={17} />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-400">TEMPLATE NAME *</label>
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. 5K Tempo Run, Back Squat, Sprint Drills" required />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-400">DESCRIPTION</label>
            <textarea className={inputClass} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What does this workout track?" />
          </div>

          {aims.length > 0 && (
            <div>
              <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-400">
                <Link2 size={14} className="text-emerald-400" /> LINK TO PERFORMANCE GOAL
              </label>
              <select
                className={inputClass}
                value={linkedAimId}
                onChange={(e) => {
                  const id = e.target.value;
                  setLinkedAimId(id);
                  const aim = aims.find((item) => item.id === id);
                  if (aim) {
                    setPrimaryMetricName(aim.metricName);
                    setPrimaryMetricUnit(aim.unit);
                    setDirection(aim.direction);
                  }
                }}
              >
                <option value="">Independent template</option>
                {aims.map((aim) => (
                  <option key={aim.id} value={aim.id}>{aim.title}</option>
                ))}
              </select>
            </div>
          )}

          <div className="rounded-2xl border border-white/[0.07] bg-black/10 p-4">
            <h3 className="mb-3 text-sm font-bold text-white">Primary performance metric</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-xs text-slate-400">Metric name *</label>
                <input className={inputClass} value={primaryMetricName} onChange={(e) => setPrimaryMetricName(e.target.value)} placeholder="Time, Weight, Distance" required />
              </div>
              <div>
                <label className="mb-2 block text-xs text-slate-400">Unit *</label>
                <input className={inputClass} value={primaryMetricUnit} onChange={(e) => setPrimaryMetricUnit(e.target.value)} placeholder="sec, kg, km, reps" required />
              </div>
            </div>
            <div className="mt-3">
              <label className="mb-2 block text-xs text-slate-400">Personal best direction</label>
              <select className={inputClass} value={direction} onChange={(e) => setDirection(e.target.value as Direction)}>
                <option value="HIGHER_IS_BETTER">Higher is better (weight, distance, reps)</option>
                <option value="LOWER_IS_BETTER">Lower is better (time, pace)</option>
              </select>
            </div>
          </div>

          <div className="rounded-2xl border border-white/[0.07] p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white">Custom tracking fields</h3>
                <p className="mt-1 text-xs text-slate-500">Add any extra metric your sport needs.</p>
              </div>
              <button type="button" onClick={addField} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-400/15">
                <Plus size={14} /> Add field
              </button>
            </div>

            {customFields.length === 0 ? (
              <p className="rounded-xl border border-dashed border-white/10 p-5 text-center text-xs text-slate-500">
                No extra fields yet. Add reps, heart rate, sets, distance, surface, or any custom metric.
              </p>
            ) : (
              <div className="space-y-3">
                {customFields.map((field, index) => (
                  <div key={index} className="grid grid-cols-1 gap-2 rounded-xl bg-black/15 p-3 sm:grid-cols-[1.3fr_0.8fr_0.9fr_auto]">
                    <input className={inputClass} value={field.name} onChange={(e) => updateField(index, 'name', e.target.value)} placeholder="Field name" />
                    <input className={inputClass} value={field.unit || ''} onChange={(e) => updateField(index, 'unit', e.target.value)} placeholder="Unit (optional)" />
                    <select className={inputClass} value={field.type} onChange={(e) => updateField(index, 'type', e.target.value)}>
                      <option value="number">Number</option>
                      <option value="text">Text</option>
                      <option value="boolean">Yes / No</option>
                    </select>
                    <button type="button" onClick={() => removeField(index)} className="grid h-10 w-10 place-items-center rounded-lg text-slate-500 hover:bg-red-400/10 hover:text-red-400" aria-label="Remove field">
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-white/[0.07] pt-5 sm:flex-row">
            <button type="button" onClick={onClose} className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-slate-300 hover:bg-white/5">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-extrabold text-[#07130f] hover:bg-emerald-300 disabled:opacity-50">
              <Save size={16} />
              {isSubmitting ? 'Saving...' : initialWorkoutType ? 'Update template' : 'Create template'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
