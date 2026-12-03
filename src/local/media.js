// Uploaded files in browser storage mode. The file itself goes into IndexedDB
// (localStorage holds about 5 MB, too little for photos); its record goes into
// the MediaAsset table like on the server. The rules mirror
// server/services/mediaService.js.
import { ApiError } from '../../server/middleware/errors.js';
import { isPublicKind } from '../../server/services/listingMedia.js';
import { createHash } from './shims/crypto.js';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MEDIA_KINDS = new Set(['photo', 'video', 'id_document', 'evidence']);
const EDITABLE_STATUSES = new Set(['draft', 'changes_requested']);
const KIND_TYPES = { photo: /^image\//, video: /^video\// };
const MIME_BY_EXTENSION = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  pdf: 'application/pdf',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
};
const PUBLIC_FIELDS = ['id', 'kind', 'originalName', 'mimeType', 'size', 'altText', 'createdAt', 'updatedAt'];
const DB_NAME = 'rentsafe-files';
const STORE = 'files';

function extensionFor(name) {
  const base = String(name ?? '').split(/[\\/]/).pop() ?? '';
  const dot = base.lastIndexOf('.');
  if (dot < 0 || dot === base.length - 1) return null;
  const extension = base.slice(dot + 1).toLowerCase();
  if (!Object.hasOwn(MIME_BY_EXTENSION, extension)) return null;
  return extension === 'jpeg' ? 'jpg' : extension;
}

function ascii(bytes, start, end) {
  return String.fromCharCode(...bytes.subarray(start, end));
}

function sniffMime(bytes) {
  const starts = (signature) => signature.every((value, i) => bytes[i] === value);
  if (bytes.length >= 8 && starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (bytes.length >= 3 && starts([0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 12) === 'WEBP') return 'image/webp';
  if (bytes.length >= 5 && ascii(bytes, 0, 5) === '%PDF-') return 'application/pdf';
  if (bytes.length >= 12 && ascii(bytes, 4, 8) === 'ftyp') {
    return ascii(bytes, 8, 12).startsWith('qt') ? 'video/quicktime' : 'video/mp4';
  }
  if (bytes.length >= 4 && starts([0x1a, 0x45, 0xdf, 0xa3])) return 'video/webm';
  return null;
}

function unsupported(message) {
  return new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', message);
}

function invalid(field, message) {
  return new ApiError(422, 'VALIDATION_FAILED', 'Request validation failed.', [{ field, message }]);
}

function plain(row) {
  return row && typeof row.get === 'function' ? row.get({ plain: true }) : row;
}

export function toPublicMedia(row) {
  const values = plain(row);
  return Object.fromEntries(PUBLIC_FIELDS.filter((field) => values[field] !== undefined).map((field) => [field, values[field]]));
}

/** Files kept in IndexedDB, keyed by storage key. Falls back to memory where IndexedDB is missing (tests). */
export function createFileStore() {
  const memory = new Map();
  let opening = null;

  function open() {
    if (!globalThis.indexedDB) return null;
    opening ??= new Promise((resolve, reject) => {
      const request = globalThis.indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return opening;
  }

  async function run(mode, action) {
    const db = await open();
    if (!db) return action(null);
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = action(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request?.result);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  }

  return {
    async put(key, blob) {
      if (!globalThis.indexedDB) {
        memory.set(key, blob);
        return;
      }
      try {
        await run('readwrite', (store) => store.put(blob, key));
      } catch (error) {
        if (error?.name === 'QuotaExceededError') {
          throw new ApiError(507, 'STORAGE_FULL', "This browser's storage is full. Remove some files and try again.");
        }
        throw error;
      }
    },
    async get(key) {
      if (!globalThis.indexedDB) return memory.get(key) ?? null;
      return (await run('readonly', (store) => store.get(key))) ?? null;
    },
    async clear() {
      memory.clear();
      if (globalThis.indexedDB) await run('readwrite', (store) => store.clear());
    },
  };
}

export function createBrowserMediaService({ models, files, now = () => new Date() }) {
  const urls = new Map();

  async function findProperty(id) {
    return plain(await models.Property.findByPk(id));
  }

  async function storeUpload(file, kind, uploaderId, propertyId = null) {
    if (!uploaderId) throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication required.');
    if (!MEDIA_KINDS.has(String(kind ?? ''))) throw invalid('kind', 'kind is not a supported media kind.');
    if (!file || typeof file.arrayBuffer !== 'function') throw invalid('file', 'A multipart file is required.');

    const extension = extensionFor(file.name);
    if (!extension) throw unsupported('Only PNG, JPG, WebP, PDF and approved video files are supported.');
    const expectedMime = MIME_BY_EXTENSION[extension];
    if (String(file.type ?? '').toLowerCase().split(';')[0].trim() !== expectedMime) {
      throw unsupported('The file MIME type does not match its extension.');
    }
    if (file.size > MAX_UPLOAD_BYTES) throw new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Uploads are limited to 10 MB.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (sniffMime(bytes) !== expectedMime) throw unsupported('The file contents do not match the declared media type.');
    if (KIND_TYPES[kind] && !KIND_TYPES[kind].test(expectedMime)) {
      throw unsupported(`This file type cannot be uploaded as a ${kind}.`);
    }

    if (propertyId) {
      const property = await findProperty(propertyId);
      if (!property || String(property.landlordId) !== String(uploaderId)) {
        throw new ApiError(404, 'NOT_FOUND', 'Property not found.');
      }
      if (!EDITABLE_STATUSES.has(String(property.status).toLowerCase())) {
        throw new ApiError(409, 'INVALID_STATE', 'This listing is locked while it is under review or verified.');
      }
    }

    const storageKey = `browser/${crypto.randomUUID()}.${extension}`;
    await files.put(storageKey, new Blob([bytes], { type: expectedMime }));
    const created = await models.MediaAsset.create({
      kind: String(kind),
      propertyId: propertyId || null,
      uploaderId: String(uploaderId),
      storageKey,
      originalName: String(file.name).slice(0, 255),
      mimeType: expectedMime,
      size: file.size,
      checksum: createHash('sha256').update(bytes).digest('hex'),
      altText: null,
      createdAt: now(),
      updatedAt: now(),
    });
    return toPublicMedia(created);
  }

  // Same rule as streamForUser on the server; a refusal looks like a missing file.
  async function canView(actor, row) {
    const userId = actor?.id ? String(actor.id) : null;
    const role = String(actor?.role ?? '').toUpperCase();
    if (userId && (role === 'ADMIN' || role === 'INSPECTOR' || String(row.uploaderId) === userId)) return true;
    if (!row.propertyId) return false;
    const property = await findProperty(row.propertyId);
    const ownsListing = Boolean(userId) && String(property?.landlordId) === userId;
    const published = String(property?.status).toLowerCase() === 'verified' && isPublicKind(row.kind);
    return ownsListing || published;
  }

  /** An object URL for the file, or null when the user may not see it. */
  async function urlFor(actor, id) {
    const row = plain(await models.MediaAsset.findByPk(id));
    if (!row || !(await canView(actor, row))) return null;
    if (urls.has(id)) return urls.get(id);
    const blob = await files.get(row.storageKey);
    if (!blob) return null;
    const url = URL.createObjectURL?.(blob) ?? null;
    if (url) urls.set(id, url);
    return url;
  }

  return { storeUpload, urlFor };
}
