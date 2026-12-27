import { Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import {
  createWorkoutLogSchema,
  updateWorkoutLogSchema,
} from '../schemas/workout-log.schema';
import { recalculatePBForWorkoutType } from '../services/pb.service';

// 1. CREATE WORKOUT SESSION
export const createWorkoutLog = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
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

    const {
      workoutTypeId,
      performedAt,
      primaryValue,
      customValues,
      exerciseEntries,
      durationMinutes,
      rpe,
      notes,
    } = parsed.data;

    const workoutType = await prisma.workoutType.findFirst({
      where: {
        id: workoutTypeId,
        userId: String(userId),
      },
    });

    if (!workoutType) {
      res.status(404).json({
        status: 'error',
        message: 'Workout type not found',
      });
      return;
    }

    const trainingLoad = durationMinutes * rpe;

    const existingBest = await prisma.workoutLog.findFirst({
      where: {
        workoutTypeId,
        userId: String(userId),
      },
      orderBy: {
        primaryValue:
          workoutType.direction === 'HIGHER_IS_BETTER' ? 'desc' : 'asc',
      },
      select: {
        primaryValue: true,
      },
    });

    const isNewPB = existingBest
      ? workoutType.direction === 'HIGHER_IS_BETTER'
        ? primaryValue > existingBest.primaryValue
        : primaryValue < existingBest.primaryValue
      : true;

    const log = await prisma.workoutLog.create({
      data: {
        userId: String(userId),
        sportId: workoutType.sportId,
        workoutTypeId,
        performedAt: performedAt ? new Date(performedAt) : new Date(),
        primaryValue,
        customValues: customValues as unknown as Prisma.InputJsonValue,
        exerciseEntries:
          exerciseEntries as unknown as Prisma.InputJsonValue,
        durationMinutes,
        rpe,
        trainingLoad,
        isPersonalBest: isNewPB,
        notes: notes?.trim() || null,
      },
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
      },
    });

    if (isNewPB) {
      await recalculatePBForWorkoutType(workoutTypeId, String(userId));
    }

    res.status(201).json({
      status: 'success',
      message: isNewPB
        ? 'New Personal Best! Workout logged successfully.'
        : 'Workout logged successfully.',
      data: {
        log,
        isNewPB,
        trainingLoad,
      },
    });
  } catch (error) {
    console.error('CreateWorkoutLog Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to log workout',
    });
  }
};

// 2. GET WORKOUT LOGS
export const getWorkoutLogs = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { workoutTypeId, sportId, fromDate, toDate, limit, page } = req.query;

    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const take = Math.min(Math.max(Number(limit) || 20, 1), 100);
    const currentPage = Math.max(Number(page) || 1, 1);
    const skip = (currentPage - 1) * take;

    const whereClause: Prisma.WorkoutLogWhereInput = {
      userId: String(userId),
      ...(workoutTypeId ? { workoutTypeId: String(workoutTypeId) } : {}),
      ...(sportId ? { sportId: String(sportId) } : {}),
      ...(fromDate || toDate
        ? {
            performedAt: {
              ...(fromDate
                ? { gte: new Date(String(fromDate)) }
                : {}),
              ...(toDate
                ? {
                    lte: /^\d{4}-\d{2}-\d{2}$/.test(String(toDate))
                      ? new Date(`${String(toDate)}T23:59:59.999`)
                      : new Date(String(toDate)),
                  }
                : {}),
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
            select: {
              id: true,
              name: true,
            },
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
          page: currentPage,
          limit: take,
          totalPages: Math.ceil(total / take),
        },
      },
    });
  } catch (error) {
    console.error('GetWorkoutLogs Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch workout logs',
    });
  }
};

// 3. GET SINGLE WORKOUT SESSION
export const getWorkoutLogById = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const logId = req.params.id as string;

    if (!userId || !logId) {
      res.status(400).json({
        status: 'error',
        message: 'Log ID is required',
      });
      return;
    }

    const log = await prisma.workoutLog.findFirst({
      where: {
        id: logId,
        userId: String(userId),
      },
      include: {
        workoutType: true,
        sport: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!log) {
      res.status(404).json({
        status: 'error',
        message: 'Workout log not found',
      });
      return;
    }

    res.status(200).json({
      status: 'success',
      data: { log },
    });
  } catch (error) {
    console.error('GetWorkoutLogById Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch workout log',
    });
  }
};

// 4. UPDATE WORKOUT SESSION
export const updateWorkoutLog = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const logId = req.params.id as string;

    if (!userId || !logId) {
      res.status(400).json({
        status: 'error',
        message: 'Log ID is required',
      });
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
      where: {
        id: logId,
        userId: String(userId),
      },
    });

    if (!existingLog) {
      res.status(404).json({
        status: 'error',
        message: 'Workout log not found',
      });
      return;
    }

    const {
      performedAt,
      customValues,
      exerciseEntries,
      durationMinutes,
      rpe,
      ...rest
    } = parsed.data;

    const finalDuration = durationMinutes ?? existingLog.durationMinutes;
    const finalRpe = rpe ?? existingLog.rpe;
    const newTrainingLoad = finalDuration * finalRpe;

    const updated = await prisma.workoutLog.update({
      where: { id: logId },
      data: {
        ...rest,
        ...(performedAt !== undefined
          ? { performedAt: new Date(performedAt) }
          : {}),
        ...(customValues !== undefined
          ? {
              customValues:
                customValues as unknown as Prisma.InputJsonValue,
            }
          : {}),
        ...(exerciseEntries !== undefined
          ? {
              exerciseEntries:
                exerciseEntries as unknown as Prisma.InputJsonValue,
            }
          : {}),
        ...(durationMinutes !== undefined ? { durationMinutes } : {}),
        ...(rpe !== undefined ? { rpe } : {}),
        trainingLoad: newTrainingLoad,
      },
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
      },
    });

    const pbResult = await recalculatePBForWorkoutType(
      existingLog.workoutTypeId,
      String(userId),
    );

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
    console.error('UpdateWorkoutLog Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update workout log',
    });
  }
};

// 5. DELETE WORKOUT SESSION
export const deleteWorkoutLog = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const logId = req.params.id as string;

    if (!userId || !logId) {
      res.status(400).json({
        status: 'error',
        message: 'Log ID is required',
      });
      return;
    }

    const existingLog = await prisma.workoutLog.findFirst({
      where: {
        id: logId,
        userId: String(userId),
      },
    });

    if (!existingLog) {
      res.status(404).json({
        status: 'error',
        message: 'Workout log not found',
      });
      return;
    }

    const wasPB = existingLog.isPersonalBest;
    const workoutTypeId = existingLog.workoutTypeId;

    await prisma.workoutLog.delete({
      where: { id: logId },
    });

    let pbResult = {
      newPB: null as number | null,
      isImproved: false,
    };

    if (wasPB) {
      pbResult = await recalculatePBForWorkoutType(
        workoutTypeId,
        String(userId),
      );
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
    console.error('DeleteWorkoutLog Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete workout log',
    });
  }
};

// 6. GET PERSONAL BESTS
export const getPersonalBests = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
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
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    res.status(200).json({
      status: 'success',
      data: { personalBests: pbs },
    });
  } catch (error) {
    console.error('GetPersonalBests Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch personal bests',
    });
  }
};