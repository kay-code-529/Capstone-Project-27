import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

const distDirectory = resolve(process.cwd(), 'dist');
const distIndex = resolve(distDirectory, 'index.html');

describe('API app error paths', () => {
  let createdDistIndex = false;

  beforeAll(() => {
    if (!existsSync(distIndex)) {
      mkdirSync(distDirectory, { recursive: true });
      writeFileSync(distIndex, '<!doctype html><title>Test SPA</title>');
      createdDistIndex = true;
    }
  });

  afterAll(() => {
    if (createdDistIndex) {
      rmSync(distIndex, { force: true });
    }
  });

  beforeEach(() => {
    vi.resetModules();
  });

  it('does not echo malformed JSON bodies that contain password-like values', async () => {
    const secret = 'S3cr3tPasswordDoNotEcho';
    const { createApp } = await import('../app.js');

    const response = await request(createApp())
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send(`{"password":"${secret}",}`);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: {
        code: 'REQUEST_FAILED',
        message: 'Malformed JSON request',
        details: null,
      },
    });
    expect(response.text).not.toContain(secret);
  });

  it('returns the standard JSON 404 for exact /api instead of SPA HTML', async () => {
    const { createApp } = await import('../app.js');

    const response = await request(createApp()).get('/api');

    expect(response.status).toBe(404);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'No route for GET /api',
        details: null,
      },
    });
    expect(response.text).not.toMatch(/<!doctype|<html/i);
  });
});
