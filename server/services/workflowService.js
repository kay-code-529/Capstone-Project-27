import { randomUUID } from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';
import { caseCategory } from '../../shared/cases.js';
import { allChecksPassed, checklistState, INSPECTION_CHECKS, utilitiesConfirmed } from '../../shared/inspection.js';
import { transitionListing } from '../../shared/listingStates.js';
import { ADVANCE_LIMIT_MONTHS } from '../../shared/policy.js';
import { ApiError } from '../middleware/errors.js';
import { createTrustService } from './trustService.js';

// The five on-site checks live in shared/inspection.js.
export { INSPECTION_CHECKS };
const MAX_EVIDENCE_FILES = 10;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const PHONE_PATTERN = /^0\d{9}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VIEWING_ACTIONS = new Set(['CONFIRM', 'DECLINE']);
const RESOLUTIONS = new Set(['KEEP_BOTH', 'REMOVE_ONE']);
const REPORT_STATUSES = new Set(['awaiting_review', 'in_review', 'resolved', 'dismissed']);
const RESOLVED_REPORT_STATUSES = new Set(['resolved', 'dismissed']);
const OPEN_DUPLICATE_STATUSES = new Set(['open', 'under_review']);
const OPEN_INSPECTION_STATUSES = new Set(['scheduled', 'in_progress', 'changes_requested']);
const QUEUE_STATUSES = new Set(['submitted', 'resubmitted']);
const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 50;

function plain(value) {
  if (!value) return null;
  return typeof value.get === 'function' ? value.get({ plain: true }) : { ...value };
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Sequelize finder/mutation methods take an options object, never a bare
 * transaction. Injected repositories receive a raw transaction handle, so the
 * default adapters normalise it here while preserving explicit options.
 */
export function optionsForTransaction(tx, options) {
  if (isObject(options)) return options;
  return tx ? { transaction: tx } : {};
}

function validationError(details) {
  return new ApiError(422, 'VALIDATION_FAILED', 'Request validation failed.', details);
}

function notFound(entity) {
  return new ApiError(404, 'NOT_FOUND', `${entity} not found.`);
}

function forbidden(message) {
  return new ApiError(403, 'FORBIDDEN', message);
}

function conflict(message) {
  return new ApiError(409, 'INVALID_STATE', message);
}

function requireActor(id) {
  if (!id) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication required.');
  }
  return String(id);
}

function requireRole(actor, expected) {
  if (String(actor?.role ?? '').toUpperCase() !== expected) {
    throw forbidden(`${expected} access is required for this action.`);
  }
}

function requireAdmin(actor) {
  requireRole(actor, 'ADMIN');
}

function requireText(value, field, details, { min = 2, max = 2000, optional = false } = {}) {
  if (optional && (value === undefined || value === null || value === '')) return '';
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max) {
    details.push({
      field,
      message: `${field} must be between ${min} and ${max} characters.`,
    });
    return '';
  }
  return value.trim();
}

function minimumTomorrow(now) {
  const date = new Date(now());
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function validateViewingSchedule(input, details, now) {
  const date = input?.preferredDate;
  if (typeof date !== 'string' || !DATE_PATTERN.test(date)) {
    details.push({ field: 'preferredDate', message: 'preferredDate must be a YYYY-MM-DD date.' });
  } else if (date < minimumTomorrow(now)) {
    details.push({ field: 'preferredDate', message: 'preferredDate must be tomorrow or later.' });
  }

  const time = input?.preferredTime;
  if (typeof time !== 'string' || !TIME_PATTERN.test(time)) {
    details.push({
      field: 'preferredTime',
      message: 'preferredTime must use 24-hour HH:MM format.',
    });
  }
}

function validateViewingCreateInput(input, details, now) {
  requireText(input?.propertyId, 'propertyId', details, { min: 1, max: 120 });
  validateViewingSchedule(input, details, now);
  if (typeof input?.phone !== 'string' || !PHONE_PATTERN.test(input.phone.trim())) {
    details.push({ field: 'phone', message: 'Phone must be a complete Ghana number.' });
  }
  if (input?.message !== undefined && input.message !== null) {
    if (typeof input.message !== 'string' || input.message.length > 400) {
      details.push({ field: 'message', message: 'message must be at most 400 characters.' });
    }
  }
}

function normalizePagination(query = {}) {
  const read = (value, field, fallback, max) => {
    if (value === undefined || value === null || value === '') return fallback;
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 1 || (max !== undefined && parsed > max)) {
      throw validationError([
        {
          field,
          message: max
            ? `${field} must be an integer from 1 to ${max}.`
            : `${field} must be a positive integer.`,
        },
      ]);
    }
    return parsed;
  };
  const page = read(query.page, 'page', 1);
  const pageSize = read(query.pageSize, 'pageSize', DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
  return { page, pageSize };
}

function paginate(rows, query) {
  const { page, pageSize } = normalizePagination(query);
  const totalItems = rows.length;
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / pageSize);
  const offset = (page - 1) * pageSize;
  return {
    data: rows.slice(offset, offset + pageSize),
    pagination: { page, pageSize, totalItems, totalPages },
  };
}

function toPublicViewing(value) {
  const row = plain(value);
  if (!row) return null;
  const requestedAt = row.requestedAt instanceof Date
    ? row.requestedAt.toISOString()
    : row.requestedAt
      ? String(row.requestedAt)
      : null;
  const projected = {};
  for (const field of [
    'id',
    'propertyId',
    'renterId',
    'phone',
    'status',
    'respondedAt',
    'createdAt',
    'updatedAt',
  ]) {
    if (row[field] !== undefined) projected[field] = row[field];
  }
  projected.preferredDate = requestedAt ? requestedAt.slice(0, 10) : null;
  projected.preferredTime = requestedAt && requestedAt.length >= 16 ? requestedAt.slice(11, 16) : null;
  projected.requestedAt = requestedAt;
  projected.message = row.message ?? null;
  return projected;
}

function toPublicInspection(value) {
  const row = plain(value);
  if (!row) return null;
  const state = checklistState(row.items);
  const items = Object.fromEntries(INSPECTION_CHECKS.map(({ key, label }) => [label, state[key]]));
  const projected = {};
  for (const field of [
    'id',
    'propertyId',
    'inspectorId',
    'status',
    'notes',
    'completedAt',
    'createdAt',
    'updatedAt',
  ]) {
    if (row[field] !== undefined) projected[field] = row[field];
  }
  projected.items = items;
  projected.landlordIdSeen = row.landlordIdSeen === true;
  // Evidence files are served by /api/uploads/:id, which only staff and the uploader may open.
  projected.evidence = (Array.isArray(row.evidence) ? row.evidence : []).map((item) => ({
    mediaId: item.mediaId,
    label: item.label ?? null,
    url: item.mediaId ? `/api/uploads/${encodeURIComponent(item.mediaId)}` : null,
  }));
  return projected;
}

function toPublicDuplicate(value) {
  const row = plain(value);
  if (!row) return null;
  const projected = {};
  for (const field of [
    'id',
    'propertyId',
    'matchedPropertyId',
    'reason',
    'evidence',
    'status',
    'resolverId',
    'resolvedAt',
    'createdAt',
    'updatedAt',
  ]) {
    if (row[field] !== undefined) projected[field] = row[field];
  }
  return projected;
}

function toPublicReport(value) {
  const row = plain(value);
  if (!row) return null;
  const projected = {};
  for (const field of [
    'id',
    'reporterId',
    'propertyId',
    'caseRef',
    'issueType',
    'description',
    'contactEmail',
    'evidence',
    'status',
    'adminNote',
    'createdAt',
    'updatedAt',
  ]) {
    if (row[field] !== undefined) projected[field] = row[field];
  }
  projected.category = caseCategory(row.issueType);
  return projected;
}

function toPublicProperty(value) {
  const row = plain(value) ?? {};
  const projected = {};
  for (const field of [
    'id',
    'reference',
    'title',
    'status',
    'landlordId',
    'duplicateFlag',
    'inspectedAt',
    'verifiedAt',
    'reportCount',
    'type',
    'area',
    'city',
    'addressLabel',
    'landlordName',
    'monthlyRent',
    'bedrooms',
    'bathrooms',
    'advanceMonths',
    'submittedAt',
  ]) {
    if (row[field] !== undefined) projected[field] = row[field];
  }
  return projected;
}

function toPropertyLabel(value) {
  const row = plain(value);
  if (!row) return null;
  return {
    id: row.id,
    reference: row.reference ?? null,
    title: row.title,
    area: row.area ?? null,
  };
}

const STALE_SUBMISSION_DAYS = 14;

/** Listings that break or strain platform policy, for the admin to look at. */
function policyAlertsFor(rows, at) {
  const alerts = [];
  for (const row of rows) {
    if (row.status === 'rejected') continue;
    const label = toPropertyLabel(row);
    if (Number(row.advanceMonths) > ADVANCE_LIMIT_MONTHS) {
      alerts.push({ kind: 'advance', property: label, message: `Requests ${row.advanceMonths} months of advance, above the ${ADVANCE_LIMIT_MONTHS}-month policy.` });
    }
    if (row.status === 'verified' && Number(row.reportCount) > 0) {
      alerts.push({ kind: 'reports', property: label, message: `Verified, but has ${row.reportCount} open renter report(s).` });
    }
    const waitingSince = row.submittedAt ? new Date(row.submittedAt) : null;
    if (['submitted', 'resubmitted'].includes(row.status) && waitingSince
      && (at.getTime() - waitingSince.getTime()) / 86400000 > STALE_SUBMISSION_DAYS) {
      alerts.push({ kind: 'waiting', property: label, message: `Waiting more than ${STALE_SUBMISSION_DAYS} days for an inspector.` });
    }
  }
  return alerts;
}

/** Platform policy the stored record breaks. These block approval; no checkbox can override them. */
function policyBlocks(property) {
  const blocks = [];
  if (Number(property.advanceMonths) > ADVANCE_LIMIT_MONTHS) {
    blocks.push(`The listing requests ${property.advanceMonths} months, above the ${ADVANCE_LIMIT_MONTHS}-month advance policy.`);
  }
  if (property.duplicateFlag) {
    blocks.push('This listing has an unresolved duplicate flag.');
  }
  return blocks;
}

function inspectionForTrust(value) {
  const row = plain(value) ?? {};
  return { ...toPublicInspection(row), items: { utilitiesConfirmed: utilitiesConfirmed(row.items) } };
}

function requiredReason(reason, field = 'reason') {
  const value = typeof reason === 'string' ? reason.trim() : '';
  if (!value) {
    throw validationError([{ field, message: `${field} is required.` }]);
  }
  return value;
}

export function modelRepository(Model, extras = {}) {
  const repository = {
    async findById(id, tx, options) {
      return Model.findByPk(id, optionsForTransaction(tx, options));
    },
    async findAll(tx, options) {
      return Model.findAll(optionsForTransaction(tx, options));
    },
    async create(values, tx, options) {
      return Model.create(values, optionsForTransaction(tx, options));
    },
    async update(id, values, tx, options) {
      const findOptions = optionsForTransaction(tx, options);
      const row = await Model.findByPk(id, findOptions);
      if (!row) return null;
      await row.update(values, findOptions);
      return row;
    },
    ...extras,
  };
  return repository;
}

/**
 * Domain workflows for viewing requests, inspections, moderation and reports.
 * Every repository boundary can be injected: the API tests use in-memory
 * adapters and never need a live database.
 */
export function createWorkflowService({
  propertyRepository,
  viewingRepository,
  inspectionRepository,
  duplicateRepository,
  reportRepository,
  auditRepository,
  notificationRepository,
  userRepository,
  mediaRepository = null,
  trustService: injectedTrustService,
  trustRepository,
  transaction = async (work) => work(),
  now = () => new Date(),
} = {}) {
  if (
    !propertyRepository ||
    !viewingRepository ||
    !inspectionRepository ||
    !duplicateRepository ||
    !reportRepository ||
    !auditRepository
  ) {
    throw new ApiError(503, 'WORKFLOW_UNAVAILABLE', 'Workflow storage is not configured.');
  }
  const trustService = injectedTrustService ?? createTrustService({ trustRepository, now });

  // Routes enforce roles first; when a user repository is available the
  // service repeats that check so direct service calls cannot bypass RBAC.
  async function loadActor(actorId, expectedRole) {
    const id = requireActor(actorId);
    if (userRepository) {
      requireRole(plain(await userRepository.findById(id)), expectedRole);
    }
    return id;
  }

  async function getProperty(id) {
    const row = await propertyRepository.findById(id);
    if (!row) throw notFound('Property');
    return plain(row);
  }

  // Reads that drive a report-count write must happen inside the transaction
  // with a row lock, otherwise two concurrent writers can both use the same
  // stale snapshot. Sequelize exposes the lock level on the transaction.
  async function getPropertyForUpdate(id, tx) {
    const options = tx
      ? { transaction: tx, lock: tx.LOCK?.UPDATE ?? 'UPDATE' }
      : {};
    const row = await propertyRepository.findById(id, tx, options);
    if (!row) throw notFound('Property');
    return plain(row);
  }

  async function propertiesById() {
    const rows = (await propertyRepository.findAll()).map(plain);
    return new Map(rows.map((row) => [String(row.id), row]));
  }

  async function withProperty(inspection) {
    const property = await propertyRepository.findById(inspection.propertyId);
    return { ...inspection, property: property ? toPublicProperty(property) : null };
  }

  async function getViewing(id) {
    const row = await viewingRepository.findById(id);
    if (!row) throw notFound('Viewing request');
    return plain(row);
  }

  async function getInspection(id) {
    const row = await inspectionRepository.findById(id);
    if (!row) throw notFound('Inspection');
    return plain(row);
  }

  async function getDuplicate(id) {
    const row = await duplicateRepository.findById(id);
    if (!row) throw notFound('Duplicate flag');
    return plain(row);
  }

  async function getReport(id) {
    const row = await reportRepository.findById(id);
    if (!row) throw notFound('Report');
    return plain(row);
  }

  async function writeAudit(actorId, action, entityType, entityId, reason, tx) {
    return auditRepository.record(
      {
        actorId: String(actorId),
        action,
        entityType,
        entityId: String(entityId),
        reason,
        createdAt: now(),
        updatedAt: now(),
      },
      tx,
    );
  }

  async function notify(userId, type, title, body, tx) {
    if (!notificationRepository || !userId) return;
    await notificationRepository.create({ userId: String(userId), type, title, body, readAt: null }, tx);
  }

  async function recordTrust(propertyId, actorId, inspection, tx) {
    const property = await propertyRepository.findById(propertyId, tx);
    return trustService.record(property, actorId, inspectionForTrust(inspection));
  }

  function assertTransition(current, next, role, message) {
    if (!transitionListing(String(current).toLowerCase(), next, role)) {
      throw conflict(message);
    }
  }

  async function scheduleInspection(property, tx) {
    if (String(property.status).toLowerCase() === 'inspection_scheduled') {
      return {};
    }
    assertTransition(
      property.status,
      'inspection_scheduled',
      'inspector',
      'This listing must be scheduled for inspection first.',
    );
    return { status: 'inspection_scheduled' };
  }

  async function listViewingRequests(actor, query = {}) {
    requireActor(actor?.id);
    const role = String(actor.role ?? '').toUpperCase();
    const rows = (await viewingRepository.findAll()).map(plain);
    const properties = await propertiesById();
    let visible = rows;

    if (role === 'RENTER') {
      visible = rows.filter((row) => String(row.renterId) === String(actor.id));
    } else if (role === 'LANDLORD') {
      visible = rows.filter(
        (row) =>
          String(properties.get(String(row.propertyId))?.landlordId) === String(actor.id),
      );
    } else if (role !== 'ADMIN') {
      throw forbidden('This role cannot list viewing requests.');
    }

    return paginate(
      visible.map((row) => ({
        ...toPublicViewing(row),
        property: toPropertyLabel(properties.get(String(row.propertyId))),
      })),
      query,
    );
  }

  async function createViewingRequest(renterId, input = {}) {
    const actorId = requireActor(renterId);
    const details = [];
    validateViewingCreateInput(input, details, now);
    if (details.length) throw validationError(details);
    // Unverified listings are private (BL-012), so they cannot be viewed either.
    const property = await getProperty(input.propertyId);
    if (String(property.status).toLowerCase() !== 'verified') throw notFound('Property');

    const requestedAt = `${input.preferredDate}T${input.preferredTime}:00.000Z`;
    const created = await viewingRepository.create({
      propertyId: input.propertyId,
      renterId: actorId,
      requestedAt,
      phone: input.phone.trim(),
      message: input.message ? String(input.message).trim() : null,
      status: 'pending',
      respondedAt: null,
    });
    await notify(
      property.landlordId,
      'viewing_requested',
      'New viewing request',
      `A renter asked to view ${property.title} on ${input.preferredDate} at ${input.preferredTime}.`,
    );
    return toPublicViewing(created);
  }

  async function askLandlord(renterId, input = {}) {
    const actorId = requireActor(renterId);
    const details = [];
    const message = requireText(input.message, 'message', details, { min: 5, max: 400 });
    const propertyId = requireText(input.propertyId, 'propertyId', details, { min: 1, max: 120 });
    if (details.length) throw validationError(details);
    const property = await getProperty(propertyId);
    if (String(property.status).toLowerCase() !== 'verified') throw notFound('Property');
    if (!notificationRepository || !userRepository) {
      throw new ApiError(503, 'WORKFLOW_UNAVAILABLE', 'Messages are not configured.');
    }
    const renter = plain(await userRepository.findById(actorId));
    await notify(
      property.landlordId,
      'renter_question',
      `Question about ${property.title}`,
      `${renter.fullName} (${renter.email}) asked: ${message}`,
    );
    return { sent: true };
  }

  async function respondToRequest(landlordId, id, actionInput) {
    const actorId = requireActor(landlordId);
    const action = String(actionInput ?? '').toUpperCase();
    if (!VIEWING_ACTIONS.has(action)) {
      throw validationError([{ field: 'action', message: 'action must be CONFIRM or DECLINE.' }]);
    }
    const request = await getViewing(id);
    const property = await getProperty(request.propertyId);
    if (String(property.landlordId) !== String(actorId)) {
      throw forbidden('You do not own this viewing request.');
    }
    if (!['pending', 'rescheduled'].includes(request.status)) {
      throw conflict('This viewing request can no longer be answered.');
    }

    const updated = await viewingRepository.update(id, {
      status: action === 'CONFIRM' ? 'confirmed' : 'declined',
      respondedAt: now(),
    });
    const confirmed = action === 'CONFIRM';
    await notify(
      request.renterId,
      confirmed ? 'viewing_confirmed' : 'viewing_declined',
      confirmed ? 'Viewing confirmed' : 'Viewing declined',
      confirmed
        ? `The landlord confirmed your viewing of ${property.title}. Do not pay a fee merely to view the property.`
        : `The landlord declined your viewing of ${property.title}.`,
    );
    return toPublicViewing(updated);
  }

  async function rescheduleRequest(renterId, id, input = {}) {
    const actorId = requireActor(renterId);
    const details = [];
    validateViewingSchedule(input, details, now);
    if (details.length) throw validationError(details);
    const request = await getViewing(id);
    if (String(request.renterId) !== String(actorId)) {
      throw forbidden('You do not own this viewing request.');
    }
    if (['cancelled', 'declined'].includes(request.status)) {
      throw conflict('This viewing request can no longer be rescheduled.');
    }

    const updated = await viewingRepository.update(id, {
      requestedAt: `${input.preferredDate}T${input.preferredTime}:00.000Z`,
      status: 'rescheduled',
      respondedAt: null,
    });
    const property = await getProperty(request.propertyId);
    await notify(
      property.landlordId,
      'viewing_rescheduled',
      'Viewing time changed',
      `A renter moved their viewing of ${property.title} to ${input.preferredDate} at ${input.preferredTime}.`,
    );
    return toPublicViewing(updated);
  }

  async function cancelRequest(renterId, id) {
    const actorId = requireActor(renterId);
    const request = await getViewing(id);
    if (String(request.renterId) !== String(actorId)) {
      throw forbidden('You do not own this viewing request.');
    }
    if (['cancelled', 'declined'].includes(request.status)) {
      throw conflict('This viewing request is already closed.');
    }
    const updated = await viewingRepository.update(id, { status: 'cancelled' });
    const property = await getProperty(request.propertyId);
    await notify(
      property.landlordId,
      'viewing_cancelled',
      'Viewing cancelled',
      `A renter cancelled their viewing of ${property.title}.`,
    );
    return toPublicViewing(updated);
  }

  async function listInspections(actor, query = {}) {
    requireActor(actor?.id);
    const role = String(actor.role ?? '').toUpperCase();
    if (!['INSPECTOR', 'ADMIN'].includes(role)) {
      throw forbidden('Inspector or admin access is required.');
    }
    const rows = (await inspectionRepository.findAll()).map(plain);
    const visible =
      role === 'INSPECTOR'
        ? rows.filter((row) => String(row.inspectorId) === String(actor.id))
        : rows;
    const properties = await propertiesById();
    return paginate(
      visible.map((row) => {
        const property = properties.get(String(row.propertyId));
        return {
          ...toPublicInspection(row),
          property: property ? toPublicProperty(property) : null,
        };
      }),
      query,
    );
  }

  async function listInspectionQueue(actor, query = {}) {
    requireActor(actor?.id);
    requireRole(actor, 'INSPECTOR');
    const open = new Set(
      (await inspectionRepository.findAll())
        .map(plain)
        .filter((row) => OPEN_INSPECTION_STATUSES.has(row.status))
        .map((row) => String(row.propertyId)),
    );
    const properties = (await propertyRepository.findAll()).map(plain);
    return paginate(
      properties
        .filter(
          (row) =>
            QUEUE_STATUSES.has(String(row.status).toLowerCase()) && !open.has(String(row.id)),
        )
        .map(toPublicProperty),
      query,
    );
  }

  async function claimInspection(inspectorId, propertyId) {
    const actorId = await loadActor(inspectorId, 'INSPECTOR');
    return transaction(async (tx) => {
      // The row lock makes two inspectors claiming at once resolve to one winner.
      const property = await getPropertyForUpdate(propertyId, tx);
      const existing = plain(await inspectionRepository.latest(propertyId, tx));
      if (existing && OPEN_INSPECTION_STATUSES.has(existing.status)) {
        throw conflict('This listing already has an assigned inspection.');
      }
      assertTransition(
        property.status,
        'inspection_scheduled',
        'inspector',
        'Only a submitted listing can be scheduled for inspection.',
      );
      const updated = await propertyRepository.update(
        propertyId,
        { status: 'inspection_scheduled' },
        tx,
      );
      const created = await inspectionRepository.create(
        {
          propertyId,
          inspectorId: actorId,
          status: 'scheduled',
          items: Object.fromEntries(INSPECTION_CHECKS.map(({ key }) => [key, false])),
          notes: null,
          completedAt: null,
        },
        tx,
      );
      await notify(
        property.landlordId,
        'inspection_scheduled',
        'Inspector assigned',
        `An inspector has been assigned to ${property.title}.`,
        tx,
      );
      await writeAudit(
        actorId,
        'INSPECTION_SCHEDULED',
        'Inspection',
        plain(created).id,
        'Inspector claimed the submitted listing.',
        tx,
      );
      return { ...toPublicInspection(created), property: toPublicProperty(updated) };
    });
  }

  async function getInspectionDetail(actor, id) {
    requireActor(actor?.id);
    const role = String(actor.role ?? '').toUpperCase();
    if (!['INSPECTOR', 'ADMIN'].includes(role)) {
      throw forbidden('Inspector or admin access is required.');
    }
    const inspection = await getInspection(id);
    if (role === 'INSPECTOR' && String(inspection.inspectorId) !== String(actor.id)) {
      throw forbidden('You are not assigned to this inspection.');
    }
    return withProperty(toPublicInspection(inspection));
  }

  // Evidence must be files this inspector uploaded; nobody can attach another user's file.
  async function checkEvidence(actorId, input, details) {
    if (input === undefined || input === null) return [];
    if (!Array.isArray(input) || input.length > MAX_EVIDENCE_FILES) {
      details.push({ field: 'evidence', message: `evidence must be a list of at most ${MAX_EVIDENCE_FILES} files.` });
      return [];
    }
    const evidence = [];
    for (const item of input) {
      const mediaId = typeof item?.mediaId === 'string' ? item.mediaId : '';
      const media = mediaId && mediaRepository ? plain(await mediaRepository.findById(mediaId)) : null;
      if (!media || String(media.uploaderId) !== String(actorId) || !['evidence', 'photo'].includes(media.kind)) {
        details.push({ field: 'evidence', message: 'Each evidence file must be one you uploaded.' });
        continue;
      }
      evidence.push({ mediaId, label: String(item.label ?? media.originalName ?? 'Evidence').slice(0, 120) });
    }
    return evidence;
  }

  async function completeInspection(inspectorId, id, input = {}) {
    const actorId = await loadActor(inspectorId, 'INSPECTOR');
    const inspection = await getInspection(id);
    if (String(inspection.inspectorId) !== String(actorId)) {
      throw forbidden('You are not assigned to this inspection.');
    }
    if (inspection.status === 'completed') {
      throw conflict('This inspection is already complete.');
    }

    const property = await getProperty(inspection.propertyId);
    const details = [];
    const items = checklistState(isObject(input.items) ? input.items : {});
    for (const { key, label } of INSPECTION_CHECKS) {
      if (!items[key]) details.push({ field: label, message: `${label} must be checked.` });
    }
    if (input.landlordIdSeen !== true) {
      details.push({
        field: 'landlordIdSeen',
        message: "Confirm that you saw the landlord's Ghana Card in person and it matches the account name.",
      });
    }
    for (const message of policyBlocks(property)) details.push({ field: 'policy', message });
    const notes = typeof input.notes === 'string' ? input.notes.trim() : '';
    if (!notes) {
      details.push({ field: 'notes', message: 'Inspection notes are required.' });
    }
    const evidence = await checkEvidence(actorId, input.evidence, details);
    if (details.length) throw validationError(details);

    const scheduleValues = await scheduleInspection(property);
    assertTransition(
      'inspection_scheduled',
      'inspection_complete',
      'inspector',
      'Only an inspection in progress can be completed.',
    );

    const completedAt = now();
    const result = await transaction(async (tx) => {
      await propertyRepository.update(
        property.id,
        {
          ...scheduleValues,
          status: 'inspection_complete',
          inspectedAt: completedAt,
          landlordIdChecked: true,
        },
        tx,
      );
      const updated = await inspectionRepository.update(
        id,
        { status: 'completed', items, notes, completedAt, landlordIdSeen: true, evidence },
        tx,
      );
      await writeAudit(
        actorId,
        'INSPECTION_COMPLETED',
        'Inspection',
        id,
        `Inspection completed with all five on-site checks and the landlord's ID seen in person: ${notes}`,
        tx,
      );
      await recordTrust(property.id, actorId, updated, tx);
      await notify(
        property.landlordId,
        'inspection_complete',
        'Inspection complete',
        `${property.title} passed inspection and is waiting for the administrator's decision.`,
        tx,
      );
      return toPublicInspection(updated);
    });
    return result;
  }

  async function requestInspectionChanges(inspectorId, id, input = {}) {
    const actorId = await loadActor(inspectorId, 'INSPECTOR');
    const reason = requiredReason(input?.reason);
    const inspection = await getInspection(id);
    if (String(inspection.inspectorId) !== String(actorId)) {
      throw forbidden('You are not assigned to this inspection.');
    }
    if (inspection.status === 'completed') {
      throw conflict('A completed inspection cannot request changes.');
    }
    const property = await getProperty(inspection.propertyId);
    const scheduleValues = await scheduleInspection(property);
    assertTransition(
      'inspection_scheduled',
      'changes_requested',
      'inspector',
      'Only an inspection in progress can request changes.',
    );

    return transaction(async (tx) => {
      await propertyRepository.update(property.id, { ...scheduleValues, status: 'changes_requested' }, tx);
      const updated = await inspectionRepository.update(
        id,
        { status: 'changes_requested', notes: reason },
        tx,
      );
      await writeAudit(actorId, 'INSPECTION_CHANGES_REQUESTED', 'Inspection', id, reason, tx);
      await notify(
        property.landlordId,
        'changes_requested',
        'Changes requested',
        `${property.title} needs changes before it can be verified: ${reason}`,
        tx,
      );
      await recordTrust(property.id, actorId, updated, tx);
      return toPublicInspection(updated);
    });
  }

  async function verifyProperty(adminId, id, reason) {
    const actorId = await loadActor(adminId, 'ADMIN');
    const property = await getProperty(id);
    const inspection = await inspectionRepository.latest(id);
    const inspectionRecord = plain(inspection);
    if (inspectionRecord?.status !== 'completed') {
      throw conflict('Verification requires a completed inspection.');
    }
    if (!allChecksPassed(inspectionRecord.items)) {
      throw conflict('Verification is blocked by an incomplete inspection checklist.');
    }
    assertTransition(
      property.status,
      'verified',
      'admin',
      'Only an inspection-complete listing can be verified.',
    );
    const [policyBlock] = policyBlocks(property);
    if (policyBlock) throw conflict(`Verification is blocked. ${policyBlock}`);
    const auditReason =
      typeof reason === 'string' && reason.trim()
        ? reason.trim()
        : 'Verification approved after completed inspection.';

    return transaction(async (tx) => {
      const updated = await propertyRepository.update(
        id,
        { status: 'verified', verifiedAt: now() },
        tx,
      );
      await writeAudit(actorId, 'PROPERTY_VERIFIED', 'Property', id, auditReason, tx);
      await recordTrust(id, actorId, inspectionRecord, tx);
      await notify(
        property.landlordId,
        'listing_verified',
        'Listing verified',
        `${property.title} is verified and publicly visible.`,
        tx,
      );
      return toPublicProperty(updated);
    });
  }

  async function takeDown(property, actorId, reason, tx, values = {}) {
    const updated = await propertyRepository.update(property.id, { ...values, status: 'rejected' }, tx);
    await writeAudit(actorId, 'PROPERTY_REJECTED', 'Property', property.id, reason, tx);
    await notify(
      property.landlordId,
      'listing_rejected',
      'Listing not approved',
      `${property.title} is not published. Reason: ${reason}`,
      tx,
    );
    return updated;
  }

  async function rejectProperty(adminId, id, reason) {
    const actorId = await loadActor(adminId, 'ADMIN');
    const auditReason = requiredReason(reason);
    const property = await getProperty(id);
    assertTransition(
      property.status,
      'rejected',
      'admin',
      'Only an inspection-complete listing can be rejected.',
    );

    return transaction(async (tx) => {
      const updated = await takeDown(property, actorId, auditReason, tx);
      const inspection = await inspectionRepository.latest(id, tx);
      await recordTrust(id, actorId, inspection, tx);
      return toPublicProperty(updated);
    });
  }

  async function resolveDuplicate(adminId, id, decisionInput, reason) {
    const actorId = await loadActor(adminId, 'ADMIN');
    const decision = String(decisionInput ?? '').toUpperCase();
    const details = [];
    if (!RESOLUTIONS.has(decision)) {
      details.push({ field: 'decision', message: 'decision must be KEEP_BOTH or REMOVE_ONE.' });
    }
    if (typeof reason !== 'string' || !reason.trim()) {
      details.push({ field: 'reason', message: 'reason is required.' });
    }
    if (details.length) throw validationError(details);

    const duplicate = await getDuplicate(id);
    if (String(duplicate.status).startsWith('resolved')) {
      throw conflict('This duplicate flag is already resolved.');
    }

    return transaction(async (tx) => {
      const status = decision === 'KEEP_BOTH' ? 'resolved_keep_both' : 'resolved_remove_one';
      const updated = await duplicateRepository.update(
        id,
        { status, resolverId: actorId, resolvedAt: now() },
        tx,
      );
      if (decision === 'REMOVE_ONE') {
        // The flagged listing is the one under review, so it is the one removed.
        await takeDown(
          await getProperty(duplicate.propertyId),
          actorId,
          reason.trim(),
          tx,
          { duplicateFlag: false },
        );
      } else {
        await propertyRepository.update(duplicate.propertyId, { duplicateFlag: false }, tx);
      }
      await writeAudit(actorId, 'DUPLICATE_RESOLVED', 'DuplicateFlag', id, reason.trim(), tx);
      const inspection = await inspectionRepository.latest(duplicate.propertyId, tx);
      await recordTrust(duplicate.propertyId, actorId, inspection, tx);
      return toPublicDuplicate(updated);
    });
  }

  async function listDuplicates(query = {}) {
    const rows = (await duplicateRepository.findAll()).map(plain);
    return paginate(
      rows
        .filter((row) => OPEN_DUPLICATE_STATUSES.has(row.status))
        .map(toPublicDuplicate),
      query,
    );
  }

  async function highRiskEntries() {
    const properties = (await propertyRepository.findAll()).map(plain);
    const entries = await Promise.all(
      properties.map(async (property) => ({
        property,
        assessment: plain(await trustService.latest(property.id)),
      })),
    );
    return entries.filter((entry) => ['Medium', 'High'].includes(entry.assessment?.band));
  }

  async function listHighRisk(query = {}) {
    return paginate(
      (await highRiskEntries()).map(({ property, assessment }) => ({
        property: toPublicProperty(property),
        trust: trustService.toPublicReport(assessment),
      })),
      query,
    );
  }

  async function resolveHighRisk(adminId, propertyId, reason) {
    const actorId = await loadActor(adminId, 'ADMIN');
    const auditReason = requiredReason(reason);
    await getProperty(propertyId);

    return transaction(async (tx) => {
      const property = await getPropertyForUpdate(propertyId, tx);
      const reports = (await reportRepository.listByProperty(propertyId, tx)).map(plain);
      for (const report of reports) {
        if (!RESOLVED_REPORT_STATUSES.has(report.status)) {
          await reportRepository.update(report.id, { status: 'resolved' }, tx);
        }
      }
      // Every report in the transaction-scoped list is resolved now, so zero
      // is authoritative even when the stored count was already stale.
      const updatedProperty = await propertyRepository.update(
        propertyId,
        { reportCount: 0 },
        tx,
      );
      const currentProperty = updatedProperty ? plain(updatedProperty) : property;
      await writeAudit(actorId, 'HIGH_RISK_RESOLVED', 'Property', propertyId, auditReason, tx);
      const inspection = await inspectionRepository.latest(propertyId, tx);
      await recordTrust(propertyId, actorId, inspection, tx);
      return toPublicProperty(currentProperty);
    });
  }

  async function getOverview(actor) {
    requireActor(actor?.id);
    requireAdmin(actor);
    const [properties, duplicates, reports, viewings] = await Promise.all([
      propertyRepository.findAll(),
      duplicateRepository.findAll(),
      reportRepository.findAll(),
      viewingRepository.findAll(),
    ]);
    const riskEntries = await highRiskEntries();
    const propertyRows = properties.map(plain);
    const openCases = { listing: 0, dispute: 0, support: 0 };
    for (const row of reports.map(plain)) {
      if (!RESOLVED_REPORT_STATUSES.has(row.status)) openCases[caseCategory(row.issueType)] += 1;
    }
    const propertyMap = new Map(propertyRows.map((row) => [String(row.id), row]));
    const byStatus = {};
    for (const row of propertyRows) byStatus[row.status] = (byStatus[row.status] ?? 0) + 1;
    const byRisk = { Low: 0, Medium: 0, High: 0, 'Not assessed': 0 };
    for (const row of propertyRows) {
      const band = plain(await trustService.latest(row.id))?.band;
      byRisk[band in byRisk ? band : 'Not assessed'] += 1;
    }

    return {
      counts: {
        properties: propertyRows.length,
        pendingVerification: propertyRows.filter((row) => row.status === 'inspection_complete').length,
        openDuplicates: duplicates
          .map(plain)
          .filter((row) => OPEN_DUPLICATE_STATUSES.has(row.status)).length,
        highRisk: riskEntries.length,
        openReports: reports
          .map(plain)
          .filter((row) => !RESOLVED_REPORT_STATUSES.has(row.status)).length,
        viewingRequests: viewings.length,
        openCases,
      },
      policyAlerts: policyAlertsFor(propertyRows, now()),
      byStatus,
      byRisk,
      pendingVerification: propertyRows
        .filter((row) => row.status === 'inspection_complete')
        .map(toPublicProperty),
      openDuplicates: duplicates
        .map(plain)
        .filter((row) => OPEN_DUPLICATE_STATUSES.has(row.status))
        .map((row) => ({
          ...toPublicDuplicate(row),
          property: toPropertyLabel(propertyMap.get(String(row.propertyId))),
          matchedProperty: toPropertyLabel(propertyMap.get(String(row.matchedPropertyId))),
        })),
      highRisk: riskEntries.map(({ property, assessment }) => ({
        property: toPublicProperty(property),
        trust: trustService.toPublicReport(assessment),
      })),
    };
  }

  async function submitReport(reporterId, input = {}) {
    const actorId = requireActor(reporterId);
    const details = [];
    const issueType = requireText(input.issueType, 'issueType', details, { min: 2, max: 120 });
    const description = requireText(input.description, 'description', details, { min: 2, max: 2000 });
    const contactEmail = requireText(input.contactEmail, 'contactEmail', details, {
      min: 3,
      max: 160,
      optional: true,
    });
    if (contactEmail && !EMAIL_PATTERN.test(contactEmail)) {
      details.push({ field: 'contactEmail', message: 'contactEmail must be a valid address.' });
    }
    if (
      input.propertyId !== undefined &&
      input.propertyId !== null &&
      input.propertyId !== '' &&
      (typeof input.propertyId !== 'string' || !input.propertyId.trim())
    ) {
      details.push({ field: 'propertyId', message: 'propertyId must be a non-empty string.' });
    }
    if (details.length) throw validationError(details);
    if (input.propertyId) await getProperty(input.propertyId);

    const caseRef = `RS-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 8).toUpperCase()}`;
    return transaction(async (tx) => {
      const created = await reportRepository.create(
        {
          reporterId: actorId,
          propertyId: input.propertyId ?? null,
          caseRef,
          issueType,
          description,
          contactEmail: contactEmail || null,
          evidence: Array.isArray(input.evidence) ? input.evidence : [],
          status: 'awaiting_review',
        },
        tx,
      );
      // Only a problem with the listing itself counts against its trust score;
      // disputes and support requests are reviewed by an administrator first.
      if (input.propertyId && caseCategory(issueType) === 'listing') {
        const property = await getPropertyForUpdate(input.propertyId, tx);
        await propertyRepository.update(
          input.propertyId,
          { reportCount: Number(property.reportCount ?? 0) + 1 },
          tx,
        );
        const inspection = await inspectionRepository.latest(input.propertyId, tx);
        await recordTrust(input.propertyId, actorId, inspection, tx);
      }
      return toPublicReport(created);
    });
  }

  async function updateReportStatus(adminId, id, statusInput, noteInput) {
    const actorId = await loadActor(adminId, 'ADMIN');
    const status = String(statusInput ?? '').toLowerCase();
    if (!REPORT_STATUSES.has(status)) {
      throw validationError([
        { field: 'status', message: 'status is not a supported report status.' },
      ]);
    }
    const note = typeof noteInput === 'string' ? noteInput.trim() : '';
    if (note.length > 1000) {
      throw validationError([{ field: 'note', message: 'note must be at most 1000 characters.' }]);
    }
    // Closing a case tells the reporter why.
    if (RESOLVED_REPORT_STATUSES.has(status) && !note) {
      throw validationError([{ field: 'note', message: 'Explain the outcome when you resolve or dismiss a case.' }]);
    }
    const report = await getReport(id);
    if (report.status === status && (!note || note === report.adminNote)) return toPublicReport(report);

    return transaction(async (tx) => {
      const updated = await reportRepository.update(id, { status, ...(note ? { adminNote: note } : {}) }, tx);
      if (report.propertyId) {
        const property = await getPropertyForUpdate(report.propertyId, tx);
        const wasResolved = RESOLVED_REPORT_STATUSES.has(report.status);
        const isResolved = RESOLVED_REPORT_STATUSES.has(status);
        const delta = wasResolved === isResolved ? 0 : isResolved ? -1 : 1;
        if (delta !== 0) {
          await propertyRepository.update(
            report.propertyId,
            { reportCount: Math.max(0, Number(property.reportCount ?? 0) + delta) },
            tx,
          );
        }
        const inspection = await inspectionRepository.latest(report.propertyId, tx);
        await recordTrust(report.propertyId, actorId, inspection, tx);
      }
      await writeAudit(
        actorId,
        'REPORT_STATUS_UPDATED',
        'Report',
        id,
        `Report status changed from ${report.status} to ${status}.${note ? ` Note: ${note}` : ''}`,
        tx,
      );
      await notify(
        report.reporterId,
        'report_updated',
        'Report updated',
        `Case ${report.caseRef} is now ${status.replaceAll('_', ' ')}.${note ? ` ${note}` : ''}`,
        tx,
      );
      return toPublicReport(updated);
    });
  }

  async function listReports(actor, query = {}) {
    requireActor(actor?.id);
    const role = String(actor.role ?? '').toUpperCase();
    const rows = (await reportRepository.findAll()).map(plain);
    const visible = role === 'ADMIN' ? rows : rows.filter((row) => String(row.reporterId) === String(actor.id));
    return paginate(visible.map(toPublicReport), query);
  }

  async function getReportDetail(actor, id) {
    requireActor(actor?.id);
    const report = await getReport(id);
    const role = String(actor.role ?? '').toUpperCase();
    if (role !== 'ADMIN' && String(report.reporterId) !== String(actor.id)) {
      throw forbidden('You do not own this report.');
    }
    return toPublicReport(report);
  }

  return {
    listViewingRequests,
    createViewingRequest,
    askLandlord,
    respondToRequest,
    rescheduleRequest,
    cancelRequest,
    listInspections,
    listInspectionQueue,
    claimInspection,
    getInspection: getInspectionDetail,
    completeInspection,
    requestInspectionChanges,
    getOverview,
    listDuplicates,
    resolveDuplicate,
    listHighRisk,
    resolveHighRisk,
    verifyProperty,
    rejectProperty,
    submitReport,
    listReports,
    getReport: getReportDetail,
    updateReportStatus,
  };
}

/** Builds the service from a set of models (Sequelize, or the browser store). */
export function createWorkflowServiceFromModels(models, { sequelize = null } = {}) {
  const transactionScope = new AsyncLocalStorage();

  const transaction = (work) =>
    sequelize
      ? sequelize.transaction((tx) => transactionScope.run(tx, () => work(tx)))
      : work();

  const trustRepository = {
    async latest(propertyId, tx, options) {
      return models.TrustAssessment.findOne({
        where: { propertyId },
        order: [['assessedAt', 'DESC']],
        ...optionsForTransaction(tx, options),
      });
    },
    async record(values) {
      return models.TrustAssessment.create(values, {
        transaction: transactionScope.getStore(),
      });
    },
  };

  return createWorkflowService({
    propertyRepository: modelRepository(models.Property),
    viewingRepository: modelRepository(models.ViewingRequest),
    inspectionRepository: modelRepository(models.Inspection, {
      async latest(propertyId, tx, options) {
        return models.Inspection.findOne({
          where: { propertyId },
          order: [['completedAt', 'DESC']],
          ...optionsForTransaction(tx, options),
        });
      },
    }),
    duplicateRepository: modelRepository(models.DuplicateFlag),
    reportRepository: modelRepository(models.Report, {
      async listByProperty(propertyId, tx, options) {
        return models.Report.findAll({
          where: { propertyId },
          ...optionsForTransaction(tx, options),
        });
      },
    }),
    auditRepository: modelRepository(models.AuditLog, {
      async record(values, tx, options) {
        return models.AuditLog.create(values, optionsForTransaction(tx, options));
      },
    }),
    notificationRepository: modelRepository(models.Notification),
    userRepository: modelRepository(models.User),
    mediaRepository: modelRepository(models.MediaAsset),
    trustService: createTrustService({ trustRepository }),
    transaction,
  });
}

/** Default Sequelize-backed adapters. No connection is opened during creation. */
export function createDefaultWorkflowService() {
  let cached;

  async function resolve() {
    if (!cached) {
      const { default: models } = await import('../models/index.js');
      const { getSequelize } = await import('../config/database.js');
      cached = createWorkflowServiceFromModels(models, { sequelize: getSequelize() });
    }
    return cached;
  }

  return {
    listViewingRequests: (...args) => resolve().then((service) => service.listViewingRequests(...args)),
    createViewingRequest: (...args) => resolve().then((service) => service.createViewingRequest(...args)),
    askLandlord: (...args) => resolve().then((service) => service.askLandlord(...args)),
    respondToRequest: (...args) => resolve().then((service) => service.respondToRequest(...args)),
    rescheduleRequest: (...args) => resolve().then((service) => service.rescheduleRequest(...args)),
    cancelRequest: (...args) => resolve().then((service) => service.cancelRequest(...args)),
    listInspections: (...args) => resolve().then((service) => service.listInspections(...args)),
    listInspectionQueue: (...args) => resolve().then((service) => service.listInspectionQueue(...args)),
    claimInspection: (...args) => resolve().then((service) => service.claimInspection(...args)),
    getInspection: (...args) => resolve().then((service) => service.getInspection(...args)),
    completeInspection: (...args) => resolve().then((service) => service.completeInspection(...args)),
    requestInspectionChanges: (...args) =>
      resolve().then((service) => service.requestInspectionChanges(...args)),
    getOverview: (...args) => resolve().then((service) => service.getOverview(...args)),
    listDuplicates: (...args) => resolve().then((service) => service.listDuplicates(...args)),
    resolveDuplicate: (...args) => resolve().then((service) => service.resolveDuplicate(...args)),
    listHighRisk: (...args) => resolve().then((service) => service.listHighRisk(...args)),
    resolveHighRisk: (...args) => resolve().then((service) => service.resolveHighRisk(...args)),
    verifyProperty: (...args) => resolve().then((service) => service.verifyProperty(...args)),
    rejectProperty: (...args) => resolve().then((service) => service.rejectProperty(...args)),
    submitReport: (...args) => resolve().then((service) => service.submitReport(...args)),
    listReports: (...args) => resolve().then((service) => service.listReports(...args)),
    getReport: (...args) => resolve().then((service) => service.getReport(...args)),
    updateReportStatus: (...args) => resolve().then((service) => service.updateReportStatus(...args)),
  };
}
