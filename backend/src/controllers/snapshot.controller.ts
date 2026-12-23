import { Response } from 'express';
import { prisma } from '../config/db';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';

// GET WEEKLY SNAPSHOTS (Last N weeks for comparison charts)
export const getWeeklySnapshots = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { sportId, weeks } = req.query;

    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const numWeeks = Math.min(Number(weeks) || 8, 52); // Max 52 weeks

    let targetSportId = sportId as string | undefined;
    if (!targetSportId) {
      const activeSport = await prisma.athleteSport.findFirst({
        where: { userId: String(userId), isActive: true },
      });
      targetSportId = activeSport?.id;
    }

    const snapshots = await prisma.weeklySnapshot.findMany({
      where: {
        userId: String(userId),
        ...(targetSportId ? { sportId: String(targetSportId) } : {}),
      },
      orderBy: { weekStartDate: 'desc' },
      take: numWeeks,
    });

    // Reverse to chronological order (oldest first for charts)
    snapshots.reverse();

    res.status(200).json({
      status: 'success',
      data: { snapshots },
    });
  } catch (error) {
    console.error('❌ GetWeeklySnapshots Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to fetch weekly snapshots' });
  }
};