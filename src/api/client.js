import { getBrowserBackend, USES_BROWSER_STORAGE } from '../local/mode.js';

export class ApiError extends Error {
  constructor({ code, message, status, details = null }) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

function isJsonBody(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return false;
  }
  const specialTypes = ['FormData', 'Blob', 'URLSearchParams', 'ArrayBuffer'];
  return !specialTypes.some(
    (type) => typeof globalThis[type] !== 'undefined' && body instanceof globalThis[type],
  );
}

async function browserFetch(path, { method = 'GET', body, headers } = {}) {
  const backend = await getBrowserBackend();
  const [status, payload] = await backend.request(method, path, { body, headers });
  if (status >= 400) {
    const error = payload?.error;
    throw new ApiError({
      code: error?.code ?? 'REQUEST_FAILED',
      message: error?.message ?? `Request failed with status ${status}`,
      status,
      details: error?.details ?? null,
    });
  }
  return payload;
}

export async function apiFetch(path, options = {}) {
  if (USES_BROWSER_STORAGE) return browserFetch(path, options);
  const { body, headers, credentials, ...rest } = options;
  const jsonBody = isJsonBody(body);
  const requestHeaders = jsonBody
    ? { 'Content-Type': 'application/json', ...headers }
    : headers;
  const requestBody = jsonBody ? JSON.stringify(body) : body;

  const response = await fetch(path, {
    ...rest,
    credentials: credentials ?? 'include',
    ...(requestHeaders ? { headers: requestHeaders } : {}),
    ...(requestBody !== undefined ? { body: requestBody } : {}),
  });

  let payload = null;
  if (response.status !== 204) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const error = payload?.error;
    throw new ApiError({
      code: error?.code ?? 'REQUEST_FAILED',
      message: error?.message ?? `Request failed with status ${response.status}`,
      status: response.status,
      details: error?.details ?? null,
    });
  }

  return payload;
}
