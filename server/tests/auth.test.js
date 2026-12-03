import { describe, expect, it, vi } from 'vitest';
import bcrypt from 'bcryptjs';
import session from 'express-session';
import request from 'supertest';
import { createApp } from '../app.js';
import { createAuthService } from '../services/authService.js';

const PASSWORD = 'StrongPass1';
const RESET_TOKEN = 'single-use-reset-token';
const FIXED_NOW = new Date('2026-01-01T00:00:00.000Z');

function createFakeModels() {
  const users = [];
  const tokens = [];

  const User = {
    scope() {
      return this;
    },
    unscoped() {
      return this;
    },
    findOne: async ({ where }) => users.find((user) => user.email === where.email) ?? null,
    findByPk: async (id) => users.find((user) => user.id === id) ?? null,
    create: async (values) => {
      const row = {
        id: `user-${users.length + 1}`,
        status: 'active',
        createdAt: FIXED_NOW.toISOString(),
        updatedAt: FIXED_NOW.toISOString(),
        ...values,
      };
      users.push(row);
      return row;
    },
    update: async (values, { where }) => {
      const row = users.find((user) => user.id === where.id);
      if (!row) return [0];
      Object.assign(row, values);
      return [1];
    },
  };

  const PasswordResetToken = {
    scope() {
      return this;
    },
    unscoped() {
      return this;
    },
    create: async (values) => {
      const row = {
        id: `token-${tokens.length + 1}`,
        usedAt: null,
        createdAt: FIXED_NOW.toISOString(),
        ...values,
      };
      tokens.push(row);
      return row;
    },
    findOne: async ({ where }) => tokens.find((token) => token.tokenHash === where.tokenHash) ?? null,
    update: async (values, { where }) => {
      const row = tokens.find(
        (token) => token.id === where.id && token.usedAt === where.usedAt,
      );
      if (!row) return [0];
      Object.assign(row, values);
      return [1];
    },
  };

  return { users, tokens, User, PasswordResetToken };
}

function setup(overrides = {}) {
  const fake = createFakeModels();
  let clock = FIXED_NOW;
  const authService =
    overrides.authService ??
    createAuthService({
      User: fake.User,
      PasswordResetToken: fake.PasswordResetToken,
      now: () => clock,
      generateResetToken: () => RESET_TOKEN,
    });
  const app = createApp({
    authService,
    sessionStore: new session.MemoryStore(),
    ...overrides.app,
  });

  return {
    app,
    fake,
    setNow(value) {
      clock = value;
    },
    async csrfToken(agent) {
      const response = await agent.get('/api/health');
      expect(response.status).toBe(200);
      const cookie = (response.headers['set-cookie'] ?? []).find((entry) =>
        entry.startsWith('XSRF-TOKEN='),
      );
      expect(cookie).toBeDefined();
      return decodeURIComponent(cookie.split(';')[0].slice('XSRF-TOKEN='.length));
    },
  };
}

function registration(overrides = {}) {
  return {
    fullName: 'Ama Mensah',
    email: 'ama@example.com',
    phone: '0245550100',
    password: PASSWORD,
    confirmPassword: PASSWORD,
    role: 'RENTER',
    ...overrides,
  };
}

async function register(agent, token, overrides) {
  return agent
    .post('/api/auth/register')
    .set('X-XSRF-TOKEN', token)
    .send(registration(overrides));
}

describe('auth API', () => {
  it('hashes the password with bcrypt and returns only public user fields', async () => {
    const { app, fake, csrfToken } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);

    const response = await register(agent, token);

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      email: 'ama@example.com',
      fullName: 'Ama Mensah',
      role: 'RENTER',
      status: 'ACTIVE',
    });
    expect(response.body.user).not.toHaveProperty('passwordHash');
    expect(fake.users).toHaveLength(1);
    expect(fake.users[0].passwordHash).not.toBe(PASSWORD);
    expect(await bcrypt.compare(PASSWORD, fake.users[0].passwordHash)).toBe(true);
    expect(response.text).not.toContain(PASSWORD);
  });

  it('rejects a duplicate email with 409 EMAIL_IN_USE', async () => {
    const { app, csrfToken } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);

    await register(agent, token);
    const duplicate = await register(agent, token, { fullName: 'Another Ama' });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('EMAIL_IN_USE');
    expect(duplicate.body.error.details).toBeNull();
  });

  it('returns 422 with field details and never echoes submitted secrets', async () => {
    const { app, csrfToken } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    const secret = 'DoNotEchoThisPassword123';

    const response = await agent
      .post('/api/auth/register')
      .set('X-XSRF-TOKEN', token)
      .send(
        registration({
          email: 'not-an-email',
          password: secret,
          confirmPassword: 'different',
          role: 'ADMIN',
        }),
      );

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    expect(Array.isArray(response.body.error.details)).toBe(true);
    const fields = response.body.error.details.map((detail) => detail.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'role']));
    expect(response.text).not.toContain(secret);
    expect(response.text).not.toContain('different');
  });

  it('does not allow public self-registration as ADMIN or INSPECTOR', async () => {
    const { app, fake, csrfToken } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);

    const admin = await register(agent, token, { email: 'admin@example.com', role: 'ADMIN' });
    const inspector = await register(agent, token, {
      email: 'inspector@example.com',
      role: 'INSPECTOR',
    });

    expect(admin.status).toBe(422);
    expect(inspector.status).toBe(422);
    expect(fake.users).toHaveLength(0);
  });

  it('sets an HttpOnly session cookie on login and returns a public-safe user', async () => {
    const { app, csrfToken } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await register(agent, token);

    const login = await agent
      .post('/api/auth/login')
      .set('X-XSRF-TOKEN', token)
      .send({ email: 'AMA@example.com', password: PASSWORD });

    expect(login.status).toBe(200);
    expect(login.body).toHaveProperty('user');
    expect(login.body.user).not.toHaveProperty('passwordHash');
    expect((login.headers['set-cookie'] ?? []).some((cookie) =>
      /^rentsafe\.sid=/.test(cookie) && /HttpOnly/i.test(cookie) && /SameSite=Lax/i.test(cookie),
    )).toBe(true);
    expect(login.text).not.toContain(PASSWORD);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body).toEqual({ user: login.body.user });
    expect(me.text).not.toContain('passwordHash');
  });

  it('returns a generic 401 for bad credentials', async () => {
    const { app, csrfToken } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await register(agent, token);

    const wrongPassword = await agent
      .post('/api/auth/login')
      .set('X-XSRF-TOKEN', token)
      .send({ email: 'ama@example.com', password: 'WrongPass1' });
    const unknownEmail = await agent
      .post('/api/auth/login')
      .set('X-XSRF-TOKEN', token)
      .send({ email: 'nobody@example.com', password: 'WrongPass1' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(unknownEmail.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  it('returns 401 from /api/auth/me without a session', async () => {
    const { app } = setup();

    const response = await request(app).get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('destroys the session on logout so a later /api/auth/me is 401', async () => {
    const { app, csrfToken } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await register(agent, token);
    await agent
      .post('/api/auth/login')
      .set('X-XSRF-TOKEN', token)
      .send({ email: 'ama@example.com', password: PASSWORD });

    const logout = await agent.post('/api/auth/logout').set('X-XSRF-TOKEN', token);
    expect(logout.status).toBe(204);

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(401);
  });

  it('rejects unsafe requests without a matching CSRF token', async () => {
    const { app, csrfToken } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);

    const missing = await agent.post('/api/auth/register').send(registration());
    const mismatch = await agent
      .post('/api/auth/register')
      .set('X-XSRF-TOKEN', `${token}-tampered`)
      .send(registration());

    expect(missing.status).toBe(403);
    expect(missing.body.error.code).toBe('CSRF_FAILED');
    expect(mismatch.status).toBe(403);
    expect(mismatch.body.error.code).toBe('CSRF_FAILED');
    expect(missing.text).not.toContain(token);
    expect(mismatch.text).not.toContain(token);
  });

  it('accepts a reset token once and rejects reuse with 410 RESET_EXPIRED', async () => {
    const { app, fake, csrfToken } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await register(agent, token);

    const requested = await agent
      .post('/api/auth/password-reset/request')
      .set('X-XSRF-TOKEN', token)
      .send({ email: 'ama@example.com' });
    expect(requested.status).toBe(202);
    expect(requested.text).not.toContain(RESET_TOKEN);
    expect(fake.tokens).toHaveLength(1);
    expect(fake.tokens[0].tokenHash).not.toBe(RESET_TOKEN);

    const confirm = await agent
      .post(`/api/auth/password-reset/${RESET_TOKEN}`)
      .set('X-XSRF-TOKEN', token)
      .send({ password: 'NewStrongPass2', confirmPassword: 'NewStrongPass2' });
    expect(confirm.status).toBe(200);
    expect(confirm.text).not.toContain(RESET_TOKEN);
    expect(await bcrypt.compare('NewStrongPass2', fake.users[0].passwordHash)).toBe(true);

    const reused = await agent
      .post(`/api/auth/password-reset/${RESET_TOKEN}`)
      .set('X-XSRF-TOKEN', token)
      .send({ password: 'ThirdStrongPass3', confirmPassword: 'ThirdStrongPass3' });
    expect(reused.status).toBe(410);
    expect(reused.body.error.code).toBe('RESET_EXPIRED');
    expect(await bcrypt.compare('ThirdStrongPass3', fake.users[0].passwordHash)).toBe(false);
  });

  it('signs the user out of other sessions when the password is reset', async () => {
    const { app, csrfToken } = setup();
    const signedIn = request.agent(app);
    const signedInToken = await csrfToken(signedIn);
    await register(signedIn, signedInToken);
    const login = await signedIn
      .post('/api/auth/login')
      .set('X-XSRF-TOKEN', signedInToken)
      .send({ email: 'ama@example.com', password: PASSWORD });
    expect(login.status).toBe(200);
    expect((await signedIn.get('/api/auth/me')).status).toBe(200);

    const other = request.agent(app);
    const otherToken = await csrfToken(other);
    await other
      .post('/api/auth/password-reset/request')
      .set('X-XSRF-TOKEN', otherToken)
      .send({ email: 'ama@example.com' });
    const confirm = await other
      .post(`/api/auth/password-reset/${RESET_TOKEN}`)
      .set('X-XSRF-TOKEN', otherToken)
      .send({ password: 'NewStrongPass2', confirmPassword: 'NewStrongPass2' });
    expect(confirm.status).toBe(200);

    expect((await signedIn.get('/api/auth/me')).status).toBe(401);
  });

  it('rejects an expired reset token with 410 RESET_EXPIRED', async () => {
    const { app, fake, csrfToken, setNow } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await register(agent, token);
    await agent
      .post('/api/auth/password-reset/request')
      .set('X-XSRF-TOKEN', token)
      .send({ email: 'ama@example.com' });

    fake.tokens[0].expiresAt = new Date('2025-12-31T00:00:00.000Z');
    setNow(FIXED_NOW);

    const response = await agent
      .post(`/api/auth/password-reset/${RESET_TOKEN}`)
      .set('X-XSRF-TOKEN', token)
      .send({ password: 'NewStrongPass2', confirmPassword: 'NewStrongPass2' });

    expect(response.status).toBe(410);
    expect(response.body.error.code).toBe('RESET_EXPIRED');
    expect(await bcrypt.compare('NewStrongPass2', fake.users[0].passwordHash)).toBe(false);
  });

  it('gives the same generic reset acceptance for unknown and known emails', async () => {
    const { app, fake, csrfToken } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await register(agent, token);

    const known = await agent
      .post('/api/auth/password-reset/request')
      .set('X-XSRF-TOKEN', token)
      .send({ email: 'ama@example.com' });
    const unknown = await agent
      .post('/api/auth/password-reset/request')
      .set('X-XSRF-TOKEN', token)
      .send({ email: 'nobody@example.com' });

    expect(unknown.status).toBe(202);
    expect(unknown.body).toEqual(known.body);
    expect(fake.tokens).toHaveLength(1);
    expect(unknown.text).not.toContain('ama@example.com');
    expect(unknown.text).not.toContain(RESET_TOKEN);
  });
});

describe('logout session cookie clearing', () => {
  it('uses the same cookie attributes as session setup under a production-like env', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('DATABASE_URL', 'postgres://user:pass@localhost:5432/rentsafe_test');
    vi.stubEnv('SESSION_SECRET', 'production-like-secret-with-more-than-32-characters');
    vi.stubEnv('CLIENT_ORIGIN', 'https://rentsafe.example.test');
    vi.resetModules();

    try {
      // No store is created here: the fake request only exercises the controller.
      const { SESSION_COOKIE_NAME, sessionCookieOptions } = await import('../config/session.js');
      const { createAuthController } = await import('../controllers/authController.js');

      const setOptions = sessionCookieOptions();
      expect(setOptions).toMatchObject({
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
      });

      const clearCookie = vi.fn();
      const end = vi.fn();
      const res = { clearCookie, status: vi.fn(() => ({ end })) };
      const req = { session: { destroy: (callback) => callback(null) } };

      await createAuthController({}).logout(req, res, () => {});

      expect(clearCookie).toHaveBeenCalledWith(SESSION_COOKIE_NAME, {
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
      });
      const clearedOptions = clearCookie.mock.calls[0][1];
      expect(clearedOptions).not.toHaveProperty('maxAge');
      expect(clearedOptions).toMatchObject({
        path: setOptions.path,
        httpOnly: setOptions.httpOnly,
        sameSite: setOptions.sameSite,
        secure: setOptions.secure,
      });
      expect(res.status).toHaveBeenCalledWith(204);
      expect(end).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});
