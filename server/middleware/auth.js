import { ApiError } from './errors.js';

export function getSessionUser(req) {
  if (req.user && req.user.id) {
    return req.user;
  }
  if (req.session && req.session.userId) {
    return { id: req.session.userId, role: req.session.role };
  }
  return null;
}

export function requireAuth(req, res, next) {
  const user = getSessionUser(req);
  if (!user || !user.id) {
    return next(new ApiError(401, 'UNAUTHENTICATED', 'Authentication required.'));
  }
  req.user = user;
  return next();
}
