import { Router } from 'express';
import { param } from 'express-validator';
import { asyncHandler } from '../middleware/errors.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';

const propertyIdRule = param('propertyId').isString().notEmpty().withMessage('propertyId is required.');

export function createRenterRoutes({ savedPropertyService }) {
  const router = Router();

  router.use(requireRole('renter'));
  router.get(
    '/saved',
    asyncHandler(async (req, res) => {
      res.status(200).json(await savedPropertyService.listSavedProperties(req.user.id));
    }),
  );
  router.post(
    '/saved/:propertyId',
    propertyIdRule,
    validate,
    asyncHandler(async (req, res) => {
      const saved = await savedPropertyService.saveProperty(req.user.id, req.params.propertyId);
      res.status(201).json({ saved });
    }),
  );
  router.delete(
    '/saved/:propertyId',
    propertyIdRule,
    validate,
    asyncHandler(async (req, res) => {
      await savedPropertyService.unsaveProperty(req.user.id, req.params.propertyId);
      res.status(204).end();
    }),
  );

  return router;
}

export default createRenterRoutes;
