import { Router } from 'express';
import { body, header, param } from 'express-validator';
import { createEscrowController } from '../controllers/escrowController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';

const idRule = param('id').isString().notEmpty().withMessage('id is required.');
const propertyIdRule = body('propertyId').isString().notEmpty().withMessage('propertyId is required.');
const keyRule = header('Idempotency-Key')
  .isString()
  .trim()
  .notEmpty()
  .isLength({ max: 200 })
  .withMessage('A non-empty Idempotency-Key header of at most 200 characters is required.');
const checksRule = body('checks')
  .optional({ nullable: true })
  .isObject()
  .withMessage('checks must be an object.');

export function createEscrowRoutes({ escrowService }) {
  const router = Router();
  const controller = createEscrowController(escrowService);

  router.use(requireAuth);
  router.post(
    '/',
    requireRole('renter'),
    keyRule,
    propertyIdRule,
    validate,
    controller.create,
  );
  router.get('/', requireRole('renter'), controller.list);
  router.get('/:id', requireRole('renter', 'admin'), idRule, validate, controller.detail);
  router.patch(
    '/:id/walkthrough',
    requireRole('renter'),
    idRule,
    checksRule,
    validate,
    controller.walkthrough,
  );
  router.patch(
    '/:id/handover',
    requireRole('renter'),
    idRule,
    validate,
    controller.handover,
  );

  return router;
}

export default createEscrowRoutes;
