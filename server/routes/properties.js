import { Router } from 'express';
import { createPropertyController } from '../controllers/propertyController.js';
import { writeRateLimit } from '../middleware/rateLimit.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { createRules, idRule, listRules, updateRules } from '../validation/propertyRules.js';

export function createPropertyRoutes({ propertyService }) {
  const router = Router();
  const controller = createPropertyController(propertyService);

  router.get('/', ...listRules, validate, controller.list);
  router.get('/mine', requireRole('landlord'), controller.listOwn);
  router.get('/mine/:id', requireRole('landlord'), idRule, validate, controller.ownDetail);
  router.get('/:id/trust-report', idRule, validate, controller.trustReport);
  router.get('/:id/timeline', idRule, validate, controller.timeline);
  router.get('/:id', idRule, validate, controller.detail);
  router.post('/', writeRateLimit, requireRole('landlord'), ...createRules(), validate, controller.create);
  router.patch(
    '/:id',
    requireRole('landlord', 'admin'),
    idRule,
    ...updateRules(),
    validate,
    controller.update,
  );

  return router;
}

export default createPropertyRoutes;
