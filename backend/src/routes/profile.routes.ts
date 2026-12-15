import { Router } from 'express';
import { getProfile, updateProfile } from '../controllers/profile.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate); // Saare profile routes protected hain

router.get('/', getProfile);
router.patch('/', updateProfile);

export default router;