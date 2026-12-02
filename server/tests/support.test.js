import session from 'express-session';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { createAuthService } from '../services/authService.js';
import { createMediaService } from '../services/mediaService.js';
import {
  createNotificationService,
  createSavedPropertyService,
} from '../services/notificationService.js';
import { createDefaultEscrowService, createEscrowService } from '../services/escrowService.js';

const PASSWORD = 'StrongPass1';
const TEN_MB = 10 * 1024 * 1024;

const IDS = {
  renter: 'user-renter-a',
  otherRenter: 'user-renter-b',
  landlord: 'user-landlord-a',
  admin: 'user-admin',
};

const EMAILS = {
  renter: 'renter@example.com',
  otherRenter: 'other-renter@example.com',
  landlord: 'landlord@example.com',
  admin: 'admin@example.com',
};

const CHECKS = {
  'Premises match the listing': true,
  'Keys collected': true,
  'Utilities working': true,
  'Inventory complete': true,
  'No damage observed': true,
};

function makeUsers() {
  return Object.entries(EMAILS).map(([key, email]) => ({
    id: IDS[key],
    email,
    fullName: `Demo ${key}`,
    phone: '0245550100',
    role: ['landlord', 'admin'].includes(key) ? key : 'renter',
    status: 'active',
    passwordHash: bcrypt.hashSync(PASSWORD, 4),
  }));
}

function makeFakeModels() {
  const users = makeUsers();
  const User = {
    scope() {
      return this;
    },
    unscoped() {
      return this;
    },
    async findOne({ where }) {
      return users.find((user) => user.email === where.email) ?? null;
    },
    async findByPk(id) {
      return users.find((user) => String(user.id) === String(id)) ?? null;
    },
    async create(values) {
      const user = { id: `user-${users.length + 1}`, status: 'active', ...values };
      users.push(user);
      return user;
    },
    async update(values, { where }) {
      const row = users.find((candidate) => candidate.id === where.id);
      if (!row) return [0];
      Object.assign(row, values);
      return [1];
    },
  };
  const PasswordResetToken = {
    scope() {
      return this;
    },
    unscoped() {
      return this;
    },
    async create() {
      return null;
    },
    async findOne() {
      return null;
    },
    async update() {
      return [0];
    },
  };
  return { User, PasswordResetToken };
}

function makeProperty(overrides = {}) {
  return {
    id: 'prop-1',
    reference: 'RS-2894',
    title: 'Verified test apartment',
    landlordId: IDS.landlord,
    monthlyRent: 3200,
    advanceMonths: 6,
    status: 'verified',
    ...overrides,
  };
}

function makeMediaRepository() {
  const rows = [];
  return {
    rows,
    async create(values) {
      const row = { id: `media-${rows.length + 1}`, ...values };
      rows.push(row);
      return { ...row };
    },
    async findById(id) {
      const row = rows.find((candidate) => String(candidate.id) === String(id));
      return row ? { ...row } : null;
    },
  };
}

function makeMemoryStorage() {
  const objects = new Map();
  return {
    objects,
    async put(key, buffer) {
      objects.set(key, Buffer.from(buffer));
    },
    async createReadStream(key) {
      const buffer = objects.get(key);
      if (!buffer) return null;
      const { Readable } = await import('node:stream');
      return Readable.from([buffer]);
    },
  };
}

function makeNotificationRepository() {
  const rows = [
    {
      id: 'note-a',
      userId: IDS.renter,
      type: 'VIEWING_CONFIRMED',
      title: 'Viewing confirmed',
      body: 'Your viewing is confirmed.',
      readAt: null,
    },
    {
      id: 'note-b',
      userId: IDS.otherRenter,
      type: 'VIEWING_CONFIRMED',
      title: 'Another tenant notification',
      body: 'Private to the other tenant.',
      readAt: null,
    },
  ];
  return {
    rows,
    async findAllByUser(userId) {
      return rows
        .filter((row) => String(row.userId) === String(userId))
        .map((row) => ({ ...row }));
    },
    async markRead(userId, id, values) {
      const row = rows.find(
        (candidate) =>
          String(candidate.userId) === String(userId) && String(candidate.id) === String(id),
      );
      if (!row) return null;
      Object.assign(row, values);
      return { ...row };
    },
  };
}

function makeSavedPropertyRepository() {
  const rows = [];
  return {
    rows,
    async save(userId, propertyId) {
      const exists = rows.some(
        (row) => String(row.userId) === String(userId) && String(row.propertyId) === String(propertyId),
      );
      if (!exists) rows.push({ userId: String(userId), propertyId: String(propertyId) });
      return !exists;
    },
    async remove(userId, propertyId) {
      const index = rows.findIndex(
        (row) => String(row.userId) === String(userId) && String(row.propertyId) === String(propertyId),
      );
      if (index >= 0) rows.splice(index, 1);
      return index >= 0;
    },
    async list(userId) {
      return rows.filter((row) => String(row.userId) === String(userId)).map((row) => ({ ...row }));
    },
  };
}

function makeEscrowRepository() {
  const rows = [];
  const calls = [];
  return {
    rows,
    calls,
    async claim(values) {
      calls.push({ method: 'claim', values: { ...values } });
      if (rows.some((row) => row.idempotencyKey === values.idempotencyKey)) {
        // Mirrors the PostgreSQL unique-index violation used by the real adapter.
        const duplicate = new Error('duplicate key value violates unique constraint');
        duplicate.name = 'SequelizeUniqueConstraintError';
        duplicate.code = '23505';
        throw duplicate;
      }
      const row = {
        id: `escrow-${rows.length + 1}`,
        attempts: 0,
        checks: {},
        ...values,
      };
      rows.push(row);
      return { ...row };
    },
    async findByIdempotencyKey(key) {
      calls.push({ method: 'findByIdempotencyKey', key });
      const row = rows.find((candidate) => candidate.idempotencyKey === key);
      return row ? { ...row } : null;
    },
    async findById(id) {
      const row = rows.find((candidate) => String(candidate.id) === String(id));
      return row ? { ...row } : null;
    },
    async listByRenter(renterId) {
      return rows
        .filter((row) => String(row.renterId) === String(renterId))
        .map((row) => ({ ...row }));
    },
    async update(id, values) {
      const row = rows.find((candidate) => String(candidate.id) === String(id));
      if (!row) return null;
      Object.assign(row, values);
      return { ...row };
    },
  };
}

function setup() {
  const properties = [
    makeProperty(),
    makeProperty({ id: 'prop-2', title: 'Unverified apartment', status: 'draft' }),
  ];
  const propertyRepository = {
    async findById(id) {
      const row = properties.find((candidate) => String(candidate.id) === String(id));
      return row ? { ...row } : null;
    },
  };
  const mediaRepository = makeMediaRepository();
  const storage = makeMemoryStorage();
  const notificationRepository = makeNotificationRepository();
  const savedPropertyRepository = makeSavedPropertyRepository();
  const escrowRepository = makeEscrowRepository();

  const mediaService = createMediaService({ mediaRepository, storage, propertyRepository });
  const notificationService = createNotificationService({ notificationRepository });
  const savedPropertyService = createSavedPropertyService({
    savedPropertyRepository,
    propertyRepository,
  });
  const escrowService = createEscrowService({ escrowRepository, propertyRepository });
  const { User, PasswordResetToken } = makeFakeModels();
  const authService = createAuthService({ User, PasswordResetToken });
  const app = createApp({
    authService,
    workflowService: {},
    mediaService,
    notificationService,
    savedPropertyService,
    escrowService,
    sessionStore: new session.MemoryStore(),
  });

  return {
    app,
    storage,
    repositories: {
      media: mediaRepository,
      notification: notificationRepository,
      savedProperty: savedPropertyRepository,
      escrow: escrowRepository,
    },
  };
}

async function csrfToken(agent) {
  const response = await agent.get('/api/health');
  expect(response.status).toBe(200);
  const cookie = (response.headers['set-cookie'] ?? []).find((entry) =>
    entry.startsWith('XSRF-TOKEN='),
  );
  expect(cookie).toBeDefined();
  return decodeURIComponent(cookie.split(';')[0].slice('XSRF-TOKEN='.length));
}

async function login(agent, token, email) {
  const response = await agent
    .post('/api/auth/login')
    .set('X-XSRF-TOKEN', token)
    .send({ email, password: PASSWORD });
  expect(response.status).toBe(200);
  return response.body.user;
}

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);

function pdfBuffer() {
  return Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n');
}

describe('upload API', () => {
  it('rejects executables by extension and MIME type without storing a file', async () => {
    const { app, repositories } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.renter);

    const byExtension = await agent
      .post('/api/uploads')
      .set('X-XSRF-TOKEN', token)
      .field('kind', 'evidence')
      .attach('file', Buffer.from([0x4d, 0x5a, 0x90, 0x00]), {
        filename: 'malware.exe',
        contentType: 'application/x-msdownload',
      });
    const byMime = await agent
      .post('/api/uploads')
      .set('X-XSRF-TOKEN', token)
      .field('kind', 'evidence')
      .attach('file', pdfBuffer(), {
        filename: 'lease.png',
        contentType: 'application/x-msdownload',
      });

    expect(byExtension.status).toBe(415);
    expect(byExtension.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
    expect(byMime.status).toBe(415);
    expect(byMime.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
    expect(repositories.media.rows).toEqual([]);
  });

  it('rejects an 11 MB upload with 413', async () => {
    const { app, repositories } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.renter);
    const oversized = Buffer.concat([pdfBuffer(), Buffer.alloc(11 * 1024 * 1024)]);

    const response = await agent
      .post('/api/uploads')
      .set('X-XSRF-TOKEN', token)
      .field('kind', 'evidence')
      .attach('file', oversized, { filename: 'large.pdf', contentType: 'application/pdf' });

    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe('PAYLOAD_TOO_LARGE');
    expect(repositories.media.rows).toEqual([]);
  });

  it('generates UUID storage keys under a non-static root and blocks traversal', async () => {
    const { mkdtemp, readFile, rm } = await import('node:fs/promises');
    const { tmpdir } = await import('node:os');
    const { join, sep } = await import('node:path');
    const {
      createLocalStorage,
      createStorageKey,
      DEFAULT_UPLOAD_ROOT,
      extensionFor,
    } = await import('../storage/localStorage.js');

    const root = await mkdtemp(join(tmpdir(), 'rentsafe-uploads-'));
    try {
      expect(DEFAULT_UPLOAD_ROOT.split(sep)).not.toContain('public');
      const extension = extensionFor('holiday-photo.JPG');
      const key = createStorageKey(extension);
      expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/);

      const storage = createLocalStorage({ root });
      await storage.put(key, pdfBuffer());
      expect(await readFile(join(root, key))).toEqual(pdfBuffer());
      expect(() => storage.createReadStream('../secret.pdf')).toThrow();
      expect(sep).toBeDefined();
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it('requires authentication and streams stored media only to authorized users', async () => {
    const { app, repositories, storage } = setup();
    const anonymous = request.agent(app);
    const anonymousToken = await csrfToken(anonymous);
    const unauthenticated = await anonymous
      .post('/api/uploads')
      .set('X-XSRF-TOKEN', anonymousToken)
      .field('kind', 'evidence')
      .attach('file', pdfBuffer(), { filename: 'lease.pdf', contentType: 'application/pdf' });
    expect(unauthenticated.status).toBe(401);

    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.renter);
    const created = await agent
      .post('/api/uploads')
      .set('X-XSRF-TOKEN', token)
      .field('kind', 'evidence')
      .attach('file', pdfBuffer(), { filename: 'lease.pdf', contentType: 'application/pdf' });

    expect(created.status).toBe(201);
    const media = created.body.media;
    expect(media).toMatchObject({
      id: expect.any(String),
      kind: 'evidence',
      mimeType: 'application/pdf',
      size: expect.any(Number),
      url: `/api/uploads/${media.id}`,
    });
    expect(media).not.toHaveProperty('storageKey');
    expect(JSON.stringify(media)).not.toContain('passwordHash');
    expect(storage.objects.size).toBe(1);
    const storageKey = [...storage.objects.keys()][0];
    expect(storageKey).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/,
    );
    expect(storageKey).not.toContain('lease.pdf');

    const streamed = await agent.get(`/api/uploads/${media.id}`);
    expect(streamed.status).toBe(200);
    expect(streamed.headers['content-type']).toContain('application/pdf');
    expect(streamed.body.toString('utf8')).toContain('%PDF-1.4');

    const otherAgent = request.agent(app);
    const otherToken = await csrfToken(otherAgent);
    await login(otherAgent, otherToken, EMAILS.otherRenter);
    const denied = await otherAgent.get(`/api/uploads/${media.id}`);
    expect([403, 404]).toContain(denied.status);
    expect(repositories.media.rows).toHaveLength(1);
  });
});

describe('saved homes API', () => {
  it('is idempotent and strictly scoped to the signed-in renter', async () => {
    const { app, repositories } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.renter);

    const first = await agent
      .post('/api/renter/saved/prop-1')
      .set('X-XSRF-TOKEN', token)
      .send({});
    const second = await agent
      .post('/api/renter/saved/prop-1')
      .set('X-XSRF-TOKEN', token)
      .send({});
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(repositories.savedProperty.rows).toHaveLength(1);

    const ownList = await agent.get('/api/renter/saved');
    expect(ownList.status).toBe(200);
    expect(ownList.body.data.map((row) => row.propertyId)).toEqual(['prop-1']);

    const otherAgent = request.agent(app);
    const otherToken = await csrfToken(otherAgent);
    await login(otherAgent, otherToken, EMAILS.otherRenter);
    const otherList = await otherAgent.get('/api/renter/saved');
    expect(otherList.status).toBe(200);
    expect(otherList.body.data).toEqual([]);

    const firstDelete = await otherAgent
      .delete('/api/renter/saved/prop-1')
      .set('X-XSRF-TOKEN', otherToken);
    const secondDelete = await agent
      .delete('/api/renter/saved/prop-1')
      .set('X-XSRF-TOKEN', token);
    expect(firstDelete.status).toBe(204);
    expect(secondDelete.status).toBe(204);
    expect(repositories.savedProperty.rows).toHaveLength(0);
    expect((await agent.get('/api/renter/saved')).body.data).toEqual([]);
  });

  it('denies saving homes to non-renters', async () => {
    const { app, repositories } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.landlord);

    const response = await agent
      .post('/api/renter/saved/prop-1')
      .set('X-XSRF-TOKEN', token)
      .send({});
    expect(response.status).toBe(403);
    expect(repositories.savedProperty.rows).toEqual([]);
  });
});

describe('notifications API', () => {
  it('does not let one user read or mark another user\'s notifications', async () => {
    const { app, repositories } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.renter);

    const list = await agent.get('/api/notifications');
    expect(list.status).toBe(200);
    expect(list.body.data.map((row) => row.id)).toEqual(['note-a']);
    expect(JSON.stringify(list.body)).not.toContain('Private to the other tenant.');

    const denied = await agent
      .patch('/api/notifications/note-b/read')
      .set('X-XSRF-TOKEN', token)
      .send({});
    expect(denied.status).toBe(404);
    expect(denied.body.error.code).toBe('NOT_FOUND');
    expect(repositories.notification.rows.find((row) => row.id === 'note-b').readAt).toBeNull();

    const own = await agent
      .patch('/api/notifications/note-a/read')
      .set('X-XSRF-TOKEN', token)
      .send({});
    expect(own.status).toBe(200);
    expect(own.body.notification.readAt).toEqual(expect.any(String));
  });
});

describe('escrow simulation API', () => {
  it('replays one simulation for a repeated idempotency key and rejects a changed payload', async () => {
    const { app, repositories } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.renter);

    const first = await agent
      .post('/api/escrow-simulations')
      .set('X-XSRF-TOKEN', token)
      .set('Idempotency-Key', 'rental-intent-1')
      .send({ propertyId: 'prop-1' });
    const replay = await agent
      .post('/api/escrow-simulations')
      .set('X-XSRF-TOKEN', token)
      .set('Idempotency-Key', 'rental-intent-1')
      .send({ propertyId: 'prop-1' });

    expect(first.status).toBe(201);
    expect(replay.status).toBe(201);
    expect(first.body.simulation.id).toBe(replay.body.simulation.id);
    expect(first.body.simulation).toMatchObject({
      simulation: true,
      moneyCollected: false,
    });
    expect(first.body.simulation.label).toContain('SIMULATION');
    expect(repositories.escrow.rows).toHaveLength(1);
    // The unique constraint claim is attempted first; the stored result is read
    // only after that insert conflicts, never as a read-then-write check.
    expect(repositories.escrow.calls[0].method).toBe('claim');
    expect(
      repositories.escrow.calls.filter((call) => call.method === 'findByIdempotencyKey'),
    ).toHaveLength(1);

    const reused = await agent
      .post('/api/escrow-simulations')
      .set('X-XSRF-TOKEN', token)
      .set('Idempotency-Key', 'rental-intent-1')
      .send({ propertyId: 'prop-2' });
    expect(reused.status).toBe(422);
    expect(reused.body.error.code).toBe('IDEMPOTENCY_KEY_REUSED');
    expect(repositories.escrow.rows).toHaveLength(1);
  });

  it('records a failed simulation without creating a successful hold', async () => {
    const { app, repositories } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.renter);

    const failed = await agent
      .post('/api/escrow-simulations')
      .set('X-XSRF-TOKEN', token)
      .set('Idempotency-Key', 'rental-intent-failed')
      .send({ propertyId: 'prop-2' });

    expect(failed.status).toBe(201);
    expect(failed.body.simulation).toMatchObject({
      status: 'failed',
      simulation: true,
      moneyCollected: false,
      hold: null,
    });
    expect(repositories.escrow.rows.some((row) => row.status === 'deposit_held')).toBe(false);

    const walkthrough = await agent
      .patch(`/api/escrow-simulations/${failed.body.simulation.id}/walkthrough`)
      .set('X-XSRF-TOKEN', token)
      .send({ checks: CHECKS });
    expect(walkthrough.status).toBe(409);
    expect(repositories.escrow.rows.some((row) => row.status === 'deposit_held')).toBe(false);
  });

  it('completes a labelled walkthrough and handover without moving money', async () => {
    const { app, repositories } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.renter);
    const created = await agent
      .post('/api/escrow-simulations')
      .set('X-XSRF-TOKEN', token)
      .set('Idempotency-Key', 'rental-intent-complete')
      .send({ propertyId: 'prop-1' });
    expect(created.status).toBe(201);
    expect(created.body.simulation.status).toBe('deposit_held');
    const id = created.body.simulation.id;

    const otherAgent = request.agent(app);
    const otherToken = await csrfToken(otherAgent);
    await login(otherAgent, otherToken, EMAILS.otherRenter);
    const denied = await otherAgent.get(`/api/escrow-simulations/${id}`);
    expect(denied.status).toBe(404);
    const deniedUpdate = await otherAgent
      .patch(`/api/escrow-simulations/${id}/walkthrough`)
      .set('X-XSRF-TOKEN', otherToken)
      .send({ checks: CHECKS });
    expect(deniedUpdate.status).toBe(404);

    const walkthrough = await agent
      .patch(`/api/escrow-simulations/${id}/walkthrough`)
      .set('X-XSRF-TOKEN', token)
      .send({ checks: CHECKS });
    expect(walkthrough.status).toBe(200);
    expect(walkthrough.body.simulation.status).toBe('walkthrough_in_progress');

    const handover = await agent
      .patch(`/api/escrow-simulations/${id}/handover`)
      .set('X-XSRF-TOKEN', token)
      .send({});
    expect(handover.status).toBe(200);
    expect(handover.body.simulation).toMatchObject({
      status: 'funds_released',
      simulation: true,
      moneyCollected: false,
    });
    expect(TEN_MB).toBe(10 * 1024 * 1024);
    expect(repositories.escrow.rows).toHaveLength(1);
  });
});

afterEach(() => {
  vi.doUnmock('../models/index.js');
  vi.doUnmock('../config/database.js');
});

describe('escrow idempotency with PostgreSQL transaction semantics', () => {
  function setupDefaultEscrowApp() {
    const transaction = { id: 'pg-tx', aborted: false };
    const rows = [];
    const createCalls = [];

    const EscrowSimulation = {
      async create(values, options) {
        createCalls.push({
          transaction: options.transaction,
          exception: options.exception,
          returning: options.returning,
        });
        const duplicate = rows.find(
          (row) => row.idempotencyKey === values.idempotencyKey,
        );
        if (duplicate) {
          if (options.exception !== true || options.returning !== true) {
            // A plain INSERT violation aborts the whole PostgreSQL transaction.
            transaction.aborted = true;
            const error = new Error('duplicate key value violates unique constraint');
            error.name = 'SequelizeUniqueConstraintError';
            error.code = '23505';
            throw error;
          }
          // With exception/returning, Sequelize catches the violation inside
          // the savepoint path and returns an instance with a null primary key.
          return { ...values, id: null };
        }
        const row = { id: `escrow-${rows.length + 1}`, attempts: 0, checks: {}, ...values };
        rows.push(row);
        return { ...row };
      },
      async findOne({ where, transaction: optionsTransaction }) {
        if (optionsTransaction?.aborted) {
          const error = new Error(
            'current transaction is aborted, commands ignored until end of transaction block',
          );
          error.code = '25P02';
          throw error;
        }
        const row = rows.find((candidate) => candidate.idempotencyKey === where.idempotencyKey);
        return row ? { ...row } : null;
      },
      async findByPk(id) {
        const row = rows.find((candidate) => String(candidate.id) === String(id));
        return row ? { ...row } : null;
      },
    };
    const models = {
      Property: {
        async findByPk(id) {
          return id === 'prop-1' || id === 'prop-2' ? makeProperty({ id }) : null;
        },
      },
      EscrowSimulation,
    };
    const sequelize = {
      async transaction(work) {
        return work(transaction);
      },
    };

    vi.doMock('../models/index.js', () => ({ default: models }));
    vi.doMock('../config/database.js', () => ({ getSequelize: () => sequelize }));

    const { User, PasswordResetToken } = makeFakeModels();
    const app = createApp({
      authService: createAuthService({ User, PasswordResetToken }),
      workflowService: {},
      mediaService: {},
      notificationService: {},
      savedPropertyService: {},
      escrowService: createDefaultEscrowService(),
      sessionStore: new session.MemoryStore(),
    });
    return { app, rows, createCalls, transaction };
  }

  it('replays through a savepoint-safe claim instead of an aborted PostgreSQL transaction', async () => {
    const { app, rows, createCalls, transaction } = setupDefaultEscrowApp();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.renter);

    const first = await agent
      .post('/api/escrow-simulations')
      .set('X-XSRF-TOKEN', token)
      .set('Idempotency-Key', 'pg-savepoint-intent')
      .send({ propertyId: 'prop-1' });
    expect(first.status).toBe(201);

    const replay = await agent
      .post('/api/escrow-simulations')
      .set('X-XSRF-TOKEN', token)
      .set('Idempotency-Key', 'pg-savepoint-intent')
      .send({ propertyId: 'prop-1' });
    expect(replay.status).toBe(201);
    expect(replay.body.simulation.id).toBe(first.body.simulation.id);
    expect(rows).toHaveLength(1);
    expect(transaction.aborted).toBe(false);
    expect(createCalls.length).toBeGreaterThanOrEqual(2);
    for (const call of createCalls) {
      expect(call.exception).toBe(true);
      expect(call.returning).toBe(true);
      expect(call.transaction).toBe(transaction);
    }

    const reused = await agent
      .post('/api/escrow-simulations')
      .set('X-XSRF-TOKEN', token)
      .set('Idempotency-Key', 'pg-savepoint-intent')
      .send({ propertyId: 'prop-2' });
    expect(reused.status).toBe(422);
    expect(reused.body.error.code).toBe('IDEMPOTENCY_KEY_REUSED');
    expect(rows).toHaveLength(1);
  });
});

describe('dashboard support API', () => {
  async function signIn(app, email) {
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, email);
    return { agent, token };
  }

  it('saves only public listings and returns what a listing card needs', async () => {
    const { app, repositories } = setup();
    const { agent, token } = await signIn(app, EMAILS.renter);

    const hidden = await agent.post('/api/renter/saved/prop-2').set('X-XSRF-TOKEN', token).send({});
    expect(hidden.status).toBe(404);
    repositories.savedProperty.rows.push({ userId: IDS.renter, propertyId: 'prop-2' });
    await agent.post('/api/renter/saved/prop-1').set('X-XSRF-TOKEN', token).send({});

    const { body } = await agent.get('/api/renter/saved');
    expect(body.data.map((row) => row.id)).toEqual(['prop-1']);
    expect(body.data[0]).toMatchObject({
      advanceMonths: 6,
      landlord: { idChecked: false },
      trust: { band: 'High' },
    });
  });

  it('attaches an upload only to a listing the landlord owns', async () => {
    const { app, repositories } = setup();
    const landlord = await signIn(app, EMAILS.landlord);
    const renter = await signIn(app, EMAILS.renter);
    const upload = (
      { agent, token },
      { propertyId = 'prop-2', file = PNG, filename = 'a.png', contentType = 'image/png' } = {},
    ) =>
      agent
        .post('/api/uploads')
        .set('X-XSRF-TOKEN', token)
        .field('kind', 'photo')
        .field('propertyId', propertyId)
        .attach('file', file, { filename, contentType });

    expect((await upload(renter)).status).toBe(404);
    expect(repositories.media.rows).toEqual([]);
    expect((await upload(landlord)).status).toBe(201);
    expect(repositories.media.rows[0].propertyId).toBe('prop-2');

    // A verified listing is locked, and a document can never become a listing photo.
    expect((await upload(landlord, { propertyId: 'prop-1' })).status).toBe(409);
    const document = await upload(landlord, {
      file: pdfBuffer(),
      filename: 'a.pdf',
      contentType: 'application/pdf',
    });
    expect(document.status).toBe(415);
    expect(repositories.media.rows).toHaveLength(1);
  });

  it('streams photos of verified listings publicly and keeps every other file private', async () => {
    const { app, repositories, storage } = setup();
    const add = (id, values) => {
      repositories.media.rows.push({ id, storageKey: id, mimeType: 'image/png', uploaderId: IDS.landlord, ...values });
      storage.objects.set(id, PNG);
    };
    add('public', { kind: 'photo', propertyId: 'prop-1' });
    add('draft', { kind: 'photo', propertyId: 'prop-2' });
    add('identity', { kind: 'id_document', propertyId: 'prop-1' });
    add('evidence', { kind: 'evidence', propertyId: 'prop-1' });

    const open = await request(app).get('/api/uploads/public');
    expect(open.status).toBe(200);
    expect(open.headers['content-type']).toContain('image/png');
    expect(open.headers['x-content-type-options']).toBe('nosniff');
    for (const id of ['draft', 'identity', 'evidence', 'missing']) {
      expect((await request(app).get(`/api/uploads/${id}`)).status, id).toBe(404);
    }
  });

  it('lists only the signed-in renter simulations', async () => {
    const { app } = setup();
    const renter = await signIn(app, EMAILS.renter);
    const other = await signIn(app, EMAILS.otherRenter);
    await renter.agent
      .post('/api/escrow-simulations')
      .set('X-XSRF-TOKEN', renter.token)
      .set('Idempotency-Key', 'list-key')
      .send({ propertyId: 'prop-1' });

    const own = await renter.agent.get('/api/escrow-simulations');
    expect(own.status).toBe(200);
    expect(own.body.data).toHaveLength(1);
    expect(own.body.data[0].moneyCollected).toBe(false);
    expect((await other.agent.get('/api/escrow-simulations')).body.data).toEqual([]);
  });
});
