import { ApiError } from './errors.js';
import { getSessionUser, requireAuth } from './auth.js';

function allowedRoles(roles) {
  return new Set(roles.map((role) => String(role).toUpperCase()));
}

function forbidden() {
  return new ApiError(403, 'FORBIDDEN', 'You do not have permission to perform this action.');
}

export function requireRole(...roles) {
  const allowed = allowedRoles(roles);

  return (req, res, next) =>
    requireAuth(req, res, (authError) => {
      if (authError) return next(authError);
      const user = getSessionUser(req);
      req.user = user;
      if (!allowed.has(String(user.role ?? '').toUpperCase())) {
        return next(forbidden());
      }
      return next();
    });
}

export function requireSelfOrRole(paramName, ...roles) {
  const allowed = allowedRoles(roles);

  return (req, res, next) =>
    requireAuth(req, res, (authError) => {
      if (authError) return next(authError);
      const user = getSessionUser(req);
      req.user = user;
      const target = req.params?.[paramName];
      const isSelf = target !== undefined && String(target) === String(user.id);
      if (!isSelf && !allowed.has(String(user.role ?? '').toUpperCase())) {
        return next(forbidden());
      }
      return next();
    });
}
