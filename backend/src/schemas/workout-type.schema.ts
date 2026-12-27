import { z } from 'zod';

const customFieldSchema = z.object({
  name: z.string().trim().min(1).max(30),
  unit: z.string().max(20).optional().default(''),
  type: z.enum(['number', 'text', 'boolean']).optional().default('number'),
});

const customValueSchema = z.union([
  z.string(),
  z.number().finite(),
  z.boolean(),
  z.null(),
]);

const plannedSetSchema = z.object({
  setNumber: z.number().int().min(1),
  reps: z.number().min(0).optional().nullable(),
  weight: z.number().min(0).optional().nullable(),
  distance: z.number().min(0).optional().nullable(),
  durationSeconds: z.number().min(0).optional().nullable(),
  restSeconds: z.number().min(0).optional().nullable(),
  customValues: z.record(z.string(), customValueSchema).default({}),
});

const exerciseTemplateSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().trim().min(1).max(80),
  order: z.number().int().min(0).default(0),
  notes: z.string().max(300).optional().default(''),
  sets: z.array(plannedSetSchema).max(100).default([]),
});

export const createWorkoutTypeSchema = z.object({
  sportId: z.string().uuid('Invalid Sport ID'),
  linkedAimId: z.string().uuid('Invalid Aim ID').optional(),
  name: z.string().min(2).max(60),
  description: z.string().max(300).optional(),
  primaryMetricName: z.string().min(1).max(30),
  primaryMetricUnit: z.string().min(1).max(20),
  direction: z.enum(['HIGHER_IS_BETTER', 'LOWER_IS_BETTER']).default('HIGHER_IS_BETTER'),
  customFields: z.array(customFieldSchema).default([]),
  exerciseTemplates: z.array(exerciseTemplateSchema).max(100).default([]),
});

export const updateWorkoutTypeSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  description: z.string().max(300).optional().nullable(),
  primaryMetricName: z.string().min(1).max(30).optional(),
  primaryMetricUnit: z.string().min(1).max(20).optional(),
  direction: z.enum(['HIGHER_IS_BETTER', 'LOWER_IS_BETTER']).optional(),
  linkedAimId: z.string().uuid().optional().nullable(),
  customFields: z.array(customFieldSchema).optional(),
  exerciseTemplates: z.array(exerciseTemplateSchema).max(100).optional(),
});

export type CreateWorkoutTypeInput = z.infer<typeof createWorkoutTypeSchema>;
export type UpdateWorkoutTypeInput = z.infer<typeof updateWorkoutTypeSchema>;