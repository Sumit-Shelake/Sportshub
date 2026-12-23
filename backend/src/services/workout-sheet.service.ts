import { prisma } from '../config/db';

export interface TrendPoint {
  date: string;
  value: number;
  rpe: number;
  isPB: boolean;
}

export interface PBHistoryEntry {
  date: string;
  value: number;
  previousValue: number | null;
  improvement: number | null;
}

export interface WorkoutSheetData {
  workoutType: {
    id: string;
    name: string;
    primaryMetricName: string;
    primaryMetricUnit: string;
    direction: string;
  };
  stats: {
    totalSessions: number;
    avgDuration: number;
    avgRPE: number;
    avgLoad: number;
    bestPerformance: number | null;
    worstPerformance: number | null;
    firstSessionDate: string | null;
    lastSessionDate: string | null;
  };
  improvement: {
    firstValue: number | null;
    currentPB: number | null;
    percentImprovement: number;
    direction: string;
  };
  efficiency: {
    currentEfficiency: number;
    firstEfficiency: number;
    efficiencyChangePercent: number;
    explanation: string;
  };
  trendData: TrendPoint[];
  pbHistory: PBHistoryEntry[];
}

export const getWorkoutSheet = async (
  userId: string,
  workoutTypeId: string
): Promise<WorkoutSheetData | null> => {
  // 1. Fetch workout type
  const workoutType = await prisma.workoutType.findFirst({
    where: { id: workoutTypeId, userId },
  });

  if (!workoutType) return null;

  // 2. Fetch all logs for this workout type (chronological order)
  const logs = await prisma.workoutLog.findMany({
    where: { workoutTypeId, userId },
    orderBy: { performedAt: 'asc' },
    select: {
      id: true,
      performedAt: true,
      primaryValue: true,
      rpe: true,
      durationMinutes: true,
      trainingLoad: true,
      isPersonalBest: true,
    },
  });

  if (logs.length === 0) {
    return {
      workoutType: {
        id: workoutType.id,
        name: workoutType.name,
        primaryMetricName: workoutType.primaryMetricName,
        primaryMetricUnit: workoutType.primaryMetricUnit,
        direction: workoutType.direction,
      },
      stats: {
        totalSessions: 0,
        avgDuration: 0,
        avgRPE: 0,
        avgLoad: 0,
        bestPerformance: null,
        worstPerformance: null,
        firstSessionDate: null,
        lastSessionDate: null,
      },
      improvement: {
        firstValue: null,
        currentPB: null,
        percentImprovement: 0,
        direction: workoutType.direction,
      },
      efficiency: {
        currentEfficiency: 0,
        firstEfficiency: 0,
        efficiencyChangePercent: 0,
        explanation: 'No data yet. Log your first session!',
      },
      trendData: [],
      pbHistory: [],
    };
  }

  const isHigherBetter = workoutType.direction === 'HIGHER_IS_BETTER';

  // 3. Stats Calculation
  const totalSessions = logs.length;
  const avgDuration = Math.round(logs.reduce((s, l) => s + l.durationMinutes, 0) / totalSessions * 10) / 10;
  const avgRPE = Math.round(logs.reduce((s, l) => s + l.rpe, 0) / totalSessions * 10) / 10;
  const avgLoad = Math.round(logs.reduce((s, l) => s + l.trainingLoad, 0) / totalSessions * 10) / 10;

  const allValues = logs.map((l) => l.primaryValue);
  const bestPerformance = isHigherBetter ? Math.max(...allValues) : Math.min(...allValues);
  const worstPerformance = isHigherBetter ? Math.min(...allValues) : Math.max(...allValues);

  const firstSessionDate = logs[0].performedAt.toISOString().split('T')[0];
  const lastSessionDate = logs[logs.length - 1].performedAt.toISOString().split('T')[0];

  // 4. Improvement Calculation
  const firstValue = logs[0].primaryValue;
  const currentPB = bestPerformance;
  let percentImprovement = 0;

  if (firstValue !== currentPB && firstValue !== 0) {
    if (isHigherBetter) {
      percentImprovement = Math.round(((currentPB - firstValue) / firstValue) * 1000) / 10;
    } else {
      percentImprovement = Math.round(((firstValue - currentPB) / firstValue) * 1000) / 10;
    }
  }

  // 5. Efficiency Index (Performance Output / RPE)
  // Higher efficiency = same/better result with less effort
  const firstLog = logs[0];
  const lastLog = logs[logs.length - 1];

  const calcEfficiency = (value: number, rpe: number): number => {
    if (rpe === 0) return 0;
    return isHigherBetter
      ? Math.round((value / rpe) * 100) / 100
      : Math.round((1 / (value * rpe)) * 10000) / 100; // Lower time + lower RPE = higher efficiency
  };

  const firstEfficiency = calcEfficiency(firstLog.primaryValue, firstLog.rpe);
  const currentEfficiency = calcEfficiency(lastLog.primaryValue, lastLog.rpe);
  const efficiencyChangePercent =
    firstEfficiency > 0
      ? Math.round(((currentEfficiency - firstEfficiency) / firstEfficiency) * 1000) / 10
      : 0;

  let explanation = '';
  if (efficiencyChangePercent > 10) {
    explanation = `🔥 Amazing! Your efficiency improved by ${efficiencyChangePercent}%. You're getting better results with less perceived effort.`;
  } else if (efficiencyChangePercent > 0) {
    explanation = `📈 Slight efficiency gain of ${efficiencyChangePercent}%. Keep pushing!`;
  } else if (efficiencyChangePercent > -10) {
    explanation = `⚖️ Efficiency is stable. Your body is adapting to the current load.`;
  } else {
    explanation = `⚠️ Efficiency dropped by ${Math.abs(efficiencyChangePercent)}%. You might be fatigued — consider a recovery session.`;
  }

  // 6. Trend Data (for Recharts line graph)
  const trendData: TrendPoint[] = logs.map((log) => ({
    date: log.performedAt.toISOString().split('T')[0],
    value: log.primaryValue,
    rpe: log.rpe,
    isPB: log.isPersonalBest,
  }));

  // 7. PB History Timeline
  const pbHistory: PBHistoryEntry[] = [];
  let previousPB: number | null = null;

  for (const log of logs) {
    if (log.isPersonalBest) {
      const improvement =
        previousPB !== null
          ? isHigherBetter
            ? Math.round(((log.primaryValue - previousPB) / previousPB) * 1000) / 10
            : Math.round(((previousPB - log.primaryValue) / previousPB) * 1000) / 10
          : null;

      pbHistory.push({
        date: log.performedAt.toISOString().split('T')[0],
        value: log.primaryValue,
        previousValue: previousPB,
        improvement,
      });

      previousPB = log.primaryValue;
    }
  }

  return {
    workoutType: {
      id: workoutType.id,
      name: workoutType.name,
      primaryMetricName: workoutType.primaryMetricName,
      primaryMetricUnit: workoutType.primaryMetricUnit,
      direction: workoutType.direction,
    },
    stats: {
      totalSessions,
      avgDuration,
      avgRPE,
      avgLoad,
      bestPerformance,
      worstPerformance,
      firstSessionDate,
      lastSessionDate,
    },
    improvement: {
      firstValue,
      currentPB,
      percentImprovement,
      direction: workoutType.direction,
    },
    efficiency: {
      currentEfficiency,
      firstEfficiency,
      efficiencyChangePercent,
      explanation,
    },
    trendData,
    pbHistory,
  };
};