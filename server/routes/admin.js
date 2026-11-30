import { Router } from 'express';
import { body, param } from 'express-validator';
import { createWorkflowController } from '../controllers/workflowController.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';

const idRule = param('id').isString().notEmpty().withMessage('id is required.');
const reasonRule = body('reason')
  .isString()
  .trim()
  .notEmpty()
  .withMessage('reason is required.');

export function createAdminRoutes({ workflowService }) {
  const router = Router();
  const controller = createWorkflowController(workflowService);

  router.use(requireRole('admin'));

  router.get('/overview', controller.overview);
  router.get('/duplicates', controller.duplicates);
  router.post(
    '/duplicates/:id/resolve',
    idRule,
    body('decision')
      .isIn(['KEEP_BOTH', 'REMOVE_ONE'])
      .withMessage('decision must be KEEP_BOTH or REMOVE_ONE.'),
    reasonRule,
    validate,
    controller.resolveDuplicate,
  );
  router.get('/high-risk', controller.highRisk);
  router.post('/high-risk/:id/resolve', idRule, reasonRule, validate, controller.resolveHighRisk);
  router.post(
    '/properties/:id/verify',
    idRule,
    body('reason').optional({ nullable: true }).isString().withMessage('reason must be a string.'),
    validate,
    controller.verifyProperty,
  );
  router.post('/properties/:id/reject', idRule, reasonRule, validate, controller.rejectProperty);

  return router;
}

export default createAdminRoutes;
