import { Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../config/db';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import {
  createWorkoutTypeSchema,
  updateWorkoutTypeSchema,
} from '../schemas/workout-type.schema';

// 1. CREATE WORKOUT TEMPLATE
export const createWorkoutType = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const parsed = createWorkoutTypeSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const {
      sportId,
      linkedAimId,
      name,
      description,
      primaryMetricName,
      primaryMetricUnit,
      direction,
      customFields,
      exerciseTemplates,
    } = parsed.data;

    const sport = await prisma.athleteSport.findFirst({
      where: {
        id: sportId,
        userId: String(userId),
      },
    });

    if (!sport) {
      res.status(404).json({
        status: 'error',
        message: 'Sport not found in your profile',
      });
      return;
    }

    if (linkedAimId) {
      const aim = await prisma.aim.findFirst({
        where: {
          id: linkedAimId,
          userId: String(userId),
          sportId,
        },
      });

      if (!aim) {
        res.status(404).json({
          status: 'error',
          message: 'Aim not found or does not belong to this sport',
        });
        return;
      }
    }

    const existing = await prisma.workoutType.findFirst({
      where: {
        sportId,
        name: {
          equals: name.trim(),
          mode: 'insensitive',
        },
      },
    });

    if (existing) {
      res.status(409).json({
        status: 'error',
        message: `Workout "${name}" already exists for this sport.`,
      });
      return;
    }

    const workoutType = await prisma.workoutType.create({
      data: {
        userId: String(userId),
        sportId,
        linkedAimId: linkedAimId || null,
        name: name.trim(),
        description: description?.trim() || null,
        primaryMetricName: primaryMetricName.trim(),
        primaryMetricUnit: primaryMetricUnit.trim(),
        direction,
        customFields: customFields as unknown as Prisma.InputJsonValue,
        exerciseTemplates: exerciseTemplates as unknown as Prisma.InputJsonValue,
      },
    });

    res.status(201).json({
      status: 'success',
      message: 'Workout template created successfully',
      data: { workoutType },
    });
  } catch (error) {
    console.error('CreateWorkoutType Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to create workout type',
    });
  }
};

// 2. GET ALL WORKOUT TEMPLATES
export const getWorkoutTypes = async (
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

    let targetSportId = sportId as string | undefined;

    if (!targetSportId) {
      const activeSport = await prisma.athleteSport.findFirst({
        where: {
          userId: String(userId),
          isActive: true,
        },
      });

      targetSportId = activeSport?.id;
    }

    if (!targetSportId) {
      res.status(200).json({
        status: 'success',
        data: { workoutTypes: [] },
      });
      return;
    }

    const workoutTypes = await prisma.workoutType.findMany({
      where: {
        userId: String(userId),
        sportId: targetSportId,
      },
      orderBy: { createdAt: 'asc' },
      include: {
        linkedAim: {
          select: {
            id: true,
            title: true,
            targetValue: true,
            unit: true,
            direction: true,
          },
        },
        _count: {
          select: {
            logs: true,
          },
        },
      },
    });

    res.status(200).json({
      status: 'success',
      data: { workoutTypes },
    });
  } catch (error) {
    console.error('GetWorkoutTypes Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch workout types',
    });
  }
};

// 3. GET SINGLE WORKOUT TEMPLATE
export const getWorkoutTypeById = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const workoutTypeId = req.params.id as string;

    if (!userId || !workoutTypeId) {
      res.status(400).json({
        status: 'error',
        message: 'Workout type ID is required',
      });
      return;
    }

    const workoutType = await prisma.workoutType.findFirst({
      where: {
        id: workoutTypeId,
        userId: String(userId),
      },
      include: {
        sport: {
          select: {
            id: true,
            name: true,
            category: true,
          },
        },
        linkedAim: {
          select: {
            id: true,
            title: true,
            targetValue: true,
            baselineValue: true,
            currentBestValue: true,
            unit: true,
            direction: true,
            deadline: true,
            status: true,
          },
        },
        _count: {
          select: {
            logs: true,
          },
        },
      },
    });

    if (!workoutType) {
      res.status(404).json({
        status: 'error',
        message: 'Workout type not found',
      });
      return;
    }

    res.status(200).json({
      status: 'success',
      data: { workoutType },
    });
  } catch (error) {
    console.error('GetWorkoutTypeById Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch workout type',
    });
  }
};

// 4. UPDATE WORKOUT TEMPLATE
export const updateWorkoutType = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const workoutTypeId = req.params.id as string;

    if (!userId || !workoutTypeId) {
      res.status(400).json({
        status: 'error',
        message: 'Workout type ID is required',
      });
      return;
    }

    const parsed = updateWorkoutTypeSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        status: 'error',
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const existing = await prisma.workoutType.findFirst({
      where: {
        id: workoutTypeId,
        userId: String(userId),
      },
    });

    if (!existing) {
      res.status(404).json({
        status: 'error',
        message: 'Workout type not found',
      });
      return;
    }

    const {
      linkedAimId,
      customFields,
      exerciseTemplates,
      ...rest
    } = parsed.data;

    if (linkedAimId) {
      const aim = await prisma.aim.findFirst({
        where: {
          id: linkedAimId,
          userId: String(userId),
          sportId: existing.sportId,
        },
      });

      if (!aim) {
        res.status(404).json({
          status: 'error',
          message: 'Aim not found or does not belong to this sport',
        });
        return;
      }
    }

    const updated = await prisma.workoutType.update({
      where: { id: workoutTypeId },
      data: {
        ...rest,
        ...(linkedAimId !== undefined
          ? { linkedAimId: linkedAimId || null }
          : {}),
        ...(customFields !== undefined
          ? {
              customFields:
                customFields as unknown as Prisma.InputJsonValue,
            }
          : {}),
        ...(exerciseTemplates !== undefined
          ? {
              exerciseTemplates:
                exerciseTemplates as unknown as Prisma.InputJsonValue,
            }
          : {}),
      },
    });

    res.status(200).json({
      status: 'success',
      message: 'Workout template updated successfully',
      data: { workoutType: updated },
    });
  } catch (error) {
    console.error('UpdateWorkoutType Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to update workout type',
    });
  }
};

// 5. DELETE WORKOUT TEMPLATE
export const deleteWorkoutType = async (
  req: AuthenticatedRequest,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const workoutTypeId = req.params.id as string;

    if (!userId || !workoutTypeId) {
      res.status(400).json({
        status: 'error',
        message: 'Workout type ID is required',
      });
      return;
    }

    const existing = await prisma.workoutType.findFirst({
      where: {
        id: workoutTypeId,
        userId: String(userId),
      },
      include: {
        _count: {
          select: { logs: true },
        },
      },
    });

    if (!existing) {
      res.status(404).json({
        status: 'error',
        message: 'Workout type not found',
      });
      return;
    }

    if (existing._count.logs > 0) {
      res.status(400).json({
        status: 'error',
        message: `Cannot delete workout "${existing.name}" because it has ${existing._count.logs} logged sessions. Delete the logs first.`,
      });
      return;
    }

    await prisma.workoutType.delete({
      where: { id: workoutTypeId },
    });

    res.status(200).json({
      status: 'success',
      message: `Workout type "${existing.name}" deleted successfully`,
    });
  } catch (error) {
    console.error('DeleteWorkoutType Error:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to delete workout type',
    });
  }
};