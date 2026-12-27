
import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertCircle, Clock3, Flame, Trophy, Zap,
  Plus, Trash2, ListChecks,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient, getApiError } from '../../api/client';
import type { WorkoutType } from '../../types';
import { RpeSlider } from './RpeSlider';

interface Props {
  workoutTypes: WorkoutType[];
  onLogSuccess: () => void;
}

interface PlannedSet {
  setNumber: number;
  reps?: number;
  weight?: number;
  distance?: number;
  durationSeconds?: number;
  restSeconds?: number;
  customValues?: Record<string, string | number | boolean>;
}

interface ExerciseTemplate {
  id: string;
  name: string;
  order: number;
  notes?: string | null;
  sets: PlannedSet[];
}

type WorkoutTypeWithExercises = WorkoutType & {
  exerciseTemplates?: ExerciseTemplate[];
};

interface ActualSet {
  setNumber: number;
  reps?: number;
  weight?: number;
  distance?: number;
  durationSeconds?: number;
  restSeconds?: number;
  rpe?: number;
  completed: boolean;
  notes: string;
  customValues: Record<string, string | number | boolean>;
}

interface ActualExercise {
  exerciseId: string;
  name: string;
  order: number;
  notes: string;
  sets: ActualSet[];
}

const inputClass =
  'w-full rounded-xl border border-white/10 bg-[#0c1420] px-3.5 py-3 text-sm text-white outline-none transition focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10';

const toActualExercises = (
  templates: ExerciseTemplate[] = [],
): ActualExercise[] =>
  [...templates]
    .sort((a, b) => a.order - b.order)
    .map((exercise, index) => ({
      exerciseId: exercise.id,
      name: exercise.name,
      order: index,
      notes: exercise.notes || '',
      sets: (exercise.sets || []).map((set, setIndex) => ({
        setNumber: set.setNumber ?? setIndex + 1,
        reps: set.reps,
        weight: set.weight,
        distance: set.distance,
        durationSeconds: set.durationSeconds,
        restSeconds: set.restSeconds,
        completed: false,
        notes: '',
        customValues: set.customValues || {},
      })),
    }));

export const WorkoutLogForm: React.FC<Props> = ({
  workoutTypes,
  onLogSuccess,
}) => {
  const { activeSport } = useAuth();

  const [selectedWorkoutTypeId, setSelectedWorkoutTypeId] = useState('');
  const [primaryValue, setPrimaryValue] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [rpe, setRpe] = useState(6);
  const [performedAt, setPerformedAt] = useState(new Date().toLocaleDateString('en-CA'));
  const [customValues, setCustomValues] = useState<Record<string, string | number | boolean>>({});
  const [exerciseEntries, setExerciseEntries] = useState<ActualExercise[]>([]);
  const [notes, setNotes] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pbAlert, setPbAlert] = useState<string | null>(null);

  useEffect(() => {
    if (
      workoutTypes.length &&
      !workoutTypes.some((type) => type.id === selectedWorkoutTypeId)
    ) {
      setSelectedWorkoutTypeId(workoutTypes[0].id);
    }
  }, [workoutTypes, selectedWorkoutTypeId]);

  const selectedWorkoutType = workoutTypes.find(
    (type) => type.id === selectedWorkoutTypeId,
  ) as WorkoutTypeWithExercises | undefined;

  useEffect(() => {
    setExerciseEntries(
      toActualExercises(selectedWorkoutType?.exerciseTemplates || []),
    );
  }, [selectedWorkoutTypeId, workoutTypes]);

  const calculatedTrainingLoad = useMemo(
    () => Math.round((Number(durationMinutes) || 0) * rpe),
    [durationMinutes, rpe],
  );

  const updateCustomValue = (
    key: string,
    value: string | number | boolean,
  ) => {
    setCustomValues((current) => ({ ...current, [key]: value }));
  };

  const updateExerciseSet = (
    exerciseIndex: number,
    setIndex: number,
    key: 'reps' | 'weight' | 'distance' | 'durationSeconds' | 'restSeconds' | 'rpe',
    value: string,
  ) => {
    setExerciseEntries((current) =>
      current.map((exercise, index) =>
        index !== exerciseIndex
          ? exercise
          : {
              ...exercise,
              sets: exercise.sets.map((set, currentSetIndex) => {
                if (currentSetIndex !== setIndex) return set;
                return {
                  ...set,
                  [key]: value === '' ? undefined : Number(value),
                };
              }),
            },
      ),
    );
  };

  const toggleSetCompleted = (
    exerciseIndex: number,
    setIndex: number,
    completed: boolean,
  ) => {
    setExerciseEntries((current) =>
      current.map((exercise, index) =>
        index !== exerciseIndex
          ? exercise
          : {
              ...exercise,
              sets: exercise.sets.map((set, currentSetIndex) =>
                currentSetIndex === setIndex ? { ...set, completed } : set,
              ),
            },
      ),
    );
  };

  const updateSetNotes = (
    exerciseIndex: number,
    setIndex: number,
    value: string,
  ) => {
    setExerciseEntries((current) =>
      current.map((exercise, index) =>
        index !== exerciseIndex
          ? exercise
          : {
              ...exercise,
              sets: exercise.sets.map((set, currentSetIndex) =>
                currentSetIndex === setIndex ? { ...set, notes: value } : set,
              ),
            },
      ),
    );
  };

  const updateExerciseNotes = (exerciseIndex: number, value: string) => {
    setExerciseEntries((current) =>
      current.map((exercise, index) =>
        index === exerciseIndex ? { ...exercise, notes: value } : exercise,
      ),
    );
  };

  const addExerciseSet = (exerciseIndex: number) => {
    setExerciseEntries((current) =>
      current.map((exercise, index) =>
        index !== exerciseIndex
          ? exercise
          : {
              ...exercise,
              sets: [
                ...exercise.sets,
                {
                  setNumber: exercise.sets.length + 1,
                  completed: false,
                  notes: '',
                  customValues: {},
                },
              ],
            },
      ),
    );
  };

  const removeExerciseSet = (exerciseIndex: number, setIndex: number) => {
    setExerciseEntries((current) =>
      current.map((exercise, index) =>
        index !== exerciseIndex
          ? exercise
          : {
              ...exercise,
              sets: exercise.sets
                .filter((_, currentSetIndex) => currentSetIndex !== setIndex)
                .map((set, currentSetIndex) => ({
                  ...set,
                  setNumber: currentSetIndex + 1,
                })),
            },
      ),
    );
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

    const payload = {
      workoutTypeId: selectedWorkoutTypeId,
      performedAt: new Date(`${performedAt}T12:00:00`).toISOString(),
      primaryValue: metricValue,
      durationMinutes: duration,
      rpe,
      customValues: typedCustomValues,
      exerciseEntries: exerciseEntries.map((exercise, index) => ({
        exerciseId: exercise.exerciseId,
        name: exercise.name,
        order: index,
        notes: exercise.notes.trim() || undefined,
        sets: exercise.sets.map((set, setIndex) => ({
          setNumber: setIndex + 1,
          ...(set.reps != null ? { reps: set.reps } : {}),
          ...(set.weight != null ? { weight: set.weight } : {}),
          ...(set.distance != null ? { distance: set.distance } : {}),
          ...(set.durationSeconds != null ? { durationSeconds: set.durationSeconds } : {}),
          ...(set.restSeconds != null ? { restSeconds: set.restSeconds } : {}),
          ...(set.rpe != null ? { rpe: set.rpe } : {}),
          completed: set.completed,
          notes: set.notes.trim() || undefined,
          customValues: set.customValues || {},
        })),
      })),
      notes: notes.trim() || null,
    };

    try {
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
      setExerciseEntries(
        toActualExercises(selectedWorkoutType?.exerciseTemplates || []),
      );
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
            <p className="mt-1 text-xs text-slate-500">
              Record what you actually completed, exercise by exercise.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-400/15 bg-emerald-400/[0.07] px-4 py-2 text-right">
          <span className="block text-[9px] font-bold uppercase tracking-wider text-slate-400">
            Session load
          </span>
          <span className="text-xl font-black text-emerald-300">
            {calculatedTrainingLoad} <small className="text-xs font-medium text-slate-400">AU</small>
          </span>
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
          <label className="mb-2 block text-xs font-semibold text-slate-400">
            WORKOUT TEMPLATE
          </label>
          <select
            className={inputClass}
            value={selectedWorkoutTypeId}
            onChange={(e) => {
              setSelectedWorkoutTypeId(e.target.value);
              setCustomValues({});
              setPrimaryValue('');
            }}
            required
          >
            {workoutTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name} — {type.primaryMetricName} ({type.primaryMetricUnit})
              </option>
            ))}
          </select>
          {selectedWorkoutType?.description && (
            <p className="mt-2 text-xs text-slate-500">
              {selectedWorkoutType.description}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-xs font-semibold text-emerald-300">
              {selectedWorkoutType?.primaryMetricName || 'Performance value'} (
              {selectedWorkoutType?.primaryMetricUnit || 'unit'})
            </label>
            <input
              className={inputClass}
              type="number"
              step="any"
              value={primaryValue}
              onChange={(e) => setPrimaryValue(e.target.value)}
              placeholder="Enter result"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-400">
              SESSION DATE
            </label>
            <input
              className={inputClass}
              type="date"
              value={performedAt}
              onChange={(e) => setPerformedAt(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-400">
              <Clock3 size={14} /> DURATION (MINUTES)
            </label>
            <input
              className={inputClass}
              type="number"
              min={1}
              max={480}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              required
            />
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-black/10 p-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Calculated training load
            </span>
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
            <span className="rounded-lg bg-emerald-400/10 px-3 py-1.5 text-sm font-black text-emerald-300">
              {rpe}/10
            </span>
          </div>
          <RpeSlider value={rpe} onChange={setRpe} />
        </div>

        {exerciseEntries.length > 0 && (
          <div>
            <div className="mb-3">
              <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                <ListChecks size={17} className="text-emerald-300" />
                Exercise session details
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Update the planned values to match your actual completed sets.
                Tick each set when it is done.
              </p>
            </div>

            <div className="space-y-4">
              {exerciseEntries.map((exercise, exerciseIndex) => (
                <div
                  key={exercise.exerciseId}
                  className="rounded-2xl border border-white/[0.08] bg-black/15 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-white">
                        {exerciseIndex + 1}. {exercise.name}
                      </h4>
                      <p className="mt-1 text-[10px] text-slate-500">
                        {exercise.sets.length} sets planned
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => addExerciseSet(exerciseIndex)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/20 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-400/10"
                    >
                      <Plus size={13} /> Add set
                    </button>
                  </div>

                  <input
                    className={`${inputClass} mt-3`}
                    value={exercise.notes}
                    onChange={(e) => updateExerciseNotes(exerciseIndex, e.target.value)}
                    placeholder="Exercise notes (optional)"
                  />

                  <div className="mt-3 space-y-3">
                    {exercise.sets.map((set, setIndex) => (
                      <div
                        key={`${exercise.exerciseId}-${setIndex}`}
                        className={`rounded-xl border p-3 ${
                          set.completed
                            ? 'border-emerald-400/30 bg-emerald-400/[0.05]'
                            : 'border-white/[0.06] bg-white/[0.02]'
                        }`}
                      >
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-200">
                            <input
                              type="checkbox"
                              checked={set.completed}
                              onChange={(e) =>
                                toggleSetCompleted(exerciseIndex, setIndex, e.target.checked)
                              }
                              className="h-4 w-4 accent-emerald-400"
                            />
                            Set {set.setNumber} completed
                          </label>
                          <button
                            type="button"
                            disabled={exercise.sets.length === 1}
                            onClick={() => removeExerciseSet(exerciseIndex, setIndex)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-red-400/10 hover:text-red-400 disabled:opacity-25"
                            title="Remove set"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          <SetNumberField label="Reps" value={set.reps} onChange={(value) => updateExerciseSet(exerciseIndex, setIndex, 'reps', value)} />
                          <SetNumberField label="Weight (kg)" value={set.weight} onChange={(value) => updateExerciseSet(exerciseIndex, setIndex, 'weight', value)} />
                          <SetNumberField label="Distance (km)" value={set.distance} onChange={(value) => updateExerciseSet(exerciseIndex, setIndex, 'distance', value)} />
                          <SetNumberField label="Duration (sec)" value={set.durationSeconds} onChange={(value) => updateExerciseSet(exerciseIndex, setIndex, 'durationSeconds', value)} />
                          <SetNumberField label="Rest (sec)" value={set.restSeconds} onChange={(value) => updateExerciseSet(exerciseIndex, setIndex, 'restSeconds', value)} />
                          <SetNumberField label="Set RPE" value={set.rpe} onChange={(value) => updateExerciseSet(exerciseIndex, setIndex, 'rpe', value)} />
                        </div>

                        <input
                          className={`${inputClass} mt-2`}
                          value={set.notes}
                          onChange={(e) => updateSetNotes(exerciseIndex, setIndex, e.target.value)}
                          placeholder="Set notes (optional)"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {!!selectedWorkoutType?.customFields?.length && (
          <div>
            <div className="mb-3">
              <h3 className="text-sm font-bold text-white">Additional session metrics</h3>
              <p className="mt-1 text-xs text-slate-500">
                Fields configured in this workout template.
              </p>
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
          <label className="mb-2 block text-xs font-semibold text-slate-400">
            SESSION NOTES (OPTIONAL)
          </label>
          <textarea
            className={inputClass}
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="How did the session feel? Conditions, technique, recovery notes..."
          />
        </div>

        <button
          type="submit"
          disabled={isLoading || !primaryValue || !selectedWorkoutTypeId}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 py-3.5 text-sm font-extrabold text-[#07130f] shadow-lg shadow-emerald-400/10 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? <Activity size={17} className="animate-pulse" /> : <Zap size={17} />}
          {isLoading ? 'Saving session...' : 'Save training session'}
        </button>
      </form>
    </section>
  );
};

const SetNumberField: React.FC<{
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
