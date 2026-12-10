import { Router } from 'express';
import requireDemoUser from '../middleware/demoUser.js';
import {
  listReports,
  createReport,
  updateReport,
  deleteReport,
  addReportCheck,
} from '../controllers/reportController.js';

const router = Router();

router.get('/', listReports);
router.post('/', requireDemoUser, createReport);
router.patch('/:id', requireDemoUser, updateReport);
router.delete('/:id', requireDemoUser, deleteReport);
router.post('/:id/checks', requireDemoUser, addReportCheck);

export default router;
