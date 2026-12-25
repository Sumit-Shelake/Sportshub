import { Request, Response, NextFunction } from 'express';

/**
 * Frontend forms send `null` (or "") for empty optional fields.
 * Zod `.optional()` rejects null, so every create/edit form with a blank field
 * failed with "Validation failed". Treat null/"" on create (POST) and on
 * profile edit (PATCH /profile) as "not provided".
 */
export const sanitizeBody = (req: Request, _res: Response, next: NextFunction): void => {
  const body = req.body;

  if (body && typeof body === 'object' && !Array.isArray(body)) {
    const isCreate = req.method === 'POST';
    const isProfilePatch = req.method === 'PATCH' && req.originalUrl.startsWith('/api/profile');

    if (isCreate || isProfilePatch) {
      for (const key of Object.keys(body)) {
        const value = body[key];
        if (value === null) {
          delete body[key];
        } else if (value === '' && (isCreate || ['gender', 'dateOfBirth', 'avatarUrl'].includes(key))) {
          delete body[key];
        }
      }
    }
  }

  next();
};
