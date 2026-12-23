import { prisma } from '../../config/db';

/**
 * Runs every day at 9 AM.
 * Flags athletes who haven't logged any workout in the last 3+ days.
 * This data is used by the frontend to show gentle reminders.
 */
export const checkInactivity = async (): Promise<void> => {
  console.log('🔍 [CRON] Checking athlete inactivity...');

  try {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

    // Find all users who have NO logs in the last 3 days
    const allUsers = await prisma.user.findMany({
      select: { id: true, name: true, email: true },
    });

    let inactiveCount = 0;

    for (const user of allUsers) {
      const recentLogs = await prisma.workoutLog.count({
        where: {
          userId: user.id,
          performedAt: { gte: threeDaysAgo },
        },
      });

      if (recentLogs === 0) {
        // Check if user has any logs at all (don't flag brand new users)
        const totalLogs = await prisma.workoutLog.count({
          where: { userId: user.id },
        });

        if (totalLogs > 0) {
          inactiveCount++;
          console.log(`⚠️ [CRON] Athlete "${user.name}" (${user.email}) inactive for 3+ days`);
          // Future: Send push notification or email here
        }
      }
    }

    console.log(`✅ [CRON] Inactivity check complete. ${inactiveCount} athletes flagged.`);
  } catch (error) {
    console.error('❌ [CRON] Inactivity check failed:', error);
  }
};