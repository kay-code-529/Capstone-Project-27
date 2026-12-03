import { body } from 'express-validator';

export const REVIEW_BODY_MIN = 10;
export const REVIEW_BODY_MAX = 600;

export function reviewRules() {
  return [
    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage('rating must be a whole number from 1 to 5.')
      .toInt(),
    body('body')
      .isString()
      .withMessage('body is required.')
      .bail()
      .trim()
      .isLength({ min: REVIEW_BODY_MIN, max: REVIEW_BODY_MAX })
      .withMessage(`body must be ${REVIEW_BODY_MIN} to ${REVIEW_BODY_MAX} characters.`),
  ];
}
