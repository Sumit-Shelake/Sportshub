// backend/src/controllers/aim.controller.ts
import { Request, Response } from 'express';
import { prisma } from '../config/prisma';

export const calculateAimProgress = (
  baseline: number,
  current: number,
  target: number,
  polarity: 'HIGHER_IS_BETTER' | 'LOWER_IS_BETTER' = 'HIGHER_IS_BETTER'
): number => {
  if (polarity === 'HIGHER_IS_BETTER') {
    const totalDiff = target - baseline;
    if (totalDiff <= 0) return current >= target ? 100 : 0;
    const gained = current - baseline;
    return Math.min(100, Math.max(0, Math.round((gained / totalDiff) * 100)));
  } else {
    // LOWER_IS_BETTER (e.g. running sprint time)
    const totalDiff = baseline - target;
    if (totalDiff <= 0) return current <= target ? 100 : 0;
    const dropped = baseline - current;
    return Math.min(100, Math.max(0, Math.round((dropped / totalDiff) * 100)));
  }
};

export const createAim = async (req: Request, res: Response) => {
  try {
    const authReq = req as any;
    const userId = authReq.user?.userId || authReq.user?.id;
    const { athleteSportId, sportId, title, targetMetricName, targetMetricUnit, targetValue, currentValue, baselineValue, metricPolarity, targetDate } = req.body;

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

    const aim = await prisma.aim.create({
      data: {
        athleteSportId: finalSportId,
        title: String(title).trim(),
        targetMetricName: String(targetMetricName).trim(),
        targetMetricUnit: String(targetMetricUnit).trim(),
        targetValue: Number(targetValue),
        currentValue: Number(currentValue) || 0,
        baselineValue: Number(baselineValue) || 0,
        metricPolarity: (metricPolarity as any) || 'HIGHER_IS_BETTER',
        targetDate: targetDate ? new Date(targetDate) : null,
      },
    });

    return res.status(201).json({
      status: 'success',
      data: { aim },
    });
  } catch (error: any) {
    console.error('Create Aim Error:', error);
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to create aim' });
  }
};

export const getAims = async (req: Request, res: Response) => {
  try {
    const authReq = req as any;
    const userId = authReq.user?.userId || authReq.user?.id;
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

    const aims = await prisma.aim.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
    });

    const enrichedAims = aims.map((aim) => ({
      ...aim,
      progressPercentage: calculateAimProgress(
        Number(aim.baselineValue),
        Number(aim.currentValue),
        Number(aim.targetValue),
        aim.metricPolarity as any
      ),
    }));

    return res.status(200).json({
      status: 'success',
      data: { aims: enrichedAims },
    });
  } catch (error: any) {
    console.error('Get Aims Error:', error);
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to get aims' });
  }
};

export const updateAim = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, targetMetricName, targetMetricUnit, targetValue, currentValue, baselineValue, metricPolarity, targetDate, isCompleted } = req.body;

    const dataToUpdate: any = {};
    if (title !== undefined) dataToUpdate.title = String(title).trim();
    if (targetMetricName !== undefined) dataToUpdate.targetMetricName = String(targetMetricName).trim();
    if (targetMetricUnit !== undefined) dataToUpdate.targetMetricUnit = String(targetMetricUnit).trim();
    if (targetValue !== undefined) dataToUpdate.targetValue = Number(targetValue);
    if (currentValue !== undefined) dataToUpdate.currentValue = Number(currentValue);
    if (baselineValue !== undefined) dataToUpdate.baselineValue = Number(baselineValue);
    if (metricPolarity !== undefined) dataToUpdate.metricPolarity = metricPolarity;
    if (targetDate !== undefined) dataToUpdate.targetDate = targetDate ? new Date(targetDate) : null;
    if (isCompleted !== undefined) dataToUpdate.isCompleted = Boolean(isCompleted);

    const updated = await prisma.aim.update({
      where: { id },
      data: dataToUpdate,
    });

    return res.status(200).json({
      status: 'success',
      data: { aim: updated },
    });
  } catch (error: any) {
    console.error('Update Aim Error:', error);
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to update aim' });
  }
};

export const deleteAim = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.aim.delete({ where: { id } });
    return res.status(200).json({
      status: 'success',
      message: 'Aim deleted successfully',
    });
  } catch (error: any) {
    console.error('Delete Aim Error:', error);
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to delete aim' });
  }
};