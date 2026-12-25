import { Request, Response } from 'express';
import { prisma } from '../config/prisma';

export const createWorkoutType = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    let { athleteSportId, sportId, name, primaryMetricName, primaryMetricUnit, customFields, linkedAimId } = req.body;

    let finalSportId = athleteSportId || sportId;
    if (!finalSportId) {
      const primarySport = await prisma.athleteSport.findFirst({
        where: { athleteProfile: { userId } },
        orderBy: { isPrimary: 'desc' },
      });
      if (!primarySport) {
        return res.status(400).json({ status: 'error', message: 'No sport found for athlete.' });
      }
      finalSportId = primarySport.id;
    }

    const workoutType = await prisma.workoutType.create({
      data: {
        athleteSportId: finalSportId,
        name: name.trim(),
        primaryMetricName: primaryMetricName.trim(),
        primaryMetricUnit: primaryMetricUnit.trim(),
        customFields: customFields || [],
        linkedAimId: linkedAimId && linkedAimId !== '' ? linkedAimId : null,
      },
    });

    return res.status(201).json({
      status: 'success',
      data: { workoutType },
    });
  } catch (error: any) {
    console.error('Create Workout Type Error:', error);
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to create workout template' });
  }
};

export const getWorkoutTypes = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    const { athleteSportId, sportId } = req.query;
    const targetSportId = (athleteSportId || sportId) as string;

    const whereClause: any = {
      athleteSport: {
        athleteProfile: { userId },
      },
    };

    if (targetSportId) {
      whereClause.athleteSportId = targetSportId;
    }

    const workoutTypes = await prisma.workoutType.findMany({
      where: whereClause,
      include: { linkedAim: true },
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({
      status: 'success',
      data: { workoutTypes },
    });
  } catch (error: any) {
    console.error('Get Workout Types Error:', error);
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to get workout templates' });
  }
};