import { Router } from 'express';
import { getMySports, createSport, switchActiveSport, deleteSport } from '../controllers/sport.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate); // Saare sport routes protected hain

router.get('/', getMySports);
router.post('/', createSport);
router.patch('/:sportId/activate', switchActiveSport);
router.delete('/:sportId', deleteSport);

export default router;