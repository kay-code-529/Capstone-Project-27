import { describe, expect, it } from 'vitest';
import { authorLabelFor, createReviewService } from '../services/reviewService.js';

function table(rows = []) {
  const match = (row, where = {}) => Object.entries(where).every(([key, value]) => row[key] === value);
  const wrap = (row) => ({
    ...row,
    get: () => ({ ...row }),
    async update(values) {
      Object.assign(row, values, { updatedAt: 'later' });
      Object.assign(this, values);
    },
  });
  return {
    rows,
    async findByPk(id) { const row = rows.find((item) => item.id === id); return row ? wrap(row) : null; },
    async findAll({ where } = {}) { return rows.filter((row) => match(row, where)).map(wrap); },
    async findOne({ where } = {}) { const row = rows.find((item) => match(item, where)); return row ? wrap(row) : null; },
    async create(values) { const row = { id: `review-${rows.length + 1}`, ...values }; rows.push(row); return wrap(row); },
  };
}

function service({ requests = [] } = {}) {
  const Review = table();
  const reviews = createReviewService({
    Review,
    Property: table([{ id: 'home', status: 'verified' }, { id: 'draft', status: 'draft' }]),
    ViewingRequest: table(requests),
    User: table([{ id: 'renter', fullName: 'Kofi Ama Boateng' }]),
  });
  return { reviews, Review };
}

describe('review service', () => {
  it('shows only a first name and last initial', () => {
    expect(authorLabelFor('Kofi Ama Boateng')).toBe('Kofi B.');
    expect(authorLabelFor('Esi')).toBe('Esi');
    expect(authorLabelFor('')).toBe('RentSafe renter');
  });

  it('needs a viewing request that was not cancelled or declined', async () => {
    const input = { rating: 3, body: 'Fine, but the road floods.' };
    for (const status of ['cancelled', 'declined']) {
      const { reviews } = service({ requests: [{ id: 'v', propertyId: 'home', renterId: 'renter', status }] });
      await expect(reviews.submitReview('renter', 'home', input)).rejects.toMatchObject({ status: 403, code: 'VIEWING_REQUIRED' });
    }
    const { reviews } = service({ requests: [{ id: 'v', propertyId: 'home', renterId: 'renter', status: 'confirmed' }] });
    await expect(reviews.submitReview('renter', 'home', input)).resolves.toMatchObject({ created: true });
  });

  it('refuses listings that are not public and checks input without the route rules', async () => {
    const { reviews } = service({ requests: [{ id: 'v', propertyId: 'draft', renterId: 'renter', status: 'pending' }] });
    await expect(reviews.submitReview('renter', 'draft', { rating: 3, body: 'A fair place overall.' })).rejects.toMatchObject({ status: 404 });
    await expect(reviews.submitReview('renter', 'home', { rating: 9, body: 'x' })).rejects.toMatchObject({ status: 422 });
  });

  it('keeps one review per renter per home and replaces it on a new rating', async () => {
    const { reviews, Review } = service({ requests: [{ id: 'v', propertyId: 'home', renterId: 'renter', status: 'pending' }] });
    const first = await reviews.submitReview('renter', 'home', { rating: 5, body: '  Lovely and quiet.  ' });
    expect(first.review).toMatchObject({ rating: 5, body: 'Lovely and quiet.', authorLabel: 'Kofi B.' });
    const second = await reviews.submitReview('renter', 'home', { rating: '2', body: 'Water stopped twice.' });
    expect(second).toMatchObject({ created: false, review: { id: first.review.id, rating: 2 } });
    expect(Review.rows).toHaveLength(1);
    await expect(reviews.getOwnReview('renter', 'home')).resolves.toMatchObject({ eligible: true, review: { rating: 2 } });
  });
});
