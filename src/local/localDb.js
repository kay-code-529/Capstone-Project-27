// A small stand-in for Sequelize that keeps every table in the browser's
// localStorage. It reads the server's own model definitions, so field defaults,
// unique keys and hidden fields (such as password hashes) match the database.
import { randomUUID } from './shims/crypto.js';
import { ApiError } from '../../server/middleware/errors.js';
import defineAuditLog from '../../server/models/auditLog.js';
import defineDuplicateFlag from '../../server/models/duplicateFlag.js';
import defineEscrowSimulation from '../../server/models/escrowSimulation.js';
import defineInspection from '../../server/models/inspection.js';
import defineMediaAsset from '../../server/models/mediaAsset.js';
import defineNotification from '../../server/models/notification.js';
import definePasswordResetToken from '../../server/models/passwordResetToken.js';
import definePolicySetting from '../../server/models/policySetting.js';
import defineProperty from '../../server/models/property.js';
import defineReport from '../../server/models/report.js';
import defineReview from '../../server/models/review.js';
import defineSavedProperty from '../../server/models/savedProperty.js';
import defineTrustAssessment from '../../server/models/trustAssessment.js';
import defineUser from '../../server/models/user.js';
import defineViewingRequest from '../../server/models/viewingRequest.js';

// v4: photo tours for sample listings. v3: real photos, the five-item checklist, evidence and case notes.
// A new key starts browsers on fresh sample data instead of mixing old and new records.
export const STORAGE_KEY = 'rentsafe.data.v4';

const DEFINITIONS = {
  User: defineUser,
  PasswordResetToken: definePasswordResetToken,
  Property: defineProperty,
  MediaAsset: defineMediaAsset,
  Inspection: defineInspection,
  TrustAssessment: defineTrustAssessment,
  DuplicateFlag: defineDuplicateFlag,
  Review: defineReview,
  ViewingRequest: defineViewingRequest,
  SavedProperty: defineSavedProperty,
  Report: defineReport,
  Notification: defineNotification,
  EscrowSimulation: defineEscrowSimulation,
  PolicySetting: definePolicySetting,
  AuditLog: defineAuditLog,
};

// DataTypes.X is a type; DataTypes.X(...) is the same type with arguments.
function makeType(key) {
  const type = (...args) => ({ key, values: key === 'ENUM' ? args : undefined });
  type.key = key;
  return type;
}
const DataTypes = new Proxy({}, { get: (_, key) => makeType(String(key)) });

function typeKey(attribute) {
  return attribute?.type?.key;
}

function storageError(error) {
  if (error?.name === 'QuotaExceededError') {
    return new ApiError(507, 'STORAGE_FULL', "This browser's storage is full. Remove some photos and try again.");
  }
  return error;
}

function uniqueError(table, fields) {
  const error = new Error(`duplicate key value violates unique constraint on ${table} (${fields.join(', ')})`);
  error.name = 'SequelizeUniqueConstraintError';
  return error;
}

function validationError(message) {
  const error = new Error(message);
  error.name = 'SequelizeValidationError';
  return error;
}

function compare(a, b) {
  const left = a instanceof Date ? a.getTime() : a;
  const right = b instanceof Date ? b.getTime() : b;
  if (left === right) return 0;
  if (left === null || left === undefined) return 1;
  if (right === null || right === undefined) return -1;
  return left < right ? -1 : 1;
}

function matches(row, where = {}) {
  return Object.entries(where).every(([field, expected]) => {
    const actual = row[field];
    if (Array.isArray(expected)) return expected.some((value) => String(value) === String(actual));
    if (expected === null || expected === undefined) return actual === null || actual === undefined;
    if (expected instanceof Date || actual instanceof Date) return compare(actual, expected) === 0;
    return String(actual) === String(expected);
  });
}

export function createLocalDb({ storage = globalThis.localStorage, key = STORAGE_KEY, now = () => new Date() } = {}) {
  let tables = {};
  let transactionDepth = 0;
  const models = {};

  function load() {
    try {
      const saved = storage?.getItem(key);
      tables = saved ? JSON.parse(saved).tables ?? {} : {};
      return Boolean(saved);
    } catch {
      tables = {};
      return false;
    }
  }

  function persist() {
    if (transactionDepth > 0 || !storage) return;
    try {
      storage.setItem(key, JSON.stringify({ version: 1, tables }));
    } catch (error) {
      throw storageError(error);
    }
  }

  function define(name, attributes, options = {}) {
    const tableName = options.tableName ?? name;
    const timestamps = options.timestamps !== false;
    const primaryKeys = Object.keys(attributes).filter((field) => attributes[field].primaryKey);
    const uniqueSets = [
      ...(primaryKeys.length ? [primaryKeys] : []),
      ...Object.keys(attributes)
        .filter((field) => attributes[field].unique)
        .map((field) => [field]),
      ...(options.indexes ?? []).filter((index) => index.unique).map((index) => index.fields),
    ];
    const fields = [...Object.keys(attributes), ...(timestamps ? ['createdAt', 'updatedAt'] : [])];

    const rows = () => {
      tables[tableName] ??= [];
      return tables[tableName];
    };

    // Stored rows are JSON; instances see the same types Sequelize returns.
    function hydrate(stored) {
      const values = {};
      for (const field of fields) {
        if (!(field in stored)) continue;
        const value = stored[field];
        const kind = field === 'createdAt' || field === 'updatedAt' ? 'DATE' : typeKey(attributes[field]);
        values[field] = kind === 'DATE' && value !== null && value !== undefined ? new Date(value) : value;
      }
      return values;
    }

    function serialise(values) {
      const stored = {};
      for (const field of fields) {
        if (values[field] === undefined) continue;
        let value = values[field];
        const kind = typeKey(attributes[field]);
        if (value instanceof Date) value = value.toISOString();
        else if (kind === 'JSON' && typeof value === 'string') {
          try {
            value = JSON.parse(value);
          } catch {
            // keep the text as it was given
          }
        } else if (value !== null && typeof value === 'object') value = JSON.parse(JSON.stringify(value));
        stored[field] = value;
      }
      return stored;
    }

    function validate(values) {
      for (const [field, attribute] of Object.entries(attributes)) {
        const value = values[field];
        if (attribute.allowNull === false && (value === null || value === undefined)) {
          throw validationError(`${name}.${field} cannot be null`);
        }
        const allowed = attribute.type?.values;
        if (typeKey(attribute) === 'ENUM' && allowed?.length && value !== null && value !== undefined && !allowed.includes(value)) {
          throw validationError(`${name}.${field} must be one of ${allowed.join(', ')}`);
        }
      }
    }

    function assertUnique(stored, ignore = null) {
      for (const set of uniqueSets) {
        if (set.some((field) => stored[field] === null || stored[field] === undefined)) continue;
        const clash = rows().find(
          (row) => row !== ignore && set.every((field) => String(row[field]) === String(stored[field])),
        );
        if (clash) throw uniqueError(tableName, set);
      }
    }

    function sameRow(stored) {
      return (row) => primaryKeys.every((field) => String(row[field]) === String(stored[field]));
    }

    class Model {
      constructor(stored) {
        Object.defineProperty(this, 'dataValues', { value: hydrate(stored), writable: true });
        const exclude = this.constructor._scope?.attributes?.exclude ?? [];
        for (const field of exclude) delete this.dataValues[field];
      }

      get(option) {
        if (typeof option === 'string') return this.dataValues[option];
        return { ...this.dataValues };
      }

      set(field, value) {
        if (typeof field === 'object') Object.assign(this.dataValues, field);
        else this.dataValues[field] = value;
        return this;
      }

      toJSON() {
        return this.get({ plain: true });
      }

      async save() {
        const list = rows();
        const index = list.findIndex(sameRow(serialise(this.dataValues)));
        const merged = { ...(index >= 0 ? list[index] : {}), ...serialise(this.dataValues) };
        if (timestamps) merged.updatedAt = now().toISOString();
        validate(hydrate(merged));
        assertUnique(merged, index >= 0 ? list[index] : null);
        if (index >= 0) list[index] = merged;
        else list.push(merged);
        this.dataValues = { ...this.dataValues, ...hydrate(merged) };
        persist();
        return this;
      }

      async update(values = {}) {
        this.set(values);
        return this.save();
      }

      async reload() {
        const stored = rows().find(sameRow(serialise(this.dataValues)));
        if (stored) this.dataValues = hydrate(stored);
        return this;
      }

      async destroy() {
        const list = rows();
        const index = list.findIndex(sameRow(serialise(this.dataValues)));
        if (index >= 0) list.splice(index, 1);
        persist();
      }

      static _scope = options.defaultScope ?? {};

      static scope(scopeName) {
        const scope = scopeName === 'defaultScope' ? options.defaultScope ?? {} : options.scopes?.[scopeName];
        if (!scope) throw new Error(`Unknown scope ${scopeName} on ${name}`);
        return class extends this {
          static _scope = scope;
        };
      }

      static unscoped() {
        return class extends this {
          static _scope = {};
        };
      }

      static select({ where, order, limit, offset } = {}) {
        let found = rows().filter((row) => matches(hydrate(row), where));
        for (const [field, direction = 'ASC'] of [...(order ?? [])].reverse()) {
          const sign = String(direction).toUpperCase() === 'DESC' ? -1 : 1;
          found = [...found].sort((a, b) => sign * compare(hydrate(a)[field], hydrate(b)[field]));
        }
        const start = Number(offset) || 0;
        return found.slice(start, limit ? start + Number(limit) : undefined);
      }

      static async findAll(query = {}) {
        return this.select(query).map((row) => new this(row));
      }

      static async findOne(query = {}) {
        const [row] = this.select({ ...query, limit: 1 });
        return row ? new this(row) : null;
      }

      static async findByPk(id) {
        if (id === null || id === undefined) return null;
        return this.findOne({ where: { [primaryKeys[0] ?? 'id']: id } });
      }

      static async count({ where } = {}) {
        return this.select({ where }).length;
      }

      static async findAndCountAll(query = {}) {
        return { count: await this.count(query), rows: await this.findAll(query) };
      }

      static build(values = {}) {
        const stamp = now();
        const complete = { ...values };
        for (const [field, attribute] of Object.entries(attributes)) {
          if (complete[field] !== undefined || attribute.defaultValue === undefined) continue;
          const fallback = attribute.defaultValue;
          if (fallback?.key === 'UUIDV4') complete[field] = randomUUID();
          else if (fallback?.key === 'NOW') complete[field] = stamp;
          else complete[field] = typeof fallback === 'object' && fallback !== null ? JSON.parse(JSON.stringify(fallback)) : fallback;
        }
        if (timestamps) {
          complete.createdAt ??= stamp;
          complete.updatedAt ??= stamp;
        }
        return complete;
      }

      static async create(values = {}) {
        const complete = this.build(values);
        const stored = serialise(complete);
        validate(hydrate(stored));
        assertUnique(stored);
        rows().push(stored);
        persist();
        return new this(stored);
      }

      static async bulkCreate(list = []) {
        const created = [];
        for (const values of list) created.push(await this.create(values));
        return created;
      }

      static async findOrCreate({ where, defaults = {} }) {
        const existing = await this.findOne({ where });
        if (existing) return [existing, false];
        return [await this.create({ ...where, ...defaults }), true];
      }

      static async update(values, { where } = {}) {
        const list = rows();
        let count = 0;
        for (let i = 0; i < list.length; i += 1) {
          if (!matches(hydrate(list[i]), where)) continue;
          const merged = { ...list[i], ...serialise(values) };
          if (timestamps) merged.updatedAt = now().toISOString();
          validate(hydrate(merged));
          assertUnique(merged, list[i]);
          list[i] = merged;
          count += 1;
        }
        if (count) persist();
        return [count];
      }

      static async destroy({ where } = {}) {
        const list = rows();
        const kept = list.filter((row) => !matches(hydrate(row), where));
        const removed = list.length - kept.length;
        tables[tableName] = kept;
        if (removed) persist();
        return removed;
      }

      // Seed rows go in as given, like queryInterface.bulkInsert.
      static insertRaw(list) {
        for (const row of list) rows().push(serialise(row));
      }
    }

    Object.defineProperty(Model, 'name', { value: name });
    Model.tableName = tableName;
    for (const field of fields) {
      Object.defineProperty(Model.prototype, field, {
        get() {
          return this.dataValues[field];
        },
        set(value) {
          this.dataValues[field] = value;
        },
      });
    }
    return Model;
  }

  const sequelize = {
    define,
    // Runs the work as one unit: if it throws, every table goes back to how it was.
    async transaction(work) {
      const before = JSON.stringify(tables);
      transactionDepth += 1;
      try {
        const result = await work({ LOCK: { UPDATE: 'UPDATE' } });
        transactionDepth -= 1;
        persist();
        return result;
      } catch (error) {
        transactionDepth -= 1;
        if (transactionDepth === 0) tables = JSON.parse(before);
        throw error;
      }
    },
  };

  for (const [name, defineModel] of Object.entries(DEFINITIONS)) {
    models[name] = defineModel(sequelize, DataTypes);
  }

  const hadData = load();

  return {
    models,
    sequelize,
    hadData,
    /** Fills empty storage with rows keyed by table name. */
    seed(rowsByTable, order) {
      const byTable = Object.fromEntries(Object.values(models).map((model) => [model.tableName, model]));
      for (const table of order) byTable[table]?.insertRaw(rowsByTable[table] ?? []);
      persist();
    },
    reset() {
      tables = {};
      storage?.removeItem(key);
    },
  };
}
