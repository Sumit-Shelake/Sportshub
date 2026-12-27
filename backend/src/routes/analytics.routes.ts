import { Router } from 'express';
import {
  getLoad,
  getConsistency,
  getWeeklySummaryHandler,
  getWorkoutSheetHandler,
  getAimProgressHandler,
  getDailyReadinessHandler,
} from '../controllers/analytics.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { getMasterTrainingSheetHandler } from '../controllers/master-training.controller';
const router = Router();

router.use(authenticate);

router.get('/load', getLoad);
router.get('/consistency', getConsistency);
router.get('/weekly-summary', getWeeklySummaryHandler);
router.get('/workout-sheet/:workoutTypeId', getWorkoutSheetHandler);
router.get('/aim-progress', getAimProgressHandler);
router.get('/daily-readiness', getDailyReadinessHandler);
router.get('/master-sheet', getMasterTrainingSheetHandler);
export default router;