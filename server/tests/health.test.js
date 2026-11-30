import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

const mockDatabase = (authenticate) => {
  vi.doMock('../config/database.js', () => ({
    getSequelize: () => ({ authenticate }),
    closeDatabase: async () => {},
  }));
};

describe('GET /api/health', () => {
  const originalDatabaseUrl = process.env.DATABASE_URL;

  beforeEach(() => {
    delete process.env.DATABASE_URL;
    vi.resetModules();
  });

  afterEach(() => {
    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl;
    }
    vi.doUnmock('../config/database.js');
    vi.resetModules();
  });

  it('returns 200 with status ok and database unavailable when no DATABASE_URL is set', async () => {
    const { createApp } = await import('../app.js');

    const response = await request(createApp()).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', database: 'unavailable' });
  });

  it('reports database ok when the connection check succeeds', async () => {
    mockDatabase(async () => {});
    const { createApp } = await import('../app.js');

    const response = await request(createApp()).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', database: 'ok' });
  });

  it('stays healthy with database unavailable when authenticate rejects', async () => {
    mockDatabase(async () => {
      throw new Error('simulated database outage');
    });
    const { createApp } = await import('../app.js');

    const response = await request(createApp()).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', database: 'unavailable' });
    expect(response.text).not.toContain('simulated database outage');
  });
});
