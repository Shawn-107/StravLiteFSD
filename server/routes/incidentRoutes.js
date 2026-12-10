import { Router } from 'express';
import requireDemoUser from '../middleware/demoUser.js';
import {
  createIncident,
  getIncident,
  updateIncident,
} from '../controllers/incidentController.js';

const router = Router();

router.use(requireDemoUser);
router.post('/', createIncident);
router.get('/:id', getIncident);
router.patch('/:id', updateIncident);

export default router;
