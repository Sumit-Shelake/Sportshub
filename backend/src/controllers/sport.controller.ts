import { Response } from 'express';
import { prisma } from '../config/db';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { createSportSchema } from '../schemas/sport.schema';

// 1. GET ALL SPORTS FOR CURRENT ATHLETE
export const getMySports = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const sports = await prisma.athleteSport.findMany({
      where: { userId: String(userId) },
      orderBy: { createdAt: 'asc' },
      include: {
        _count: {
          select: {
            aims: true,
            workoutLogs: true,
            workoutTypes: true,
          },
        },
      },
    });

    res.status(200).json({
      status: 'success',
      data: { sports },
    });
  } catch (error) {
    console.error('❌ GetMySports Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch sports' });
  }
};

// 2. ADD A NEW SPORT
export const createSport = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const parsed = createSportSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { name, category, isActive } = parsed.data;

    const existing = await prisma.athleteSport.findFirst({
      where: {
        userId: String(userId),
        name: { equals: name.trim(), mode: 'insensitive' },
      },
    });

    if (existing) {
      res.status(409).json({
        status: 'error',
        message: `Sport "${name}" already exists in your profile.`,
      });
      return;
    }

    if (isActive) {
      await prisma.athleteSport.updateMany({
        where: { userId: String(userId) },
        data: { isActive: false },
      });
    }

    const newSport = await prisma.athleteSport.create({
      data: {
        userId: String(userId),
        name: name.trim(),
        category: category?.trim() || 'General',
        isActive: Boolean(isActive),
      },
    });

    res.status(201).json({
      status: 'success',
      message: 'Sport added successfully',
      data: { sport: newSport },
    });
  } catch (error) {
    console.error('❌ CreateSport Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to create sport' });
  }
};

// 3. SWITCH ACTIVE SPORT
export const switchActiveSport = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const sportId = req.params.sportId as string;

    if (!userId || !sportId) {
      res.status(400).json({ status: 'error', message: 'Sport ID is required' });
      return;
    }

    const targetSport = await prisma.athleteSport.findFirst({
      where: {
        id: String(sportId),
        userId: String(userId),
      },
    });

    if (!targetSport) {
      res.status(404).json({
        status: 'error',
        message: 'Sport not found in your profile',
      });
      return;
    }

    await prisma.$transaction([
      prisma.athleteSport.updateMany({
        where: { userId: String(userId) },
        data: { isActive: false },
      }),
      prisma.athleteSport.update({
        where: { id: String(sportId) },
        data: { isActive: true },
      }),
    ]);

    res.status(200).json({
      status: 'success',
      message: `Active sport switched to ${targetSport.name}`,
      data: {
        activeSportId: targetSport.id,
        activeSportName: targetSport.name,
      },
    });
  } catch (error) {
    console.error('❌ SwitchSport Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to switch active sport' });
  }
};

// 4. DELETE A SPORT
export const deleteSport = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const sportId = req.params.sportId as string;

    if (!userId || !sportId) {
      res.status(400).json({ status: 'error', message: 'Sport ID is required' });
      return;
    }

    const totalSports = await prisma.athleteSport.count({
      where: { userId: String(userId) },
    });

    if (totalSports <= 1) {
      res.status(400).json({
        status: 'error',
        message: 'You cannot delete your only sport. An athlete must have at least one sport.',
      });
      return;
    }

    const sportToDelete = await prisma.athleteSport.findFirst({
      where: {
        id: String(sportId),
        userId: String(userId),
      },
    });

    if (!sportToDelete) {
      res.status(404).json({ status: 'error', message: 'Sport not found' });
      return;
    }

    await prisma.athleteSport.delete({
      where: { id: String(sportId) },
    });

    if (sportToDelete.isActive) {
      const remainingSport = await prisma.athleteSport.findFirst({
        where: { userId: String(userId) },
      });
      if (remainingSport) {
        await prisma.athleteSport.update({
          where: { id: String(remainingSport.id) },
          data: { isActive: true },
        });
      }
    }

    res.status(200).json({
      status: 'success',
      message: `Sport "${sportToDelete.name}" and associated logs deleted successfully.`,
    });
  } catch (error) {
    console.error('❌ DeleteSport Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to delete sport' });
  }
};