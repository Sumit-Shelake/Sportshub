import { z } from 'zod';

export const createAchievementSchema = z.object({
  sportId: z.string().uuid('Invalid Sport ID'),
  title: z.string().min(2, 'Title must be at least 2 characters').max(100),
  competitionName: z.string().min(2, 'Competition name is required').max(150),
  level: z.enum(['CLUB', 'COLLEGE', 'DISTRICT', 'STATE', 'NATIONAL', 'INTERNATIONAL', 'OTHER']).default('DISTRICT'),
  eventDate: z.string().datetime().or(z.string().date()),
  positionOrMedal: z.string().max(50).optional(),
  officialRecordValue: z.string().max(30).optional(),
  notes: z.string().max(500).optional(),
});

export const updateAchievementSchema = z.object({
  title: z.string().min(2).max(100).optional(),
  competitionName: z.string().min(2).max(150).optional(),
  level: z.enum(['CLUB', 'COLLEGE', 'DISTRICT', 'STATE', 'NATIONAL', 'INTERNATIONAL', 'OTHER']).optional(),
  eventDate: z.string().datetime().or(z.string().date()).optional(),
  positionOrMedal: z.string().max(50).optional().nullable(),
  officialRecordValue: z.string().max(30).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

export type CreateAchievementInput = z.infer<typeof createAchievementSchema>;
export type UpdateAchievementInput = z.infer<typeof updateAchievementSchema>;