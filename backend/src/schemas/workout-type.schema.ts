import { z } from 'zod';

// Schema for each custom field inside the JSONB array
const customFieldSchema = z.object({
  name: z.string().min(1, 'Field name is required').max(30),
  unit: z.string().min(1, 'Field unit is required').max(20),
});

export const createWorkoutTypeSchema = z.object({
  sportId: z.string().uuid('Invalid Sport ID'),
  linkedAimId: z.string().uuid('Invalid Aim ID').optional(),
  name: z.string().min(2, 'Workout name must be at least 2 characters').max(60),
  description: z.string().max(300).optional(),
  primaryMetricName: z.string().min(1, 'Primary metric name is required').max(30),
  primaryMetricUnit: z.string().min(1, 'Primary metric unit is required').max(20),
  direction: z.enum(['HIGHER_IS_BETTER', 'LOWER_IS_BETTER']).default('HIGHER_IS_BETTER'),
  customFields: z.array(customFieldSchema).default([]),
});

export const updateWorkoutTypeSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  description: z.string().max(300).optional().nullable(),
  primaryMetricName: z.string().min(1).max(30).optional(),
  primaryMetricUnit: z.string().min(1).max(20).optional(),
  direction: z.enum(['HIGHER_IS_BETTER', 'LOWER_IS_BETTER']).optional(),
  linkedAimId: z.string().uuid().optional().nullable(),
  customFields: z.array(customFieldSchema).optional(),
});

export type CreateWorkoutTypeInput = z.infer<typeof createWorkoutTypeSchema>;
export type UpdateWorkoutTypeInput = z.infer<typeof updateWorkoutTypeSchema>;