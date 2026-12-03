import { Router } from 'express';
import { param } from 'express-validator';
import { createMediaController } from '../controllers/mediaController.js';
import { uploadRateLimit } from '../middleware/rateLimit.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';

export function createUploadRoutes({ mediaService }) {
  const router = Router();
  const controller = createMediaController(mediaService);
  const idRule = param('id').isString().notEmpty().withMessage('id is required.');

  router.post(
    '/',
    uploadRateLimit,
    requireRole('renter', 'landlord', 'inspector', 'admin'),
    controller.upload,
  );
  // Photos of a verified listing are public; the service keeps the rest private.
  router.get('/:id', idRule, validate, controller.stream);

  return router;
}

export default createUploadRoutes;
