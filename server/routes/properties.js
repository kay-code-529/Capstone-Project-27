import { Router } from 'express';
import { createPropertyController } from '../controllers/propertyController.js';
import { writeRateLimit } from '../middleware/rateLimit.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';
import { createRules, idRule, listRules, updateRules } from '../validation/propertyRules.js';
import { reviewRules } from '../validation/reviewRules.js';
import { asyncHandler } from '../middleware/errors.js';

export function createPropertyRoutes({ propertyService, reviewService }) {
  const router = Router();
  const controller = createPropertyController(propertyService);

  router.get('/', ...listRules, validate, controller.list);
  router.get('/mine', requireRole('landlord'), controller.listOwn);
  router.get('/mine/:id', requireRole('landlord'), idRule, validate, controller.ownDetail);
  router.get('/:id/trust-report', idRule, validate, controller.trustReport);
  router.get('/:id/timeline', idRule, validate, controller.timeline);
  router.get('/:id', idRule, validate, controller.detail);
  router.get(
    '/:id/reviews/mine',
    requireRole('renter'),
    idRule,
    validate,
    asyncHandler(async (req, res) => {
      res.status(200).json(await reviewService.getOwnReview(req.user.id, req.params.id));
    }),
  );
  router.post(
    '/:id/reviews',
    writeRateLimit,
    requireRole('renter'),
    idRule,
    ...reviewRules(),
    validate,
    asyncHandler(async (req, res) => {
      const { review, created } = await reviewService.submitReview(req.user.id, req.params.id, req.body ?? {});
      res.status(created ? 201 : 200).json({ review });
    }),
  );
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
