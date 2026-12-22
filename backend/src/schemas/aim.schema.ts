import { z } from 'zod';

export const createAimSchema = z.object({
  sportId: z.string().uuid('Invalid Sport ID'),
  title: z.string().min(3, 'Aim title must be at least 3 characters').max(100),
  metricName: z.string().min(1, 'Metric name is required').max(50), // e.g., "Time", "Weight", "Distance"
  unit: z.string().min(1, 'Unit is required').max(20),             // e.g., "min", "kg", "sec"
  direction: z.enum(['HIGHER_IS_BETTER', 'LOWER_IS_BETTER']).default('HIGHER_IS_BETTER'),
  baselineValue: z.number().positive('Baseline value must be positive'),
  targetValue: z.number().positive('Target value must be positive'),
  deadline: z.string().datetime().or(z.string().date()),
});

export const updateAimSchema = z.object({
  title: z.string().min(3).max(100).optional(),
  targetValue: z.number().positive().optional(),
  deadline: z.string().datetime().or(z.string().date()).optional(),
  status: z.enum(['ACTIVE', 'ACHIEVED', 'PAUSED']).optional(),
});

export type CreateAimInput = z.infer<typeof createAimSchema>;
export type UpdateAimInput = z.infer<typeof updateAimSchema>;