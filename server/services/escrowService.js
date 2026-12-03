import { createHash, randomUUID } from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';
import { ADVANCE_LIMIT_MONTHS } from '../../shared/policy.js';
import { ApiError } from '../middleware/errors.js';

export const WALKTHROUGH_CHECKS = Object.freeze([
  { key: 'premisesMatchListing', label: 'Premises match the listing' },
  { key: 'keysCollected', label: 'Keys collected' },
  { key: 'utilitiesWorking', label: 'Utilities working' },
  { key: 'inventoryComplete', label: 'Inventory complete' },
  { key: 'noDamageObserved', label: 'No damage observed' },
]);

const SIMULATION_LABEL = 'SIMULATION ONLY — no money is collected or transferred.';
const OPEN_STATUSES = new Set(['deposit_held', 'walkthrough_in_progress']);

function plain(value) {
  if (!value) return null;
  return typeof value.get === 'function' ? value.get({ plain: true }) : { ...value };
}

function requireActor(id) {
  if (!id) throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication required.');
  return String(id);
}

function requireId(value, field) {
  const id = typeof value === 'string' ? value.trim() : '';
  if (!id) {
    throw new ApiError(422, 'VALIDATION_FAILED', 'Request validation failed.', [
      { field, message: `${field} is required.` },
    ]);
  }
  return id;
}

function isUniqueViolation(error) {
  return (
    error?.name === 'SequelizeUniqueConstraintError' ||
    error?.code === '23505' ||
    error?.original?.code === '23505'
  );
}

function duplicateClaimError() {
  // Compatible with the error Sequelize raises when a savepoint catches a
  // unique violation, so the replay path below handles both forms.
  const error = new Error('duplicate key value violates unique constraint');
  error.name = 'SequelizeUniqueConstraintError';
  error.code = '23505';
  return error;
}

function hasNullPrimaryKey(row) {
  if (!row || typeof row !== 'object') return false;
  const id = typeof row.get === 'function' ? row.get('id', { raw: true }) : row.id;
  return id === null || id === undefined;
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * The request is the renter/property pair. Both values are already stored on
 * the claimed row, so the hash can be recomputed from persisted state without
 * adding a migration or a second idempotency table.
 */
function requestHash({ renterId, propertyId }) {
  return createHash('sha256')
    .update(JSON.stringify({ renterId: String(renterId), propertyId: String(propertyId) }))
    .digest('hex');
}

function storedRequestHash(row) {
  return requestHash({ renterId: row.renterId, propertyId: row.propertyId });
}

function optionsForTransaction(tx, options) {
  if (isObject(options)) return options;
  return tx ? { transaction: tx } : {};
}

function toPublicSimulation(value) {
  const row = plain(value);
  if (!row) return null;
  const source = isObject(row.checks) ? row.checks : {};
  const checks = {};
  for (const { key, label } of WALKTHROUGH_CHECKS) {
    checks[label] = source[label] === true || source[key] === true;
  }
  const held = ['deposit_held', 'walkthrough_in_progress', 'move_in_confirmed', 'funds_released'].includes(
    row.status,
  );
  const projected = {};
  for (const field of [
    'id',
    'reference',
    'propertyId',
    'renterId',
    'amount',
    'status',
    'attempts',
    'createdAt',
    'updatedAt',
  ]) {
    if (row[field] !== undefined) projected[field] = row[field];
  }
  projected.checks = checks;
  projected.simulation = true;
  projected.moneyCollected = false;
  projected.hold = held
    ? { kind: 'simulated_hold', amount: row.amount ?? null, status: 'HELD_SIMULATED' }
    : null;
  projected.label = SIMULATION_LABEL;
  return projected;
}

function simulatedAmount(property) {
  const rent = Number(property.monthlyRent ?? 0);
  const months = Math.min(
    Math.max(Number(property.advanceMonths ?? 1) || 1, 1),
    ADVANCE_LIMIT_MONTHS,
  );
  if (!Number.isFinite(rent) || rent <= 0) return 0;
  return rent * months;
}

function simulateHold(property) {
  // No payment provider, bank call or money movement exists in this phase.
  if (String(property.status ?? '').toLowerCase() !== 'verified') {
    return { ok: false, reason: 'The property is not verified; no simulated hold was placed.' };
  }
  return { ok: true, reason: null };
}

export function createEscrowService({
  escrowRepository,
  propertyRepository,
  transaction = async (work) => work(),
  now = () => new Date(),
} = {}) {
  if (!escrowRepository || !propertyRepository) {
    throw new ApiError(503, 'ESCROW_UNAVAILABLE', 'Escrow simulation storage is not configured.');
  }

  async function getProperty(propertyId) {
    const property = plain(await propertyRepository.findById(propertyId));
    if (!property) throw new ApiError(404, 'NOT_FOUND', 'Property not found.');
    return property;
  }

  async function getRow(id) {
    const row = plain(await escrowRepository.findById(id));
    if (!row) throw new ApiError(404, 'NOT_FOUND', 'Escrow simulation not found.');
    return row;
  }

  function assertOwner(actor, row) {
    const role = String(actor?.role ?? '').toUpperCase();
    if (role === 'ADMIN') return;
    if (String(row.renterId) !== String(actor?.id)) {
      // 404 without revealing that another renter's simulation exists.
      throw new ApiError(404, 'NOT_FOUND', 'Escrow simulation not found.');
    }
  }

  async function createEscrowSimulation(renterId, propertyId, idempotencyKey) {
    const actorId = requireActor(renterId);
    const propertyRef = requireId(propertyId, 'propertyId');
    const key = requireId(idempotencyKey, 'Idempotency-Key');
    const property = await getProperty(propertyRef);
    const hash = requestHash({ renterId: actorId, propertyId: propertyRef });
    const outcome = simulateHold(property);
    const amount = simulatedAmount(property);
    const timestamp = now();

    return transaction(async (tx) => {
      try {
        // The unique idempotencyKey index is the claim. There is deliberately
        // no pre-read: concurrent callers are resolved by the database.
        const created = await escrowRepository.claim(
          {
            reference: `SIM-${Date.now().toString(36).toUpperCase()}-${randomUUID().slice(0, 8).toUpperCase()}`,
            propertyId: propertyRef,
            renterId: actorId,
            amount,
            status: outcome.ok ? 'deposit_held' : 'failed',
            attempts: 1,
            checks: {},
            idempotencyKey: key,
            requestHash: hash,
            failureReason: outcome.reason,
            createdAt: timestamp,
            updatedAt: timestamp,
          },
          tx,
        );
        // findOrCreate-style calls with exception/returning can report a
        // swallowed unique violation as an instance with no primary key.
        if (hasNullPrimaryKey(created)) throw duplicateClaimError();
        return toPublicSimulation(created);
      } catch (error) {
        if (!isUniqueViolation(error)) throw error;
        const existing = plain(await escrowRepository.findByIdempotencyKey(key, tx));
        if (!existing) {
          throw new ApiError(409, 'IDEMPOTENCY_IN_PROGRESS', 'This idempotency key is still being processed.');
        }
        if (storedRequestHash(existing) !== hash) {
          throw new ApiError(422, 'IDEMPOTENCY_KEY_REUSED', 'This idempotency key was used with a different payload.');
        }
        return toPublicSimulation(existing);
      }
    });
  }

  async function listSimulations(renterId) {
    const actorId = requireActor(renterId);
    const data = ((await escrowRepository.listByRenter(actorId)) ?? []).map(toPublicSimulation);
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

  async function getSimulation(actor, id) {
    requireActor(actor?.id);
    const row = await getRow(id);
    assertOwner(actor, row);
    return toPublicSimulation(row);
  }

  function checkedValues(input) {
    const source = isObject(input?.checks)
      ? input.checks
      : isObject(input)
        ? input
        : {};
    const values = {};
    const details = [];
    for (const { key, label } of WALKTHROUGH_CHECKS) {
      const checked = source[label] === true || source[key] === true;
      values[key] = checked;
      if (!checked) {
        details.push({ field: label, message: `${label} must be checked.` });
      }
    }
    return { values, details };
  }

  async function updateWalkthrough(renterId, id, input) {
    const actorId = requireActor(renterId);
    const row = await getRow(id);
    assertOwner({ id: actorId, role: 'RENTER' }, row);
    if (!OPEN_STATUSES.has(row.status)) {
      throw new ApiError(409, 'INVALID_STATE', 'This simulation can no longer be walked through.');
    }
    const { values, details } = checkedValues(input);
    if (details.length) {
      throw new ApiError(422, 'VALIDATION_FAILED', 'Request validation failed.', details);
    }

    const updated = await escrowRepository.update(
      id,
      { checks: { ...(isObject(row.checks) ? row.checks : {}), ...values }, status: 'walkthrough_in_progress', updatedAt: now() },
    );
    return toPublicSimulation(updated);
  }

  async function confirmHandover(renterId, id) {
    const actorId = requireActor(renterId);
    const row = await getRow(id);
    assertOwner({ id: actorId, role: 'RENTER' }, row);
    if (row.status !== 'walkthrough_in_progress') {
      throw new ApiError(409, 'INVALID_STATE', 'Complete the walkthrough before confirming handover.');
    }
    const { details } = checkedValues({ checks: row.checks });
    if (details.length) {
      throw new ApiError(409, 'INVALID_STATE', 'All five walkthrough checks are required.');
    }

    const updated = await escrowRepository.update(
      id,
      { status: 'funds_released', updatedAt: now() },
    );
    return toPublicSimulation(updated);
  }

  return { createEscrowSimulation, listSimulations, getSimulation, updateWalkthrough, confirmHandover };
}

/** Builds the service from a set of models (Sequelize, or the browser store). */
export function createEscrowServiceFromModels(models, { sequelize = null } = {}) {
  const transactionScope = new AsyncLocalStorage();
  const transaction = (work) =>
    sequelize
      ? sequelize.transaction((tx) => transactionScope.run(tx, () => work(tx)))
      : work();

  return createEscrowService({
    propertyRepository: {
      async findById(id) {
        return models?.Property.findByPk(id) ?? null;
      },
    },
    escrowRepository: {
      async claim(values, tx) {
        if (!models) throw new ApiError(503, 'ESCROW_UNAVAILABLE', 'Escrow storage is not configured.');
        // Mirror Sequelize v6 findOrCreate: exception/returning wrap the
        // INSERT in a savepoint so a unique-key conflict does not abort
        // the outer transaction before the replay lookup runs.
        return models.EscrowSimulation.create(values, {
          ...optionsForTransaction(tx),
          exception: true,
          returning: true,
        });
      },
      async findByIdempotencyKey(key, tx) {
        return (
          models?.EscrowSimulation.findOne({
            where: { idempotencyKey: key },
            ...optionsForTransaction(tx),
          }) ?? null
        );
      },
      async findById(id) {
        return models?.EscrowSimulation.findByPk(id) ?? null;
      },
      async listByRenter(renterId) {
        return (
          models?.EscrowSimulation.findAll({
            where: { renterId },
            order: [['createdAt', 'DESC']],
          }) ?? []
        );
      },
      async update(id, values, tx) {
        if (!models) return null;
        const row = await models.EscrowSimulation.findByPk(id, optionsForTransaction(tx));
        if (!row) return null;
        await row.update(values, optionsForTransaction(tx));
        return row;
      },
    },
    transaction,
  });
}

/** Default Sequelize-backed adapters. No connection is opened at construction. */
export function createDefaultEscrowService() {
  let cached;

  async function resolve() {
    if (!cached) {
      const { default: models } = await import('../models/index.js');
      const sequelizeModule = await import('../config/database.js');
      cached = createEscrowServiceFromModels(models, { sequelize: sequelizeModule.getSequelize() });
    }
    return cached;
  }

  return {
    createEscrowSimulation: (...args) =>
      resolve().then((service) => service.createEscrowSimulation(...args)),
    listSimulations: (...args) => resolve().then((service) => service.listSimulations(...args)),
    getSimulation: (...args) => resolve().then((service) => service.getSimulation(...args)),
    updateWalkthrough: (...args) => resolve().then((service) => service.updateWalkthrough(...args)),
    confirmHandover: (...args) => resolve().then((service) => service.confirmHandover(...args)),
  };
}
