import { Router } from 'express';
import {
  getDashboardSummary,
  getDashboardReports
} from '../controllers/dashboardController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/summary', getDashboardSummary);
router.get('/reports', getDashboardReports);

export default router;
