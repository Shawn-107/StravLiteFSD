import { Router } from 'express';
import requireDemoUser from '../middleware/demoUser.js';
import { listRoutes, compareRoutes, getRoute, addRouteCheck } from '../controllers/routeController.js';

const router = Router();

router.get('/', listRoutes);
// Must come before '/:id', or "compare" would be read as a route ID.
router.get('/compare', compareRoutes);
router.get('/:id', getRoute);
router.post('/:id/checks', requireDemoUser, addRouteCheck);

export default router;
