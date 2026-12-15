import { z } from 'zod';

export const createSportSchema = z.object({
  name: z.string().min(2, 'Sport name must be at least 2 characters').max(50),
  category: z.string().max(50).optional(), // e.g., "Endurance", "Strength", "Racket"
  isActive: z.boolean().optional().default(false),
});

export type CreateSportInput = z.infer<typeof createSportSchema>;