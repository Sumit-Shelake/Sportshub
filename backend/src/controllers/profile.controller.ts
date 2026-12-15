import { Response } from 'express';
import { prisma } from '../config/db';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { updateProfileSchema } from '../schemas/profile.schema';

// 1. GET FULL PROFILE DATA
export const getProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;

    const athlete = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        bio: true,
        dateOfBirth: true,
        gender: true,
        heightCm: true,
        weightKg: true,
        avatarUrl: true,
        isPrivate: true,
        createdAt: true,
        sports: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!athlete) {
      res.status(404).json({ status: 'error', message: 'Athlete not found' });
      return;
    }

    res.status(200).json({
      status: 'success',
      data: { profile: athlete },
    });
  } catch (error) {
    console.error('❌ GetProfile Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch profile' });
  }
};

// 2. UPDATE PROFILE DETAILS
export const updateProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const parsed = updateProfileSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { dateOfBirth, ...rest } = parsed.data;

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        ...rest,
        ...(dateOfBirth ? { dateOfBirth: new Date(dateOfBirth) } : {}),
      },
      select: {
        id: true,
        name: true,
        email: true,
        bio: true,
        dateOfBirth: true,
        gender: true,
        heightCm: true,
        weightKg: true,
        avatarUrl: true,
        isPrivate: true,
        updatedAt: true,
      },
    });

    res.status(200).json({
      status: 'success',
      message: 'Athlete profile updated successfully',
      data: { profile: updated },
    });
  } catch (error) {
    console.error('❌ UpdateProfile Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to update profile' });
  }
};