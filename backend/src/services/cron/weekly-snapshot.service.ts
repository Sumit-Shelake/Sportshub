import { prisma } from '../../config/db';
import { getLoadAnalytics } from '../sports-science.service';

/**
 * Runs every Sunday at 11 PM.
 * Captures the past week's training data and saves it as a snapshot.
 */
export const generateWeeklySnapshots = async (): Promise<void> => {
  console.log('📸 [CRON] Generating weekly snapshots...');

  try {
    // Get all active users who have at least one sport
    const users = await prisma.user.findMany({
      select: { id: true },
    });

    // Calculate last week's date range (Monday to Sunday)
    const now = new Date();
    const dayOfWeek = now.getDay(); // 0 = Sunday
    const weekEnd = new Date(now);
    weekEnd.setDate(now.getDate() - dayOfWeek);
    weekEnd.setHours(23, 59, 59, 999);

    const weekStart = new Date(weekEnd);
    weekStart.setDate(weekEnd.getDate() - 6);
    weekStart.setHours(0, 0, 0, 0);

    let snapshotCount = 0;

    for (const user of users) {
      const sports = await prisma.athleteSport.findMany({
        where: { userId: user.id },
      });

      for (const sport of sports) {
        // Get last week's logs for this sport
        const logs = await prisma.workoutLog.findMany({
          where: {
            userId: user.id,
            sportId: sport.id,
            performedAt: { gte: weekStart, lte: weekEnd },
          },
          select: {
            trainingLoad: true,
            rpe: true,
            durationMinutes: true,
            isPersonalBest: true,
            performedAt: true,
          },
        });

        if (logs.length === 0) continue; // Skip if no activity

        const totalSessions = logs.length;
        const totalLoad = Math.round(logs.reduce((s, l) => s + l.trainingLoad, 0) * 10) / 10;
        const avgRPE = Math.round((logs.reduce((s, l) => s + l.rpe, 0) / totalSessions) * 10) / 10;
        const avgDuration = Math.round((logs.reduce((s, l) => s + l.durationMinutes, 0) / totalSessions) * 10) / 10;
        const personalBests = logs.filter((l) => l.isPersonalBest).length;

        // Active days (unique dates)
        const uniqueDates = new Set(logs.map((l) => l.performedAt.toISOString().split('T')[0]));
        const activeDays = uniqueDates.size;

        // Get ACWR for this sport
        let acwr = 0;
        let acwrZone = 'OPTIMAL';
        try {
          const loadAnalytics = await getLoadAnalytics(user.id, sport.id);
          acwr = loadAnalytics.acwr;
          acwrZone = loadAnalytics.acwrZone;
        } catch {
          // Continue with defaults
        }

        // Upsert snapshot (update if already exists for this week)
        await prisma.weeklySnapshot.upsert({
          where: {
            userId_sportId_weekStartDate: {
              userId: user.id,
              sportId: sport.id,
              weekStartDate: weekStart,
            },
          },
          update: {
            totalSessions,
            totalLoad,
            avgRPE,
            avgDuration,
            acwr,
            acwrZone,
            personalBests,
            activeDays,
            weekEndDate: weekEnd,
          },
          create: {
            userId: user.id,
            sportId: sport.id,
            weekStartDate: weekStart,
            weekEndDate: weekEnd,
            totalSessions,
            totalLoad,
            avgRPE,
            avgDuration,
            acwr,
            acwrZone,
            personalBests,
            activeDays,
          },
        });

        snapshotCount++;
      }
    }

    console.log(`✅ [CRON] Generated ${snapshotCount} weekly snapshots for week ${weekStart.toISOString().split('T')[0]}`);
  } catch (error) {
    console.error('❌ [CRON] Weekly snapshot generation failed:', error);
  }
};