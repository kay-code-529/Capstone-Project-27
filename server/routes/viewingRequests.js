import { Router } from 'express';
import { createWorkflowController } from '../controllers/workflowController.js';
import { requireAuth } from '../middleware/auth.js';
import { contactRateLimit, writeRateLimit } from '../middleware/rateLimit.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { createRules, idRule, questionRules, rescheduleRules, respondRules } from '../validation/viewingRules.js';

export function createViewingRequestRoutes({ workflowService }) {
  const router = Router();
  const controller = createWorkflowController(workflowService);

  router.get('/', requireAuth, controller.listViewingRequests);
  router.post('/', writeRateLimit, requireRole('renter'), ...createRules(), validate, controller.createViewingRequest);
  router.post(
    '/questions',
    contactRateLimit,
    requireRole('renter'),
    ...questionRules(),
    validate,
    controller.askLandlord,
  );
  router.patch(
    '/:id/respond',
    requireRole('landlord'),
    idRule,
    ...respondRules(),
    validate,
    controller.respondToRequest,
  );
  router.patch(
    '/:id/reschedule',
    requireRole('renter'),
    idRule,
    ...rescheduleRules(),
    validate,
    controller.rescheduleRequest,
  );
  router.patch('/:id/cancel', requireRole('renter'), idRule, validate, controller.cancelRequest);

  return router;
}

export default createViewingRequestRoutes;
