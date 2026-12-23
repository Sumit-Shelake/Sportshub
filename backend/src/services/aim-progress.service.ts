import { prisma } from '../config/db';
import { calculateAimProgress } from '../controllers/aim.controller';

export interface AimProgressData {
  id: string;
  title: string;
  sportName: string;
  metricName: string;
  unit: string;
  direction: string;
  baselineValue: number;
  targetValue: number;
  currentBestValue: number | null;
  progressPercentage: number;
  daysRemaining: number;
  isOverdue: boolean;
  status: string;
  deadline: string;
  requiredRate: string;
}

export const getAllAimProgress = async (
  userId: string,
  sportId?: string
): Promise<AimProgressData[]> => {
  const aims = await prisma.aim.findMany({
    where: {
      userId,
      ...(sportId ? { sportId } : {}),
    },
    orderBy: { deadline: 'asc' },
    include: {
      sport: { select: { name: true } },
    },
  });

  const now = new Date();

  return aims.map((aim) => {
    const progressPercentage = calculateAimProgress(
      aim.baselineValue,
      aim.currentBestValue,
      aim.targetValue,
      aim.direction
    );

    const deadlineDate = new Date(aim.deadline);
    const diffTime = deadlineDate.getTime() - now.getTime();
    const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const isOverdue = daysRemaining < 0 && aim.status === 'ACTIVE';

    // Calculate required improvement rate
    const remainingProgress = 100 - progressPercentage;
    const requiredRate =
      daysRemaining > 0 && remainingProgress > 0
        ? `Need ~${Math.round((remainingProgress / daysRemaining) * 10) / 10}% improvement per day`
        : remainingProgress <= 0
          ? 'Target achieved! 🎉'
          : 'Deadline passed';

    return {
      id: aim.id,
      title: aim.title,
      sportName: aim.sport.name,
      metricName: aim.metricName,
      unit: aim.unit,
      direction: aim.direction,
      baselineValue: aim.baselineValue,
      targetValue: aim.targetValue,
      currentBestValue: aim.currentBestValue,
      progressPercentage,
      daysRemaining: Math.max(0, daysRemaining),
      isOverdue,
      status: aim.status,
      deadline: aim.deadline.toISOString().split('T')[0],
      requiredRate,
    };
  });
};