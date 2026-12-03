import { ApiError } from '../middleware/errors.js';
import { isSampleId } from '../../shared/demo.js';
import { toListingImages } from './listingMedia.js';
import { createTrustService } from './trustService.js';

const PUBLIC_NOTIFICATION_FIELDS = [
  'id',
  'userId',
  'type',
  'title',
  'body',
  'readAt',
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

function requirePropertyId(propertyId) {
  const value = typeof propertyId === 'string' ? propertyId.trim() : '';
  if (!value) {
    throw new ApiError(422, 'VALIDATION_FAILED', 'Request validation failed.', [
      { field: 'propertyId', message: 'propertyId is required.' },
    ]);
  }
  return value;
}

function isVerified(property) {
  return String(property?.status ?? '').toLowerCase() === 'verified';
}

function collection(data) {
  return {
    data,
    pagination: {
      page: 1,
      pageSize: data.length || 12,
      totalItems: data.length,
      totalPages: data.length ? 1 : 0,
    },
  };
}

export function toPublicNotification(value) {
  const row = plain(value);
  if (!row) return null;
  const projected = {};
  for (const field of PUBLIC_NOTIFICATION_FIELDS) {
    if (row[field] !== undefined) projected[field] = row[field];
  }
  return projected;
}

export function toPublicSavedProperty(row, property, trust = null, media = []) {
  const saved = plain(row) ?? {};
  const listing = plain(property) ?? {};
  const projected = {};
  for (const field of [
    'id',
    'reference',
    'title',
    'type',
    'area',
    'city',
    'addressLabel',
    'monthlyRent',
    'bedrooms',
    'bathrooms',
    'advanceMonths',
    'inspectedAt',
    'status',
  ]) {
    if (listing[field] !== undefined) projected[field] = listing[field];
  }
  projected.id = projected.id ?? saved.propertyId ?? null;
  projected.propertyId = saved.propertyId ?? listing.id ?? null;
  projected.savedAt = saved.createdAt ?? null;
  projected.landlord = {
    name: listing.landlordName ?? null,
    idChecked: listing.landlordIdChecked === true,
  };
  projected.trust = trust;
  projected.isSample = isSampleId(projected.id);
  projected.images = toListingImages(media).slice(0, 1);
  return projected;
}

export function createNotificationService({ notificationRepository, now = () => new Date() } = {}) {
  if (!notificationRepository) {
    throw new ApiError(503, 'NOTIFICATIONS_UNAVAILABLE', 'Notification storage is not configured.');
  }

  async function listNotifications(userId) {
    const actorId = requireActor(userId);
    const rows = await notificationRepository.findAllByUser(actorId);
    return collection((rows ?? []).map(toPublicNotification));
  }

  async function markNotificationRead(userId, id) {
    const actorId = requireActor(userId);
    const updated = await notificationRepository.markRead(actorId, id, { readAt: now() });
    if (!updated) throw new ApiError(404, 'NOT_FOUND', 'Notification not found.');
    return toPublicNotification(updated);
  }

  return { listNotifications, markNotificationRead };
}

/** Renter-owned saved homes. Every query is scoped by the authenticated user. */
export function createSavedPropertyService({
  savedPropertyRepository,
  propertyRepository = null,
  inspectionRepository = null,
  mediaRepository = null,
  trustService = createTrustService(),
} = {}) {
  if (!savedPropertyRepository) {
    throw new ApiError(503, 'SAVED_PROPERTIES_UNAVAILABLE', 'Saved home storage is not configured.');
  }

  async function getProperty(propertyId) {
    if (!propertyRepository) return { id: propertyId };
    const property = plain(await propertyRepository.findById(propertyId));
    if (!property) throw new ApiError(404, 'NOT_FOUND', 'Property not found.');
    return property;
  }

  async function saveProperty(userId, propertyId) {
    const actorId = requireActor(userId);
    const id = requirePropertyId(propertyId);
    const property = await getProperty(id);
    // Unverified listings are private (BL-012), so they cannot be saved or listed.
    if (propertyRepository && !isVerified(property)) {
      throw new ApiError(404, 'NOT_FOUND', 'Property not found.');
    }
    await savedPropertyRepository.save(actorId, id);
    return { userId: actorId, propertyId: id, saved: true };
  }

  async function unsaveProperty(userId, propertyId) {
    const actorId = requireActor(userId);
    const id = requirePropertyId(propertyId);
    await savedPropertyRepository.remove(actorId, id);
    return { userId: actorId, propertyId: id, saved: false };
  }

  async function listSavedProperties(userId) {
    const actorId = requireActor(userId);
    const rows = await savedPropertyRepository.list(actorId);
    const entries = await Promise.all(
      (rows ?? []).map(async (row) => ({ row, property: await getProperty(row.propertyId) })),
    );
    const data = await Promise.all(
      entries
        .filter(({ property }) => !propertyRepository || isVerified(property))
        .map(async ({ row, property }) => {
          const inspection = inspectionRepository
            ? await inspectionRepository.latest(property.id)
            : null;
          const media = mediaRepository ? await mediaRepository.listByProperty(property.id) : [];
          return toPublicSavedProperty(
            row,
            property,
            await trustService.report(property, inspection),
            media,
          );
        }),
    );
    return collection(data);
  }

  return { saveProperty, unsaveProperty, listSavedProperties };
}

/** Builds the service from a set of models (Sequelize, or the browser store). */
export function createNotificationServiceFromModels(models) {
  return createNotificationService({
    notificationRepository: {
      async findAllByUser(userId) {
        return (
          models?.Notification.findAll({ where: { userId }, order: [['createdAt', 'DESC']], limit: 50 }) ?? []
        );
      },
      async markRead(userId, id, values) {
        if (!models) return null;
        const row = await models.Notification.findOne({ where: { id, userId } });
        if (!row) return null;
        await row.update(values);
        return row;
      },
    },
  });
}

/** Default Sequelize-backed adapters. No connection is opened at construction. */
export function createDefaultNotificationService() {
  let cached;

  async function resolve() {
    if (!cached) {
      const { default: models } = await import('../models/index.js');
      cached = createNotificationServiceFromModels(models);
    }
    return cached;
  }

  return {
    listNotifications: (...args) => resolve().then((service) => service.listNotifications(...args)),
    markNotificationRead: (...args) =>
      resolve().then((service) => service.markNotificationRead(...args)),
  };
}

/** Builds the service from a set of models (Sequelize, or the browser store). */
export function createSavedPropertyServiceFromModels(models) {
  return createSavedPropertyService({
    savedPropertyRepository: {
      async save(userId, propertyId) {
        if (!models) throw new ApiError(503, 'SAVED_PROPERTIES_UNAVAILABLE', 'Saved home storage is not configured.');
        const [, created] = await models.SavedProperty.findOrCreate({
          where: { userId, propertyId },
          defaults: { userId, propertyId },
        });
        return created;
      },
      async remove(userId, propertyId) {
        if (!models) return false;
        const count = await models.SavedProperty.destroy({ where: { userId, propertyId } });
        return count > 0;
      },
      async list(userId) {
        return models?.SavedProperty.findAll({ where: { userId } }) ?? [];
      },
    },
    propertyRepository: {
      async findById(id) {
        return models?.Property.findByPk(id) ?? null;
      },
    },
    inspectionRepository: {
      async latest(propertyId) {
        return (
          models?.Inspection.findOne({
            where: { propertyId },
            order: [['completedAt', 'DESC']],
          }) ?? null
        );
      },
    },
    mediaRepository: {
      async listByProperty(propertyId) {
        return models?.MediaAsset.findAll({ where: { propertyId } }) ?? [];
      },
    },
    trustService: createTrustService({ TrustAssessment: models?.TrustAssessment }),
  });
}

export function createDefaultSavedPropertyService() {
  let cached;

  async function resolve() {
    if (!cached) {
      const { default: models } = await import('../models/index.js');
      cached = createSavedPropertyServiceFromModels(models);
    }
    return cached;
  }

  return {
    saveProperty: (...args) => resolve().then((service) => service.saveProperty(...args)),
    unsaveProperty: (...args) => resolve().then((service) => service.unsaveProperty(...args)),
    listSavedProperties: (...args) =>
      resolve().then((service) => service.listSavedProperties(...args)),
  };
}
