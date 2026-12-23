import { Router } from 'express';
import {
  downloadResumePDF,
  exportDataJSON,
  exportDataCSV,
  deleteAccount,
} from '../controllers/privacy.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/resume/pdf', downloadResumePDF);
router.get('/export/json', exportDataJSON);
router.get('/export/csv', exportDataCSV);
router.delete('/account', deleteAccount);

export default router;