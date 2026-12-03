import { randomBytes } from 'node:crypto';
import { isSampleId } from '../../shared/demo.js';
import { utilitiesConfirmed } from '../../shared/inspection.js';
import { transitionListing } from '../../shared/listingStates.js';
import { ApiError } from '../middleware/errors.js';
import { toListingImages, toListingMedia } from './listingMedia.js';
import { createTrustService } from './trustService.js';

const PUBLIC_PROPERTY_FIELDS = [
  'id',
  'reference',
  'title',
  'type',
  'area',
  'city',
  'region',
  'addressLabel',
  'description',
  'amenities',
  'monthlyRent',
  'bedrooms',
  'bathrooms',
  'advanceMonths',
  'status',
  'submittedAt',
  'inspectedAt',
  'verifiedAt',
  'landlordName',
  'landlordIdChecked',
  'landlordRating',
  'landlordReviewCount',
  'duplicateFlag',
  'priceOutlier',
  'createdAt',
  'updatedAt',
];

const EDITABLE_FIELDS = [
  'title',
  'type',
  'area',
  'city',
  'region',
  'addressLabel',
  'description',
  'amenities',
  'monthlyRent',
  'bedrooms',
  'bathrooms',
  'advanceMonths',
];

// A landlord may change a listing only before it is sent for review, so the
// details an inspector and administrator approved cannot be altered afterwards.
const EDITABLE_STATUSES = new Set(['draft', 'changes_requested']);
const LANDLORD_STATUSES = new Set(['submitted', 'resubmitted']);
const MINIMUM_PHOTOS = 4;

const SORTS = new Set(['recommended', 'price_asc', 'price_desc', 'trust_desc', 'newest']);
const VERIFICATIONS = new Set(['all', 'inspected', 'id_checked', 'meters_tested']);
const RISKS = new Set(['all', 'low', 'medium', 'high']);
// PM decision (2026-12-02, BL-012): only verified listings are public.
// Drafts, submitted/in-review records, and rejected records stay private.
const PUBLIC_STATUSES = new Set(['verified']);
const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 50;

function isPubliclyListed(row) {
  return PUBLIC_STATUSES.has(String(plain(row)?.status ?? '').toLowerCase());
}

function buildFacets(rows = []) {
  const areaCounts = new Map();
  const types = {};
  for (const row of rows) {
    const record = plain(row) ?? {};
    if (record.area) areaCounts.set(record.area, (areaCounts.get(record.area) ?? 0) + 1);
    if (record.type) types[record.type] = (types[record.type] ?? 0) + 1;
  }
  return {
    areas: [...areaCounts.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((left, right) => right.count - left.count || left.value.localeCompare(right.value)),
    types,
  };
}

function plain(value) {
  if (!value) return null;
  return typeof value.get === 'function' ? value.get({ plain: true }) : { ...value };
}

function validationError(details) {
  return new ApiError(422, 'VALIDATION_FAILED', 'Request validation failed.', details);
}

function parseInteger(value, field, { min, max, fallback }) {
  if (value === undefined || value === null || value === '') return fallback;
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(parsed) || parsed < min || (max !== undefined && parsed > max)) {
    throw validationError([
      {
        field,
        message: max === undefined ? `${field} must be an integer of at least ${min}.` : `${field} must be an integer from ${min} to ${max}.`,
      },
    ]);
  }
  return parsed;
}

function normalizeFilters(filters = {}) {
  const normalized = {};
  for (const field of ['query', 'area', 'type']) {
    const value = filters[field];
    if (value === undefined || value === null || value === '') continue;
    if (typeof value !== 'string') {
      throw validationError([{ field, message: `${field} must be a string.` }]);
    }
    normalized[field] = value.trim().toLowerCase();
  }

  normalized.minPrice = parseInteger(filters.minPrice, 'minPrice', { min: 0, fallback: null });
  normalized.maxPrice = parseInteger(filters.maxPrice, 'maxPrice', { min: 0, fallback: null });
  if (
    normalized.minPrice !== null &&
    normalized.maxPrice !== null &&
    normalized.minPrice > normalized.maxPrice
  ) {
    throw validationError([{ field: 'maxPrice', message: 'maxPrice must not be below minPrice.' }]);
  }
  normalized.bedrooms = parseInteger(filters.bedrooms, 'bedrooms', {
    min: 1,
    max: 10,
    fallback: null,
  });

  const verification = String(filters.verification || 'all').toLowerCase().split(',');
  if (!verification.every((check) => VERIFICATIONS.has(check))) {
    throw validationError([
      { field: 'verification', message: 'verification must be a supported filter value.' },
    ]);
  }
  normalized.verification = verification;

  const maxRisk = String(filters.maxRisk ?? 'all').toLowerCase();
  if (!RISKS.has(maxRisk)) {
    throw validationError([
      { field: 'maxRisk', message: 'maxRisk must be a supported risk level.' },
    ]);
  }
  normalized.maxRisk = maxRisk;

  return normalized;
}

function normalizePagination(pagination = {}) {
  const page = parseInteger(pagination.page, 'page', { min: 1, fallback: 1 });
  const pageSize = parseInteger(pagination.pageSize, 'pageSize', {
    min: 1,
    max: MAX_PAGE_SIZE,
    fallback: DEFAULT_PAGE_SIZE,
  });
  return { page, pageSize };
}

function normalizeSort(sort) {
  const value = String(sort ?? 'recommended').toLowerCase();
  if (!SORTS.has(value)) {
    throw validationError([{ field: 'sort', message: 'sort must be a supported sort value.' }]);
  }
  return value;
}

function matchesText(value, needle) {
  if (!needle) return true;
  return String(value ?? '').toLowerCase().includes(needle);
}

function matchesVerification(row, inspection, verification) {
  const record = plain(row) ?? {};
  const items = plain(inspection)?.items ?? record.inspection?.items ?? {};
  if (verification === 'inspected') return Boolean(record.inspectedAt);
  if (verification === 'id_checked') return record.landlordIdChecked === true;
  if (verification === 'meters_tested') return utilitiesConfirmed(items);
  return true;
}

// The filter's last option is "4+ Beds".
function matchesBedrooms(bedrooms, wanted) {
  return wanted >= 4 ? bedrooms >= wanted : bedrooms === wanted;
}

function matchesRisk(report, maxRisk) {
  if (maxRisk === 'low') return report.score >= 85;
  if (maxRisk === 'medium') return report.score >= 60;
  return true;
}

function filterEntries(entries, filters) {
  return entries.filter(({ row, report, inspection }) => {
    if (!matchesText(row.title, filters.query) && !matchesText(row.area, filters.query)) {
      if (!matchesText(row.addressLabel, filters.query) && !matchesText(row.type, filters.query)) {
        return false;
      }
    }
    if (filters.area && !filters.area.split(',').some((area) => matchesText(row.area, area.trim()))) return false;
    if (filters.type && !matchesText(row.type, filters.type)) return false;
    if (filters.minPrice !== null && Number(row.monthlyRent) < filters.minPrice) return false;
    if (filters.maxPrice !== null && Number(row.monthlyRent) > filters.maxPrice) return false;
    if (filters.bedrooms !== null && !matchesBedrooms(Number(row.bedrooms), filters.bedrooms)) return false;
    if (!filters.verification.every((check) => matchesVerification(row, inspection, check))) return false;
    return matchesRisk(report, filters.maxRisk);
  });
}

function timestamp(value) {
  if (value === null || value === undefined || value === '') return null;
  const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isFinite(time) ? time : null;
}

function compareNewest(leftValue, rightValue) {
  const left = timestamp(leftValue);
  const right = timestamp(rightValue);
  if (left === null && right === null) return 0;
  if (left === null) return 1;
  if (right === null) return -1;
  return right - left;
}

function sortEntries(entries, sort) {
  const indexed = entries.map((entry, index) => ({ ...entry, index }));
  return indexed.sort((left, right) => {
    let result = 0;
    if (sort === 'price_asc') result = Number(left.row.monthlyRent) - Number(right.row.monthlyRent);
    if (sort === 'price_desc') result = Number(right.row.monthlyRent) - Number(left.row.monthlyRent);
    if (sort === 'trust_desc') result = right.report.score - left.report.score;
    if (sort === 'newest') result = compareNewest(left.row.createdAt, right.row.createdAt);
    return result || left.index - right.index;
  });
}

function toPublicProperty(row, report, media = []) {
  const record = plain(row) ?? {};
  const projected = {};
  for (const field of PUBLIC_PROPERTY_FIELDS) {
    if (record[field] !== undefined) projected[field] = record[field];
  }
  projected.landlord = {
    name: record.landlordName ?? null,
    idChecked: record.landlordIdChecked === true,
    rating: record.landlordRating ?? null,
    reviewCount: record.landlordReviewCount ?? 0,
  };
  projected.trust = report;
  projected.isSample = isSampleId(record.id);
  projected.images = toListingImages(media);
  return projected;
}

function toPublicReviews(rows = []) {
  return rows
    .filter((item) => (plain(item)?.status ?? 'published') === 'published')
    .map((item) => {
      const record = plain(item) ?? {};
      const projected = {};
      for (const field of ['id', 'authorLabel', 'rating', 'body', 'status', 'createdAt', 'updatedAt']) {
        if (record[field] !== undefined) projected[field] = record[field];
      }
      projected.isSample = isSampleId(record.id);
      // PostgreSQL returns DECIMAL as a string.
      if (projected.rating !== undefined) {
        projected.rating = projected.rating === null ? null : Number(projected.rating);
      }
      return projected;
    })
    .sort((a, b) => String(b.updatedAt ?? b.createdAt ?? '').localeCompare(String(a.updatedAt ?? a.createdAt ?? '')));
}

/** Average of the published reviews that carry a star rating; unrated quotes are left out. */
export function summariseRatings(reviews = []) {
  const ratings = reviews.map((review) => review.rating).filter((rating) => Number.isFinite(rating) && rating > 0);
  if (ratings.length === 0) return { average: null, count: 0 };
  const total = ratings.reduce((sum, rating) => sum + rating, 0);
  return { average: Math.round((total / ratings.length) * 10) / 10, count: ratings.length };
}

function pickEditable(input = {}) {
  const values = {};
  for (const field of EDITABLE_FIELDS) {
    if (input[field] !== undefined) values[field] = input[field];
  }
  return values;
}

function validateCreateInput(input = {}) {
  const details = [];
  if (typeof input.title !== 'string' || input.title.trim().length < 2) {
    details.push({ field: 'title', message: 'title must be at least 2 characters.' });
  }
  if (typeof input.type !== 'string' || input.type.trim().length < 2) {
    details.push({ field: 'type', message: 'type must be at least 2 characters.' });
  }
  if (details.length) throw validationError(details);
}

function statusTransition(currentStatus, requestedStatus, role) {
  if (requestedStatus === undefined || requestedStatus === null) return currentStatus;
  const next = String(requestedStatus).toLowerCase();
  if (next === String(currentStatus).toLowerCase()) return currentStatus;
  // Inspection and moderation outcomes have their own routes, which check the
  // checklist and write the audit record. This route only sends for review.
  if (!LANDLORD_STATUSES.has(next) || !transitionListing(String(currentStatus).toLowerCase(), next, role)) {
    throw new ApiError(
      403,
      'FORBIDDEN',
      'Only an approved inspection can move this listing to Verified. This status change is not allowed.',
    );
  }
  return next;
}

function createModelPropertyRepository(Property) {
  return {
    async findAll() {
      return Property.findAll({ order: [['createdAt', 'DESC']] });
    },
    async findById(id) {
      return Property.findByPk(id);
    },
    async create(values) {
      return Property.create(values);
    },
    async update(id, values) {
      const property = await Property.findByPk(id);
      if (!property) return null;
      await property.update(values);
      return property;
    },
  };
}

function createModelRelatedRepository(Model) {
  return {
    async latest(propertyId) {
      return Model.findOne({
        where: { propertyId },
        order: [['completedAt', 'DESC']],
      });
    },
    async listByProperty(propertyId) {
      return Model.findAll({ where: { propertyId } });
    },
  };
}

export function createPropertyService({
  propertyRepository,
  trustService: injectedTrustService,
  trustRepository,
  inspectionRepository,
  mediaRepository,
  reviewRepository,
  userRepository,
  now = () => new Date(),
} = {}) {
  if (!propertyRepository) {
    throw new ApiError(503, 'PROPERTY_UNAVAILABLE', 'Property storage is not configured.');
  }
  const trustService =
    injectedTrustService ?? createTrustService({ trustRepository, now });

  async function withReport(row) {
    const inspection = inspectionRepository ? await inspectionRepository.latest(row.id) : null;
    const report = await trustService.report(row, inspection);
    return { row: plain(row), report, inspection: plain(inspection) };
  }

  async function mediaFor(propertyId) {
    return mediaRepository ? mediaRepository.listByProperty(propertyId) : [];
  }

  async function assertEnoughPhotos(propertyId) {
    const photos = propertyId
      ? (await mediaFor(propertyId)).filter((item) => plain(item).kind === 'photo')
      : [];
    if (photos.length < MINIMUM_PHOTOS) {
      throw validationError([
        { field: 'photos', message: `At least ${MINIMUM_PHOTOS} photos are required before submitting.` },
      ]);
    }
  }

  async function withCover(entry) {
    const [cover] = toListingImages(await mediaFor(entry.row.id));
    return { ...toPublicProperty(entry.row, entry.report), images: cover ? [cover] : [] };
  }

  async function findRow(id) {
    const row = await propertyRepository.findById(id);
    if (!row) throw new ApiError(404, 'NOT_FOUND', 'Property not found.');
    return plain(row);
  }

  async function findPublicRow(id) {
    const row = await findRow(id);
    if (!isPubliclyListed(row)) {
      throw new ApiError(404, 'NOT_FOUND', 'Property not found.');
    }
    return row;
  }

  async function listProperties(filters = {}, pagination = {}) {
    const normalizedFilters = normalizeFilters(filters);
    const normalizedPagination = normalizePagination(pagination);
    const sort = normalizeSort(filters.sort ?? pagination.sort);

    const rows = (await propertyRepository.findAll()).filter(isPubliclyListed);
    const facets = buildFacets(rows);
    const entries = await Promise.all(rows.map((row) => withReport(row)));
    const filtered = filterEntries(entries, normalizedFilters);
    const sorted = sortEntries(filtered, sort);
    const totalItems = sorted.length;
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / normalizedPagination.pageSize);
    const offset = (normalizedPagination.page - 1) * normalizedPagination.pageSize;

    return {
      data: await Promise.all(
        sorted.slice(offset, offset + normalizedPagination.pageSize).map(withCover),
      ),
      pagination: { ...normalizedPagination, totalItems, totalPages },
      facets,
    };
  }

  async function buildDetail(row) {
    const entry = await withReport(row);
    const media = await mediaFor(row.id);
    const reviews = reviewRepository ? await reviewRepository.listByProperty(row.id) : [];
    const publicReviews = toPublicReviews(reviews);
    return {
      ...toPublicProperty(entry.row, entry.report, media),
      media: toListingMedia(media),
      reviews: publicReviews,
      ratingSummary: summariseRatings(publicReviews),
    };
  }

  async function getPropertyDetail(id) {
    return buildDetail(await findPublicRow(id));
  }

  async function listOwnProperties(ownerId, pagination = {}) {
    const { page, pageSize } = normalizePagination(pagination);
    const rows = (await propertyRepository.findAll())
      .map(plain)
      .filter((row) => String(row.landlordId) === String(ownerId));
    const entries = await Promise.all(
      rows.slice((page - 1) * pageSize, page * pageSize).map((row) => withReport(row)),
    );
    return {
      data: await Promise.all(entries.map(withCover)),
      pagination: {
        page,
        pageSize,
        totalItems: rows.length,
        totalPages: Math.ceil(rows.length / pageSize),
      },
    };
  }

  async function getOwnProperty(ownerId, id) {
    const row = await findRow(id);
    // A 404 keeps the existence of another landlord's private listing hidden.
    if (String(row.landlordId) !== String(ownerId)) {
      throw new ApiError(404, 'NOT_FOUND', 'Property not found.');
    }
    const inspection = inspectionRepository ? plain(await inspectionRepository.latest(id)) : null;
    return { ...(await buildDetail(row)), inspectionNotes: inspection?.notes ?? null };
  }

  async function getTrustReport(id) {
    const row = await findPublicRow(id);
    const entry = await withReport(row);
    return entry.report;
  }

  async function getTimeline(id) {
    const row = await findPublicRow(id);
    return {
      steps: [
        {
          label: 'Submitted',
          date: row.submittedAt ?? null,
          note: 'Digital intake complete',
          done: Boolean(row.submittedAt),
        },
        {
          label: 'Inspected',
          date: row.inspectedAt ?? null,
          note: 'On-site field audit conducted',
          done: Boolean(row.inspectedAt),
        },
        {
          label: 'Verified',
          date: row.verifiedAt ?? null,
          note: 'Compliance checked',
          done: Boolean(row.verifiedAt),
        },
      ],
    };
  }

  async function createProperty(ownerId, input = {}) {
    if (!ownerId) {
      throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication required.');
    }
    validateCreateInput(input);
    // Photos attach to a saved draft, so a listing cannot be created as submitted.
    const status = statusTransition('draft', input.status ?? 'draft', 'landlord');
    if (status !== 'draft') await assertEnoughPhotos(null);
    const owner = userRepository ? plain(await userRepository.findById(ownerId)) : null;
    const values = {
      ...pickEditable(input),
      reference: `RS-${randomBytes(4).toString('hex').toUpperCase()}`,
      landlordId: ownerId,
      landlordName: owner?.fullName ?? null,
      status,
      landlordIdChecked: false,
      landlordReviewCount: 0,
      duplicateFlag: false,
      priceOutlier: false,
      reportCount: 0,
    };
    const created = plain(await propertyRepository.create(values));
    const report = await trustService.record(created, ownerId, null);
    return toPublicProperty(created, report);
  }

  async function updateProperty(actor, id, input = {}) {
    if (!actor?.id) {
      throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication required.');
    }
    const row = await findRow(id);
    const role = String(actor.role ?? '').toLowerCase();
    if (role !== 'admin' && String(row.landlordId) !== String(actor.id)) {
      throw new ApiError(403, 'FORBIDDEN', 'You do not own this property.');
    }

    const nextStatus = statusTransition(row.status, input.status, role);
    const values = pickEditable(input);
    if (Object.keys(values).length && !EDITABLE_STATUSES.has(String(row.status).toLowerCase())) {
      throw new ApiError(409, 'INVALID_STATE', 'This listing is locked while it is under review or verified.');
    }
    if (nextStatus !== String(row.status).toLowerCase()) {
      await assertEnoughPhotos(id);
      values.status = nextStatus;
      values.submittedAt = now();
    }

    if (!Object.keys(values).length) {
      return buildDetail(row);
    }

    const updated = plain(await propertyRepository.update(id, values));
    if (!updated) throw new ApiError(404, 'NOT_FOUND', 'Property not found.');
    const inspection = inspectionRepository ? await inspectionRepository.latest(id) : null;
    const report = await trustService.record(updated, actor.id, inspection);
    return { ...toPublicProperty(updated, report) };
  }

  return {
    listProperties,
    getPropertyDetail,
    listOwnProperties,
    getOwnProperty,
    getTrustReport,
    getTimeline,
    createProperty,
    updateProperty,
  };
}

/** Builds the service from a set of models (Sequelize, or the browser store). */
export function createPropertyServiceFromModels(models) {
  return createPropertyService({
    propertyRepository: createModelPropertyRepository(models.Property),
    trustService: createTrustService({ TrustAssessment: models.TrustAssessment }),
    inspectionRepository: createModelRelatedRepository(models.Inspection),
    mediaRepository: createModelRelatedRepository(models.MediaAsset),
    reviewRepository: createModelRelatedRepository(models.Review),
    userRepository: { findById: (id) => models.User.findByPk(id) },
  });
}

export function createDefaultPropertyService() {
  let cached;

  async function resolve() {
    if (!cached) {
      const { default: models } = await import('../models/index.js');
      cached = createPropertyServiceFromModels(models);
    }
    return cached;
  }

  return {
    listProperties: (...args) => resolve().then((service) => service.listProperties(...args)),
    getPropertyDetail: (...args) => resolve().then((service) => service.getPropertyDetail(...args)),
    listOwnProperties: (...args) => resolve().then((service) => service.listOwnProperties(...args)),
    getOwnProperty: (...args) => resolve().then((service) => service.getOwnProperty(...args)),
    getTrustReport: (...args) => resolve().then((service) => service.getTrustReport(...args)),
    getTimeline: (...args) => resolve().then((service) => service.getTimeline(...args)),
    createProperty: (...args) => resolve().then((service) => service.createProperty(...args)),
    updateProperty: (...args) => resolve().then((service) => service.updateProperty(...args)),
  };
}
