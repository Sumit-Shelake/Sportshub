import { Router } from 'express';
import { createAim, getAims, updateAim, deleteAim } from '../controllers/aim.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate); // Saare Aim routes JWT protected hain

router.post('/', createAim);
router.get('/', getAims);
router.patch('/:aimId', updateAim);
router.delete('/:aimId', deleteAim);

export default router;