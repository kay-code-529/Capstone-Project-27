import bcrypt from 'bcryptjs';
import session from 'express-session';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { createAuthService } from '../services/authService.js';
import { createTrustService } from '../services/trustService.js';
import { INSPECTION_CHECKS } from '../../shared/inspection.js';
import { createWorkflowService, modelRepository } from '../services/workflowService.js';

const PASSWORD = 'StrongPass1';
const CHECKS = INSPECTION_CHECKS.map(({ label }) => label);

const IDS = {
  renter: 'user-renter-a',
  otherRenter: 'user-renter-b',
  landlordA: 'user-landlord-a',
  landlordB: 'user-landlord-b',
  inspector: 'user-inspector',
  admin: 'user-admin',
};

const EMAILS = {
  renter: 'renter@example.com',
  otherRenter: 'other-renter@example.com',
  landlordA: 'landlord-a@example.com',
  landlordB: 'landlord-b@example.com',
  inspector: 'inspector@example.com',
  admin: 'admin@example.com',
};

function isoDate(offsetDays) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

function allChecksTrue() {
  return Object.fromEntries(CHECKS.map((label) => [label, true]));
}

function makeProperty(overrides = {}) {
  return {
    id: 'prop-1',
    reference: 'RS-2894',
    landlordId: IDS.landlordA,
    landlordName: 'K. Mensah',
    title: 'Modern 2-Bedroom Apartment',
    type: 'Apartment / Flat',
    area: 'East Legon',
    city: 'Accra',
    region: 'Greater Accra',
    addressLabel: 'Ambassadorial Enclave, East Legon, Accra',
    monthlyRent: 3200,
    bedrooms: 2,
    bathrooms: 2,
    advanceMonths: 6,
    status: 'inspection_scheduled',
    submittedAt: '2026-11-03T00:00:00.000Z',
    inspectedAt: null,
    verifiedAt: null,
    landlordIdChecked: false,
    duplicateFlag: false,
    priceOutlier: false,
    reportCount: 0,
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
    ...overrides,
  };
}

function seedState() {
  return {
    properties: [
      makeProperty(),
      makeProperty({
        id: 'prop-2',
        reference: 'RS-901',
        landlordId: IDS.landlordB,
        landlordName: 'E. Addo',
        title: 'Embassy Gardens Annex Flat',
        status: 'inspection_scheduled',
      }),
      makeProperty({
        id: 'prop-3',
        reference: 'RS-442',
        title: 'Affordable 1-Bedroom Hall',
        status: 'inspection_complete',
        inspectedAt: '2026-11-07T00:00:00.000Z',
      }),
    ],
    viewings: [
      {
        id: 'view-1',
        propertyId: 'prop-1',
        renterId: IDS.renter,
        requestedAt: `${isoDate(1)}T10:00:00.000Z`,
        message: 'Please confirm a viewing.',
        phone: '0245550100',
        status: 'pending',
        respondedAt: null,
      },
      {
        id: 'view-2',
        propertyId: 'prop-2',
        renterId: IDS.otherRenter,
        requestedAt: `${isoDate(3)}T09:00:00.000Z`,
        message: 'Interested in this flat.',
        phone: '0245550200',
        status: 'pending',
        respondedAt: null,
      },
    ],
    inspections: [
      {
        id: 'insp-1',
        propertyId: 'prop-1',
        inspectorId: IDS.inspector,
        status: 'scheduled',
        items: Object.fromEntries(CHECKS.map((label) => [label, false])),
        notes: null,
        completedAt: null,
      },
      {
        id: 'insp-2',
        propertyId: 'prop-2',
        inspectorId: IDS.inspector,
        status: 'scheduled',
        items: Object.fromEntries(CHECKS.map((label) => [label, false])),
        notes: null,
        completedAt: null,
      },
    ],
    duplicates: [
      {
        id: 'dup-1',
        propertyId: 'prop-2',
        matchedPropertyId: 'prop-1',
        reason: 'Same address and photos',
        evidence: [],
        status: 'open',
        resolverId: null,
        resolvedAt: null,
      },
      {
        id: 'dup-2',
        propertyId: 'prop-3',
        matchedPropertyId: null,
        reason: 'Repeated listing label',
        evidence: [],
        status: 'under_review',
        resolverId: null,
        resolvedAt: null,
      },
      {
        id: 'dup-3',
        propertyId: 'prop-1',
        matchedPropertyId: null,
        reason: 'Earlier resolved concern',
        evidence: [],
        status: 'resolved_keep_both',
        resolverId: IDS.admin,
        resolvedAt: '2026-11-20T00:00:00.000Z',
      },
    ],
    reports: [
      {
        id: 'rep-1',
        reporterId: IDS.renter,
        propertyId: 'prop-1',
        caseRef: 'RS-CASE-001',
        issueType: 'Misleading listing',
        description: 'Photos do not match the premises.',
        contactEmail: 'renter@example.com',
        evidence: [],
        status: 'awaiting_review',
      },
      {
        id: 'rep-2',
        reporterId: IDS.otherRenter,
        propertyId: 'prop-2',
        caseRef: 'RS-CASE-002',
        issueType: 'Duplicate listing',
        description: 'Already resolved.',
        contactEmail: 'other-renter@example.com',
        evidence: [],
        status: 'resolved',
      },
    ],
    trustRecords: [
      { id: 'trust-1', propertyId: 'prop-1', score: 55, band: 'High', factors: [], assessedAt: '2026-11-02T00:00:00.000Z' },
      { id: 'trust-2', propertyId: 'prop-2', score: 70, band: 'Medium', factors: [], assessedAt: '2026-11-02T00:00:00.000Z' },
      { id: 'trust-3', propertyId: 'prop-3', score: 90, band: 'Low', factors: [], assessedAt: '2026-11-02T00:00:00.000Z' },
    ],
    auditRecords: [],
  };
}

function createRepository(rows, prefix) {
  const created = [];
  const updates = [];
  const calls = [];
  const copy = (row) => (row ? { ...row } : null);

  return {
    rows,
    created,
    updates,
    calls,
    async findById(id, options) {
      calls.push({ method: 'findById', id, options });
      return copy(rows.find((row) => String(row.id) === String(id)));
    },
    async findAll(options) {
      calls.push({ method: 'findAll', options });
      return rows.map(copy);
    },
    async create(values, options) {
      const row = {
        id: `${prefix}-${rows.length + 1}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...values,
      };
      rows.push(row);
      created.push(copy(row));
      calls.push({ method: 'create', values: { ...values }, options });
      return copy(row);
    },
    async update(id, values, options) {
      const row = rows.find((candidate) => String(candidate.id) === String(id));
      if (!row) return null;
      Object.assign(row, values);
      updates.push({ id, values: { ...values } });
      calls.push({ method: 'update', id, values: { ...values }, options });
      return copy(row);
    },
  };
}

function allRepositoryCalls(repositories) {
  return Object.values(repositories).flatMap((repository) => repository.calls ?? []);
}

function createFakeModels() {
  const users = Object.entries(EMAILS).map(([key, email], index) => ({
    id: IDS[key],
    email,
    fullName: `Demo ${key}`,
    phone: '0245550100',
    role: ['inspector', 'admin'].includes(key) ? key : ['landlordA', 'landlordB'].includes(key) ? 'landlord' : 'renter',
    status: 'active',
    passwordHash: bcrypt.hashSync(PASSWORD, 4),
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
    index,
  }));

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
      const user = users.find((candidate) => String(candidate.id) === String(where.id));
      if (!user) return [0];
      Object.assign(user, values);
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

  return { users, User, PasswordResetToken };
}

function setup(state = seedState()) {
  const propertyRepository = createRepository(state.properties, 'prop');
  const viewingRepository = createRepository(state.viewings, 'view');
  const inspectionRepository = createRepository(state.inspections, 'insp');
  inspectionRepository.latest = async (propertyId) => {
    const matches = state.inspections.filter(
      (row) => String(row.propertyId) === String(propertyId),
    );
    return matches.length ? { ...matches[matches.length - 1] } : null;
  };
  const duplicateRepository = createRepository(state.duplicates, 'dup');
  const reportRepository = createRepository(state.reports, 'rep');
  reportRepository.listByProperty = async (propertyId, options) => {
    reportRepository.calls.push({ method: 'listByProperty', propertyId, options });
    return state.reports
      .filter((row) => String(row.propertyId) === String(propertyId))
      .map((row) => ({ ...row }));
  };
  const auditRepository = createRepository(state.auditRecords, 'audit');
  auditRepository.record = async (values, options) => auditRepository.create(values, options);

  const trustRepository = {
    records: state.trustRecords,
    async latest(propertyId) {
      const matches = state.trustRecords.filter(
        (record) => String(record.propertyId) === String(propertyId),
      );
      return matches.length ? { ...matches[matches.length - 1] } : null;
    },
    async record(values) {
      const record = { id: `trust-${state.trustRecords.length + 1}`, ...values };
      state.trustRecords.push(record);
      return { ...record };
    },
  };
  const trustService = createTrustService({ trustRepository });
  const transactionToken = {
    id: `tx-${state.properties.length}-${state.viewings.length}`,
    LOCK: { UPDATE: 'UPDATE' },
  };
  const transaction = vi.fn(async (work) => work(transactionToken));
  const { User, PasswordResetToken } = createFakeModels();
  const userRepository = { async findById(id) { return User.findByPk(id); } };
  const notificationRepository = createRepository([], 'note');
  const workflowService = createWorkflowService({
    propertyRepository,
    viewingRepository,
    inspectionRepository,
    duplicateRepository,
    reportRepository,
    auditRepository,
    notificationRepository,
    userRepository,
    trustService,
    transaction,
  });

  const authService = createAuthService({ User, PasswordResetToken });
  const app = createApp({
    authService,
    workflowService,
    sessionStore: new session.MemoryStore(),
  });

  return {
    app,
    state,
    transaction,
    transactionToken,
    repositories: {
      property: propertyRepository,
      viewing: viewingRepository,
      inspection: inspectionRepository,
      duplicate: duplicateRepository,
      report: reportRepository,
      audit: auditRepository,
      trust: trustRepository,
      notification: notificationRepository,
    },
    workflowService,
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

describe('viewing request API', () => {
  it('rejects a past date and incomplete phone together without storing a row', async () => {
    const { app, repositories } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.renter);

    const response = await agent
      .post('/api/viewing-requests')
      .set('X-XSRF-TOKEN', token)
      .send({
        propertyId: 'prop-1',
        preferredDate: isoDate(-2),
        preferredTime: '10:00',
        phone: '024555',
        message: 'Please show me this home.',
      });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    expect(response.body.error.details.map((detail) => detail.field)).toEqual(
      expect.arrayContaining(['preferredDate', 'phone']),
    );
    expect(repositories.viewing.rows.some((row) => row.phone === '024555')).toBe(false);
    expect(repositories.viewing.created).toEqual([]);
  });

  it('persists a valid request and shows it only to the owning landlord', async () => {
    const state = seedState();
    state.properties[0].status = 'verified';
    const { app, repositories } = setup(state);
    const renterAgent = request.agent(app);
    const renterToken = await csrfToken(renterAgent);
    await login(renterAgent, renterToken, EMAILS.renter);

    const created = await renterAgent
      .post('/api/viewing-requests')
      .set('X-XSRF-TOKEN', renterToken)
      .send({
        propertyId: 'prop-1',
        preferredDate: isoDate(2),
        preferredTime: '14:30',
        phone: '0245550100',
        message: 'Available after work.',
      });

    expect(created.status).toBe(201);
    expect(created.body.request).toMatchObject({
      propertyId: 'prop-1',
      renterId: IDS.renter,
      status: 'pending',
    });
    expect(repositories.viewing.created).toHaveLength(1);

    const ownerAgent = request.agent(app);
    const ownerToken = await csrfToken(ownerAgent);
    await login(ownerAgent, ownerToken, EMAILS.landlordA);
    const ownerList = await ownerAgent.get('/api/viewing-requests');

    const otherAgent = request.agent(app);
    const otherToken = await csrfToken(otherAgent);
    await login(otherAgent, otherToken, EMAILS.landlordB);
    const otherList = await otherAgent.get('/api/viewing-requests');

    expect(ownerList.status).toBe(200);
    expect(ownerList.body.data.map((row) => row.id)).toEqual(
      expect.arrayContaining([created.body.request.id]),
    );
    expect(otherList.status).toBe(200);
    expect(otherList.body.data.map((row) => row.id)).not.toContain(created.body.request.id);
  });

  it('denies a landlord responding to another landlord request without mutation', async () => {
    const { app, state, repositories } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.landlordA);
    const before = structuredClone(state.viewings);

    const response = await agent
      .patch('/api/viewing-requests/view-2/respond')
      .set('X-XSRF-TOKEN', token)
      .send({ action: 'CONFIRM' });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
    expect(state.viewings).toEqual(before);
    expect(repositories.viewing.updates).toEqual([]);
  });
});

describe('inspection API', () => {
  it('requires all five checks and non-empty notes before approval', async () => {
    const { app, state, repositories } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.inspector);
    const beforeInspection = structuredClone(state.inspections[0]);
    const beforeProperty = structuredClone(state.properties[0]);
    const trustCount = repositories.trust.records.length;

    const incomplete = await agent
      .post('/api/inspections/insp-1/complete')
      .set('X-XSRF-TOKEN', token)
      .send({
        items: { ...allChecksTrue(), [CHECKS[0]]: false },
        notes: 'Checked on site.',
      });
    const emptyNotes = await agent
      .post('/api/inspections/insp-1/complete')
      .set('X-XSRF-TOKEN', token)
      .send({ items: allChecksTrue(), notes: '   ' });

    expect(incomplete.status).toBe(422);
    expect(emptyNotes.status).toBe(422);
    expect(state.inspections[0]).toEqual(beforeInspection);
    expect(state.properties[0]).toEqual(beforeProperty);
    expect(repositories.trust.records).toHaveLength(trustCount);
    expect(repositories.audit.rows).toHaveLength(0);
  });

  it("requires the inspector to confirm seeing the landlord's ID, and refuses evidence they did not upload", async () => {
    const { app, state } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.inspector);
    const before = structuredClone(state.inspections[0]);

    const response = await agent
      .post('/api/inspections/insp-1/complete')
      .set('X-XSRF-TOKEN', token)
      .send({ items: allChecksTrue(), notes: 'Checked on site.', evidence: [{ mediaId: 'someone-elses-file' }] });

    expect(response.status).toBe(422);
    expect(response.body.error.details.map((detail) => detail.field)).toEqual(['landlordIdSeen', 'evidence']);
    expect(state.inspections[0]).toEqual(before);
  });

  it('completes a valid inspection with exactly the five on-site checks', async () => {
    const { app, state } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.inspector);

    const response = await agent
      .post('/api/inspections/insp-1/complete')
      .set('X-XSRF-TOKEN', token)
      .send({ items: allChecksTrue(), notes: 'All five checks passed on site.', landlordIdSeen: true });

    expect(response.status).toBe(200);
    expect(response.body.inspection.status).toBe('completed');
    expect(Object.keys(response.body.inspection.items).sort()).toEqual([...CHECKS].sort());
    expect(state.properties[0].status).toBe('inspection_complete');
    expect(state.properties[0].landlordIdChecked).toBe(true);
    expect(state.properties[0].inspectedAt).not.toBeNull();
  });
});

describe('admin moderation API', () => {
  it('denies verification to a landlord and leaves the listing unchanged', async () => {
    const { app, state, repositories } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.landlordA);
    const before = structuredClone(state.properties[0]);

    const response = await agent
      .post('/api/admin/properties/prop-1/verify')
      .set('X-XSRF-TOKEN', token)
      .send({ reason: 'Landlord asks for approval.' });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
    expect(state.properties[0]).toEqual(before);
    expect(repositories.audit.rows).toHaveLength(0);
  });

  it('returns 409 when admin verifies before an inspection is complete', async () => {
    const { app, state } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.admin);
    const before = structuredClone(state.properties[0]);

    const response = await agent
      .post('/api/admin/properties/prop-1/verify')
      .set('X-XSRF-TOKEN', token)
      .send({ reason: 'Admin review requested early.' });

    expect(response.status).toBe(409);
    expect(state.properties[0]).toEqual(before);
  });

  it('requires a reason to resolve a duplicate flag', async () => {
    const { app, state, repositories } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.admin);
    const before = structuredClone(state.duplicates[0]);

    const response = await agent
      .post('/api/admin/duplicates/dup-1/resolve')
      .set('X-XSRF-TOKEN', token)
      .send({ decision: 'KEEP_BOTH' });

    expect(response.status).toBe(422);
    expect(response.body.error.details.map((detail) => detail.field)).toContain('reason');
    expect(state.duplicates[0]).toEqual(before);
    expect(repositories.audit.rows).toHaveLength(0);
  });

  it('builds overview counts from injected repository data', async () => {
    const { app, state } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.admin);

    const first = await agent.get('/api/admin/overview');
    expect(first.status).toBe(200);
    expect(first.body.counts).toEqual({
      properties: 3,
      pendingVerification: 1,
      openDuplicates: 2,
      highRisk: 2,
      openReports: 1,
      viewingRequests: 2,
      openCases: { listing: 1, dispute: 0, support: 0 },
    });
    expect(Array.isArray(first.body.policyAlerts)).toBe(true);

    state.duplicates.push({
      id: 'dup-4',
      propertyId: 'prop-1',
      reason: 'New injected flag',
      evidence: [],
      status: 'open',
      resolverId: null,
      resolvedAt: null,
    });
    const second = await agent.get('/api/admin/overview');
    expect(second.body.counts.openDuplicates).toBe(3);
  });
});

describe('report API', () => {
  it('denies a non-admin status change without mutating the report', async () => {
    const { app, state } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.landlordA);
    const before = structuredClone(state.reports[0]);

    const response = await agent
      .patch('/api/reports/rep-1/status')
      .set('X-XSRF-TOKEN', token)
      .send({ status: 'resolved' });

    expect(response.status).toBe(403);
    expect(state.reports[0]).toEqual(before);
  });

  it('needs an outcome note to close a case, and shows it with the case category', async () => {
    const { app, state } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.admin);

    const bare = await agent.patch('/api/reports/rep-1/status').set('X-XSRF-TOKEN', token).send({ status: 'resolved' });
    expect(bare.status).toBe(422);
    expect(bare.body.error.details[0].field).toBe('note');
    expect(state.reports[0].status).not.toBe('resolved');

    const closed = await agent
      .patch('/api/reports/rep-1/status')
      .set('X-XSRF-TOKEN', token)
      .send({ status: 'resolved', note: 'The landlord replaced the photos.' });
    expect(closed.status).toBe(200);
    expect(closed.body.report).toMatchObject({ status: 'resolved', adminNote: 'The landlord replaced the photos.' });
    expect(['listing', 'dispute', 'support']).toContain(closed.body.report.category);
  });
});

describe('workflow security', () => {
  it('enforces CSRF and authentication on unsafe workflow routes', async () => {
    const { app, repositories } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    const payload = {
      propertyId: 'prop-1',
      preferredDate: isoDate(1),
      preferredTime: '10:00',
      phone: '0245550100',
      message: 'Check availability.',
    };

    const noCsrf = await agent.post('/api/viewing-requests').send(payload);
    const noSession = await agent
      .post('/api/viewing-requests')
      .set('X-XSRF-TOKEN', token)
      .send(payload);

    expect(noCsrf.status).toBe(403);
    expect(noCsrf.body.error.code).toBe('CSRF_FAILED');
    expect(noSession.status).toBe(401);
    expect(noSession.body.error.code).toBe('UNAUTHENTICATED');
    expect(repositories.viewing.created).toEqual([]);
  });
});

describe('workflow service boundaries', () => {
  it('uses the injected transaction and records audit entries with fresh trust assessments', async () => {
    const { workflowService, repositories, transaction } = setup();
    const trustCount = repositories.trust.records.length;

    await workflowService.completeInspection(IDS.inspector, 'insp-1', {
      items: allChecksTrue(),
      notes: 'On-site checks passed.',
      landlordIdSeen: true,
    });
    await workflowService.verifyProperty(IDS.admin, 'prop-1', 'Inspection complete.');
    await workflowService.resolveDuplicate(
      IDS.admin,
      'dup-1',
      'KEEP_BOTH',
      'Distinct units confirmed.',
    );
    await workflowService.updateReportStatus(IDS.admin, 'rep-1', 'resolved', 'Landlord corrected the listing.');

    expect(transaction).toHaveBeenCalled();
    expect(repositories.audit.rows).toHaveLength(4);
    for (const entry of repositories.audit.rows) {
      expect(entry).toMatchObject({
        actorId: expect.any(String),
        action: expect.any(String),
        entityType: expect.any(String),
        entityId: expect.any(String),
      });
      expect(typeof entry.reason).toBe('string');
      expect(entry.reason.trim().length).toBeGreaterThan(0);
    }
    expect(repositories.audit.rows.map((entry) => entry.action)).toEqual(
      expect.arrayContaining([
        'INSPECTION_COMPLETED',
        'PROPERTY_VERIFIED',
        'DUPLICATE_RESOLVED',
        'REPORT_STATUS_UPDATED',
      ]),
    );
    expect(repositories.trust.records.length).toBeGreaterThan(trustCount);
    expect(repositories.trust.records.map((record) => record.propertyId)).toEqual(
      expect.arrayContaining(['prop-1', 'prop-2']),
    );
  });

  it('enforces inspector and admin roles at the service boundary', async () => {
    const { workflowService, repositories } = setup();
    const before = structuredClone(repositories.property.rows[0]);

    await expect(
      workflowService.verifyProperty(IDS.landlordA, 'prop-1', 'Trying to self-verify.'),
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
    await expect(
      workflowService.completeInspection(IDS.admin, 'insp-1', {
        items: allChecksTrue(),
        notes: 'Not the assigned inspector.',
      }),
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
    expect(repositories.property.rows[0]).toEqual(before);
    expect(repositories.audit.rows).toEqual([]);
  });
});

describe('viewing date projection', () => {
  it('derives preferred fields from real Date values across midnight', async () => {
    const state = seedState();
    state.viewings.push(
      {
        id: 'view-date-evening',
        propertyId: 'prop-1',
        renterId: IDS.renter,
        requestedAt: new Date('2026-12-31T23:45:00.000Z'),
        phone: '0245550100',
        message: 'Evening slot',
        status: 'pending',
        respondedAt: null,
      },
      {
        id: 'view-date-morning',
        propertyId: 'prop-1',
        renterId: IDS.renter,
        requestedAt: new Date('2027-01-01T00:15:00.000Z'),
        phone: '0245550100',
        message: 'Morning slot',
        status: 'pending',
        respondedAt: null,
      },
    );
    const { app } = setup(state);
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.admin);

    const response = await agent.get('/api/viewing-requests');
    expect(response.status).toBe(200);
    const byId = Object.fromEntries(response.body.data.map((row) => [row.id, row]));
    expect(byId['view-date-evening']).toMatchObject({
      preferredDate: '2026-12-31',
      preferredTime: '23:45',
      requestedAt: '2026-12-31T23:45:00.000Z',
    });
    expect(byId['view-date-morning']).toMatchObject({
      preferredDate: '2027-01-01',
      preferredTime: '00:15',
      requestedAt: '2027-01-01T00:15:00.000Z',
    });
  });
});

describe('default repository transaction adapter', () => {
  it('passes { transaction: tx } to Sequelize instead of a raw transaction', async () => {
    const modelCalls = [];
    const fakeModel = {
      async findByPk(id, options) {
        modelCalls.push({ method: 'findByPk', id, options });
        return {
          id,
          async update(values, options) {
            modelCalls.push({ method: 'instance.update', values, options });
            return { id, ...values };
          },
        };
      },
      async findAll(options) {
        modelCalls.push({ method: 'findAll', options });
        return [];
      },
      async create(values, options) {
        modelCalls.push({ method: 'create', values, options });
        return values;
      },
    };
    const repository = modelRepository(fakeModel);
    const tx = { id: 'sequelize-tx' };

    await repository.findById('prop-1', tx);
    await repository.findAll();
    await repository.create({ id: 'new-row' }, tx);
    await repository.update('prop-1', { status: 'verified' }, tx);

    expect(modelCalls.map((call) => call.options)).toEqual([
      { transaction: tx },
      {},
      { transaction: tx },
      { transaction: tx },
      { transaction: tx },
    ]);
    expect(modelCalls[0].options).not.toBe(tx);

    const explicit = { where: { id: 'prop-1' }, transaction: tx };
    await repository.findById('prop-1', null, explicit);
    expect(modelCalls[5].options).toBe(explicit);
  });
});

describe('workflow transaction propagation', () => {
  function completedState() {
    const state = seedState();
    state.inspections.push({
      id: 'insp-3',
      propertyId: 'prop-3',
      inspectorId: IDS.inspector,
      status: 'completed',
      items: allChecksTrue(),
      notes: 'Verified on site.',
      completedAt: '2026-11-07T00:00:00.000Z',
    });
    return state;
  }

  const scenarios = [
    {
      name: 'inspection completion',
      run: (service) =>
        service.completeInspection(IDS.inspector, 'insp-1', {
          items: allChecksTrue(),
          notes: 'All five checks passed.',
          landlordIdSeen: true,
        }),
    },
    {
      name: 'inspection change request',
      run: (service) =>
        service.requestInspectionChanges(IDS.inspector, 'insp-1', { reason: 'Fix the kitchen photo.' }),
    },
    {
      name: 'property verification',
      state: completedState,
      run: (service) => service.verifyProperty(IDS.admin, 'prop-3', 'Inspection passed.'),
    },
    {
      name: 'property rejection',
      state: completedState,
      run: (service) => service.rejectProperty(IDS.admin, 'prop-3', 'Material mismatch.'),
    },
    {
      name: 'duplicate resolution',
      run: (service) => service.resolveDuplicate(IDS.admin, 'dup-1', 'KEEP_BOTH', 'Distinct units.'),
    },
    {
      name: 'high-risk resolution',
      run: (service) => service.resolveHighRisk(IDS.admin, 'prop-1', 'Risk addressed.'),
    },
    {
      name: 'report submission with a property',
      run: (service) =>
        service.submitReport(IDS.renter, {
          propertyId: 'prop-1',
          issueType: 'Misleading listing',
          description: 'Photos differ from the premises.',
          contactEmail: 'renter@example.com',
        }),
    },
    {
      name: 'report status update',
      run: (service) => service.updateReportStatus(IDS.admin, 'rep-1', 'resolved', 'Landlord corrected the listing.'),
    },
  ];

  it('gives every write in each multi-table mutation the same transaction handle', async () => {
    for (const scenario of scenarios) {
      const { workflowService, repositories, transaction, transactionToken } = setup(
        scenario.state ? scenario.state() : seedState(),
      );
      await scenario.run(workflowService);

      const writeCalls = allRepositoryCalls(repositories).filter((call) =>
        ['create', 'update', 'listByProperty'].includes(call.method),
      );
      expect(writeCalls.length, scenario.name).toBeGreaterThan(1);
      expect(
        writeCalls.every((call) => call.options === transactionToken),
        `${scenario.name}: ${JSON.stringify(writeCalls.map((call) => call.method))}`,
      ).toBe(true);
      expect(transaction, scenario.name).toHaveBeenCalledTimes(1);
    }
  });
});

describe('admin list pagination', () => {
  it('paginates duplicate and high-risk lists with the standard fields', async () => {
    const { app } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.admin);

    const duplicates = await agent.get('/api/admin/duplicates?page=1&pageSize=1');
    expect(duplicates.status).toBe(200);
    expect(duplicates.body.pagination).toEqual({ page: 1, pageSize: 1, totalItems: 2, totalPages: 2 });
    expect(duplicates.body.data).toHaveLength(1);

    const secondPage = await agent.get('/api/admin/duplicates?page=2&pageSize=1');
    expect(secondPage.body.data).toHaveLength(1);
    expect(secondPage.body.pagination).toEqual({ page: 2, pageSize: 1, totalItems: 2, totalPages: 2 });

    const highRisk = await agent.get('/api/admin/high-risk?page=1&pageSize=1');
    expect(highRisk.status).toBe(200);
    expect(highRisk.body.pagination).toEqual({ page: 1, pageSize: 1, totalItems: 2, totalPages: 2 });
    expect(highRisk.body.data).toHaveLength(1);
  });

  it('returns the standard empty list shape for admin lists', async () => {
    const state = seedState();
    state.duplicates = state.duplicates.filter(
      (row) => !['open', 'under_review'].includes(row.status),
    );
    state.trustRecords = state.trustRecords.map((row) => ({ ...row, band: 'Low' }));
    const { app } = setup(state);
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.admin);

    const empty = { data: [], pagination: { page: 1, pageSize: 12, totalItems: 0, totalPages: 0 } };
    const duplicates = await agent.get('/api/admin/duplicates');
    expect(duplicates.body).toEqual(empty);
    const highRisk = await agent.get('/api/admin/high-risk');
    expect(highRisk.body).toEqual(empty);
  });
});

describe('trust recomputation on high-risk resolution', () => {
  it('recomputes trust when the property has no inspection record', async () => {
    const state = seedState();
    expect(state.inspections.filter((row) => row.propertyId === 'prop-3')).toHaveLength(0);
    const { workflowService } = setup(state);

    const result = await workflowService.resolveHighRisk(
      IDS.admin,
      'prop-3',
      'No inspection record on file.',
    );

    expect(result.id).toBe('prop-3');
    const latest = state.trustRecords.filter((row) => row.propertyId === 'prop-3').at(-1);
    expect(latest).toMatchObject({ score: 75, band: 'Medium' });
    expect(latest.factors.map((factor) => factor.label)).toContain('Utilities');
    expect(latest.factors.map((factor) => factor.label)).not.toContain('Renter reports');
  });

  it('decrements reportCount for resolved reports and drops the stale report deduction', async () => {
    const state = seedState();
    const property = state.properties.find((row) => row.id === 'prop-1');
    property.inspectedAt = '2026-11-07T00:00:00.000Z';
    property.reportCount = 1;
    const inspection = state.inspections.find((row) => row.propertyId === 'prop-1');
    inspection.items = allChecksTrue();
    state.reports = [
      {
        id: 'rep-open',
        reporterId: IDS.renter,
        propertyId: 'prop-1',
        caseRef: 'RS-CASE-010',
        issueType: 'Misleading listing',
        description: 'Photos differ from the premises.',
        contactEmail: 'renter@example.com',
        evidence: [],
        status: 'awaiting_review',
      },
      {
        id: 'rep-closed',
        reporterId: IDS.otherRenter,
        propertyId: 'prop-1',
        caseRef: 'RS-CASE-011',
        issueType: 'Duplicate listing',
        description: 'Already handled.',
        contactEmail: 'other-renter@example.com',
        evidence: [],
        status: 'resolved',
      },
    ];
    state.trustRecords = [
      {
        id: 'trust-stale',
        propertyId: 'prop-1',
        score: 75,
        band: 'Medium',
        factors: [{ label: 'Renter reports', deduction: 10, detail: '1 unresolved renter report(s)' }],
        assessedAt: '2026-11-28T00:00:00.000Z',
      },
    ];
    const { workflowService, transaction } = setup(state);

    const result = await workflowService.resolveHighRisk(
      IDS.admin,
      'prop-1',
      'Reports reviewed and closed.',
    );

    expect(result.reportCount).toBe(0);
    expect(property.reportCount).toBe(0);
    expect(state.reports.map((row) => row.status)).toEqual(['resolved', 'resolved']);
    const latest = state.trustRecords.filter((row) => row.propertyId === 'prop-1').at(-1);
    expect(latest).toMatchObject({ score: 85, band: 'Low' });
    expect(latest.factors.map((factor) => factor.label)).not.toContain('Renter reports');
    expect(transaction).toHaveBeenCalledTimes(1);
  });
});

describe('report count repair and locked reads', () => {
  it('clears a stale reportCount when no open reports remain', async () => {
    const state = seedState();
    const property = state.properties.find((row) => row.id === 'prop-1');
    property.reportCount = 2;
    property.inspectedAt = '2026-11-07T00:00:00.000Z';
    const inspection = state.inspections.find((row) => row.propertyId === 'prop-1');
    inspection.items = allChecksTrue();
    state.reports = state.reports
      .filter((row) => row.propertyId === 'prop-1')
      .map((row) => ({ ...row, status: 'resolved' }));
    state.trustRecords = [
      {
        id: 'trust-stale',
        propertyId: 'prop-1',
        score: 75,
        band: 'Medium',
        factors: [{ label: 'Renter reports', deduction: 10, detail: '2 unresolved renter report(s)' }],
        assessedAt: '2026-11-28T00:00:00.000Z',
      },
    ];
    const { workflowService, transaction } = setup(state);

    const result = await workflowService.resolveHighRisk(
      IDS.admin,
      'prop-1',
      'Cleared the stale report count.',
    );

    expect(result.reportCount).toBe(0);
    expect(property.reportCount).toBe(0);
    expect(state.reports.every((row) => row.status === 'resolved')).toBe(true);
    const latest = state.trustRecords.filter((row) => row.propertyId === 'prop-1').at(-1);
    expect(latest).toMatchObject({ score: 85, band: 'Low' });
    expect(latest.factors.map((factor) => factor.label)).not.toContain('Renter reports');
    expect(transaction).toHaveBeenCalledTimes(1);
  });

  it('derives an incremented count from a locked in-transaction property read', async () => {
    const state = seedState();
    const property = state.properties.find((row) => row.id === 'prop-1');
    property.reportCount = 0;
    const { workflowService, repositories, transaction, transactionToken } = setup(state);
    const reads = [];
    let concurrentApplied = false;
    repositories.property.findById = async (id, tx, options) => {
      reads.push({ id, tx, options });
      if (options?.lock && !concurrentApplied) {
        concurrentApplied = true;
        property.reportCount = 1;
      }
      return { ...state.properties.find((row) => row.id === id) };
    };

    await workflowService.submitReport(IDS.renter, {
      propertyId: 'prop-1',
      issueType: 'Misleading listing',
      description: 'Photos differ from the premises.',
      contactEmail: 'renter@example.com',
    });

    const locked = reads.filter((call) => call.options?.lock);
    expect(locked).toHaveLength(1);
    expect(locked[0].tx).toBe(transactionToken);
    expect(locked[0].options).toEqual({
      transaction: transactionToken,
      lock: transactionToken.LOCK.UPDATE,
    });
    expect(property.reportCount).toBe(2);
    expect(transaction).toHaveBeenCalledTimes(1);
  });

  it('derives a decremented count from a locked in-transaction property read', async () => {
    const state = seedState();
    const property = state.properties.find((row) => row.id === 'prop-1');
    property.reportCount = 1;
    const { workflowService, repositories, transaction, transactionToken } = setup(state);
    const reads = [];
    let concurrentApplied = false;
    repositories.property.findById = async (id, tx, options) => {
      reads.push({ id, tx, options });
      if (options?.lock && !concurrentApplied) {
        concurrentApplied = true;
        property.reportCount = 2;
      }
      return { ...state.properties.find((row) => row.id === id) };
    };

    await workflowService.updateReportStatus(IDS.admin, 'rep-1', 'resolved', 'Landlord corrected the listing.');

    const locked = reads.filter((call) => call.options?.lock);
    expect(locked).toHaveLength(1);
    expect(locked[0].tx).toBe(transactionToken);
    expect(locked[0].options).toEqual({
      transaction: transactionToken,
      lock: transactionToken.LOCK.UPDATE,
    });
    expect(property.reportCount).toBe(1);
    expect(transaction).toHaveBeenCalledTimes(1);
  });
});

async function agentFor(app, email) {
  const agent = request.agent(app);
  const token = await csrfToken(agent);
  await login(agent, token, email);
  return { agent, token };
}

describe('notifications and moderation outcomes', () => {
  it('tells the other party when a viewing, inspection, decision or report changes', async () => {
    const state = seedState();
    const { workflowService: service, repositories } = setup(state);
    const sent = () => repositories.notification.rows.map(({ userId, type }) => [userId, type]);
    const schedule = { preferredDate: isoDate(4), preferredTime: '10:00' };

    state.properties[0].status = 'verified';
    await service.createViewingRequest(IDS.renter, { propertyId: 'prop-1', phone: '0245550100', ...schedule });
    await service.respondToRequest(IDS.landlordA, 'view-1', 'CONFIRM');
    await service.rescheduleRequest(IDS.renter, 'view-1', schedule);
    await service.cancelRequest(IDS.renter, 'view-1');
    await service.updateReportStatus(IDS.admin, 'rep-1', 'in_review');
    await service.requestInspectionChanges(IDS.inspector, 'insp-2', { reason: 'Clearer photos needed.' });
    await service.rejectProperty(IDS.admin, 'prop-3', 'Ownership could not be confirmed.');

    expect(sent()).toEqual([
      [IDS.landlordA, 'viewing_requested'],
      [IDS.renter, 'viewing_confirmed'],
      [IDS.landlordA, 'viewing_rescheduled'],
      [IDS.landlordA, 'viewing_cancelled'],
      [IDS.renter, 'report_updated'],
      [IDS.landlordB, 'changes_requested'],
      [IDS.landlordA, 'listing_rejected'],
    ]);
    for (const note of repositories.notification.rows) {
      expect(note.title).toBeTruthy();
      expect(note.body).toBeTruthy();
    }
  });

  it('delivers a renter question to the landlord of a verified listing only', async () => {
    const state = seedState();
    const { app, repositories } = setup(state);
    const renter = await agentFor(app, EMAILS.renter);
    const ask = (message) =>
      renter.agent
        .post('/api/viewing-requests/questions')
        .set('X-XSRF-TOKEN', renter.token)
        .send({ propertyId: 'prop-1', message });

    expect((await ask('Is the water constant?')).status).toBe(404);
    state.properties[0].status = 'verified';
    expect((await ask('x')).status).toBe(422);
    expect(repositories.notification.rows).toEqual([]);
    expect((await ask('Is the water constant?')).status).toBe(201);
    expect(repositories.notification.rows[0]).toMatchObject({
      userId: IDS.landlordA,
      type: 'renter_question',
      body: expect.stringContaining('Is the water constant?'),
    });
  });

  it('takes the flagged listing down when a moderator removes one of a duplicate pair', async () => {
    const state = seedState();
    state.properties[1].status = 'verified';
    const { workflowService, repositories } = setup(state);

    await workflowService.resolveDuplicate(IDS.admin, 'dup-1', 'REMOVE_ONE', 'Same premises.');
    expect(state.properties[1]).toMatchObject({ status: 'rejected', duplicateFlag: false });
    expect(state.properties[0].status).not.toBe('rejected');
    expect(repositories.audit.rows.map((row) => row.action)).toContain('PROPERTY_REJECTED');
    expect(repositories.notification.rows.at(-1)).toMatchObject({
      userId: IDS.landlordB,
      type: 'listing_rejected',
    });

    await workflowService.resolveDuplicate(IDS.admin, 'dup-2', 'KEEP_BOTH', 'Different units.');
    expect(state.properties[2].status).toBe('inspection_complete');
  });
});

describe('dashboard workflow support', () => {
  it('hides unverified listings from viewing requests and names the listing in lists', async () => {
    const { app, repositories } = setup();
    const { agent, token } = await agentFor(app, EMAILS.renter);

    const blocked = await agent
      .post('/api/viewing-requests')
      .set('X-XSRF-TOKEN', token)
      .send({
        propertyId: 'prop-1',
        preferredDate: isoDate(2),
        preferredTime: '10:00',
        phone: '0245550100',
      });
    expect(blocked.status).toBe(404);
    expect(repositories.viewing.created).toEqual([]);

    const list = await agent.get('/api/viewing-requests');
    expect(list.body.data[0].property).toEqual({
      id: 'prop-1',
      reference: 'RS-2894',
      title: 'Modern 2-Bedroom Apartment',
      area: 'East Legon',
    });
  });

  it.each([
    ['an advance above the advance policy', { advanceMonths: 24 }],
    ['an open duplicate flag', { duplicateFlag: true }],
  ])('blocks verification for %s', async (_label, override) => {
    const state = seedState();
    Object.assign(state.properties[2], override);
    state.inspections.push({
      id: 'insp-3',
      propertyId: 'prop-3',
      inspectorId: IDS.inspector,
      status: 'completed',
      items: allChecksTrue(),
      notes: 'All checked.',
      completedAt: '2026-11-07T00:00:00.000Z',
    });
    const { app } = setup(state);
    const { agent, token } = await agentFor(app, EMAILS.admin);

    const response = await agent
      .post('/api/admin/properties/prop-3/verify')
      .set('X-XSRF-TOKEN', token)
      .send({});

    expect(response.status).toBe(409);
    expect(state.properties[2].status).toBe('inspection_complete');
  });

  it('does not let an inspector pass policy checks the record contradicts', async () => {
    const state = seedState();
    Object.assign(state.properties[0], { advanceMonths: 24, duplicateFlag: true });
    const { app, repositories } = setup(state);
    const { agent, token } = await agentFor(app, EMAILS.inspector);

    const response = await agent
      .post('/api/inspections/insp-1/complete')
      .set('X-XSRF-TOKEN', token)
      .send({ items: allChecksTrue(), notes: 'All good.', landlordIdSeen: true });

    expect(response.status).toBe(422);
    expect(response.body.error.details).toEqual([
      { field: 'policy', message: 'The listing requests 24 months, above the 6-month advance policy.' },
      { field: 'policy', message: 'This listing has an unresolved duplicate flag.' },
    ]);
    expect(repositories.inspection.updates).toEqual([]);
  });

  it('lets an inspector claim a submitted listing exactly once', async () => {
    const state = seedState();
    state.properties.push(makeProperty({ id: 'prop-4', title: 'New listing', status: 'submitted' }));
    const { app } = setup(state);
    const { agent, token } = await agentFor(app, EMAILS.inspector);

    const queue = await agent.get('/api/inspections/queue');
    expect(queue.status).toBe(200);
    expect(queue.body.data.map((row) => row.id)).toEqual(['prop-4']);

    const claim = () =>
      agent.post('/api/inspections').set('X-XSRF-TOKEN', token).send({ propertyId: 'prop-4' });
    const first = await claim();
    expect(first.status).toBe(201);
    expect(first.body.inspection).toMatchObject({
      propertyId: 'prop-4',
      inspectorId: IDS.inspector,
      status: 'scheduled',
      property: { title: 'New listing', advanceMonths: 6 },
    });
    expect(state.properties[3].status).toBe('inspection_scheduled');

    expect((await claim()).status).toBe(409);
    expect(state.inspections.filter((row) => row.propertyId === 'prop-4')).toHaveLength(1);
    expect((await agent.get('/api/inspections/queue')).body.data).toEqual([]);
    const list = await agent.get('/api/inspections');
    expect(list.body.data.every((row) => row.property?.title)).toBe(true);
  });

  it('denies the inspection queue and claims to a landlord', async () => {
    const { app, repositories } = setup();
    const { agent, token } = await agentFor(app, EMAILS.landlordA);

    expect((await agent.get('/api/inspections/queue')).status).toBe(403);
    const claim = await agent
      .post('/api/inspections')
      .set('X-XSRF-TOKEN', token)
      .send({ propertyId: 'prop-1' });
    expect(claim.status).toBe(403);
    expect(repositories.inspection.created).toEqual([]);
  });

  it('gives the admin chart totals and named moderation records', async () => {
    const { app } = setup();
    const { agent } = await agentFor(app, EMAILS.admin);

    const { body } = await agent.get('/api/admin/overview');

    expect(body.byStatus).toEqual({ inspection_scheduled: 2, inspection_complete: 1 });
    expect(body.byRisk).toEqual({ Low: 1, Medium: 1, High: 1, 'Not assessed': 0 });
    expect(body.pendingVerification[0]).toMatchObject({
      title: 'Affordable 1-Bedroom Hall',
      advanceMonths: 6,
    });
    expect(body.openDuplicates[0].property.title).toBe('Embassy Gardens Annex Flat');
    expect(body.openDuplicates[0].matchedProperty.reference).toBe('RS-2894');
  });
});
