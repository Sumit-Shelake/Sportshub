import cron from 'node-cron';
import { generateWeeklySnapshots } from './weekly-snapshot.service';
import { checkInactivity } from './inactivity.service';

export const startCronJobs = (): void => {
  console.log('⏰ [CRON] Initializing scheduled jobs...');

  // 1. Weekly Snapshot: Every Sunday at 11:00 PM
  cron.schedule('0 23 * * 0', async () => {
    await generateWeeklySnapshots();
  });

  // 2. Inactivity Check: Every day at 9:00 AM
  cron.schedule('0 9 * * *', async () => {
    await checkInactivity();
  });

  console.log('✅ [CRON] All scheduled jobs registered:');
  console.log('   📸 Weekly Snapshot → Every Sunday 11:00 PM');
  console.log('   🔍 Inactivity Check → Every Day 9:00 AM');
};