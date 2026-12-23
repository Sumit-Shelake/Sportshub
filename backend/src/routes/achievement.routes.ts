import { Router } from 'express';
import {
  createAchievement,
  getAchievements,
  updateAchievement,
  deleteAchievement,
} from '../controllers/achievement.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { upload } from '../middlewares/upload.middleware';

const router = Router();

router.use(authenticate);

router.post('/', upload.single('certificate'), createAchievement);
router.get('/', getAchievements);
router.patch('/:id', upload.single('certificate'), updateAchievement);
router.delete('/:id', deleteAchievement);

export default router;