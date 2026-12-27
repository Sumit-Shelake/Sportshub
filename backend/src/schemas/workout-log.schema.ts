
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

export const createWorkoutLogSchema = z.object({
  workoutTypeId: z.string().uuid('Invalid Workout Type ID'),
  performedAt: z.string().datetime().or(z.string().date()).optional(),
  primaryValue: z.number().positive('Primary value must be positive'),
  customValues: customValuesSchema,
  durationMinutes: z.number().positive('Duration must be positive').max(1440),
  rpe: z.number().int().min(1, 'RPE minimum is 1').max(10),
  notes: z.string().max(500).optional(),
});

export const updateWorkoutLogSchema = z.object({
  primaryValue: z.number().positive().optional(),
  customValues: z.record(z.string(), customValueSchema).optional(),
  durationMinutes: z.number().positive().max(1440).optional(),
  rpe: z.number().int().min(1).max(10).optional(),
  performedAt: z.string().datetime().or(z.string().date()).optional(),
  notes: z.string().max(500).optional().nullable(),
});

export type CreateWorkoutLogInput = z.infer<typeof createWorkoutLogSchema>;
export type UpdateWorkoutLogInput = z.infer<typeof updateWorkoutLogSchema>;
