import { ApiError } from '../middleware/errors.js';
import { REVIEW_BODY_MAX, REVIEW_BODY_MIN } from '../validation/reviewRules.js';

// A renter may rate a home once they have asked to view it, and the request
// is still live (or happened). Cancelled and declined requests do not count.
const CLOSED_REQUESTS = new Set(['cancelled', 'declined']);

function plain(value) {
  if (!value) return null;
  return typeof value.get === 'function' ? value.get({ plain: true }) : { ...value };
}

/** "Ama Mensah" becomes "Ama M.", so a public review never shows a full name. */
export function authorLabelFor(fullName) {
  const parts = String(fullName ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'RentSafe renter';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

function toOwnReview(row) {
  const record = plain(row);
  if (!record) return null;
  return {
    id: record.id,
    rating: record.rating === null || record.rating === undefined ? null : Number(record.rating),
    body: record.body,
    authorLabel: record.authorLabel,
    status: record.status,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function checkInput(input = {}) {
  const details = [];
  const rating = Number(input.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    details.push({ field: 'rating', message: 'rating must be a whole number from 1 to 5.' });
  }
  const text = typeof input.body === 'string' ? input.body.trim() : '';
  if (text.length < REVIEW_BODY_MIN || text.length > REVIEW_BODY_MAX) {
    details.push({ field: 'body', message: `body must be ${REVIEW_BODY_MIN} to ${REVIEW_BODY_MAX} characters.` });
  }
  if (details.length) throw new ApiError(422, 'VALIDATION_FAILED', 'Request validation failed.', details);
  return { rating, body: text };
}

export function createReviewService({ Review, Property, ViewingRequest, User }) {
  async function findPublicProperty(propertyId) {
    const property = plain(await Property.findByPk(propertyId));
    if (!property || String(property.status).toLowerCase() !== 'verified') {
      throw new ApiError(404, 'NOT_FOUND', 'Property not found.');
    }
    return property;
  }

  async function hasViewingRequest(renterId, propertyId) {
    const requests = await ViewingRequest.findAll({ where: { propertyId, renterId } });
    return requests.map(plain).some((request) => !CLOSED_REQUESTS.has(String(request.status).toLowerCase()));
  }

  async function findOwn(renterId, propertyId) {
    return Review.findOne({ where: { propertyId, userId: renterId } });
  }

  /** What the rating form needs: may this renter rate, and what did they say before. */
  async function getOwnReview(renterId, propertyId) {
    await findPublicProperty(propertyId);
    const [eligible, review] = await Promise.all([
      hasViewingRequest(renterId, propertyId),
      findOwn(renterId, propertyId),
    ]);
    return { eligible, review: toOwnReview(review) };
  }

  /** One review per renter per home: rating again replaces the earlier one. */
  async function submitReview(renterId, propertyId, input) {
    const values = checkInput(input);
    const property = await findPublicProperty(propertyId);
    if (!(await hasViewingRequest(renterId, property.id))) {
      throw new ApiError(
        403,
        'VIEWING_REQUIRED',
        'Request a viewing of this home before rating it.',
      );
    }

    const existing = await findOwn(renterId, property.id);
    if (existing) {
      await existing.update({ rating: values.rating, body: values.body, status: 'published' });
      return { review: toOwnReview(existing), created: false };
    }

    const user = plain(await User.findByPk(renterId));
    const created = await Review.create({
      propertyId: property.id,
      userId: renterId,
      authorLabel: authorLabelFor(user?.fullName),
      rating: values.rating,
      body: values.body,
      status: 'published',
    });
    return { review: toOwnReview(created), created: true };
  }

  return { getOwnReview, submitReview };
}

export function createReviewServiceFromModels(models) {
  return createReviewService({
    Review: models.Review,
    Property: models.Property,
    ViewingRequest: models.ViewingRequest,
    User: models.User,
  });
}

export function createDefaultReviewService() {
  let cached;
  async function resolve() {
    if (!cached) {
      const { default: models } = await import('../models/index.js');
      cached = createReviewServiceFromModels(models);
    }
    return cached;
  }
  return {
    getOwnReview: (...args) => resolve().then((service) => service.getOwnReview(...args)),
    submitReview: (...args) => resolve().then((service) => service.submitReview(...args)),
  };
}
