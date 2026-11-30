import { Router } from 'express';
import { createAuthController } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import {
  loginRateLimit,
  passwordResetConfirmRateLimit,
  passwordResetRateLimit,
  registerRateLimit,
} from '../middleware/rateLimit.js';
import { validate, validationRules } from '../middleware/validate.js';

export function createAuthRoutes({ authService }) {
  const router = Router();
  const controller = createAuthController(authService);

  router.post(
    '/register',
    registerRateLimit,
    ...validationRules('register'),
    validate,
    controller.register,
  );
  router.post('/login', loginRateLimit, ...validationRules('login'), validate, controller.login);
  router.post('/logout', requireAuth, controller.logout);
  router.get('/me', requireAuth, controller.me);
  router.post(
    '/password-reset/request',
    passwordResetRateLimit,
    ...validationRules('passwordResetRequest'),
    validate,
    controller.requestPasswordReset,
  );
  router.post(
    '/password-reset/:token',
    passwordResetConfirmRateLimit,
    ...validationRules('passwordResetConfirm'),
    validate,
    controller.resetPassword,
  );

  return router;
}

export default createAuthRoutes;
