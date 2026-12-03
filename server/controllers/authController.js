import { baseSessionCookieOptions, endUserSessions, SESSION_COOKIE_NAME } from '../config/session.js';
import { ApiError, asyncHandler } from '../middleware/errors.js';

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
}

function destroySession(req) {
  return new Promise((resolve, reject) => {
    req.session.destroy((error) => (error ? reject(error) : resolve()));
  });
}

export function createAuthController(service) {
  return {
    register: asyncHandler(async (req, res) => {
      const user = await service.register(req.body);
      res.status(201).json({ user });
    }),

    login: asyncHandler(async (req, res) => {
      const user = await service.login(req.body?.email, req.body?.password);
      await regenerateSession(req);
      req.session.userId = user.id;
      req.session.role = String(user.role).toLowerCase();
      res.status(200).json({ user });
    }),

    logout: asyncHandler(async (req, res) => {
      await destroySession(req);
      res.clearCookie(SESSION_COOKIE_NAME, baseSessionCookieOptions());
      res.status(204).end();
    }),

    me: asyncHandler(async (req, res) => {
      const user = await service.findById(req.session?.userId);
      if (!user) {
        throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication required.');
      }
      res.status(200).json({ user });
    }),

    requestPasswordReset: asyncHandler(async (req, res) => {
      await service.requestPasswordReset(req.body?.email);
      res.status(202).json({
        message: 'If the account exists, a reset link has been issued.',
      });
    }),

    resetPassword: asyncHandler(async (req, res) => {
      const result = await service.resetPassword(req.params.token, req.body?.password);
      await endUserSessions(req.sessionStore, result?.userId);
      res.status(200).json({ message: 'Password updated. Please sign in again.' });
    }),
  };
}
