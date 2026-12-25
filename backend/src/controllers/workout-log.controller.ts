import { Request, Response } from 'express';
import { prisma } from '../config/prisma';

export const createWorkoutLog = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId || (req as any).user?.id;
    let {
      workoutTypeId,
      athleteSportId,
      sportId,
      loggedDate,
      durationMinutes,
      sessionRpe,
      primaryMetricValue,
      primaryValue,
      customValues,
      notes,
    } = req.body;

    const finalMetricValue = Number(primaryMetricValue ?? primaryValue ?? 0);
    const finalDuration = Number(durationMinutes);
    const finalRpe = Number(sessionRpe);
    const trainingLoad = Math.round(finalDuration * finalRpe); // Foster's Session-RPE

    // 1. Get Workout Type info
    const workoutType = await prisma.workoutType.findUnique({
      where: { id: workoutTypeId },
      include: { athleteSport: true, linkedAim: true },
    });

    if (!workoutType) {
      return res.status(404).json({ status: 'error', message: 'Workout template not found' });
    }

    const finalSportId = athleteSportId || sportId || workoutType.athleteSportId;

    // 2. Check for Personal Best (PB)
    const previousLogs = await prisma.workoutLog.findMany({
      where: { workoutTypeId },
      orderBy: { primaryMetricValue: 'desc' },
    });

    let isNewPB = false;
    if (previousLogs.length === 0) {
      isNewPB = true;
    } else {
      const topPrevious = Number(previousLogs[0].primaryMetricValue);
      // Higher is better by default unless specified
      if (finalMetricValue > topPrevious) {
        isNewPB = true;
      }
    }

    // 3. Create Log
    const log = await prisma.workoutLog.create({
      data: {
        workoutTypeId,
        athleteSportId: finalSportId,
        loggedDate: loggedDate ? new Date(loggedDate) : new Date(),
        durationMinutes: finalDuration,
        sessionRpe: finalRpe,
        trainingLoad,
        primaryMetricValue: finalMetricValue,
        customValues: customValues || {},
        isPersonalBest: isNewPB,
        notes: notes || null,
      },
      include: {
        workoutType: true,
      },
    });

    // 4. Update Linked Aim currentValue if linked
    if (workoutType.linkedAimId) {
      await prisma.aim.update({
        where: { id: workoutType.linkedAimId },
        data: { currentValue: finalMetricValue },
      });
    }

    return res.status(201).json({
      status: 'success',
      data: {
        log,
        isNewPB,
        isPersonalBest: isNewPB,
      },
    });
  } catch (error: any) {
    console.error('Create Workout Log Error:', error);
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to log workout' });
  }
};

export const getWorkoutLogs = async (req: Request, res: Response) => {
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

    const logs = await prisma.workoutLog.findMany({
      where: whereClause,
      include: { workoutType: true },
      orderBy: { loggedDate: 'desc' },
      take: 50,
    });

    return res.status(200).json({
      status: 'success',
      data: { logs },
    });
  } catch (error: any) {
    console.error('Get Workout Logs Error:', error);
    return res.status(500).json({ status: 'error', message: error.message || 'Failed to get logs' });
  }
};