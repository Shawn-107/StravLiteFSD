import { Router } from 'express';
import requireDemoUser from '../middleware/demoUser.js';
import { listAlerts, updateAlert, deleteAlert } from '../controllers/alertController.js';

const router = Router();

router.use(requireDemoUser);
router.get('/', listAlerts);
router.patch('/:id', updateAlert);
router.delete('/:id', deleteAlert);

export default router;
