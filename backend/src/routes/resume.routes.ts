import { Router } from 'express';
import { getResumeData } from '../controllers/resume.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', getResumeData);

export default router;