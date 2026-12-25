import { Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { createWorkoutLogSchema, updateWorkoutLogSchema } from '../schemas/workout-log.schema';
import { recalculatePBForWorkoutType } from '../services/pb.service';

// 1. CREATE DAILY WORKOUT LOG (10-Second Logger)
export const createWorkoutLog = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const parsed = createWorkoutLogSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { workoutTypeId, performedAt, primaryValue, customValues, durationMinutes, rpe, notes } = parsed.data;

    // Verify workout type belongs to user
    const workoutType = await prisma.workoutType.findFirst({
      where: { id: String(workoutTypeId), userId: String(userId) },
    });

    if (!workoutType) {
      res.status(404).json({ status: 'error', message: 'Workout type not found' });
      return;
    }

    // Auto-calculate Training Load (Foster's Session-RPE Method)
    const trainingLoad = durationMinutes * rpe;

    // Check if this is a new PB BEFORE saving
    const existingBest = await prisma.workoutLog.findFirst({
      where: { workoutTypeId: String(workoutTypeId) },
      orderBy: {
        primaryValue: workoutType.direction === 'HIGHER_IS_BETTER' ? 'desc' : 'asc',
      },
      select: { primaryValue: true },
    });

    const isNewPB = existingBest
      ? workoutType.direction === 'HIGHER_IS_BETTER'
        ? primaryValue > existingBest.primaryValue
        : primaryValue < existingBest.primaryValue
      : true; // First log is always a PB

    // Create the log
    const log = await prisma.workoutLog.create({
      data: {
        userId: String(userId),
        sportId: workoutType.sportId,
        workoutTypeId: String(workoutTypeId),
        performedAt: performedAt ? new Date(performedAt) : new Date(),
        primaryValue,
        customValues: customValues as unknown as Prisma.InputJsonValue,
        durationMinutes,
        rpe,
        trainingLoad,
        isPersonalBest: isNewPB,
        notes: notes?.trim() || null,
      },
    });

    // If new PB, reset old PB flags and update Aim
    if (isNewPB) {
      await recalculatePBForWorkoutType(String(workoutTypeId), String(userId));
    }

    res.status(201).json({
      status: 'success',
      message: isNewPB ? '🏆 New Personal Best! Workout logged successfully.' : 'Workout logged successfully.',
      data: {
        log,
        isNewPB,
        trainingLoad,
      },
    });
  } catch (error) {
    console.error('❌ CreateWorkoutLog Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to log workout' });
  }
};

// 2. GET WORKOUT LOGS (With Filters)
export const getWorkoutLogs = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { workoutTypeId, sportId, fromDate, toDate, limit, page } = req.query;

    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const take = Math.min(Number(limit) || 20, 100);
    const skip = ((Number(page) || 1) - 1) * take;

    const whereClause: Prisma.WorkoutLogWhereInput = {
      userId: String(userId),
      ...(workoutTypeId ? { workoutTypeId: String(workoutTypeId) } : {}),
      ...(sportId ? { sportId: String(sportId) } : {}),
      ...(fromDate || toDate
        ? {
            performedAt: {
              ...(fromDate ? { gte: new Date(String(fromDate)) } : {}),
              ...(toDate ? { lte: new Date(String(toDate)) } : {}),
            },
          }
        : {}),
    };

    const [logs, total] = await Promise.all([
      prisma.workoutLog.findMany({
        where: whereClause,
        orderBy: { performedAt: 'desc' },
        take,
        skip,
        include: {
          workoutType: {
            select: {
              id: true,
              name: true,
              primaryMetricName: true,
              primaryMetricUnit: true,
              direction: true,
            },
          },
          sport: {
            select: { id: true, name: true },
          },
        },
      }),
      prisma.workoutLog.count({ where: whereClause }),
    ]);

    res.status(200).json({
      status: 'success',
      data: {
        logs,
        pagination: {
          total,
          page: Number(page) || 1,
          limit: take,
          totalPages: Math.ceil(total / take),
        },
      },
    });
  } catch (error) {
    console.error('❌ GetWorkoutLogs Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch workout logs' });
  }
};

// 3. GET SINGLE WORKOUT LOG
export const getWorkoutLogById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const logId = req.params.id as string;

    if (!userId || !logId) {
      res.status(400).json({ status: 'error', message: 'Log ID is required' });
      return;
    }

    const log = await prisma.workoutLog.findFirst({
      where: { id: String(logId), userId: String(userId) },
      include: {
        workoutType: true,
        sport: { select: { id: true, name: true } },
      },
    });

    if (!log) {
      res.status(404).json({ status: 'error', message: 'Workout log not found' });
      return;
    }

    res.status(200).json({
      status: 'success',
      data: { log },
    });
  } catch (error) {
    console.error('❌ GetWorkoutLogById Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch workout log' });
  }
};

// 4. UPDATE WORKOUT LOG (With Reactive PB Recalculation)
export const updateWorkoutLog = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const logId = req.params.id as string;

    if (!userId || !logId) {
      res.status(400).json({ status: 'error', message: 'Log ID is required' });
      return;
    }

    const parsed = updateWorkoutLogSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const existingLog = await prisma.workoutLog.findFirst({
      where: { id: String(logId), userId: String(userId) },
    });

    if (!existingLog) {
      res.status(404).json({ status: 'error', message: 'Workout log not found' });
      return;
    }

    const { performedAt, customValues, durationMinutes, rpe, ...rest } = parsed.data;

    // Recalculate training load if duration or rpe changed
    const finalDuration = durationMinutes ?? existingLog.durationMinutes;
    const finalRpe = rpe ?? existingLog.rpe;
    const newTrainingLoad = finalDuration * finalRpe;

    const updated = await prisma.workoutLog.update({
      where: { id: String(logId) },
      data: {
        ...rest,
        ...(performedAt ? { performedAt: new Date(performedAt) } : {}),
        ...(customValues !== undefined
          ? { customValues: customValues as unknown as Prisma.InputJsonValue }
          : {}),
        ...(durationMinutes !== undefined ? { durationMinutes } : {}),
        ...(rpe !== undefined ? { rpe } : {}),
        trainingLoad: newTrainingLoad,
      },
    });

    // Reactive PB Recalculation after edit
    const pbResult = await recalculatePBForWorkoutType(existingLog.workoutTypeId, String(userId));

    res.status(200).json({
      status: 'success',
      message: 'Workout log updated successfully',
      data: {
        log: updated,
        pbRecalculated: true,
        currentPB: pbResult.newPB,
      },
    });
  } catch (error) {
    console.error('❌ UpdateWorkoutLog Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to update workout log' });
  }
};

// 5. DELETE WORKOUT LOG (With Reactive PB Recalculation!)
export const deleteWorkoutLog = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const logId = req.params.id as string;

    if (!userId || !logId) {
      res.status(400).json({ status: 'error', message: 'Log ID is required' });
      return;
    }

    const existingLog = await prisma.workoutLog.findFirst({
      where: { id: String(logId), userId: String(userId) },
    });

    if (!existingLog) {
      res.status(404).json({ status: 'error', message: 'Workout log not found' });
      return;
    }

    const wasPB = existingLog.isPersonalBest;
    const workoutTypeId = existingLog.workoutTypeId;

    // Delete the log
    await prisma.workoutLog.delete({
      where: { id: String(logId) },
    });

    // If deleted log was a PB, recalculate new PB from remaining logs
    let pbResult = { newPB: null as number | null, isImproved: false };
    if (wasPB) {
      pbResult = await recalculatePBForWorkoutType(workoutTypeId, String(userId));
    }

    res.status(200).json({
      status: 'success',
      message: wasPB
        ? 'PB log deleted. New PB recalculated from remaining logs.'
        : 'Workout log deleted successfully.',
      data: {
        deletedLogId: logId,
        wasPB,
        newPB: pbResult.newPB,
      },
    });
  } catch (error) {
    console.error('❌ DeleteWorkoutLog Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to delete workout log' });
  }
};

// 6. GET ALL PERSONAL BESTS (For Resume & Home Screen)
export const getPersonalBests = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { sportId } = req.query;

    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const pbs = await prisma.workoutLog.findMany({
      where: {
        userId: String(userId),
        isPersonalBest: true,
        ...(sportId ? { sportId: String(sportId) } : {}),
      },
      orderBy: { performedAt: 'desc' },
      include: {
        workoutType: {
          select: {
            id: true,
            name: true,
            primaryMetricName: true,
            primaryMetricUnit: true,
            direction: true,
          },
        },
        sport: {
          select: { id: true, name: true },
        },
      },
    });

    res.status(200).json({
      status: 'success',
      data: { personalBests: pbs },
    });
  } catch (error) {
    console.error('❌ GetPersonalBests Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch personal bests' });
  }
};