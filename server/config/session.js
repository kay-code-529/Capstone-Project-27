import connectPgSimple from 'connect-pg-simple';
import session from 'express-session';
import { env } from './env.js';

export const SESSION_COOKIE_NAME = 'rentsafe.sid';

const SESSION_LIFETIME_MS = 2 * 60 * 60 * 1000;

export function baseSessionCookieOptions() {
  return {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
  };
}

export function sessionCookieOptions() {
  return { ...baseSessionCookieOptions(), maxAge: SESSION_LIFETIME_MS };
}

function createDefaultStore() {
  if (env.databaseUrl && env.nodeEnv !== 'test') {
    const PgStore = connectPgSimple(session);
    return new PgStore({
      conString: env.databaseUrl,
      tableName: 'sessions',
      createTableIfMissing: false,
    });
  }
  return new session.MemoryStore();
}

export function createSessionMiddleware({ store, secret, useMemoryStore = false } = {}) {
  const selectedStore =
    store ?? (useMemoryStore ? new session.MemoryStore() : createDefaultStore());
  const developmentSecret = env.isProduction
    ? undefined
    : 'rentsafe-local-development-session-secret';

  return session({
    name: SESSION_COOKIE_NAME,
    secret: secret || env.sessionSecret || developmentSecret,
    resave: false,
    saveUninitialized: false,
    store: selectedStore,
    cookie: sessionCookieOptions(),
  });
}
