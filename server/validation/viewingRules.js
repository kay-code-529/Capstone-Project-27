import { body, param } from 'express-validator';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const PHONE_PATTERN = /^0\d{9}$/;

function tomorrowOrLater(value) {
  const minimum = new Date();
  minimum.setUTCHours(0, 0, 0, 0);
  minimum.setUTCDate(minimum.getUTCDate() + 1);
  return typeof value === 'string' && value >= minimum.toISOString().slice(0, 10);
}

export const idRule = param('id').isString().notEmpty().withMessage('id is required.');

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

export function createRules() {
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

export function rescheduleRules() {
  return [dateRule, timeRule];
}

export function questionRules() {
  return [
    body('propertyId').isString().notEmpty().withMessage('propertyId is required.'),
    body('message').isString().isLength({ min: 5, max: 400 }).withMessage('message must be 5 to 400 characters.'),
  ];
}

export function respondRules() {
  return [
    body('action').isIn(['CONFIRM', 'DECLINE']).withMessage('action must be CONFIRM or DECLINE.'),
  ];
}
