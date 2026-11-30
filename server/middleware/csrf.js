import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';
import { ApiError } from './errors.js';

export const CSRF_COOKIE_NAME = 'XSRF-TOKEN';
export const CSRF_HEADER_NAME = 'X-XSRF-TOKEN';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function parseCookies(cookieHeader) {
  const cookies = {};
  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0) continue;
    const name = part.slice(0, separator).trim();
    if (!name) continue;
    const rawValue = part.slice(separator + 1).trim();
    try {
      cookies[name] = decodeURIComponent(rawValue);
    } catch {
      cookies[name] = rawValue;
    }
  }
  return cookies;
}

function tokensMatch(cookieToken, headerToken) {
  const cookieDigest = createHash('sha256').update(String(cookieToken)).digest();
  const headerDigest = createHash('sha256').update(String(headerToken)).digest();
  return timingSafeEqual(cookieDigest, headerDigest);
}

export function csrfProtect(req, res, next) {
  const safeMethod = SAFE_METHODS.has(req.method);
  const cookieToken = parseCookies(req.headers.cookie)[CSRF_COOKIE_NAME];

  if (!cookieToken && safeMethod) {
    const issuedToken = randomBytes(32).toString('base64url');
    res.cookie(CSRF_COOKIE_NAME, issuedToken, {
      httpOnly: false,
      sameSite: 'lax',
      secure: env.isProduction,
      path: '/',
    });
  }

  if (safeMethod) return next();

  const headerToken = req.get(CSRF_HEADER_NAME);
  if (!cookieToken || !headerToken || !tokensMatch(cookieToken, headerToken)) {
    return next(new ApiError(403, 'CSRF_FAILED', 'CSRF token is missing or does not match.'));
  }

  return next();
}
