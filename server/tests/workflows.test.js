import bcrypt from 'bcryptjs';
import session from 'express-session';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { createAuthService } from '../services/authService.js';
import { createTrustService } from '../services/trustService.js';
import { createWorkflowService } from '../services/workflowService.js';

const PASSWORD = 'StrongPass1';
const CHECKS = [
  'Premises match the photos',
  'Utilities confirmed',
  'Landlord ID checked',
  'Advance within the 6-month demo policy',
  'No duplicate listing found',
];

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
  const copy = (row) => (row ? { ...row } : null);

  return {
    rows,
    created,
    updates,
    async findById(id) {
      return copy(rows.find((row) => String(row.id) === String(id)));
    },
    async findAll() {
      return rows.map(copy);
    },
    async create(values) {
      const row = {
        id: `${prefix}-${rows.length + 1}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...values,
      };
      rows.push(row);
      created.push(copy(row));
      return copy(row);
    },
    async update(id, values) {
      const row = rows.find((candidate) => String(candidate.id) === String(id));
      if (!row) return null;
      Object.assign(row, values);
      updates.push({ id, values: { ...values } });
      return copy(row);
    },
  };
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
  reportRepository.listByProperty = async (propertyId) =>
    state.reports
      .filter((row) => String(row.propertyId) === String(propertyId))
      .map((row) => ({ ...row }));
  const auditRepository = createRepository(state.auditRecords, 'audit');
  auditRepository.record = async (values) => auditRepository.create(values);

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
  const transaction = vi.fn(async (work) => work());
  const { User, PasswordResetToken } = createFakeModels();
  const userRepository = { async findById(id) { return User.findByPk(id); } };
  const workflowService = createWorkflowService({
    propertyRepository,
    viewingRepository,
    inspectionRepository,
    duplicateRepository,
    reportRepository,
    auditRepository,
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
    repositories: {
      property: propertyRepository,
      viewing: viewingRepository,
      inspection: inspectionRepository,
      duplicate: duplicateRepository,
      report: reportRepository,
      audit: auditRepository,
      trust: trustRepository,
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
    const { app, repositories } = setup();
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

  it('completes a valid inspection with exactly the five policy checks', async () => {
    const { app, state } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await login(agent, token, EMAILS.inspector);

    const response = await agent
      .post('/api/inspections/insp-1/complete')
      .set('X-XSRF-TOKEN', token)
      .send({ items: allChecksTrue(), notes: 'All five checks passed on site.' });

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
    });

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
    });
    await workflowService.verifyProperty(IDS.admin, 'prop-1', 'Inspection complete.');
    await workflowService.resolveDuplicate(
      IDS.admin,
      'dup-1',
      'KEEP_BOTH',
      'Distinct units confirmed.',
    );
    await workflowService.updateReportStatus(IDS.admin, 'rep-1', 'resolved');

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
