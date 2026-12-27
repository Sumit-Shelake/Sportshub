
import React, { useEffect, useState } from 'react';
import {
  X, Dumbbell, Plus, Trash2, Link2, AlertCircle, Save,
  ChevronUp, ChevronDown, Sparkles, ListChecks,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient, getApiError } from '../../api/client';
import type {
  Aim,
  CustomFieldDefinition,
  Direction,
  WorkoutType,
} from '../../types';
import { queryClient } from '../../queryClient';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  aims: Aim[];
  initialWorkoutType?: WorkoutType | null;
}

type FieldType = CustomFieldDefinition['type'];

interface ExerciseSetTemplate {
  setNumber: number;
  reps?: number;
  weight?: number;
  distance?: number;
  durationSeconds?: number;
  restSeconds?: number;
  customValues: Record<string, string | number | boolean>;
}

interface ExerciseTemplate {
  id: string;
  name: string;
  order: number;
  notes: string;
  sets: ExerciseSetTemplate[];
}

type WorkoutTypeWithExercises = WorkoutType & {
  exerciseTemplates?: ExerciseTemplate[];
};

const inputClass =
  'w-full rounded-xl border border-white/10 bg-[#0c1420] px-3.5 py-3 text-sm text-white placeholder:text-slate-600 outline-none transition focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10';

const FIELD_PRESETS: Array<{ name: string; unit: string; type: FieldType }> = [
  { name: 'Sets', unit: 'sets', type: 'number' },
  { name: 'Reps', unit: 'reps', type: 'number' },
  { name: 'Weight', unit: 'kg', type: 'number' },
  { name: 'Distance', unit: 'km', type: 'number' },
  { name: 'Pace', unit: 'min/km', type: 'text' },
  { name: 'Duration', unit: 'min', type: 'number' },
  { name: 'Rest', unit: 'sec', type: 'number' },
  { name: 'Heart Rate', unit: 'bpm', type: 'number' },
  { name: 'RPE', unit: '/10', type: 'number' },
  { name: 'Exercise', unit: '', type: 'text' },
  { name: 'Surface', unit: '', type: 'text' },
  { name: 'Completed', unit: '', type: 'boolean' },
];

const makeId = () =>
  `exercise-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const makeSet = (setNumber: number): ExerciseSetTemplate => ({
  setNumber,
  reps: 10,
  customValues: {},
});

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
  const [exercises, setExercises] = useState<ExerciseTemplate[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const existing = initialWorkoutType as WorkoutTypeWithExercises | null | undefined;

    setName(existing?.name || '');
    setDescription(existing?.description || '');
    setPrimaryMetricName(existing?.primaryMetricName || 'Score');
    setPrimaryMetricUnit(existing?.primaryMetricUnit || 'pts');
    setDirection(existing?.direction || 'HIGHER_IS_BETTER');
    setLinkedAimId(existing?.linkedAimId || '');
    setCustomFields(existing?.customFields || []);
    setExercises(
      (existing?.exerciseTemplates || []).map((exercise, index) => ({
        id: exercise.id || makeId(),
        name: exercise.name || '',
        order: exercise.order ?? index,
        notes: exercise.notes || '',
        sets: (exercise.sets || []).map((set, setIndex) => ({
          setNumber: set.setNumber ?? setIndex + 1,
          reps: set.reps,
          weight: set.weight,
          distance: set.distance,
          durationSeconds: set.durationSeconds,
          restSeconds: set.restSeconds,
          customValues: set.customValues || {},
        })),
      })),
    );
    setError(null);
  }, [isOpen, initialWorkoutType]);

  if (!isOpen) return null;

  const addField = () => {
    setCustomFields((current) => [...current, { name: '', unit: '', type: 'number' }]);
  };

  const addPreset = (preset: (typeof FIELD_PRESETS)[number]) => {
    const exists = customFields.some(
      (field) => field.name.trim().toLowerCase() === preset.name.toLowerCase(),
    );

    if (exists) {
      setError(`${preset.name} is already in your template.`);
      return;
    }

    setError(null);
    setCustomFields((current) => [...current, { ...preset }]);
  };

  const updateField = (
    index: number,
    key: keyof CustomFieldDefinition,
    value: string,
  ) => {
    setCustomFields((current) =>
      current.map((field, i) =>
        i === index
          ? { ...field, [key]: key === 'type' ? value as FieldType : value }
          : field,
      ),
    );
  };

  const removeField = (index: number) => {
    setCustomFields((current) => current.filter((_, i) => i !== index));
  };

  const moveField = (index: number, step: -1 | 1) => {
    setCustomFields((current) => {
      const target = index + step;
      if (target < 0 || target >= current.length) return current;
      const updated = [...current];
      [updated[index], updated[target]] = [updated[target], updated[index]];
      return updated;
    });
  };

  const addExercise = () => {
    setExercises((current) => [
      ...current,
      {
        id: makeId(),
        name: '',
        order: current.length,
        notes: '',
        sets: [makeSet(1), makeSet(2), makeSet(3)],
      },
    ]);
  };

  const updateExercise = (
    exerciseId: string,
    key: 'name' | 'notes',
    value: string,
  ) => {
    setExercises((current) =>
      current.map((exercise) =>
        exercise.id === exerciseId ? { ...exercise, [key]: value } : exercise,
      ),
    );
  };

  const removeExercise = (exerciseId: string) => {
    setExercises((current) =>
      current
        .filter((exercise) => exercise.id !== exerciseId)
        .map((exercise, index) => ({ ...exercise, order: index })),
    );
  };

  const moveExercise = (index: number, step: -1 | 1) => {
    setExercises((current) => {
      const target = index + step;
      if (target < 0 || target >= current.length) return current;

      const updated = [...current];
      [updated[index], updated[target]] = [updated[target], updated[index]];
      return updated.map((exercise, order) => ({ ...exercise, order }));
    });
  };

  const addSet = (exerciseId: string) => {
    setExercises((current) =>
      current.map((exercise) =>
        exercise.id === exerciseId
          ? {
              ...exercise,
              sets: [...exercise.sets, makeSet(exercise.sets.length + 1)],
            }
          : exercise,
      ),
    );
  };

  const removeSet = (exerciseId: string, setIndex: number) => {
    setExercises((current) =>
      current.map((exercise) =>
        exercise.id === exerciseId
          ? {
              ...exercise,
              sets: exercise.sets
                .filter((_, index) => index !== setIndex)
                .map((set, index) => ({ ...set, setNumber: index + 1 })),
            }
          : exercise,
      ),
    );
  };

  const updateSet = (
    exerciseId: string,
    setIndex: number,
    key: keyof ExerciseSetTemplate,
    rawValue: string,
  ) => {
    setExercises((current) =>
      current.map((exercise) =>
        exercise.id !== exerciseId
          ? exercise
          : {
              ...exercise,
              sets: exercise.sets.map((set, index) => {
                if (index !== setIndex) return set;
                const numericValue = rawValue === '' ? undefined : Number(rawValue);
                return {
                  ...set,
                  [key]: numericValue,
                };
              }),
            },
      ),
    );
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

    if (customFields.some((field) => !field.name.trim())) {
      setError('Please enter a name for every custom field.');
      return;
    }

    const fieldNames = customFields.map((field) => field.name.trim().toLowerCase());
    if (new Set(fieldNames).size !== fieldNames.length) {
      setError('Each custom field must have a unique name.');
      return;
    }

    if (exercises.some((exercise) => !exercise.name.trim())) {
      setError('Please enter a name for every exercise or remove the empty exercise.');
      return;
    }

    if (exercises.some((exercise) => exercise.sets.length === 0)) {
      setError('Every exercise must have at least one set.');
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
      exerciseTemplates: exercises.map((exercise, index) => ({
        id: exercise.id,
        name: exercise.name.trim(),
        order: index,
        notes: exercise.notes.trim() || undefined,
        sets: exercise.sets.map((set, setIndex) => ({
          setNumber: setIndex + 1,
          ...(set.reps != null ? { reps: set.reps } : {}),
          ...(set.weight != null ? { weight: set.weight } : {}),
          ...(set.distance != null ? { distance: set.distance } : {}),
          ...(set.durationSeconds != null ? { durationSeconds: set.durationSeconds } : {}),
          ...(set.restSeconds != null ? { restSeconds: set.restSeconds } : {}),
          customValues: set.customValues || {},
        })),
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
      <div className="max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-white/10 bg-[#111b28] p-5 shadow-2xl md:p-7">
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
                Configure exercises, sets and performance tracking.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-white"
            aria-label="Close"
          >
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
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-400">
                TEMPLATE NAME *
              </label>
              <input
                className={inputClass}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Strength Day A, 5K Tempo Run"
                required
              />
            </div>
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-400">
                DESCRIPTION
              </label>
              <input
                className={inputClass}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What does this workout track?"
              />
            </div>
          </div>

          {aims.length > 0 && (
            <div>
              <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-400">
                <Link2 size={14} className="text-emerald-400" />
                LINK TO PERFORMANCE GOAL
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
                <input
                  className={inputClass}
                  value={primaryMetricName}
                  onChange={(e) => setPrimaryMetricName(e.target.value)}
                  placeholder="Time, Weight, Distance"
                  required
                />
              </div>
              <div>
                <label className="mb-2 block text-xs text-slate-400">Unit *</label>
                <input
                  className={inputClass}
                  value={primaryMetricUnit}
                  onChange={(e) => setPrimaryMetricUnit(e.target.value)}
                  placeholder="sec, kg, km, reps"
                  required
                />
              </div>
            </div>
            <div className="mt-3">
              <label className="mb-2 block text-xs text-slate-400">
                Personal best direction
              </label>
              <select
                className={inputClass}
                value={direction}
                onChange={(e) => setDirection(e.target.value as Direction)}
              >
                <option value="HIGHER_IS_BETTER">Higher is better</option>
                <option value="LOWER_IS_BETTER">Lower is better</option>
              </select>
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.03] p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                  <ListChecks size={17} className="text-emerald-300" />
                  Exercise plan
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Add exercises and define the planned sets for each one.
                </p>
              </div>
              <button
                type="button"
                onClick={addExercise}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-300"
              >
                <Plus size={14} />
                Add exercise
              </button>
            </div>

            {exercises.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/10 p-6 text-center">
                <Dumbbell className="mx-auto h-8 w-8 text-slate-600" />
                <p className="mt-2 text-sm font-semibold text-slate-300">No exercises added</p>
                <p className="mt-1 text-xs text-slate-500">
                  You can still save a template without an exercise plan.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {exercises.map((exercise, exerciseIndex) => (
                  <div key={exercise.id} className="rounded-xl border border-white/10 bg-[#0c1420] p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-emerald-400/10 text-xs font-bold text-emerald-300">
                        {exerciseIndex + 1}
                      </span>
                      <input
                        className={`${inputClass} min-w-0 flex-1`}
                        value={exercise.name}
                        onChange={(e) => updateExercise(exercise.id, 'name', e.target.value)}
                        placeholder="Exercise name (e.g. Barbell Squat)"
                      />
                      <button
                        type="button"
                        disabled={exerciseIndex === 0}
                        onClick={() => moveExercise(exerciseIndex, -1)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-white/5 disabled:opacity-25"
                        aria-label="Move exercise up"
                      >
                        <ChevronUp size={17} />
                      </button>
                      <button
                        type="button"
                        disabled={exerciseIndex === exercises.length - 1}
                        onClick={() => moveExercise(exerciseIndex, 1)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-white/5 disabled:opacity-25"
                        aria-label="Move exercise down"
                      >
                        <ChevronDown size={17} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeExercise(exercise.id)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-red-400/10 hover:text-red-400"
                        aria-label="Remove exercise"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <input
                      className={`${inputClass} mt-3`}
                      value={exercise.notes}
                      onChange={(e) => updateExercise(exercise.id, 'notes', e.target.value)}
                      placeholder="Exercise instructions or notes (optional)"
                    />

                    <div className="mt-4 flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-300">
                        Planned sets ({exercise.sets.length})
                      </p>
                      <button
                        type="button"
                        onClick={() => addSet(exercise.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/20 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-400/10"
                      >
                        <Plus size={13} /> Add set
                      </button>
                    </div>

                    <div className="mt-2 space-y-2">
                      {exercise.sets.map((set, setIndex) => (
                        <div
                          key={`${exercise.id}-set-${setIndex}`}
                          className="grid grid-cols-2 gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 sm:grid-cols-5"
                        >
                          <div className="col-span-2 flex items-center justify-between sm:col-span-5">
                            <span className="text-[11px] font-bold text-emerald-300">
                              SET {setIndex + 1}
                            </span>
                            <button
                              type="button"
                              disabled={exercise.sets.length === 1}
                              onClick={() => removeSet(exercise.id, setIndex)}
                              className="text-slate-500 hover:text-red-400 disabled:opacity-25"
                              aria-label="Remove set"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>

                          <NumberField label="Reps" value={set.reps} onChange={(value) => updateSet(exercise.id, setIndex, 'reps', value)} />
                          <NumberField label="Weight (kg)" value={set.weight} onChange={(value) => updateSet(exercise.id, setIndex, 'weight', value)} />
                          <NumberField label="Distance (km)" value={set.distance} onChange={(value) => updateSet(exercise.id, setIndex, 'distance', value)} />
                          <NumberField label="Duration (sec)" value={set.durationSeconds} onChange={(value) => updateSet(exercise.id, setIndex, 'durationSeconds', value)} />
                          <NumberField label="Rest (sec)" value={set.restSeconds} onChange={(value) => updateSet(exercise.id, setIndex, 'restSeconds', value)} />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/[0.07] p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white">Additional tracking columns</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Add your own metrics to the session log.
                </p>
              </div>
              <button
                type="button"
                onClick={addField}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs font-bold text-emerald-300"
              >
                <Plus size={14} /> Custom column
              </button>
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
              {FIELD_PRESETS.map((preset) => {
                const added = customFields.some(
                  (field) => field.name.trim().toLowerCase() === preset.name.toLowerCase(),
                );
                return (
                  <button
                    key={preset.name}
                    type="button"
                    disabled={added}
                    onClick={() => addPreset(preset)}
                    className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-slate-300 hover:border-emerald-400/30 disabled:opacity-40"
                  >
                    {added ? '✓ ' : '+ '}{preset.name}
                  </button>
                );
              })}
            </div>

            {customFields.length > 0 && (
              <div className="space-y-2">
                {customFields.map((field, index) => (
                  <div
                    key={`${index}-${field.name}`}
                    className="grid grid-cols-1 gap-2 rounded-xl border border-white/[0.06] bg-black/15 p-3 sm:grid-cols-[1.2fr_0.75fr_0.9fr_auto]"
                  >
                    <input
                      className={inputClass}
                      value={field.name}
                      onChange={(e) => updateField(index, 'name', e.target.value)}
                      placeholder="Column name"
                    />
                    <input
                      className={inputClass}
                      value={field.unit || ''}
                      onChange={(e) => updateField(index, 'unit', e.target.value)}
                      placeholder="Unit"
                    />
                    <select
                      className={inputClass}
                      value={field.type}
                      onChange={(e) => updateField(index, 'type', e.target.value)}
                    >
                      <option value="number">Number</option>
                      <option value="text">Text</option>
                      <option value="boolean">Yes / No</option>
                    </select>
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => moveField(index, -1)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-white/5 disabled:opacity-25"
                      >
                        <ChevronUp size={16} />
                      </button>
                      <button
                        type="button"
                        disabled={index === customFields.length - 1}
                        onClick={() => moveField(index, 1)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-white/5 disabled:opacity-25"
                      >
                        <ChevronDown size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeField(index)}
                        className="rounded-lg p-2 text-slate-500 hover:bg-red-400/10 hover:text-red-400"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-white/[0.07] pt-5 sm:flex-row">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-slate-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-extrabold text-[#07130f] hover:bg-emerald-300 disabled:opacity-50"
            >
              <Save size={16} />
              {isSubmitting ? 'Saving...' : initialWorkoutType ? 'Update template' : 'Create template'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const NumberField: React.FC<{
  label: string;
  value?: number;
  onChange: (value: string) => void;
}> = ({ label, value, onChange }) => (
  <label className="block min-w-0">
    <span className="mb-1.5 block text-[10px] font-semibold text-slate-500">{label}</span>
    <input
      className={inputClass}
      type="number"
      min="0"
      step="any"
      value={value ?? ''}
      onChange={(event) => onChange(event.target.value)}
      placeholder="—"
    />
  </label>
);
