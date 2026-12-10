import { Router } from 'express';
import requireDemoUser from '../middleware/demoUser.js';
import {
  listUsers,
  getMe,
  saveRoute,
  unsaveRoute,
  addContact,
  updateContact,
  deleteContact,
} from '../controllers/userController.js';

const router = Router();

router.get('/', listUsers);

// Everything under /me belongs to the selected demo user.
router.use('/me', requireDemoUser);
router.get('/me', getMe);
router.put('/me/saved-routes/:routeId', saveRoute);
router.delete('/me/saved-routes/:routeId', unsaveRoute);
router.post('/me/contacts', addContact);
router.patch('/me/contacts/:id', updateContact);
router.delete('/me/contacts/:id', deleteContact);

export default router;
