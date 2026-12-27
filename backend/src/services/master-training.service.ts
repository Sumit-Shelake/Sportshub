
import { prisma } from '../config/db';

type MasterSheetOptions = {
  sportId?: string;
  fromDate?: Date;
  toDate?: Date;
};

type TrainingBucket = {
  period: string;
  sessions: number;
  totalDuration: number;
  totalLoad: number;
  averageRPE: number;
  personalBests: number;
};

const round = (value: number): number =>
  Math.round(value * 10) / 10;

const getDateKey = (date: Date): string =>
  date.toISOString().slice(0, 10);

const getWeekStart = (date: Date): string => {
  const result = new Date(date);
  const day = result.getUTCDay();
  const difference = day === 0 ? 6 : day - 1;

  result.setUTCDate(result.getUTCDate() - difference);
  result.setUTCHours(0, 0, 0, 0);

  return getDateKey(result);
};

const getMonthKey = (date: Date): string =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;

const addToBucket = (
  map: Map<string, TrainingBucket>,
  key: string,
  log: {
    durationMinutes: number;
    trainingLoad: number;
    rpe: number;
    isPersonalBest: boolean;
  }
): void => {
  const bucket = map.get(key) ?? {
    period: key,
    sessions: 0,
    totalDuration: 0,
    totalLoad: 0,
    averageRPE: 0,
    personalBests: 0,
  };

  const previousRpeTotal = bucket.averageRPE * bucket.sessions;

  bucket.sessions += 1;
  bucket.totalDuration += log.durationMinutes;
  bucket.totalLoad += log.trainingLoad;
  bucket.personalBests += log.isPersonalBest ? 1 : 0;
  bucket.averageRPE = round(
    (previousRpeTotal + log.rpe) / bucket.sessions
  );

  map.set(key, bucket);
};

export const getMasterTrainingSheet = async (
  userId: string,
  options: MasterSheetOptions = {}
) => {
  const toDate = options.toDate ?? new Date();

  const fromDate =
    options.fromDate ??
    new Date(toDate.getTime() - 365 * 24 * 60 * 60 * 1000);

  if (
    Number.isNaN(fromDate.getTime()) ||
    Number.isNaN(toDate.getTime()) ||
    fromDate > toDate
  ) {
    throw new Error('Invalid training sheet date range');
  }

  const logs = await prisma.workoutLog.findMany({
    where: {
      userId,
      ...(options.sportId ? { sportId: options.sportId } : {}),
      performedAt: {
        gte: fromDate,
        lte: toDate,
      },
    },
    orderBy: [
      { performedAt: 'desc' },
      { createdAt: 'desc' },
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

  const dailyMap = new Map<string, TrainingBucket>();
  const weeklyMap = new Map<string, TrainingBucket>();
  const monthlyMap = new Map<string, TrainingBucket>();
  const workoutTypeMap = new Map<string, {
    workoutTypeId: string;
    workoutTypeName: string;
    sessions: number;
    totalDuration: number;
    totalLoad: number;
    averageRPE: number;
    personalBests: number;
  }>();

  let totalDuration = 0;
  let totalLoad = 0;
  let totalRPE = 0;
  let personalBests = 0;

  for (const log of logs) {
    const date = log.performedAt;

    addToBucket(dailyMap, getDateKey(date), log);
    addToBucket(weeklyMap, getWeekStart(date), log);
    addToBucket(monthlyMap, getMonthKey(date), log);

    totalDuration += log.durationMinutes;
    totalLoad += log.trainingLoad;
    totalRPE += log.rpe;

    if (log.isPersonalBest) personalBests += 1;

    const existing = workoutTypeMap.get(log.workoutTypeId) ?? {
      workoutTypeId: log.workoutTypeId,
      workoutTypeName: log.workoutType.name,
      sessions: 0,
      totalDuration: 0,
      totalLoad: 0,
      averageRPE: 0,
      personalBests: 0,
    };

    const previousRpeTotal =
      existing.averageRPE * existing.sessions;

    existing.sessions += 1;
    existing.totalDuration += log.durationMinutes;
    existing.totalLoad += log.trainingLoad;
    existing.averageRPE = round(
      (previousRpeTotal + log.rpe) / existing.sessions
    );
    existing.personalBests += log.isPersonalBest ? 1 : 0;

    workoutTypeMap.set(log.workoutTypeId, existing);
  }

  const daily = Array.from(dailyMap.values()).sort(
    (a, b) => a.period.localeCompare(b.period)
  );

  const weekly = Array.from(weeklyMap.values()).sort(
    (a, b) => a.period.localeCompare(b.period)
  );

  const monthly = Array.from(monthlyMap.values()).sort(
    (a, b) => a.period.localeCompare(b.period)
  );

  const workoutTypes = Array.from(workoutTypeMap.values()).map(
    (item) => ({
      ...item,
      totalDuration: round(item.totalDuration),
      totalLoad: round(item.totalLoad),
    })
  );

  return {
    range: {
      from: getDateKey(fromDate),
      to: getDateKey(toDate),
    },
    totals: {
      totalSessions: logs.length,
      totalDuration: round(totalDuration),
      totalLoad: round(totalLoad),
      averageRPE: logs.length ? round(totalRPE / logs.length) : 0,
      personalBests,
      activeDays: daily.length,
    },
    daily,
    weekly,
    monthly,
    workoutTypes,
    recentSessions: logs.slice(0, 100).map((log) => ({
      id: log.id,
      performedAt: log.performedAt,
      sportId: log.sportId,
      workoutTypeId: log.workoutTypeId,
      workoutTypeName: log.workoutType.name,
      primaryValue: log.primaryValue,
      customValues: log.customValues,
      durationMinutes: log.durationMinutes,
      rpe: log.rpe,
      trainingLoad: log.trainingLoad,
      isPersonalBest: log.isPersonalBest,
      notes: log.notes,
    })),
  };
};
