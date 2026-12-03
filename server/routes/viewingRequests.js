import { Router } from 'express';
import { body, param } from 'express-validator';
import { createWorkflowController } from '../controllers/workflowController.js';
import { requireAuth } from '../middleware/auth.js';
import { contactRateLimit, writeRateLimit } from '../middleware/rateLimit.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const PHONE_PATTERN = /^0\d{9}$/;

function tomorrowOrLater(value) {
  const minimum = new Date();
  minimum.setUTCHours(0, 0, 0, 0);
  minimum.setUTCDate(minimum.getUTCDate() + 1);
  return typeof value === 'string' && value >= minimum.toISOString().slice(0, 10);
}

const idRule = param('id').isString().notEmpty().withMessage('id is required.');

const dateRule = body('preferredDate')
  .isString()
  .withMessage('preferredDate is required.')
  .bail()
  .matches(DATE_PATTERN)
  .withMessage('preferredDate must be a YYYY-MM-DD date.')
  .bail()
  .custom(tomorrowOrLater)
  .withMessage('preferredDate must be tomorrow or later.');

const timeRule = body('preferredTime')
  .isString()
  .withMessage('preferredTime is required.')
  .bail()
  .matches(TIME_PATTERN)
  .withMessage('preferredTime must use 24-hour HH:MM format.');

function createRules() {
  return [
    body('propertyId').isString().notEmpty().withMessage('propertyId is required.'),
    dateRule,
    timeRule,
    body('phone')
      .isString()
      .withMessage('phone is required.')
      .bail()
      .matches(PHONE_PATTERN)
      .withMessage('Phone must be a complete Ghana number.'),
    body('message')
      .optional({ nullable: true })
      .isString()
      .withMessage('message must be a string.')
      .bail()
      .isLength({ max: 400 })
      .withMessage('message must be at most 400 characters.'),
  ];
}

function rescheduleRules() {
  return [dateRule, timeRule];
}

export function createViewingRequestRoutes({ workflowService }) {
  const router = Router();
  const controller = createWorkflowController(workflowService);

  router.get('/', requireAuth, controller.listViewingRequests);
  router.post('/', writeRateLimit, requireRole('renter'), ...createRules(), validate, controller.createViewingRequest);
  router.post(
    '/questions',
    contactRateLimit,
    requireRole('renter'),
    body('propertyId').isString().notEmpty().withMessage('propertyId is required.'),
    body('message').isString().isLength({ min: 5, max: 400 }).withMessage('message must be 5 to 400 characters.'),
    validate,
    controller.askLandlord,
  );
  router.patch(
    '/:id/respond',
    requireRole('landlord'),
    idRule,
    body('action').isIn(['CONFIRM', 'DECLINE']).withMessage('action must be CONFIRM or DECLINE.'),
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
