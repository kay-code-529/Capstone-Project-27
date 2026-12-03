import session from 'express-session';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { calculateTrust } from '../../shared/trust.js';
import { createApp } from '../app.js';
import { createAuthService } from '../services/authService.js';
import { createPropertyService } from '../services/propertyService.js';
import { createTrustService } from '../services/trustService.js';

const PASSWORD = 'StrongPass1';
const FIXED_NOW = new Date('2026-11-30T00:00:00.000Z');
const OWNER_EMAIL = 'k.mensah@example.com';
const OTHER_EMAIL = 'e.addo@example.com';
const OWNER_ID = 'user-landlord-a';

function makeProperty(overrides = {}) {
  return {
    id: 'prop-1',
    reference: 'RS-2894',
    landlordId: OWNER_ID,
    landlordName: 'K. Mensah',
    landlordIdChecked: true,
    landlordRating: 4.9,
    landlordReviewCount: 14,
    landlordIdNumber: 'GHA-000000000-0',
    passwordHash: 'SHOULD-NOT-LEAK',
    internalNotes: 'private inspection note',
    title: 'Modern 2-Bedroom Apartment',
    type: 'Apartment / Flat',
    area: 'East Legon',
    city: 'Accra',
    region: 'Greater Accra',
    addressLabel: 'Ambassadorial Enclave, East Legon, Accra',
    description: 'Situated in a quiet, well-planned residential enclave off Lagos Avenue.',
    amenities: ['Prepaid ECG Meter', 'Constant Water', 'Gated Compound'],
    monthlyRent: 3200,
    bedrooms: 2,
    bathrooms: 2,
    advanceMonths: 6,
    status: 'verified',
    submittedAt: '2026-11-03T00:00:00.000Z',
    inspectedAt: '2026-11-06T00:00:00.000Z',
    verifiedAt: '2026-11-09T00:00:00.000Z',
    duplicateFlag: false,
    priceOutlier: false,
    reportCount: 0,
    createdAt: FIXED_NOW.toISOString(),
    updatedAt: FIXED_NOW.toISOString(),
    ...overrides,
  };
}

function seedRows() {
  return [
    makeProperty(),
    makeProperty({
      id: 'prop-2',
      reference: 'RS-901',
      landlordId: OWNER_ID,
      landlordName: 'E. Addo',
      landlordIdChecked: false,
      landlordRating: null,
      landlordReviewCount: 0,
      title: 'Embassy Gardens Annex Flat',
      area: 'Cantonments',
      addressLabel: 'Cantonments, Accra',
      monthlyRent: 4500,
      advanceMonths: 24,
      status: 'verified',
      submittedAt: '2026-11-04T00:00:00.000Z',
      inspectedAt: null,
      verifiedAt: null,
      duplicateFlag: true,
      priceOutlier: true,
      reportCount: 1,
      landlord: {
        idNumber: 'GHA-111111111-1',
        passwordHash: 'NESTED-PASSWORD-HASH',
        phone: '0245559999',
      },
    }),
    makeProperty({
      id: 'prop-3',
      reference: 'RS-442',
      title: 'Affordable 1-Bedroom Hall',
      area: 'Madina / Zongo Junction',
      monthlyRent: 1200,
      bedrooms: 1,
      bathrooms: 1,
      advanceMonths: 24,
      status: 'draft',
      submittedAt: null,
      inspectedAt: null,
      verifiedAt: null,
      landlordIdChecked: false,
      priceOutlier: false,
    }),
    makeProperty({
      id: 'prop-4',
      reference: 'RS-2895',
      title: 'Dzorwulu Green Court',
      area: 'Dzorwulu',
      monthlyRent: 3800,
      status: 'verified',
      verifiedAt: null,
      landlordIdChecked: true,
      inspectedAt: '2026-11-07T00:00:00.000Z',
      duplicateFlag: false,
      priceOutlier: false,
    }),
  ];
}

function createFakePropertyRepository(rows) {
  const updates = [];
  const created = [];
  let nextId = rows.length + 1;

  return {
    updates,
    created,
    async findAll() {
      return rows.map((row) => ({ ...row }));
    },
    async findById(id) {
      const row = rows.find((candidate) => candidate.id === id);
      return row ? { ...row } : null;
    },
    async create(values) {
      const row = {
        id: `prop-${nextId++}`,
        createdAt: FIXED_NOW.toISOString(),
        updatedAt: FIXED_NOW.toISOString(),
        ...values,
      };
      rows.push(row);
      created.push(row);
      return { ...row };
    },
    async update(id, values) {
      const row = rows.find((candidate) => candidate.id === id);
      if (!row) return null;
      Object.assign(row, values);
      updates.push({ id, values: { ...values } });
      return { ...row };
    },
  };
}

function createFakeTrustRepository() {
  const records = [];
  return {
    records,
    async latest(propertyId) {
      const matches = records.filter((record) => record.propertyId === propertyId);
      return matches.length ? { ...matches[matches.length - 1] } : null;
    },
    async record(values) {
      const record = { id: `trust-${records.length + 1}`, ...values };
      records.push(record);
      return { ...record };
    },
  };
}

function createFakeInspectionRepository() {
  const inspections = {
    'prop-1': { id: 'inspection-1', propertyId: 'prop-1', items: { utilitiesConfirmed: true } },
    'prop-4': { id: 'inspection-4', propertyId: 'prop-4', items: { utilitiesConfirmed: true } },
  };
  return {
    async latest(propertyId) {
      return inspections[propertyId] ? { ...inspections[propertyId] } : null;
    },
  };
}

function createFakeRelatedRepository(rows) {
  return {
    async listByProperty(propertyId) {
      return rows.filter((row) => row.propertyId === propertyId).map((row) => ({ ...row }));
    },
  };
}

function createFakeUserModel() {
  const users = [];
  return {
    users,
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
      return users.find((user) => user.id === id) ?? null;
    },
    async create(values) {
      const user = {
        id: `user-${users.length + 1}`,
        status: 'active',
        createdAt: FIXED_NOW.toISOString(),
        updatedAt: FIXED_NOW.toISOString(),
        ...values,
      };
      users.push(user);
      return user;
    },
    async update(values, { where }) {
      const user = users.find((candidate) => candidate.id === where.id);
      if (!user) return [0];
      Object.assign(user, values);
      return [1];
    },
  };
}

function createFakeTokenModel() {
  const tokens = [];
  return {
    tokens,
    scope() {
      return this;
    },
    unscoped() {
      return this;
    },
    async create(values) {
      const token = { id: `token-${tokens.length + 1}`, usedAt: null, ...values };
      tokens.push(token);
      return token;
    },
    async findOne({ where }) {
      return tokens.find((token) => token.tokenHash === where.tokenHash) ?? null;
    },
    async update(values, { where }) {
      const token = tokens.find((candidate) => candidate.id === where.id);
      if (!token) return [0];
      Object.assign(token, values);
      return [1];
    },
  };
}

function setup(rows = seedRows(), media = []) {
  const propertyRepository = createFakePropertyRepository(rows);
  const trustRepository = createFakeTrustRepository();
  const trustService = createTrustService({ trustRepository, now: () => FIXED_NOW });
  const User = createFakeUserModel();
  const propertyService = createPropertyService({
    propertyRepository,
    trustService,
    userRepository: { findById: (id) => User.findByPk(id) },
    inspectionRepository: createFakeInspectionRepository(),
    mediaRepository: createFakeRelatedRepository([
      {
        id: 'media-1',
        propertyId: 'prop-2',
        kind: 'photo',
        storageKey: 'private/secret-storage-key',
        originalName: 'front.jpg',
        mimeType: 'image/jpeg',
        altText: 'Balcony',
      },
      {
        id: 'media-2',
        propertyId: 'prop-2',
        kind: 'id_document',
        storageKey: 'private/id-storage-key',
        originalName: 'ghana-card-e-addo.pdf',
        mimeType: 'application/pdf',
      },
      ...media,
    ]),
    reviewRepository: createFakeRelatedRepository([
      {
        id: 'review-1',
        propertyId: 'prop-2',
        userId: 'user-renter',
        authorLabel: 'Kwesi A.',
        rating: 4.9,
        body: 'Smooth process and true to the photos.',
        status: 'published',
      },
    ]),
    now: () => FIXED_NOW,
  });
  const authService = createAuthService({
    User,
    PasswordResetToken: createFakeTokenModel(),
  });
  const app = createApp({
    authService,
    propertyService,
    sessionStore: new session.MemoryStore(),
  });

  return { app, rows, propertyRepository, trustRepository, propertyService, authService };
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

async function registerUser(agent, token, email, role, fullName) {
  const response = await agent
    .post('/api/auth/register')
    .set('X-XSRF-TOKEN', token)
    .send({
      fullName,
      email,
      phone: '0245550100',
      password: PASSWORD,
      confirmPassword: PASSWORD,
      role,
    });
  expect(response.status).toBe(201);
  return response.body.user;
}

async function loginUser(agent, token, email) {
  const response = await agent
    .post('/api/auth/login')
    .set('X-XSRF-TOKEN', token)
    .send({ email, password: PASSWORD });
  expect(response.status).toBe(200);
  return response.body.user;
}

describe('property discovery API', () => {
  it('paginates and filters listings on the server', async () => {
    const { app } = setup();

    const firstPage = await request(app).get(
      '/api/properties?minPrice=3000&bedrooms=2&sort=price_desc&page=1&pageSize=1',
    );
    const secondPage = await request(app).get(
      '/api/properties?minPrice=3000&bedrooms=2&sort=price_desc&page=2&pageSize=1',
    );
    const area = await request(app).get('/api/properties?area=Cantonments');
    const query = await request(app).get('/api/properties?query=Embassy');
    const inspected = await request(app).get('/api/properties?verification=inspected');
    const lowRisk = await request(app).get('/api/properties?maxRisk=low');

    expect(firstPage.status).toBe(200);
    expect(firstPage.body.pagination).toEqual({
      page: 1,
      pageSize: 1,
      totalItems: 3,
      totalPages: 3,
    });
    expect(firstPage.body.data.map((item) => item.title)).toEqual([
      'Embassy Gardens Annex Flat',
    ]);
    expect(secondPage.body.data.map((item) => item.title)).toEqual(['Dzorwulu Green Court']);
    expect(area.body.data.map((item) => item.id)).toEqual(['prop-2']);
    expect(query.body.data.map((item) => item.id)).toEqual(['prop-2']);
    expect(inspected.body.data.map((item) => item.id)).toEqual(['prop-1', 'prop-4']);
    expect(lowRisk.body.data.map((item) => item.id)).toEqual(['prop-1', 'prop-4']);
  });

  it('accepts several areas and checks at once, and treats four bedrooms as four or more', async () => {
    const rows = seedRows();
    rows[0].bedrooms = 5;
    const { app } = setup(rows);
    const ids = async (query) => {
      const { status, body } = await request(app).get('/api/properties').query(query);
      expect(status).toBe(200);
      return body.data.map((row) => row.id);
    };
    expect(await ids({ area: 'East Legon,Cantonments' })).toEqual(['prop-1', 'prop-2']);
    expect(await ids({ verification: 'inspected,id_checked' })).toEqual(['prop-1', 'prop-4']);
    expect(await ids({ bedrooms: 4 })).toEqual(['prop-1']);
    const bad = await request(app).get('/api/properties').query({ verification: 'inspected,nope' });
    expect(bad.status).toBe(422);
  });

  it('sorts newest chronologically when Sequelize rows carry Date objects', async () => {
    const weekdayDates = [
      '2026-12-10T00:00:00.000Z', // Thursday
      '2026-12-09T00:00:00.000Z', // Wednesday
      '2026-12-08T00:00:00.000Z', // Tuesday
      '2026-12-07T00:00:00.000Z', // Monday
    ];
    const rows = seedRows().map((row, index) => ({
      ...row,
      createdAt: new Date(weekdayDates[index]),
    }));
    expect(rows[0].createdAt).toBeInstanceOf(Date);
    const { app } = setup(rows);

    const response = await request(app).get('/api/properties?sort=newest');

    expect(response.status).toBe(200);
    expect(response.body.data.map((item) => item.id)).toEqual([
      'prop-1',
      'prop-2',
      'prop-4',
    ]);
  });

  it('sorts ISO-string createdAt values chronologically for newest', async () => {
    const isoDates = [
      '2026-12-08T00:00:00.000Z',
      '2026-12-10T00:00:00.000Z',
      '2026-12-07T00:00:00.000Z',
      '2026-12-09T00:00:00.000Z',
    ];
    const rows = seedRows().map((row, index) => ({ ...row, createdAt: isoDates[index] }));
    const { app } = setup(rows);

    const response = await request(app).get('/api/properties?sort=newest');

    expect(response.status).toBe(200);
    expect(response.body.data.map((item) => item.id)).toEqual([
      'prop-2',
      'prop-4',
      'prop-1',
    ]);
  });

  it('returns a well-formed empty page instead of an error', async () => {
    const { app } = setup();

    const response = await request(app).get('/api/properties?area=NonExistent');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
    expect(response.body.pagination).toEqual({
      page: 1,
      pageSize: 12,
      totalItems: 0,
      totalPages: 0,
    });
  });

  it('hides every non-verified listing from public read paths', async () => {
    const rows = seedRows();
    rows.push(
      makeProperty({ id: 'prop-5', reference: 'RS-777', title: 'Rejected Listing', status: 'rejected' }),
      makeProperty({ id: 'prop-6', reference: 'RS-778', title: 'Submitted Listing', status: 'submitted' }),
      makeProperty({
        id: 'prop-7',
        reference: 'RS-779',
        title: 'In-Review Listing',
        status: 'inspection_complete',
      }),
    );
    const { app } = setup(rows);

    const list = await request(app).get('/api/properties?pageSize=50');

    expect(list.status).toBe(200);
    expect(list.body.data.map((item) => item.id)).toEqual(['prop-1', 'prop-2', 'prop-4']);
    for (const propertyId of ['prop-3', 'prop-5', 'prop-6', 'prop-7']) {
      for (const suffix of ['', '/timeline', '/trust-report']) {
        const response = await request(app).get(`/api/properties/${propertyId}${suffix}`);
        expect(response.status).toBe(404);
        expect(response.body.error.code).toBe('NOT_FOUND');
      }
    }
  });

  it('returns facet counts over the full public set rather than one page', async () => {
    const { app } = setup();

    const response = await request(app).get('/api/properties?page=1&pageSize=1');

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.facets.areas).toEqual(
      expect.arrayContaining([
        { value: 'Cantonments', count: 1 },
        { value: 'East Legon', count: 1 },
        { value: 'Dzorwulu', count: 1 },
      ]),
    );
    expect(response.body.facets.areas.map((area) => area.value)).not.toContain(
      'Madina / Zongo Junction',
    );
    expect(response.body.facets.types['Apartment / Flat']).toBe(3);
  });

  it('rejects invalid query values with 422 details and no value echo', async () => {
    const { app } = setup();
    const invalidPrice = 'not-a-price';

    const response = await request(app).get(
      `/api/properties?minPrice=${invalidPrice}&page=0`,
    );

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_FAILED');
    expect(response.body.error.details.map((detail) => detail.field)).toEqual(
      expect.arrayContaining(['minPrice', 'page']),
    );
    expect(response.text).not.toContain(invalidPrice);
    expect(response.text).not.toMatch(/stack|at Object\./i);
  });

  it('serves a public verification timeline with grounded labels and notes', async () => {
    const { app } = setup();

    const response = await request(app).get('/api/properties/prop-1/timeline');

    expect(response.status).toBe(200);
    expect(response.body.steps).toEqual([
      { label: 'Submitted', date: '2026-11-03T00:00:00.000Z', note: 'Digital intake complete', done: true },
      { label: 'Inspected', date: '2026-11-06T00:00:00.000Z', note: 'On-site field audit conducted', done: true },
      { label: 'Verified', date: '2026-11-09T00:00:00.000Z', note: 'Compliance checked', done: true },
    ]);
  });
});

describe('explainable trust API', () => {
  it('returns factors whose deductions reconcile with the score and carry reasons', async () => {
    const { app, rows } = setup();
    const risky = rows.find((row) => row.id === 'prop-2');
    const expected = calculateTrust({
      ...risky,
      landlord: { idChecked: risky.landlordIdChecked },
      inspection: { items: { utilitiesConfirmed: false } },
    });

    const response = await request(app).get('/api/properties/prop-2/trust-report');

    expect(response.status).toBe(200);
    expect(response.body.score).toBe(expected.score);
    expect(response.body.band).toBe(expected.band);
    expect(response.body.factors).toEqual(expected.factors);
    expect(response.body.factors.length).toBeGreaterThan(0);
    for (const factor of response.body.factors) {
      expect(factor).toHaveProperty('label');
      expect(factor).toHaveProperty('deduction');
      expect(Number.isInteger(factor.deduction)).toBe(true);
      expect(factor.deduction).toBeGreaterThan(0);
      expect(typeof factor.detail).toBe('string');
      expect(factor.detail.trim().length).toBeGreaterThan(0);
    }
    const totalDeduction = response.body.factors.reduce(
      (total, factor) => total + factor.deduction,
      0,
    );
    expect(response.body.score).toBe(Math.max(0, 100 - totalDeduction));
  });
});

describe('property ownership and public-safe output', () => {
  it('exposes only public-safe fields on detail responses', async () => {
    const { app } = setup();

    const response = await request(app).get('/api/properties/prop-2');

    expect(response.status).toBe(200);
    expect(response.body.id).toBe('prop-2');
    expect(response.body.title).toBe('Embassy Gardens Annex Flat');
    expect(response.body).not.toHaveProperty('landlordId');
    expect(response.body).not.toHaveProperty('passwordHash');
    expect(response.body).not.toHaveProperty('internalNotes');
    expect(response.body.landlord).toEqual({
      name: 'E. Addo',
      idChecked: false,
      rating: null,
      reviewCount: 0,
    });
    expect(response.body.media).toHaveLength(1);
    expect(response.body.media[0]).not.toHaveProperty('storageKey');
    expect(response.body.images).toEqual([{ src: '/api/uploads/media-1', alt: 'Balcony' }]);
    expect(response.body.isSample).toBe(false);
    expect(response.body.reviews[0]).not.toHaveProperty('userId');
    for (const secret of [
      'GHA-000000000-0',
      'GHA-111111111-1',
      'SHOULD-NOT-LEAK',
      'NESTED-PASSWORD-HASH',
      'private/secret-storage-key',
      'private/id-storage-key',
      'ghana-card-e-addo.pdf',
      'private inspection note',
      '0245559999',
    ]) {
      expect(response.text).not.toContain(secret);
    }
  });

  it('returns 403 and changes nothing when another landlord patches a property', async () => {
    const { app, rows, propertyRepository, trustRepository } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await registerUser(agent, token, OWNER_EMAIL, 'landlord', 'K. Mensah');
    await registerUser(agent, token, OTHER_EMAIL, 'landlord', 'E. Addo');
    await loginUser(agent, token, OTHER_EMAIL);
    const before = structuredClone(rows);

    const response = await agent
      .patch('/api/properties/prop-1')
      .set('X-XSRF-TOKEN', token)
      .send({ title: 'Changed by another landlord', status: 'submitted' });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
    expect(rows).toEqual(before);
    expect(propertyRepository.updates).toEqual([]);
    expect(trustRepository.records).toEqual([]);
  });

  it('does not let a landlord set VERIFIED through the listing state machine', async () => {
    const { app, rows, propertyRepository } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    await registerUser(agent, token, OWNER_EMAIL, 'landlord', 'K. Mensah');
    await loginUser(agent, token, OWNER_EMAIL);
    const before = structuredClone(rows);

    const response = await agent
      .patch('/api/properties/prop-4')
      .set('X-XSRF-TOKEN', token)
      .send({ status: 'verified' });

    expect([403, 422]).toContain(response.status);
    expect(response.body.error.code).toMatch(/FORBIDDEN|VALIDATION_FAILED/);
    expect(rows).toEqual(before);
    expect(propertyRepository.updates).toEqual([]);
  });

  it('creates a landlord-owned property and refreshes its trust assessment', async () => {
    const { app, propertyRepository, trustRepository } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    const owner = await registerUser(agent, token, OWNER_EMAIL, 'landlord', 'K. Mensah');
    await loginUser(agent, token, OWNER_EMAIL);

    const response = await agent
      .post('/api/properties')
      .set('X-XSRF-TOKEN', token)
      .send({
        title: 'Charity Court Studio Residence',
        type: 'Studio / Chamber & Hall',
        area: 'East Legon',
        monthlyRent: 3200,
        bedrooms: 1,
        bathrooms: 1,
        advanceMonths: 6,
        landlordName: 'Someone Else',
      });

    expect(response.status).toBe(201);
    expect(response.body.status).toBe('draft');
    expect(response.body.reference).toMatch(/^RS-[0-9A-F]{8}$/);
    expect(response.body.landlord.name).toBe('K. Mensah');
    expect(propertyRepository.created).toHaveLength(1);
    expect(propertyRepository.created[0].landlordId).toBe(owner.id);
    expect(trustRepository.records).toHaveLength(1);
    // A new listing has no inspection, ID check or utility check yet.
    expect(trustRepository.records[0]).toMatchObject({
      propertyId: response.body.id,
      score: 55,
      band: 'High',
    });
  });
});

describe('property route security', () => {
  it('requires CSRF and a session for unsafe property routes', async () => {
    const { app } = setup();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    const payload = {
      title: 'Charity Court Studio Residence',
      type: 'Studio / Chamber & Hall',
      monthlyRent: 3200,
      bedrooms: 1,
      bathrooms: 1,
      advanceMonths: 6,
    };

    const missingCsrf = await agent.post('/api/properties').send(payload);
    const missingSession = await agent
      .post('/api/properties')
      .set('X-XSRF-TOKEN', token)
      .send(payload);

    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.body.error.code).toBe('CSRF_FAILED');
    expect(missingSession.status).toBe(401);
    expect(missingSession.body.error.code).toBe('UNAUTHENTICATED');

    await registerUser(agent, token, OWNER_EMAIL, 'landlord', 'K. Mensah');
    await loginUser(agent, token, OWNER_EMAIL);
    const authenticated = await agent
      .post('/api/properties')
      .set('X-XSRF-TOKEN', token)
      .send(payload);
    const me = await agent.get('/api/auth/me');

    expect(authenticated.status).toBe(201);
    expect(me.status).toBe(200);
    expect(me.body.user.role).toBe('LANDLORD');
  });
});

describe('landlord listing reads', () => {
  it('lists only owned listings in every status and hides other landlords', async () => {
    const rows = seedRows();
    const { app } = setup(rows);
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    const owner = await registerUser(agent, token, OWNER_EMAIL, 'landlord', 'K. Mensah');
    await loginUser(agent, token, OWNER_EMAIL);
    const other = rows.find((row) => row.status === 'verified');
    for (const row of rows) row.landlordId = 'someone-else';
    const mine = rows.find((row) => row !== other);
    Object.assign(mine, { landlordId: owner.id, status: 'draft' });

    const list = await agent.get('/api/properties/mine');
    expect(list.status).toBe(200);
    expect(list.body.data.map((row) => row.id)).toEqual([mine.id]);
    expect(list.body.pagination.totalItems).toBe(1);

    const detail = await agent.get(`/api/properties/mine/${mine.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body).toMatchObject({ id: mine.id, status: 'draft', inspectionNotes: null });
    expect((await agent.get(`/api/properties/mine/${other.id}`)).status).toBe(404);
    expect((await request(app).get('/api/properties/mine')).status).toBe(401);
  });
});

describe('listing integrity', () => {
  async function landlord(rows, media) {
    const context = setup(rows, media);
    const agent = request.agent(context.app);
    const token = await csrfToken(agent);
    const owner = await registerUser(agent, token, OWNER_EMAIL, 'landlord', 'K. Mensah');
    await loginUser(agent, token, OWNER_EMAIL);
    for (const row of rows) row.landlordId = owner.id;
    const patch = (id, body) =>
      agent.patch(`/api/properties/${id}`).set('X-XSRF-TOKEN', token).send(body);
    return { ...context, agent, token, patch };
  }
  const photos = (propertyId, count) =>
    Array.from({ length: count }, (_, index) => ({
      id: `photo-${index}`,
      propertyId,
      kind: 'photo',
      storageKey: `key-${index}.jpg`,
    }));

  it('shows the first photo on list cards and marks only seeded records as samples', async () => {
    const rows = seedRows();
    rows[0].id = '00000000-1234-4000-a000-000000000001';
    const { app } = setup(rows, [
      {
        id: 'seeded',
        propertyId: rows[0].id,
        kind: 'photo',
        storageKey: 'demo/RS-2894/samples/modern-two-bedroom.jpg',
        altText: 'Sample photo',
      },
    ]);
    const { body } = await request(app).get('/api/properties');
    const seeded = body.data.find((row) => row.id === rows[0].id);
    const real = body.data.find((row) => row.id === 'prop-2');
    expect(seeded).toMatchObject({
      isSample: true,
      images: [{ src: '/assets/samples/modern-two-bedroom.jpg', alt: 'Sample photo' }],
    });
    expect(real).toMatchObject({
      isSample: false,
      images: [{ src: '/api/uploads/media-1', alt: 'Balcony' }],
    });
  });

  it('keeps a listing locked once it has been sent for review or verified', async () => {
    const rows = seedRows();
    const { patch, propertyRepository } = await landlord(rows);
    for (const status of ['verified', 'submitted', 'inspection_scheduled', 'inspection_complete']) {
      rows[0].status = status;
      const response = await patch('prop-1', { monthlyRent: 9999, advanceMonths: 24 });
      expect(response.status, status).toBe(409);
      expect(response.body.error.code).toBe('INVALID_STATE');
    }
    expect(propertyRepository.updates).toEqual([]);
    rows[0].status = 'changes_requested';
    expect((await patch('prop-1', { monthlyRent: 3100 })).status).toBe(200);
  });

  it('needs four photos before a listing can be sent for inspection', async () => {
    const rows = seedRows();
    const { agent, token, patch } = await landlord(rows, photos('prop-3', 3));

    const direct = await agent.post('/api/properties').set('X-XSRF-TOKEN', token).send({
      title: 'No photos yet',
      type: 'Apartment / Flat',
      monthlyRent: 3200,
      bedrooms: 1,
      bathrooms: 1,
      advanceMonths: 6,
      status: 'submitted',
    });
    expect(direct.status).toBe(422);

    const early = await patch('prop-3', { status: 'submitted' });
    expect(early.status).toBe(422);
    expect(early.body.error.details[0].field).toBe('photos');
    expect(rows[2].status).toBe('draft');
  });

  it('accepts a submission with four photos', async () => {
    const rows = seedRows();
    const { patch } = await landlord(rows, photos('prop-3', 4));
    const response = await patch('prop-3', { status: 'submitted' });
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('submitted');
  });

  it('never lets the general update route verify a listing, even for an admin', async () => {
    const rows = seedRows();
    rows[0].status = 'inspection_complete';
    const { propertyService, propertyRepository } = setup(rows);
    await expect(
      propertyService.updateProperty({ id: 'a', role: 'ADMIN' }, 'prop-1', { status: 'verified' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(propertyRepository.updates).toEqual([]);
  });
});

describe('listing star ratings', () => {
  function ratingApp() {
    const calls = [];
    const reviewService = {
      async getOwnReview(userId, propertyId) {
        calls.push(['mine', userId, propertyId]);
        return { eligible: true, review: null };
      },
      async submitReview(userId, propertyId, input) {
        calls.push(['submit', userId, propertyId, input]);
        return { review: { id: 'review-new', rating: input.rating, body: input.body }, created: true };
      },
    };
    const base = setup();
    const app = createApp({
      authService: base.authService,
      propertyService: base.propertyService,
      reviewService,
      sessionStore: new session.MemoryStore(),
    });
    return { app, calls };
  }

  it('reports the average of rated reviews on the public detail', async () => {
    const { app } = setup();
    const response = await request(app).get('/api/properties/prop-2');

    expect(response.status).toBe(200);
    expect(response.body.ratingSummary).toEqual({ average: 4.9, count: 1 });
    expect(response.body.reviews[0].userId).toBeUndefined();
  });

  it('lets only a signed-in renter rate, with a 1 to 5 star rating and a comment', async () => {
    const { app, calls } = ratingApp();
    const agent = request.agent(app);
    const token = await csrfToken(agent);
    const review = { rating: 5, body: 'Exactly like the photos and the meter worked.' };

    const anonymous = await agent.post('/api/properties/prop-1/reviews').set('X-XSRF-TOKEN', token).send(review);
    expect(anonymous.status).toBe(401);

    await registerUser(agent, token, OWNER_EMAIL, 'landlord', 'K. Mensah');
    await loginUser(agent, token, OWNER_EMAIL);
    const landlord = await agent.post('/api/properties/prop-1/reviews').set('X-XSRF-TOKEN', token).send(review);
    expect(landlord.status).toBe(403);
    await agent.post('/api/auth/logout').set('X-XSRF-TOKEN', token);

    await registerUser(agent, token, 'renter@example.com', 'renter', 'Ama Mensah');
    await loginUser(agent, token, 'renter@example.com');
    for (const bad of [{ ...review, rating: 0 }, { ...review, rating: 4.5 }, { ...review, body: 'short' }]) {
      const refused = await agent.post('/api/properties/prop-1/reviews').set('X-XSRF-TOKEN', token).send(bad);
      expect(refused.status).toBe(422);
    }
    expect(calls).toEqual([]);

    const accepted = await agent.post('/api/properties/prop-1/reviews').set('X-XSRF-TOKEN', token).send(review);
    expect(accepted.status).toBe(201);
    expect(accepted.body.review).toMatchObject({ rating: 5 });
    const mine = await agent.get('/api/properties/prop-1/reviews/mine');
    expect(mine.status).toBe(200);
    expect(mine.body).toEqual({ eligible: true, review: null });
    expect(calls.map(([kind]) => kind)).toEqual(['submit', 'mine']);
  });
});
