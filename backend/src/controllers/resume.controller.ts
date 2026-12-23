import { Response } from 'express';
import { prisma } from '../config/db';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { getConsistencyAnalytics } from '../services/sports-science.service';

// GET COMPLETE DIGITAL SPORTS RESUME DATA
export const getResumeData = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    // 1. Athlete Profile
    const athlete = await prisma.user.findUnique({
      where: { id: String(userId) },
      select: {
        id: true,
        name: true,
        email: true,
        bio: true,
        dateOfBirth: true,
        gender: true,
        heightCm: true,
        weightKg: true,
        avatarUrl: true,
        createdAt: true,
      },
    });

    if (!athlete) {
      res.status(404).json({ status: 'error', message: 'Athlete not found' });
      return;
    }

    // 2. All Sports with stats
    const sports = await prisma.athleteSport.findMany({
      where: { userId: String(userId) },
      orderBy: { createdAt: 'asc' },
      include: {
        _count: {
          select: {
            workoutLogs: true,
            aims: true,
            achievements: true,
          },
        },
      },
    });

    // 3. All Personal Bests
    const personalBests = await prisma.workoutLog.findMany({
      where: {
        userId: String(userId),
        isPersonalBest: true,
      },
      orderBy: { performedAt: 'desc' },
      include: {
        workoutType: {
          select: {
            name: true,
            primaryMetricName: true,
            primaryMetricUnit: true,
          },
        },
        sport: {
          select: { name: true },
        },
      },
    });

    // 4. All Achievements
    const achievements = await prisma.achievement.findMany({
      where: { userId: String(userId) },
      orderBy: { eventDate: 'desc' },
      include: {
        sport: { select: { name: true } },
      },
    });

    // 5. Active Aims
    const activeAims = await prisma.aim.findMany({
      where: { userId: String(userId), status: 'ACTIVE' },
      orderBy: { deadline: 'asc' },
      include: {
        sport: { select: { name: true } },
      },
    });

    // 6. Consistency Stats (for active sport)
    const activeSport = sports.find((s) => s.isActive) || sports[0];
    let consistencyStats = null;
    if (activeSport) {
      consistencyStats = await getConsistencyAnalytics(String(userId), activeSport.id);
    }

    // 7. Total Career Stats
    const totalLogs = await prisma.workoutLog.count({ where: { userId: String(userId) } });
    const totalTrainingLoad = await prisma.workoutLog.aggregate({
      where: { userId: String(userId) },
      _sum: { trainingLoad: true },
    });

    res.status(200).json({
      status: 'success',
      data: {
        athlete: {
          ...athlete,
          memberSince: athlete.createdAt.toISOString().split('T')[0],
        },
        sports,
        personalBests: personalBests.map((pb) => ({
          sport: pb.sport.name,
          workout: pb.workoutType.name,
          metric: pb.workoutType.primaryMetricName,
          value: pb.primaryValue,
          unit: pb.workoutType.primaryMetricUnit,
          date: pb.performedAt.toISOString().split('T')[0],
        })),
        achievements: achievements.map((a) => ({
          title: a.title,
          competition: a.competitionName,
          level: a.level,
          position: a.positionOrMedal,
          date: a.eventDate.toISOString().split('T')[0],
          sport: a.sport.name,
          certificateUrl: a.certificateUrl,
        })),
        activeAims: activeAims.map((a) => ({
          title: a.title,
          target: `${a.targetValue} ${a.unit}`,
          deadline: a.deadline.toISOString().split('T')[0],
          sport: a.sport.name,
        })),
        consistency: consistencyStats
          ? {
              weeklyFrequency: consistencyStats.weeklyFrequency,
              currentStreak: consistencyStats.currentStreak,
              longestStreak: consistencyStats.longestStreak,
              activeDaysLast28: consistencyStats.activeDaysLast28,
            }
          : null,
        careerStats: {
          totalSessions: totalLogs,
          totalTrainingLoad: Math.round(totalTrainingLoad._sum.trainingLoad || 0),
          totalSports: sports.length,
          totalAchievements: achievements.length,
          totalPBs: personalBests.length,
        },
      },
    });
  } catch (error) {
    console.error('❌ GetResumeData Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to generate resume data' });
  }
};