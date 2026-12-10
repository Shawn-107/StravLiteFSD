import { Router } from 'express';
import requireDemoUser from '../middleware/demoUser.js';
import { getGroup, createGroup, updateGroup } from '../controllers/groupController.js';

const router = Router();

router.use(requireDemoUser);
router.post('/', createGroup);
router.get('/:id', getGroup);
router.patch('/:id', updateGroup);

export default router;
