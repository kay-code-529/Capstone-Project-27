import { body, param, validationResult } from 'express-validator';
import { ApiError } from './errors.js';

export function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const details = result.array().map((error) => ({
    field: error.path ?? error.param,
    message: error.msg,
  }));
  return next(new ApiError(422, 'VALIDATION_FAILED', 'Request validation failed.', details));
}

function strongPassword(field = 'password') {
  return [
    body(field)
      .isString()
      .withMessage(`${field} must be a string.`)
      .bail()
      .isLength({ min: 8, max: 128 })
      .withMessage('Password must be between 8 and 128 characters.')
      .bail()
      .matches(/[A-Za-z]/)
      .withMessage('Password must contain a letter.')
      .bail()
      .matches(/\d/)
      .withMessage('Password must contain a number.'),
  ];
}

function matchingConfirmation() {
  return body('confirmPassword')
    .isString()
    .withMessage('confirmPassword is required.')
    .bail()
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match.');
}

function emailField() {
  return body('email')
    .isString()
    .withMessage('Email is required.')
    .bail()
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Email must be a valid address.');
}

function roleRule(roles) {
  return body('role')
    .isString()
    .withMessage('Role is required.')
    .bail()
    .trim()
    .toLowerCase()
    .isIn(roles)
    .withMessage(`Role must be ${roles.map((role) => role.toUpperCase()).join(' or ')}.`);
}

/** Sign-up rules for the given roles. The API offers renter and landlord only. */
export function registerRules(roles = ['renter', 'landlord']) {
  return [
    body('fullName')
      .isString()
      .withMessage('Full name is required.')
      .bail()
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage('Full name must be between 2 and 100 characters.'),
    emailField(),
    body('phone')
      .optional({ nullable: true })
      .isString()
      .withMessage('Phone must be a string.')
      .bail()
      .matches(/^0\d{9}$/)
      .withMessage('Phone must be a complete Ghana number.'),
    ...strongPassword(),
    matchingConfirmation(),
    roleRule(roles),
  ];
}

const RULE_SETS = {
  register: registerRules(),
  login: [
    emailField(),
    body('password').isString().withMessage('Password is required.'),
  ],
  passwordResetRequest: [emailField()],
  passwordResetConfirm: [
    param('token').isString().notEmpty().withMessage('Reset token is required.'),
    ...strongPassword(),
    matchingConfirmation(),
  ],
};

export function validationRules(name) {
  const rules = RULE_SETS[name];
  if (!rules) {
    throw new Error(`Unknown validation rule set: ${name}`);
  }
  return rules;
}
