import { Response } from 'express';
import { prisma } from '../config/db';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { createAimSchema, updateAimSchema } from '../schemas/aim.schema';

// Helper: Calculate accurate sports science % progress
export const calculateAimProgress = (
  baseline: number,
  currentBest: number | null,
  target: number,
  direction: 'HIGHER_IS_BETTER' | 'LOWER_IS_BETTER'
): number => {
  if (currentBest === null) return 0;

  let progress = 0;
  if (direction === 'HIGHER_IS_BETTER') {
    if (target <= baseline) return 100;
    progress = ((currentBest - baseline) / (target - baseline)) * 100;
  } else {
    // LOWER_IS_BETTER (e.g., 5K run time: baseline 26 mins, target 23 mins, current 24.5 mins)
    if (baseline <= target) return 100;
    progress = ((baseline - currentBest) / (baseline - target)) * 100;
  }

  // Clamp progress between 0% and 100% (rounded to 1 decimal)
  const clamped = Math.max(0, Math.min(100, progress));
  return Math.round(clamped * 10) / 10;
};

// 1. CREATE NEW AIM
export const createAim = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const parsed = createAimSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { sportId, title, metricName, unit, direction, baselineValue, targetValue, deadline } = parsed.data;

    // Verify sport belongs to this user
    const sport = await prisma.athleteSport.findFirst({
      where: { id: String(sportId), userId: String(userId) },
    });

    if (!sport) {
      res.status(404).json({ status: 'error', message: 'Sport not found in your profile' });
      return;
    }

    const aim = await prisma.aim.create({
      data: {
        userId: String(userId),
        sportId: String(sportId),
        title: title.trim(),
        metricName: metricName.trim(),
        unit: unit.trim(),
        direction,
        baselineValue,
        targetValue,
        currentBestValue: baselineValue, // Initially set to starting baseline
        deadline: new Date(deadline),
        status: 'ACTIVE',
      },
    });

    res.status(201).json({
      status: 'success',
      message: 'Aim created successfully',
      data: {
        aim: {
          ...aim,
          progressPercentage: 0,
        },
      },
    });
  } catch (error) {
    console.error('❌ CreateAim Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to create aim' });
  }
};

// 2. GET AIMS (For active sport or specific sport)
export const getAims = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { sportId } = req.query;

    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    let targetSportId = sportId as string | undefined;

    // If sportId is not passed in query, find athlete's currently active sport
    if (!targetSportId) {
      const activeSport = await prisma.athleteSport.findFirst({
        where: { userId: String(userId), isActive: true },
      });
      targetSportId = activeSport?.id;
    }

    if (!targetSportId) {
      res.status(200).json({ status: 'success', data: { aims: [] } });
      return;
    }

    const aims = await prisma.aim.findMany({
      where: {
        userId: String(userId),
        sportId: String(targetSportId),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        sport: {
          select: { name: true },
        },
      },
    });

    const now = new Date();

    const formattedAims = aims.map((aim) => {
      const progressPercentage = calculateAimProgress(
        aim.baselineValue,
        aim.currentBestValue,
        aim.targetValue,
        aim.direction
      );

      const deadlineDate = new Date(aim.deadline);
      const diffTime = deadlineDate.getTime() - now.getTime();
      const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      return {
        ...aim,
        progressPercentage,
        daysRemaining: daysRemaining >= 0 ? daysRemaining : 0,
        isOverdue: daysRemaining < 0 && aim.status === 'ACTIVE',
      };
    });

    res.status(200).json({
      status: 'success',
      data: { aims: formattedAims },
    });
  } catch (error) {
    console.error('❌ GetAims Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch aims' });
  }
};

// 3. UPDATE AIM
export const updateAim = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const aimId = req.params.aimId as string;

    if (!userId || !aimId) {
      res.status(400).json({ status: 'error', message: 'Aim ID is required' });
      return;
    }

    const parsed = updateAimSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const existingAim = await prisma.aim.findFirst({
      where: { id: String(aimId), userId: String(userId) },
    });

    if (!existingAim) {
      res.status(404).json({ status: 'error', message: 'Aim not found' });
      return;
    }

    const { deadline, ...rest } = parsed.data;

    const updatedAim = await prisma.aim.update({
      where: { id: String(aimId) },
      data: {
        ...rest,
        ...(deadline ? { deadline: new Date(deadline) } : {}),
      },
    });

    const progressPercentage = calculateAimProgress(
      updatedAim.baselineValue,
      updatedAim.currentBestValue,
      updatedAim.targetValue,
      updatedAim.direction
    );

    res.status(200).json({
      status: 'success',
      message: 'Aim updated successfully',
      data: {
        aim: {
          ...updatedAim,
          progressPercentage,
        },
      },
    });
  } catch (error) {
    console.error('❌ UpdateAim Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to update aim' });
  }
};

// 4. DELETE AIM
export const deleteAim = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const aimId = req.params.aimId as string;

    if (!userId || !aimId) {
      res.status(400).json({ status: 'error', message: 'Aim ID is required' });
      return;
    }

    const aim = await prisma.aim.findFirst({
      where: { id: String(aimId), userId: String(userId) },
    });

    if (!aim) {
      res.status(404).json({ status: 'error', message: 'Aim not found' });
      return;
    }

    await prisma.aim.delete({
      where: { id: String(aimId) },
    });

    res.status(200).json({
      status: 'success',
      message: 'Aim deleted successfully',
    });
  } catch (error) {
    console.error('❌ DeleteAim Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to delete aim' });
  }
};