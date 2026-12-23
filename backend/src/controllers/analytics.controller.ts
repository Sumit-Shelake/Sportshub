import { getDailyReadiness } from '../services/readiness.service';
import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { prisma } from '../config/db';
import {
  getLoadAnalytics,
  getConsistencyAnalytics,
  getWeeklySummary,
} from '../services/sports-science.service';
import { getWorkoutSheet } from '../services/workout-sheet.service';
import { getAllAimProgress } from '../services/aim-progress.service';

// Helper: Resolve sport ID from query or active sport
const resolveSportId = async (userId: string, sportIdQuery?: string): Promise<string | undefined> => {
  if (sportIdQuery) return String(sportIdQuery);

  const activeSport = await prisma.athleteSport.findFirst({
    where: { userId, isActive: true },
  });
  return activeSport?.id;
};

// 1. GET LOAD ANALYTICS (ACWR, Monotony, Strain, Spike Alert)
export const getLoad = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const sportId = await resolveSportId(String(userId), req.query.sportId as string);
    const analytics = await getLoadAnalytics(String(userId), sportId);

    res.status(200).json({ status: 'success', data: analytics });
  } catch (error) {
    console.error('❌ GetLoad Analytics Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to calculate load analytics' });
  }
};

// 2. GET CONSISTENCY ANALYTICS (Streak, Active Days, Heatmap)
export const getConsistency = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const sportId = await resolveSportId(String(userId), req.query.sportId as string);
    const consistency = await getConsistencyAnalytics(String(userId), sportId);

    res.status(200).json({ status: 'success', data: consistency });
  } catch (error) {
    console.error('❌ GetConsistency Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to calculate consistency' });
  }
};

// 3. GET WEEKLY SUMMARY (This Week vs Last Week)
export const getWeeklySummaryHandler = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const sportId = await resolveSportId(String(userId), req.query.sportId as string);
    const summary = await getWeeklySummary(String(userId), sportId);

    res.status(200).json({ status: 'success', data: summary });
  } catch (error) {
    console.error('❌ GetWeeklySummary Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to calculate weekly summary' });
  }
};

// 4. GET WORKOUT-WISE DEDICATED SHEET
export const getWorkoutSheetHandler = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const workoutTypeId = req.params.workoutTypeId as string;

    if (!userId || !workoutTypeId) {
      res.status(400).json({ status: 'error', message: 'Workout Type ID is required' });
      return;
    }

    const sheetData = await getWorkoutSheet(String(userId), String(workoutTypeId));

    if (!sheetData) {
      res.status(404).json({ status: 'error', message: 'Workout type not found' });
      return;
    }

    res.status(200).json({ status: 'success', data: sheetData });
  } catch (error) {
    console.error('❌ GetWorkoutSheet Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to generate workout sheet' });
  }
};

// 5. GET ALL AIM PROGRESS (Live % + Days Remaining + Trajectory)
export const getAimProgressHandler = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const sportId = await resolveSportId(String(userId), req.query.sportId as string);
    const aimProgress = await getAllAimProgress(String(userId), sportId);

    res.status(200).json({ status: 'success', data: { aims: aimProgress } });
  } catch (error) {
    console.error('❌ GetAimProgress Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to calculate aim progress' });
  }
};
// 6. GET DAILY DYNAMIC READINESS GUIDELINE
export const getDailyReadinessHandler = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ status: 'error', message: 'Unauthorized' });
      return;
    }

    const sportId = await resolveSportId(String(userId), req.query.sportId as string);
    const readiness = await getDailyReadiness(String(userId), sportId);

    res.status(200).json({ status: 'success', data: readiness });
  } catch (error) {
    console.error('❌ GetDailyReadiness Error:', error);
    res.status(500).json({ status: 'error', message: 'Failed to calculate daily readiness' });
  }
};