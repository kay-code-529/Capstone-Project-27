import { Router } from 'express';
import { body, param } from 'express-validator';
import { createWorkflowController } from '../controllers/workflowController.js';
import { requireAuth } from '../middleware/auth.js';
import { contactRateLimit } from '../middleware/rateLimit.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';

const idRule = param('id').isString().notEmpty().withMessage('id is required.');

export function createReportRoutes({ workflowService }) {
  const router = Router();
  const controller = createWorkflowController(workflowService);

  router.use(requireAuth);

  router.post(
    '/',
    contactRateLimit,
    body('issueType').isString().trim().notEmpty().withMessage('issueType is required.'),
    body('description').isString().trim().notEmpty().withMessage('description is required.'),
    body('propertyId')
      .optional({ nullable: true })
      .isString()
      .notEmpty()
      .withMessage('propertyId must be a non-empty string.'),
    body('contactEmail')
      .optional({ nullable: true })
      .isEmail()
      .withMessage('contactEmail must be a valid address.'),
    body('evidence').optional({ nullable: true }).isArray().withMessage('evidence must be an array.'),
    validate,
    controller.createReport,
  );
  router.get('/', controller.listReports);
  router.get('/:id', idRule, validate, controller.reportDetail);
  router.patch(
    '/:id/status',
    requireRole('admin'),
    idRule,
    body('status')
      .isIn(['awaiting_review', 'in_review', 'resolved', 'dismissed'])
      .withMessage('status is not a supported report status.'),
    body('note').optional({ nullable: true }).isString().withMessage('note must be a string.'),
    validate,
    controller.updateReportStatus,
  );

  return router;
}

export default createReportRoutes;
