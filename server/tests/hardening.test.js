import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { errorHandler } from '../middleware/errors.js';
import { down, up } from '../migrations/20261202000000-sessions.js';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('production hardening', () => {
  it('lets the page preview photos the landlord has just chosen', async () => {
    const { createApp } = await import('../app.js');
    const response = await request(createApp()).get('/api/health');
    expect(response.headers['content-security-policy']).toMatch(/img-src 'self' data: blob:/);
    expect(response.headers['content-security-policy']).toMatch(/script-src 'self'(;|$)/);
  });

  it('trusts one proxy in production only, so secure cookies work behind the host', async () => {
    const { createApp } = await import('../app.js');
    expect(createApp().get('trust proxy')).toBe(false);

    vi.resetModules();
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('DATABASE_URL', 'postgres://localhost:1/none');
    vi.stubEnv('SESSION_SECRET', 'x'.repeat(32));
    vi.stubEnv('CLIENT_ORIGIN', 'https://example.test');
    const production = await import('../app.js');
    expect(production.createApp().get('trust proxy')).toBe(1);
  });

  it('keeps driver error codes and messages out of 500 responses', async () => {
    const app = express();
    app.get('/', () => {
      throw Object.assign(new Error('connect 10.0.0.5:5432'), { code: 'ECONNREFUSED' });
    });
    app.use(errorHandler);
    const response = await request(app).get('/');
    expect(response.status).toBe(500);
    expect(response.body.error).toEqual({ code: 'INTERNAL_ERROR', message: 'Unexpected server error', details: null });
  });

  it('rate-limits uploads, viewing requests and new listings', async () => {
    const { createUploadRoutes } = await import('../routes/uploads.js');
    const { createViewingRequestRoutes } = await import('../routes/viewingRequests.js');
    const { createPropertyRoutes } = await import('../routes/properties.js');
    const app = express();
    app.use('/uploads', createUploadRoutes({ mediaService: {} }));
    app.use('/viewing-requests', createViewingRequestRoutes({ workflowService: {} }));
    app.use('/properties', createPropertyRoutes({ propertyService: {} }));
    app.use(errorHandler);
    for (const path of ['/uploads', '/viewing-requests', '/properties']) {
      const response = await request(app).post(path);
      expect(response.headers['ratelimit-policy'], path).toBeTruthy();
    }
  });

  it('deletes every stored session of a user from the Postgres store', async () => {
    const { endUserSessions } = await import('../config/session.js');
    const queries = [];
    const store = {
      quotedTable: () => '"sessions"',
      query: (sql, params, done) => {
        queries.push([sql, params]);
        done(null);
      },
    };
    await endUserSessions(store, 42);
    expect(queries).toEqual([[`DELETE FROM "sessions" WHERE sess->>'userId' = $1`, ['42']]]);
  });

  it('limits how often one address can contact landlords', async () => {
    const { contactRateLimit } = await import('../middleware/rateLimit.js');
    const app = express();
    app.post('/', contactRateLimit, (req, res) => res.sendStatus(201));
    app.use(errorHandler);
    const statuses = [];
    for (let i = 0; i < 61; i += 1) statuses.push((await request(app).post('/')).status);
    expect(statuses.filter((status) => status === 201)).toHaveLength(60);
    expect(statuses.at(-1)).toBe(429);
  });

  it('reads PORT from .env when started', async () => {
    const cwd = mkdtempSync(join(tmpdir(), 'rentsafe-env-'));
    writeFileSync(join(cwd, '.env'), 'PORT=4193\n');
    const env = { ...process.env, NODE_ENV: 'development' };
    delete env.PORT;
    delete env.DATABASE_URL;
    const child = spawn(process.execPath, [resolve('server/index.js')], { cwd, env });
    try {
      const output = await new Promise((done, fail) => {
        let text = '';
        child.stdout.on('data', (chunk) => {
          text += chunk;
          if (text.includes('listening')) done(text);
        });
        child.on('exit', () => fail(new Error(`server exited early: ${text}`)));
      });
      expect(output).toContain('localhost:4193');
    } finally {
      const closed = new Promise((done) => child.once('close', done));
      child.kill();
      await closed;
      rmSync(cwd, { recursive: true, force: true });
    }
  }, 20_000);

  it('creates and drops the table the session store reads', async () => {
    const calls = [];
    const queryInterface = {
      createTable: async (name, columns) => calls.push(['createTable', name, Object.keys(columns)]),
      addIndex: async (name, fields) => calls.push(['addIndex', name, fields]),
      dropTable: async (name) => calls.push(['dropTable', name]),
    };
    await up(queryInterface, { STRING: 'STRING', JSON: 'JSON', DATE: () => 'DATE' });
    await down(queryInterface);
    expect(calls).toEqual([
      ['createTable', 'sessions', ['sid', 'sess', 'expire']],
      ['addIndex', 'sessions', ['expire']],
      ['dropTable', 'sessions'],
    ]);
  });
});
