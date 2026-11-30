import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch, ApiError } from './client.js';

const jsonResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
});

describe('apiFetch', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('defaults to credentials include and parses JSON', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ status: 'ok' }));

    await expect(apiFetch('/api/health')).resolves.toEqual({ status: 'ok' });
    expect(fetch).toHaveBeenCalledWith(
      '/api/health',
      expect.objectContaining({ credentials: 'include' }),
    );
  });

  it('sets JSON headers and serializes object bodies', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ ok: true }, 201));
    const body = { email: 'renter@example.com', password: 'secret' };

    await apiFetch('/api/auth/login', { method: 'POST', body });

    expect(fetch).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(body),
      }),
    );
  });

  it('throws ApiError with the server code, message, status and details', async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: 'VALIDATION_FAILED',
            message: 'Check the highlighted fields.',
            details: { email: 'Required' },
          },
        },
        422,
      ),
    );

    await expect(apiFetch('/api/auth/login')).rejects.toMatchObject({
      name: 'ApiError',
      code: 'VALIDATION_FAILED',
      message: 'Check the highlighted fields.',
      status: 422,
      details: { email: 'Required' },
    });
    await expect(apiFetch('/api/auth/login')).rejects.toBeInstanceOf(ApiError);
  });

  it('returns null for a 204 response with no body', async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: true, status: 204, json: async () => {} });

    await expect(apiFetch('/api/auth/logout', { method: 'POST' })).resolves.toBeNull();
  });

  it('throws ApiError when an unsuccessful response has no standard error payload', async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ unexpected: true }, 500));

    await expect(apiFetch('/api/health')).rejects.toMatchObject({
      name: 'ApiError',
      code: 'REQUEST_FAILED',
      status: 500,
    });
  });
});
