
import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { prisma } from '../config/db';
import { getMasterTrainingSheet } from '../services/master-training.service';

export const getMasterTrainingSheetHandler = async (
  req: AuthenticatedRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        status: 'error',
        message: 'Unauthorized',
      });
      return;
    }

    const sportId = req.query.sportId
      ? String(req.query.sportId)
      : undefined;

    if (sportId) {
      const sport = await prisma.athleteSport.findFirst({
        where: {
          id: sportId,
          userId: String(userId),
        },
        select: { id: true },
      });

      if (!sport) {
        res.status(404).json({
          status: 'error',
          message: 'Sport profile not found',
        });
        return;
      }
    }

    const fromDate = req.query.fromDate
      ? new Date(String(req.query.fromDate))
      : undefined;

    const toDate = req.query.toDate
      ? new Date(String(req.query.toDate))
      : undefined;

    if (
      (fromDate && Number.isNaN(fromDate.getTime())) ||
      (toDate && Number.isNaN(toDate.getTime()))
    ) {
      res.status(400).json({
        status: 'error',
        message: 'Invalid date format. Use ISO date format.',
      });
      return;
    }

    const sheet = await getMasterTrainingSheet(
      String(userId),
      {
        sportId,
        fromDate,
        toDate,
      }
    );

    res.status(200).json({
      status: 'success',
      data: sheet,
    });
  } catch (error) {
    console.error('Master Training Sheet Error:', error);

    res.status(500).json({
      status: 'error',
      message: 'Failed to generate master training sheet',
    });
  }
};
