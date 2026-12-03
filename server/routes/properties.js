import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { createPropertyController } from '../controllers/propertyController.js';
import { writeRateLimit } from '../middleware/rateLimit.js';
import { requireRole } from '../middleware/rbac.js';
import { validate } from '../middleware/validate.js';

const STATUSES = [
  'draft',
  'submitted',
  'inspection_scheduled',
  'inspection_complete',
  'changes_requested',
  'resubmitted',
  'verified',
  'rejected',
];

const VERIFICATIONS = ['all', 'inspected', 'id_checked', 'meters_tested'];

const idRule = param('id').isString().notEmpty().withMessage('id is required.');

const listRules = [
  query('query').optional().isString().withMessage('query must be a string.'),
  query('area').optional().isString().withMessage('area must be a string.'),
  query('type').optional().isString().withMessage('type must be a string.'),
  query('minPrice').optional().isInt({ min: 0 }).withMessage('minPrice must be a non-negative integer.'),
  query('maxPrice')
    .optional()
    .isInt({ min: 0 })
    .withMessage('maxPrice must be a non-negative integer.')
    .custom((value, { req }) => {
      if (req.query.minPrice === undefined) return true;
      const minimum = Number(req.query.minPrice);
      return !Number.isFinite(minimum) || minimum <= Number(value);
    })
    .withMessage('maxPrice must not be below minPrice.'),
  query('bedrooms')
    .optional()
    .isInt({ min: 1, max: 10 })
    .withMessage('bedrooms must be an integer from 1 to 10.'),
  query('verification')
    .optional()
    .custom((value) => String(value).split(',').every((check) => VERIFICATIONS.includes(check)))
    .withMessage('verification must be a supported filter value.'),
  query('maxRisk')
    .optional()
    .isIn(['all', 'low', 'medium', 'high'])
    .withMessage('maxRisk must be a supported risk level.'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer.'),
  query('pageSize')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('pageSize must be an integer from 1 to 50.'),
  query('sort')
    .optional()
    .isIn(['recommended', 'price_asc', 'price_desc', 'trust_desc', 'newest'])
    .withMessage('sort must be a supported sort value.'),
];

function textRule(field, { optional = true, max = 140 } = {}) {
  const chain = optional ? body(field).optional() : body(field);
  return chain
    .isString()
    .withMessage(`${field} must be a string.`)
    .bail()
    .isLength({ min: 2, max })
    .withMessage(`${field} must be between 2 and ${max} characters.`);
}

function integerRule(field, { optional = true, min, max } = {}) {
  const chain = optional ? body(field).optional() : body(field);
  return chain
    .isInt({ min, max })
    .withMessage(`${field} must be an integer from ${min} to ${max}.`);
}

function statusRule(optional = true) {
  const chain = optional ? body('status').optional() : body('status');
  return chain
    .isString()
    .withMessage('status must be a string.')
    .bail()
    .toLowerCase()
    .isIn(STATUSES)
    .withMessage('status is not a supported listing state.');
}

function createRules() {
  return [
    textRule('title', { optional: false, max: 140 }),
    textRule('type', { optional: false, max: 80 }),
    textRule('area', { max: 100 }),
    textRule('city', { max: 100 }),
    textRule('region', { max: 100 }),
    textRule('addressLabel', { max: 160 }),
    body('description')
      .optional()
      .isString()
      .withMessage('description must be a string.')
      .bail()
      .isLength({ max: 2000 })
      .withMessage('description must be at most 2000 characters.'),
    body('amenities').optional().isArray().withMessage('amenities must be an array.'),
    integerRule('monthlyRent', { optional: false, min: 1, max: 1000000 }),
    integerRule('bedrooms', { optional: false, min: 1, max: 10 }),
    integerRule('bathrooms', { optional: false, min: 1, max: 10 }),
    integerRule('advanceMonths', { optional: false, min: 0, max: 60 }),
    statusRule(),
  ];
}

function updateRules() {
  return [
    textRule('title', { max: 140 }),
    textRule('type', { max: 80 }),
    textRule('area', { max: 100 }),
    textRule('city', { max: 100 }),
    textRule('region', { max: 100 }),
    textRule('addressLabel', { max: 160 }),
    body('description')
      .optional()
      .isString()
      .withMessage('description must be a string.')
      .bail()
      .isLength({ max: 2000 })
      .withMessage('description must be at most 2000 characters.'),
    body('amenities').optional().isArray().withMessage('amenities must be an array.'),
    integerRule('monthlyRent', { min: 1, max: 1000000 }),
    integerRule('bedrooms', { min: 1, max: 10 }),
    integerRule('bathrooms', { min: 1, max: 10 }),
    integerRule('advanceMonths', { min: 0, max: 60 }),
    statusRule(),
  ];
}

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
