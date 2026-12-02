import { createHash } from 'node:crypto';
import { ApiError } from '../middleware/errors.js';
import { isPublicKind } from './listingMedia.js';
import {
  createStorageKey,
  extensionFor,
  MIME_BY_EXTENSION,
} from '../storage/localStorage.js';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const MEDIA_KINDS = new Set(['photo', 'video', 'id_document', 'evidence']);
// Matches the states in which a landlord may still edit a listing.
const EDITABLE_STATUSES = new Set(['draft', 'changes_requested']);
// What each kind may contain. A PDF must never become a public listing photo.
const KIND_TYPES = { photo: /^image\//, video: /^video\// };
const PUBLIC_MEDIA_FIELDS = [
  'id',
  'kind',
  'originalName',
  'mimeType',
  'size',
  'altText',
  'createdAt',
  'updatedAt',
];

function plain(value) {
  if (!value) return null;
  return typeof value.get === 'function' ? value.get({ plain: true }) : { ...value };
}

function requireActor(id) {
  if (!id) throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication required.');
  return String(id);
}

function unsupported(message) {
  return new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', message);
}

/**
 * Inspect the bytes rather than trusting the declared MIME type alone. This is
 * a deliberately narrow signature check for the approved upload allowlist.
 */
function sniffMime(bytes) {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png';
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 12 &&
    bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }
  if (bytes.length >= 5 && bytes.toString('ascii', 0, 5) === '%PDF-') {
    return 'application/pdf';
  }
  if (bytes.length >= 12 && bytes.toString('ascii', 4, 8) === 'ftyp') {
    return bytes.toString('ascii', 8, 12).startsWith('qt') ? 'video/quicktime' : 'video/mp4';
  }
  if (bytes.length >= 4 && bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) {
    return 'video/webm';
  }
  return null;
}

export function toPublicMedia(value) {
  const row = plain(value);
  if (!row) return null;
  const projected = {};
  for (const field of PUBLIC_MEDIA_FIELDS) {
    if (row[field] !== undefined) projected[field] = row[field];
  }
  projected.id = projected.id ?? null;
  projected.url = `/api/uploads/${projected.id}`;
  return projected;
}

export function createMediaService({
  mediaRepository,
  storage,
  propertyRepository = null,
  now = () => new Date(),
} = {}) {
  if (!mediaRepository || !storage) {
    throw new ApiError(503, 'UPLOADS_UNAVAILABLE', 'Upload storage is not configured.');
  }

  async function getRow(id) {
    const row = await mediaRepository.findById(id);
    if (!row) throw new ApiError(404, 'NOT_FOUND', 'Media asset not found.');
    return plain(row);
  }

  async function assertCanAttach(actorId, propertyId) {
    const property = propertyRepository
      ? plain(await propertyRepository.findById(propertyId))
      : null;
    if (!property || String(property.landlordId) !== actorId) {
      throw new ApiError(404, 'NOT_FOUND', 'Property not found.');
    }
    if (!EDITABLE_STATUSES.has(String(property.status).toLowerCase())) {
      throw new ApiError(409, 'INVALID_STATE', 'This listing is locked while it is under review or verified.');
    }
  }

  async function storeUpload(file, kind, uploaderId, propertyId = null) {
    const actorId = requireActor(uploaderId);
    if (!MEDIA_KINDS.has(String(kind ?? ''))) {
      throw new ApiError(422, 'VALIDATION_FAILED', 'Request validation failed.', [
        { field: 'kind', message: 'kind is not a supported media kind.' },
      ]);
    }
    if (!file || !Buffer.isBuffer(file.buffer)) {
      throw new ApiError(422, 'VALIDATION_FAILED', 'Request validation failed.', [
        { field: 'file', message: 'A multipart file is required.' },
      ]);
    }

    const extension = extensionFor(file.originalname);
    if (!extension) {
      throw unsupported('Only PNG, JPG, WebP, PDF and approved video files are supported.');
    }
    const declaredMime = String(file.mimetype ?? '')
      .toLowerCase()
      .split(';')[0]
      .trim();
    const expectedMime = MIME_BY_EXTENSION[extension];
    if (!declaredMime || declaredMime !== expectedMime) {
      throw unsupported('The file MIME type does not match its extension.');
    }
    if (sniffMime(file.buffer) !== expectedMime) {
      throw unsupported('The file contents do not match the declared media type.');
    }
    if (KIND_TYPES[kind] && !KIND_TYPES[kind].test(expectedMime)) {
      throw unsupported(`This file type cannot be uploaded as a ${kind}.`);
    }

    const size = Number.isFinite(file.size) ? Number(file.size) : file.buffer.length;
    if (!Number.isInteger(size) || size < 0) {
      throw new ApiError(422, 'VALIDATION_FAILED', 'Request validation failed.', [
        { field: 'file', message: 'Invalid file size.' },
      ]);
    }
    if (size > MAX_UPLOAD_BYTES) {
      throw new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Uploads are limited to 10 MB.');
    }

    if (propertyId) await assertCanAttach(actorId, propertyId);

    const storageKey = createStorageKey(extension);
    const checksum = createHash('sha256').update(file.buffer).digest('hex');
    await storage.put(storageKey, file.buffer);
    const created = await mediaRepository.create(
      {
        kind: String(kind),
        propertyId: propertyId || null,
        uploaderId: actorId,
        storageKey,
        originalName: String(file.originalname).slice(0, 255),
        mimeType: expectedMime,
        size,
        checksum,
        altText: file.altText ?? null,
        createdAt: now(),
        updatedAt: now(),
      },
    );
    return toPublicMedia(created);
  }

  async function getMedia(id) {
    return toPublicMedia(await getRow(id));
  }

  async function streamForUser(actor, id) {
    const userId = actor?.id ? String(actor.id) : null;
    const row = await getRow(id);
    const role = String(actor?.role ?? '').toUpperCase();
    let allowed = Boolean(userId)
      && (role === 'ADMIN' || role === 'INSPECTOR' || String(row.uploaderId) === userId);
    if (!allowed && row.propertyId && propertyRepository) {
      const property = plain(await propertyRepository.findById(row.propertyId));
      const ownsListing = Boolean(userId) && String(property?.landlordId) === userId;
      const published = String(property?.status).toLowerCase() === 'verified' && isPublicKind(row.kind);
      allowed = ownsListing || published;
    }
    // A 404 keeps the existence of another user's media private.
    if (!allowed) throw new ApiError(404, 'NOT_FOUND', 'Media asset not found.');

    const stream = await storage.createReadStream(row.storageKey);
    if (!stream) throw new ApiError(404, 'NOT_FOUND', 'Media asset not found.');
    return { stream, mimeType: row.mimeType ?? 'application/octet-stream' };
  }

  return { storeUpload, getMedia, streamForUser };
}

/** Default Sequelize-backed adapters. No connection is opened at construction. */
export function createDefaultMediaService() {
  let cached;

  async function resolve() {
    if (!cached) {
      const [{ default: models }, { createLocalStorage }] = await Promise.all([
        import('../models/index.js'),
        import('../storage/localStorage.js'),
      ]);
      cached = createMediaService({
        mediaRepository: {
          async findById(id) {
            return models?.MediaAsset.findByPk(id) ?? null;
          },
          async create(values) {
            if (!models) throw new ApiError(503, 'UPLOADS_UNAVAILABLE', 'Upload storage is not configured.');
            return models.MediaAsset.create(values);
          },
        },
        storage: createLocalStorage(),
        propertyRepository: {
          async findById(id) {
            return models?.Property.findByPk(id) ?? null;
          },
        },
      });
    }
    return cached;
  }

  return {
    storeUpload: (...args) => resolve().then((service) => service.storeUpload(...args)),
    getMedia: (...args) => resolve().then((service) => service.getMedia(...args)),
    streamForUser: (...args) => resolve().then((service) => service.streamForUser(...args)),
  };
}
