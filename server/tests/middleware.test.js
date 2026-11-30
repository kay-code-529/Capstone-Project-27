import { describe, expect, it } from 'vitest';
import express from 'express';
import session from 'express-session';
import request from 'supertest';
import { requireAuth } from '../middleware/auth.js';
import { requireRole, requireSelfOrRole } from '../middleware/rbac.js';
import { csrfProtect } from '../middleware/csrf.js';
import { errorHandler } from '../middleware/errors.js';

function sessionMiddleware() {
  return session({
    secret: 'test-only-session-secret',
    resave: false,
    saveUninitialized: false,
    store: new session.MemoryStore(),
    cookie: { httpOnly: true, sameSite: 'lax' },
  });
}

function createRbacApp() {
  const app = express();
  const state = { adminActions: 0 };

  app.use(sessionMiddleware());
  app.get('/sign-in/:role', (req, res) => {
    req.session.userId = 'user-1';
    req.session.role = req.params.role;
    res.json({ ok: true });
  });
  app.get('/admin/overview', requireAuth, requireRole('ADMIN'), (req, res) => {
    state.adminActions += 1;
    res.json({ ok: true });
  });
  app.get('/users/:id', requireAuth, requireSelfOrRole('id', 'ADMIN'), (req, res) => {
    res.json({ id: req.params.id });
  });
  app.use(errorHandler);

  return { app, state };
}

function createCsrfApp() {
  const app = express();
  app.use(sessionMiddleware());

  const api = express.Router();
  api.use(csrfProtect);
  api.get('/probe', (req, res) => res.json({ ok: true }));
  api.post('/action', (req, res) => res.json({ ok: true }));
  app.use('/api', api);
  app.use(errorHandler);

  return app;
}

describe('RBAC middleware', () => {
  it('denies a renter an admin-only action without changing state', async () => {
    const { app, state } = createRbacApp();
    const agent = request.agent(app);

    await agent.get('/sign-in/renter');
    const denied = await agent.get('/admin/overview');

    expect(denied.status).toBe(403);
    expect(denied.body.error.code).toBe('FORBIDDEN');
    expect(state.adminActions).toBe(0);
  });

  it('allows an admin to reach the admin-only action', async () => {
    const { app, state } = createRbacApp();
    const agent = request.agent(app);

    await agent.get('/sign-in/admin');
    const allowed = await agent.get('/admin/overview');

    expect(allowed.status).toBe(200);
    expect(state.adminActions).toBe(1);
  });

  it('requires authentication before role checks', async () => {
    const { app, state } = createRbacApp();

    const response = await request(app).get('/admin/overview');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
    expect(state.adminActions).toBe(0);
  });

  it('requireSelfOrRole allows self and privileged roles but blocks other users', async () => {
    const { app } = createRbacApp();
    const renter = request.agent(app);
    const admin = request.agent(app);

    await renter.get('/sign-in/renter');
    await admin.get('/sign-in/admin');

    expect((await renter.get('/users/user-1')).status).toBe(200);
    expect((await renter.get('/users/user-2')).status).toBe(403);
    expect((await admin.get('/users/user-2')).status).toBe(200);
  });
});

describe('CSRF middleware', () => {
  it('issues a JS-readable XSRF-TOKEN cookie on safe API requests', async () => {
    const response = await request(createCsrfApp()).get('/api/probe');
    const cookies = response.headers['set-cookie'] ?? [];
    const tokenCookie = cookies.find((cookie) => cookie.startsWith('XSRF-TOKEN='));

    expect(response.status).toBe(200);
    expect(tokenCookie).toBeDefined();
    expect(tokenCookie).toMatch(/SameSite=Lax/i);
    expect(tokenCookie).not.toMatch(/HttpOnly/i);
    expect(response.text).not.toContain(tokenCookie.split(';')[0].slice('XSRF-TOKEN='.length));
  });

  it('rejects unsafe methods when the cookie and header do not match', async () => {
    const app = createCsrfApp();
    const agent = request.agent(app);
    const boot = await agent.get('/api/probe');
    const token = decodeURIComponent(
      boot.headers['set-cookie']
        .find((cookie) => cookie.startsWith('XSRF-TOKEN='))
        .split(';')[0]
        .slice('XSRF-TOKEN='.length),
    );

    const missing = await agent.post('/api/action');
    const wrong = await agent.post('/api/action').set('X-XSRF-TOKEN', 'not-the-token');
    const matching = await agent.post('/api/action').set('X-XSRF-TOKEN', token);

    expect(missing.status).toBe(403);
    expect(missing.body.error.code).toBe('CSRF_FAILED');
    expect(wrong.status).toBe(403);
    expect(wrong.body.error.code).toBe('CSRF_FAILED');
    expect(matching.status).toBe(200);
    expect(matching.text).not.toContain(token);
  });
});
