
import { prisma } from '../config/db';

export interface WorkoutSheetData {
  workoutType: {
    id: string;
    name: string;
    primaryMetricName: string;
    primaryMetricUnit: string;
    direction: 'HIGHER_IS_BETTER' | 'LOWER_IS_BETTER';
  };
  currentBest: number | null;
  firstRecord: number | null;
  improvementPercent: number;
  totalSessions: number;
  efficiencyIndex: number;
  trend: {
    id: string;
    date: string;
    value: number;
    rpe: number;
    duration: number;
    trainingLoad: number;
    isPb: boolean;
  }[];
  pbTimeline: {
    logId: string;
    performedAt: string;
    value: number;
    unit: string;
    improvementDelta: number;
    durationMinutes: number;
    rpe: number;
  }[];
  logs: {
    id: string;
    userId: string;
    sportId: string;
    workoutTypeId: string;
    performedAt: Date;
    primaryValue: number;
    customValues: unknown;
    durationMinutes: number;
    rpe: number;
    trainingLoad: number;
    isPersonalBest: boolean;
    notes: string | null;
    createdAt: Date;
    updatedAt: Date;
    workoutType: {
      id: string;
      name: string;
      primaryMetricName: string;
      primaryMetricUnit: string;
      direction: 'HIGHER_IS_BETTER' | 'LOWER_IS_BETTER';
    };
  }[];
}

export const getWorkoutSheet = async (
  userId: string,
  workoutTypeId: string
): Promise<WorkoutSheetData | null> => {
  const workoutType = await prisma.workoutType.findFirst({
    where: {
      id: workoutTypeId,
      userId,
    },
  });

  if (!workoutType) return null;

  const rawLogs = await prisma.workoutLog.findMany({
    where: {
      workoutTypeId,
      userId,
    },
    orderBy: [
      { performedAt: 'asc' },
      { createdAt: 'asc' },
    ],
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

  const direction = workoutType.direction as
    | 'HIGHER_IS_BETTER'
    | 'LOWER_IS_BETTER';

  const isHigherBetter = direction === 'HIGHER_IS_BETTER';

  const allValues = rawLogs.map((log) => log.primaryValue);

  const currentBest =
    allValues.length === 0
      ? null
      : isHigherBetter
        ? Math.max(...allValues)
        : Math.min(...allValues);

  const firstRecord =
    rawLogs.length > 0 ? rawLogs[0].primaryValue : null;

  let improvementPercent = 0;

  if (
    firstRecord !== null &&
    currentBest !== null &&
    firstRecord !== 0
  ) {
    improvementPercent = Math.round(
      (
        (isHigherBetter
          ? currentBest - firstRecord
          : firstRecord - currentBest) /
        Math.abs(firstRecord)
      ) * 1000
    ) / 10;
  }

  const firstLog = rawLogs[0];
  const lastLog = rawLogs[rawLogs.length - 1];

  const calculateEfficiency = (
    value: number,
    rpe: number
  ): number => {
    if (value <= 0 || rpe <= 0) return 0;

    const efficiency = isHigherBetter
      ? value / rpe
      : 1 / (value * rpe);

    return Math.round(efficiency * 100) / 100;
  };

  const efficiencyIndex =
    lastLog
      ? calculateEfficiency(lastLog.primaryValue, lastLog.rpe)
      : 0;

  const trend = rawLogs.map((log) => ({
    id: log.id,
    date: log.performedAt.toISOString(),
    value: log.primaryValue,
    rpe: log.rpe,
    duration: log.durationMinutes,
    trainingLoad: log.trainingLoad,
    isPb: log.isPersonalBest,
  }));

  const pbTimeline: WorkoutSheetData['pbTimeline'] = [];

  let previousPB: number | null = null;

  for (const log of rawLogs) {
    if (!log.isPersonalBest) continue;

    const improvementDelta =
      previousPB === null
        ? 0
        : isHigherBetter
          ? log.primaryValue - previousPB
          : previousPB - log.primaryValue;

    pbTimeline.push({
      logId: log.id,
      performedAt: log.performedAt.toISOString(),
      value: log.primaryValue,
      unit: workoutType.primaryMetricUnit,
      improvementDelta: Math.round(improvementDelta * 100) / 100,
      durationMinutes: log.durationMinutes,
      rpe: log.rpe,
    });

    previousPB = log.primaryValue;
  }

  const logs: WorkoutSheetData['logs'] = rawLogs.map((log) => ({
    ...log,
    workoutType: {
      ...log.workoutType,
      direction: log.workoutType.direction as
        | 'HIGHER_IS_BETTER'
        | 'LOWER_IS_BETTER',
    },
  }));

  return {
    workoutType: {
      id: workoutType.id,
      name: workoutType.name,
      primaryMetricName: workoutType.primaryMetricName,
      primaryMetricUnit: workoutType.primaryMetricUnit,
      direction,
    },
    currentBest,
    firstRecord,
    improvementPercent,
    totalSessions: rawLogs.length,
    efficiencyIndex,
    trend,
    pbTimeline,
    logs,
  };
};
