import { Router } from 'express';
import {
  createWorkoutType,
  getWorkoutTypes,
  getWorkoutTypeById,
  updateWorkoutType,
  deleteWorkoutType,
} from '../controllers/workout-type.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate); // Saare workout type routes JWT protected hain

router.post('/', createWorkoutType);
router.get('/', getWorkoutTypes);
router.get('/:id', getWorkoutTypeById);
router.patch('/:id', updateWorkoutType);
router.delete('/:id', deleteWorkoutType);

export default router;