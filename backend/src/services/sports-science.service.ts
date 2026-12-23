import { prisma } from '../config/db';

// Types for analytics response
export interface DailyLoad {
  date: string;
  totalLoad: number;
  sessionCount: number;
}

export interface LoadAnalytics {
  acuteLoad: number;
  chronicLoad: number;
  acwr: number;
  acwrZone: 'OPTIMAL' | 'CAUTION' | 'DANGER' | 'UNDERTRAINING';
  monotony: number;
  strain: number;
  dailyLoadHistory: DailyLoad[];
  spikeAlert: boolean;
  spikeMessage: string;
}

export interface ConsistencyAnalytics {
  activeDaysLast7: number;
  activeDaysLast28: number;
  currentStreak: number;
  longestStreak: number;
  weeklyFrequency: number;
  heatmapData: { date: string; load: number; sessions: number }[];
}

export interface WeeklySummary {
  thisWeek: { totalLoad: number; sessions: number; avgRPE: number; totalDuration: number };
  lastWeek: { totalLoad: number; sessions: number; avgRPE: number; totalDuration: number };
  loadChangePercent: number;
}

// Helper: Get daily load aggregates for last N days
const getDailyLoads = async (userId: string, sportId: string | undefined, days: number): Promise<DailyLoad[]> => {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  startDate.setHours(0, 0, 0, 0);

  const logs = await prisma.workoutLog.findMany({
    where: {
      userId,
      ...(sportId ? { sportId } : {}),
      performedAt: { gte: startDate },
    },
    select: {
      performedAt: true,
      trainingLoad: true,
    },
    orderBy: { performedAt: 'asc' },
  });

  // Group logs by date
  const dailyMap = new Map<string, { totalLoad: number; sessionCount: number }>();

  for (const log of logs) {
    const dateKey = log.performedAt.toISOString().split('T')[0];
    const existing = dailyMap.get(dateKey) || { totalLoad: 0, sessionCount: 0 };
    existing.totalLoad += log.trainingLoad;
    existing.sessionCount += 1;
    dailyMap.set(dateKey, existing);
  }

  // Fill in missing days with 0 load (important for accurate ACWR)
  const result: DailyLoad[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateKey = d.toISOString().split('T')[0];
    const data = dailyMap.get(dateKey) || { totalLoad: 0, sessionCount: 0 };
    result.push({ date: dateKey, ...data });
  }

  return result;
};

// Helper: Calculate standard deviation
const standardDeviation = (values: number[]): number => {
  if (values.length === 0) return 0;
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  const squaredDiffs = values.map((v) => Math.pow(v - mean, 2));
  const avgSquaredDiff = squaredDiffs.reduce((sum, v) => sum + v, 0) / values.length;
  return Math.sqrt(avgSquaredDiff);
};

// 1. LOAD ANALYTICS (ACWR, Monotony, Strain)
export const getLoadAnalytics = async (
  userId: string,
  sportId?: string
): Promise<LoadAnalytics> => {
  const dailyLoads = await getDailyLoads(userId, sportId, 28);

  // Acute Load: Sum of last 7 days
  const last7Days = dailyLoads.slice(-7);
  const acuteLoad = last7Days.reduce((sum, d) => sum + d.totalLoad, 0);

  // Chronic Load: Average daily load over 28 days × 7
  const avgDailyLoad28 = dailyLoads.reduce((sum, d) => sum + d.totalLoad, 0) / 28;
  const chronicLoad = Math.round(avgDailyLoad28 * 7 * 10) / 10;

  // ACWR
  const acwr = chronicLoad > 0 ? Math.round((acuteLoad / chronicLoad) * 100) / 100 : 0;

  // ACWR Zone Classification (Sports Science Standard)
  let acwrZone: LoadAnalytics['acwrZone'];
  if (acwr < 0.8) acwrZone = 'UNDERTRAINING';
  else if (acwr <= 1.3) acwrZone = 'OPTIMAL';
  else if (acwr <= 1.5) acwrZone = 'CAUTION';
  else acwrZone = 'DANGER';

  // Training Monotony (7-day): Mean / StdDev
  const last7Loads = last7Days.map((d) => d.totalLoad);
  const meanLoad7 = last7Loads.reduce((sum, v) => sum + v, 0) / 7;
  const stdDev7 = standardDeviation(last7Loads);
  const monotony = stdDev7 > 0 ? Math.round((meanLoad7 / stdDev7) * 10) / 10 : 0;

  // Training Strain: Weekly Load × Monotony
  const strain = Math.round(acuteLoad * monotony * 10) / 10;

  // Spike Alert
  const spikeAlert = acwr > 1.5;
  const spikeMessage = spikeAlert
    ? `⚠️ DANGER: Your training load spiked ${Math.round((acwr - 1) * 100)}% above your 4-week average. High injury risk — take a recovery day.`
    : acwr > 1.3
      ? `⚡ CAUTION: Load is ${Math.round((acwr - 1) * 100)}% above average. Monitor fatigue closely.`
      : acwr < 0.8
        ? `📉 Your load is ${Math.round((1 - acwr) * 100)}% below average. Consider adding intensity if body feels fresh.`
        : `✅ Load is in the optimal zone. Keep going!`;

  return {
    acuteLoad: Math.round(acuteLoad * 10) / 10,
    chronicLoad,
    acwr,
    acwrZone,
    monotony,
    strain,
    dailyLoadHistory: dailyLoads,
    spikeAlert,
    spikeMessage,
  };
};

// 2. CONSISTENCY ANALYTICS
export const getConsistencyAnalytics = async (
  userId: string,
  sportId?: string
): Promise<ConsistencyAnalytics> => {
  const dailyLoads = await getDailyLoads(userId, sportId, 56); // 8 weeks for streak calc

  const last7 = dailyLoads.slice(-7);
  const last28 = dailyLoads.slice(-28);

  const activeDaysLast7 = last7.filter((d) => d.sessionCount > 0).length;
  const activeDaysLast28 = last28.filter((d) => d.sessionCount > 0).length;
  const weeklyFrequency = Math.round((activeDaysLast28 / 4) * 10) / 10;

  // Calculate current streak (consecutive active days ending today or yesterday)
  let currentStreak = 0;
  const reversed = [...dailyLoads].reverse();
  // Skip today if no session yet
  const startIdx = reversed[0]?.sessionCount === 0 ? 1 : 0;
  for (let i = startIdx; i < reversed.length; i++) {
    if (reversed[i].sessionCount > 0) currentStreak++;
    else break;
  }

  // Calculate longest streak in last 56 days
  let longestStreak = 0;
  let tempStreak = 0;
  for (const day of dailyLoads) {
    if (day.sessionCount > 0) {
      tempStreak++;
      longestStreak = Math.max(longestStreak, tempStreak);
    } else {
      tempStreak = 0;
    }
  }

  // Heatmap data (last 28 days)
  const heatmapData = last28.map((d) => ({
    date: d.date,
    load: d.totalLoad,
    sessions: d.sessionCount,
  }));

  return {
    activeDaysLast7,
    activeDaysLast28,
    currentStreak,
    longestStreak,
    weeklyFrequency,
    heatmapData,
  };
};

// 3. WEEKLY SUMMARY (This Week vs Last Week)
export const getWeeklySummary = async (
  userId: string,
  sportId?: string
): Promise<WeeklySummary> => {
  const now = new Date();

  // This week (last 7 days)
  const thisWeekStart = new Date(now);
  thisWeekStart.setDate(thisWeekStart.getDate() - 7);

  // Last week (8-14 days ago)
  const lastWeekStart = new Date(now);
  lastWeekStart.setDate(lastWeekStart.getDate() - 14);
  const lastWeekEnd = new Date(now);
  lastWeekEnd.setDate(lastWeekEnd.getDate() - 7);

  const [thisWeekLogs, lastWeekLogs] = await Promise.all([
    prisma.workoutLog.findMany({
      where: {
        userId,
        ...(sportId ? { sportId } : {}),
        performedAt: { gte: thisWeekStart },
      },
      select: { trainingLoad: true, rpe: true, durationMinutes: true },
    }),
    prisma.workoutLog.findMany({
      where: {
        userId,
        ...(sportId ? { sportId } : {}),
        performedAt: { gte: lastWeekStart, lt: lastWeekEnd },
      },
      select: { trainingLoad: true, rpe: true, durationMinutes: true },
    }),
  ]);

  const calcStats = (logs: { trainingLoad: number; rpe: number; durationMinutes: number }[]) => {
    if (logs.length === 0) return { totalLoad: 0, sessions: 0, avgRPE: 0, totalDuration: 0 };
    const totalLoad = Math.round(logs.reduce((s, l) => s + l.trainingLoad, 0) * 10) / 10;
    const avgRPE = Math.round((logs.reduce((s, l) => s + l.rpe, 0) / logs.length) * 10) / 10;
    const totalDuration = Math.round(logs.reduce((s, l) => s + l.durationMinutes, 0));
    return { totalLoad, sessions: logs.length, avgRPE, totalDuration };
  };

  const thisWeek = calcStats(thisWeekLogs);
  const lastWeek = calcStats(lastWeekLogs);

  const loadChangePercent =
    lastWeek.totalLoad > 0
      ? Math.round(((thisWeek.totalLoad - lastWeek.totalLoad) / lastWeek.totalLoad) * 1000) / 10
      : thisWeek.totalLoad > 0
        ? 100
        : 0;

  return { thisWeek, lastWeek, loadChangePercent };
};