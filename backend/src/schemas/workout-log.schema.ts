import { z } from 'zod';

const customValueSchema = z.union([
  z.string(),
  z.number().finite(),
  z.boolean(),
  z.null(),
]);

const customValuesSchema = z
  .record(z.string(), customValueSchema)
  .default({});

const exerciseSetSchema = z.object({
  setNumber: z.number().int().min(1),
  reps: z.number().min(0).optional().nullable(),
  weight: z.number().min(0).optional().nullable(),
  distance: z.number().min(0).optional().nullable(),
  durationSeconds: z.number().min(0).optional().nullable(),
  restSeconds: z.number().min(0).optional().nullable(),
  rpe: z.number().int().min(1).max(10).optional().nullable(),
  completed: z.boolean().default(true),
  notes: z.string().max(300).optional().nullable(),
  customValues: customValuesSchema,
});

const exerciseEntrySchema = z.object({
  exerciseId: z.string().min(1).max(80),
  name: z.string().trim().min(1).max(80),
  order: z.number().int().min(0).default(0),
  notes: z.string().max(500).optional().nullable(),
  sets: z.array(exerciseSetSchema).max(100).default([]),
});

const exerciseEntriesSchema = z
  .array(exerciseEntrySchema)
  .max(100)
  .default([]);

export const createWorkoutLogSchema = z.object({
  workoutTypeId: z.string().uuid('Invalid Workout Type ID'),
  performedAt: z.string().datetime().or(z.string().date()).optional(),
  primaryValue: z.number().positive('Primary value must be positive'),
  customValues: customValuesSchema,
  exerciseEntries: exerciseEntriesSchema,
  durationMinutes: z.number().positive().max(1440),
  rpe: z.number().int().min(1).max(10),
  notes: z.string().max(500).optional(),
});

export const updateWorkoutLogSchema = z.object({
  primaryValue: z.number().positive().optional(),
  customValues: z.record(z.string(), customValueSchema).optional(),
  exerciseEntries: exerciseEntriesSchema.optional(),
  durationMinutes: z.number().positive().max(1440).optional(),
  rpe: z.number().int().min(1).max(10).optional(),
  performedAt: z.string().datetime().or(z.string().date()).optional(),
  notes: z.string().max(500).optional().nullable(),
});

export type CreateWorkoutLogInput = z.infer<typeof createWorkoutLogSchema>;
export type UpdateWorkoutLogInput = z.infer<typeof updateWorkoutLogSchema>;