import { describe, expect, it } from 'vitest';
import { createBrowserBackend, SESSION_KEY } from './backend.js';
import { STORAGE_KEY } from './localDb.js';
import { createHash } from './shims/crypto.js';
import { INSPECTION_CHECKS } from '../../shared/inspection.js';

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  };
}

const PASSWORD = 'StrongPass1';
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const WEBM = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]);

function upload(kind, name, bytes, type, propertyId) {
  const form = new FormData();
  form.append('kind', kind);
  if (propertyId) form.append('propertyId', propertyId);
  form.append('file', new File([bytes], name, { type }));
  return form;
}

function account(overrides = {}) {
  return {
    fullName: 'Ama Mensah',
    email: 'ama@example.com',
    phone: '0245550100',
    password: PASSWORD,
    confirmPassword: PASSWORD,
    role: 'RENTER',
    ...overrides,
  };
}

async function signUpAndIn(backend, overrides) {
  const details = account(overrides);
  const [created] = await backend.request('POST', '/api/auth/register', { body: details });
  expect(created).toBe(201);
  const [status, body] = await backend.request('POST', '/api/auth/login', {
    body: { email: details.email, password: details.password },
  });
  expect(status).toBe(200);
  return body.user;
}

describe('browser storage backend', () => {
  it('hashes like node:crypto', () => {
    expect(createHash('sha256').update('abc').digest('hex')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  it('starts with the labelled sample listings', async () => {
    const backend = createBrowserBackend({ storage: memoryStorage() });
    const [status, body] = await backend.request('GET', '/api/properties?pageSize=50');
    expect(status).toBe(200);
    expect(body.data.length).toBeGreaterThan(0);
    expect(body.data.every((item) => String(item.status).toLowerCase() === 'verified')).toBe(true);
  });

  it('signs up, signs in and keeps the password out of storage and responses', async () => {
    const storage = memoryStorage();
    const backend = createBrowserBackend({ storage });
    const user = await signUpAndIn(backend);
    expect(user).toMatchObject({ email: 'ama@example.com', role: 'RENTER' });
    expect(user.passwordHash).toBeUndefined();

    const [status, me] = await backend.request('GET', '/api/auth/me');
    expect(status).toBe(200);
    expect(me.user.id).toBe(user.id);
    expect(storage.getItem(STORAGE_KEY)).not.toContain(PASSWORD);

    await backend.request('POST', '/api/auth/logout');
    expect(storage.getItem(SESSION_KEY)).toBeNull();
    expect((await backend.request('GET', '/api/auth/me'))[0]).toBe(401);
  });

  it('keeps data after the page reloads', async () => {
    const storage = memoryStorage();
    await signUpAndIn(createBrowserBackend({ storage }));
    const reloaded = createBrowserBackend({ storage });
    const [status] = await reloaded.request('GET', '/api/auth/me');
    expect(status).toBe(200);
  });

  it('applies the server validation and role rules', async () => {
    const backend = createBrowserBackend({ storage: memoryStorage() });
    const [invalid, problem] = await backend.request('POST', '/api/auth/register', {
      body: account({ password: 'short', confirmPassword: 'short' }),
    });
    expect(invalid).toBe(422);
    expect(problem.error.code).toBe('VALIDATION_FAILED');

    expect((await backend.request('GET', '/api/admin/overview'))[0]).toBe(401);
    await signUpAndIn(backend);
    const [forbidden, denied] = await backend.request('GET', '/api/admin/overview');
    expect(forbidden).toBe(403);
    expect(denied.error.code).toBe('FORBIDDEN');
  });

  it('lets this browser create staff accounts, since nobody else can', async () => {
    const backend = createBrowserBackend({ storage: memoryStorage() });
    await signUpAndIn(backend, { email: 'admin@example.com', role: 'ADMIN' });
    const [status, overview] = await backend.request('GET', '/api/admin/overview');
    expect(status).toBe(200);
    expect(overview).toBeTruthy();
  });

  it('runs a landlord listing through inspection, with evidence, to verification', async () => {
    const storage = memoryStorage();
    const backend = createBrowserBackend({ storage });
    await signUpAndIn(backend, { email: 'kofi@example.com', role: 'LANDLORD' });
    const [created, listing] = await backend.request('POST', '/api/properties', {
      body: {
        title: 'Two-bedroom flat near the market',
        type: 'Apartment',
        area: 'Ayeduase',
        city: 'Kumasi',
        region: 'Ashanti',
        monthlyRent: 1800,
        bedrooms: 2,
        bathrooms: 1,
        advanceMonths: 6,
      },
    });
    expect(created).toBe(201);
    const { id } = listing;
    expect(id).toBeTruthy();

    // Submitting needs at least four photos, as on the server.
    const [early] = await backend.request('PATCH', `/api/properties/${id}`, { body: { status: 'submitted' } });
    expect(early).toBe(422);
    for (let i = 0; i < 4; i += 1) {
      const form = new FormData();
      form.append('kind', 'photo');
      form.append('propertyId', id);
      form.append('file', new File([PNG], `room-${i}.png`, { type: 'image/png' }));
      expect((await backend.request('POST', '/api/uploads', { body: form }))[0]).toBe(201);
    }

    const [submitted] = await backend.request('PATCH', `/api/properties/${id}`, { body: { status: 'submitted' } });
    expect(submitted).toBe(200);
    await backend.request('POST', '/api/auth/logout');

    await signUpAndIn(backend, { email: 'inspector@example.com', role: 'INSPECTOR' });
    const [status, queue] = await backend.request('GET', '/api/inspections/queue?pageSize=50');
    expect(status).toBe(200);
    expect(JSON.stringify(queue)).toContain(id);

    const [claimed, { inspection }] = await backend.request('POST', '/api/inspections', { body: { propertyId: id } });
    expect(claimed).toBe(201);
    const [stored, { media: evidence }] = await backend.request('POST', '/api/uploads', {
      body: upload('evidence', 'meter.png', PNG, 'image/png'),
    });
    expect(stored).toBe(201);
    const items = Object.fromEntries(INSPECTION_CHECKS.map(({ key }) => [key, true]));

    // The inspector must confirm the landlord's ID was seen in person.
    const [noId, problem] = await backend.request('POST', `/api/inspections/${inspection.id}/complete`, {
      body: { items, notes: 'All checks done on site.' },
    });
    expect(noId).toBe(422);
    expect(problem.error.details.map((detail) => detail.field)).toContain('landlordIdSeen');

    const [done, completed] = await backend.request('POST', `/api/inspections/${inspection.id}/complete`, {
      body: { items, notes: 'All checks done on site.', landlordIdSeen: true, evidence: [{ mediaId: evidence.id, label: 'meter.png' }] },
    });
    expect(done).toBe(200);
    expect(completed.inspection.landlordIdSeen).toBe(true);
    expect(completed.inspection.evidence).toEqual([expect.objectContaining({ mediaId: evidence.id, label: 'meter.png' })]);
    await backend.request('POST', '/api/auth/logout');

    await signUpAndIn(backend, { email: 'admin@example.com', role: 'ADMIN' });
    const [verified, result] = await backend.request('POST', `/api/admin/properties/${id}/verify`, { body: {} });
    expect(verified).toBe(200);
    expect(result.property.status).toBe('verified');
  });

  it('stores a landlord video tour and refuses a video that is not one', async () => {
    const backend = createBrowserBackend({ storage: memoryStorage() });
    await signUpAndIn(backend, { email: 'kofi@example.com', role: 'LANDLORD' });
    const [ok, { media }] = await backend.request('POST', '/api/uploads', { body: upload('video', 'tour.webm', WEBM, 'video/webm') });
    expect(ok).toBe(201);
    expect(media).toMatchObject({ kind: 'video', mimeType: 'video/webm' });
    const [refused] = await backend.request('POST', '/api/uploads', { body: upload('video', 'tour.webm', PNG, 'video/webm') });
    expect(refused).toBeGreaterThanOrEqual(400);
  });

  it('hands back the reset link, since a browser cannot send email', async () => {
    const backend = createBrowserBackend({ storage: memoryStorage() });
    await signUpAndIn(backend);
    const [accepted, body] = await backend.request('POST', '/api/auth/password-reset/request', {
      body: { email: 'ama@example.com' },
    });
    expect(accepted).toBe(202);
    expect(body.resetPath).toMatch(/^\/reset-password\/.+/);

    const token = decodeURIComponent(body.resetPath.split('/').pop());
    const [reset] = await backend.request('POST', `/api/auth/password-reset/${encodeURIComponent(token)}`, {
      body: { password: 'NewStrongPass2', confirmPassword: 'NewStrongPass2' },
    });
    expect(reset).toBe(200);
    expect((await backend.request('GET', '/api/auth/me'))[0]).toBe(401);
    const [login] = await backend.request('POST', '/api/auth/login', {
      body: { email: 'ama@example.com', password: 'NewStrongPass2' },
    });
    expect(login).toBe(200);
  });

  it('does not reveal whether an email has an account', async () => {
    const backend = createBrowserBackend({ storage: memoryStorage() });
    const [status, body] = await backend.request('POST', '/api/auth/password-reset/request', {
      body: { email: 'nobody@example.com' },
    });
    expect(status).toBe(202);
    expect(body.resetPath).toBeUndefined();
  });

  it('accepts a real photo and refuses a file that is not what it claims', async () => {
    const backend = createBrowserBackend({ storage: memoryStorage() });
    await signUpAndIn(backend, { email: 'kofi@example.com', role: 'LANDLORD' });

    const good = new FormData();
    good.append('kind', 'photo');
    good.append('file', new File([PNG], 'room.png', { type: 'image/png' }));
    const [ok, uploaded] = await backend.request('POST', '/api/uploads', { body: good });
    expect(ok).toBe(201);
    expect(uploaded.media).toMatchObject({ kind: 'photo', mimeType: 'image/png' });

    const fake = new FormData();
    fake.append('kind', 'photo');
    fake.append('file', new File([new TextEncoder().encode('not an image')], 'room.png', { type: 'image/png' }));
    const [refused] = await backend.request('POST', '/api/uploads', { body: fake });
    expect(refused).toBe(415);
  });

  it('lets a renter rate a home they asked to view, once, and averages the stars', async () => {
    const backend = createBrowserBackend({ storage: memoryStorage() });
    const [, list] = await backend.request('GET', '/api/properties?pageSize=50');
    const home = list.data.find((item) => item.reference === 'RS-1004') ?? list.data[0];
    const review = { rating: 4, body: 'Clean rooms and the meter matched the listing.' };

    const [anonymous] = await backend.request('POST', `/api/properties/${home.id}/reviews`, { body: review });
    expect(anonymous).toBe(401);

    await signUpAndIn(backend);
    const [early, earlyBody] = await backend.request('POST', `/api/properties/${home.id}/reviews`, { body: review });
    expect(early).toBe(403);
    expect(earlyBody.error.code).toBe('VIEWING_REQUIRED');
    const [, before] = await backend.request('GET', `/api/properties/${home.id}/reviews/mine`);
    expect(before).toEqual({ eligible: false, review: null });

    const date = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
    const [requested] = await backend.request('POST', '/api/viewing-requests', {
      body: { propertyId: home.id, preferredDate: date, preferredTime: '10:00', phone: '0245550100' },
    });
    expect(requested).toBe(201);

    const [invalid] = await backend.request('POST', `/api/properties/${home.id}/reviews`, { body: { rating: 6, body: 'Too short' } });
    expect(invalid).toBe(422);

    const [created, createdBody] = await backend.request('POST', `/api/properties/${home.id}/reviews`, { body: review });
    expect(created).toBe(201);
    expect(createdBody.review).toMatchObject({ rating: 4, authorLabel: 'Ama M.' });

    const [updated, updatedBody] = await backend.request('POST', `/api/properties/${home.id}/reviews`, {
      body: { rating: 2, body: 'Water was off twice during the viewing week.' },
    });
    expect(updated).toBe(200);
    expect(updatedBody.review.id).toBe(createdBody.review.id);

    const [, detail] = await backend.request('GET', `/api/properties/${home.id}`);
    const mine = detail.reviews.filter((item) => item.authorLabel === 'Ama M.');
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ rating: 2, body: 'Water was off twice during the viewing week.' });
    expect(mine[0].userId).toBeUndefined();
    expect(detail.ratingSummary).toEqual({ average: 2, count: 1 });
  });
});
