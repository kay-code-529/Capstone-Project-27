import { randomUUID } from 'node:crypto';
import { createReadStream as fsCreateReadStream } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { ApiError } from '../middleware/errors.js';

// Explicitly outside public/, dist/ and any static-served directory. Files are
// only ever returned by the authenticated /api/uploads/:id route.
export const DEFAULT_UPLOAD_ROOT = resolve(process.cwd(), 'server', 'storage', 'uploads');

export const MIME_BY_EXTENSION = Object.freeze({
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
});

const EXTENSION_PATTERN = /^[a-z0-9]+$/;

export function extensionFor(originalName) {
  if (typeof originalName !== 'string') return null;
  const name = originalName.split(/[\\/]/).pop() ?? '';
  const dot = name.lastIndexOf('.');
  if (dot < 0 || dot === name.length - 1) return null;
  const extension = name.slice(dot + 1).toLowerCase();
  if (!EXTENSION_PATTERN.test(extension) || !Object.hasOwn(MIME_BY_EXTENSION, extension)) {
    return null;
  }
  // Normalise jpeg to the canonical jpg suffix for generated storage keys.
  return extension === 'jpeg' ? 'jpg' : extension;
}

export function createStorageKey(extension) {
  if (typeof extension !== 'string' || !Object.hasOwn(MIME_BY_EXTENSION, extension)) {
    throw new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Unsupported upload extension.');
  }
  return `${randomUUID()}.${extension}`;
}

function assertSafeKey(key) {
  if (typeof key !== 'string') {
    throw new ApiError(404, 'NOT_FOUND', 'Stored media not found.');
  }
  const match = /^([0-9a-f-]{36})\.([a-z0-9]+)$/.exec(key);
  if (!match || match[1].length !== 36 || !Object.hasOwn(MIME_BY_EXTENSION, match[2])) {
    throw new ApiError(400, 'REQUEST_FAILED', 'Invalid storage key.');
  }
  return key;
}

/** Local disk adapter. Internal paths never leave this module. */
export function createLocalStorage({ root = DEFAULT_UPLOAD_ROOT } = {}) {
  const base = resolve(root);

  function targetFor(key) {
    const target = resolve(base, assertSafeKey(key));
    if (dirname(target) !== base) {
      throw new ApiError(400, 'REQUEST_FAILED', 'Invalid storage key.');
    }
    return target;
  }

  return {
    async put(key, buffer) {
      const target = targetFor(key);
      await mkdir(base, { recursive: true });
      await writeFile(target, buffer, { flag: 'wx' });
      return key;
    },
    createReadStream(key) {
      return fsCreateReadStream(targetFor(key));
    },
  };
}

export default createLocalStorage;
