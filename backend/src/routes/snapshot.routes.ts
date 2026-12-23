import { Router } from 'express';
import { getWeeklySnapshots } from '../controllers/snapshot.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', getWeeklySnapshots);

export default router;