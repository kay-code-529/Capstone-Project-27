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

function call(method, ...args) {
  return new Promise((resolve, reject) => {
    method(...args, (error, result) => (error ? reject(error) : resolve(result)));
  });
}

// Signs a user out everywhere, e.g. after their password changes.
export async function endUserSessions(store, userId) {
  if (!store || userId === undefined || userId === null) return;
  const id = String(userId);
  if (typeof store.quotedTable === 'function' && typeof store.query === 'function') {
    await call(
      store.query.bind(store),
      `DELETE FROM ${store.quotedTable()} WHERE sess->>'userId' = $1`,
      [id],
    );
    return;
  }
  if (typeof store.all !== 'function') return;
  const sessions = (await call(store.all.bind(store))) ?? {};
  const entries = Array.isArray(sessions)
    ? sessions.map((sess) => [sess.id, sess])
    : Object.entries(sessions);
  for (const [sid, sess] of entries) {
    if (sid && String(sess?.userId) === id) await call(store.destroy.bind(store), sid);
  }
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
