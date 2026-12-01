import { Router } from 'express';
import { param } from 'express-validator';
import { asyncHandler } from '../middleware/errors.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const idRule = param('id').isString().notEmpty().withMessage('id is required.');

export function createNotificationRoutes({ notificationService }) {
  const router = Router();

  router.use(requireAuth);
  router.get(
    '/',
    asyncHandler(async (req, res) => {
      res.status(200).json(await notificationService.listNotifications(req.user.id));
    }),
  );
  router.patch(
    '/:id/read',
    idRule,
    validate,
    asyncHandler(async (req, res) => {
      const notification = await notificationService.markNotificationRead(req.user.id, req.params.id);
      res.status(200).json({ notification });
    }),
  );

  return router;
}

export default createNotificationRoutes;
