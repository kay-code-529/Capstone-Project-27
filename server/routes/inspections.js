import { Router } from 'express';
import { body, param } from 'express-validator';
import { createWorkflowController } from '../controllers/workflowController.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';

const idRule = param('id').isString().notEmpty().withMessage('id is required.');

export function createInspectionRoutes({ workflowService }) {
  const router = Router();
  const controller = createWorkflowController(workflowService);

  router.get('/', requireRole('inspector', 'admin'), controller.listInspections);
  router.get('/queue', requireRole('inspector'), controller.inspectionQueue);
  router.post(
    '/',
    requireRole('inspector'),
    body('propertyId').isString().notEmpty().withMessage('propertyId is required.'),
    validate,
    controller.claimInspection,
  );
  router.get('/:id', requireRole('inspector', 'admin'), idRule, validate, controller.inspectionDetail);
  router.post(
    '/:id/complete',
    requireRole('inspector'),
    idRule,
    body('items').isObject().withMessage('items must contain the five inspection checks.'),
    body('notes').isString().withMessage('notes is required.'),
    validate,
    controller.completeInspection,
  );
  router.post(
    '/:id/request-changes',
    requireRole('inspector'),
    idRule,
    body('reason').isString().trim().notEmpty().withMessage('reason is required.'),
    validate,
    controller.requestInspectionChanges,
  );

  return router;
}

export default createInspectionRoutes;
