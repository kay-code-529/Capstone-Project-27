import { rateLimit } from 'express-rate-limit';
import { ApiError } from './errors.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

function createRateLimit(limit, message) {
  return rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res, next, options) =>
      next(new ApiError(429, 'RATE_LIMITED', options.message || message)),
  });
}

export const contactRateLimit = createRateLimit(60, 'Too many messages. Try again later.');
export const uploadRateLimit = createRateLimit(120, 'Too many uploads. Try again later.');
export const writeRateLimit = createRateLimit(60, 'Too many requests. Try again later.');
export const registerRateLimit = createRateLimit(30, 'Too many registration attempts.');
export const loginRateLimit = createRateLimit(60, 'Too many sign-in attempts.');
export const passwordResetRateLimit = createRateLimit(30, 'Too many reset requests.');
export const passwordResetConfirmRateLimit = createRateLimit(
  40,
  'Too many password reset attempts.',
);
