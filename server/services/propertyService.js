import { transitionListing } from '../../shared/listingStates.js';
import { ApiError } from '../middleware/errors.js';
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
  'landlordName',
];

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

  const verification = String(filters.verification ?? 'all').toLowerCase();
  if (!VERIFICATIONS.has(verification)) {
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
  if (verification === 'meters_tested') return items.utilitiesConfirmed === true;
  return true;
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
    if (filters.area && !matchesText(row.area, filters.area)) return false;
    if (filters.type && !matchesText(row.type, filters.type)) return false;
    if (filters.minPrice !== null && Number(row.monthlyRent) < filters.minPrice) return false;
    if (filters.maxPrice !== null && Number(row.monthlyRent) > filters.maxPrice) return false;
    if (filters.bedrooms !== null && Number(row.bedrooms) !== filters.bedrooms) return false;
    if (!matchesVerification(row, inspection, filters.verification)) return false;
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

function toPublicProperty(row, report) {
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
  return projected;
}

function toPublicMedia(rows = []) {
  return rows.map((item) => {
    const record = plain(item) ?? {};
    const projected = {};
    for (const field of ['id', 'propertyId', 'kind', 'originalName', 'mimeType', 'size', 'altText', 'createdAt']) {
      if (record[field] !== undefined) projected[field] = record[field];
    }
    return projected;
  });
}

function toPublicReviews(rows = []) {
  return rows
    .filter((item) => (plain(item)?.status ?? 'published') === 'published')
    .map((item) => {
      const record = plain(item) ?? {};
      const projected = {};
      for (const field of ['id', 'authorLabel', 'rating', 'body', 'status', 'createdAt']) {
        if (record[field] !== undefined) projected[field] = record[field];
      }
      return projected;
    });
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
  if (!transitionListing(String(currentStatus).toLowerCase(), next, role)) {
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
      data: sorted
        .slice(offset, offset + normalizedPagination.pageSize)
        .map((entry) => toPublicProperty(entry.row, entry.report)),
      pagination: { ...normalizedPagination, totalItems, totalPages },
      facets,
    };
  }

  async function buildDetail(row) {
    const entry = await withReport(row);
    const media = mediaRepository ? await mediaRepository.listByProperty(row.id) : [];
    const reviews = reviewRepository ? await reviewRepository.listByProperty(row.id) : [];
    return {
      ...toPublicProperty(entry.row, entry.report),
      media: toPublicMedia(media),
      reviews: toPublicReviews(reviews),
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
      data: entries.map((entry) => toPublicProperty(entry.row, entry.report)),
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
    const status = statusTransition('draft', input.status ?? 'draft', 'landlord');
    const values = {
      ...pickEditable(input),
      landlordId: ownerId,
      status,
      landlordIdChecked: false,
      landlordReviewCount: 0,
      duplicateFlag: false,
      priceOutlier: false,
      reportCount: 0,
    };
    if (status === 'submitted' || status === 'resubmitted') {
      values.submittedAt = now();
    }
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
    if (nextStatus !== String(row.status).toLowerCase()) {
      values.status = nextStatus;
      if (nextStatus === 'submitted' || nextStatus === 'resubmitted') {
        values.submittedAt = now();
      }
      if (nextStatus === 'verified') values.verifiedAt = now();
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

export function createDefaultPropertyService() {
  let cached;

  async function resolve() {
    if (!cached) {
      const { default: models } = await import('../models/index.js');
      cached = createPropertyService({
        propertyRepository: createModelPropertyRepository(models.Property),
        trustService: createTrustService({ TrustAssessment: models.TrustAssessment }),
        inspectionRepository: createModelRelatedRepository(models.Inspection),
        mediaRepository: createModelRelatedRepository(models.MediaAsset),
        reviewRepository: createModelRelatedRepository(models.Review),
      });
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
