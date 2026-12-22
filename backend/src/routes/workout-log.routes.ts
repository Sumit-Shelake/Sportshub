import { Router } from 'express';
import {
  createWorkoutLog,
  getWorkoutLogs,
  getWorkoutLogById,
  updateWorkoutLog,
  deleteWorkoutLog,
  getPersonalBests,
} from '../controllers/workout-log.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate);

router.post('/', createWorkoutLog);
router.get('/', getWorkoutLogs);
router.get('/personal-bests', getPersonalBests);
router.get('/:id', getWorkoutLogById);
router.patch('/:id', updateWorkoutLog);
router.delete('/:id', deleteWorkoutLog);

export default router;