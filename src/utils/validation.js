const GHANA_PHONE = /^0\d{9}$/;

function localDateString(date) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function validateViewingRequest(values, today = new Date()) {
  const errors = {};

  if (!values.date || String(values.date) <= localDateString(today)) {
    errors.date = 'Error: choose a future date for your viewing.';
  }
  if (!GHANA_PHONE.test(String(values.phone || '').replace(/[\s-]/g, ''))) {
    errors.phone = 'Error: enter a complete Ghana phone number.';
  }
  if (values.message && values.message.length > 400) {
    errors.message = 'Use up to 400 characters.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

const VIDEO_TYPES = /^video\/(mp4|webm|quicktime)$/;
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export function validateListingDraft(draft) {
  const errors = {};
  if (!draft.title || !String(draft.title).trim()) errors.title = 'Use a clear and accurate title.';
  if (!draft.type) errors.type = 'Choose a property type.';
  if (!draft.bedrooms || Number(draft.bedrooms) < 1) errors.bedrooms = 'Enter the number of bedrooms.';
  if (!draft.bathrooms || Number(draft.bathrooms) < 1) errors.bathrooms = 'Enter the number of bathrooms.';
  if (!draft.area || !String(draft.area).trim()) errors.area = 'Enter the neighbourhood or municipality.';
  if (!Number(draft.monthlyRent) || Number(draft.monthlyRent) <= 0) errors.monthlyRent = 'State the recurring monthly rate.';
  if (!Number(draft.advanceMonths) || Number(draft.advanceMonths) < 1) errors.advanceMonths = 'Enter the requested advance in months.';
  if (!Array.isArray(draft.photos) || draft.photos.length < 4) errors.photos = 'At least 4 photos required: exterior, living room, bedroom, and bathroom.';
  if (draft.video && !VIDEO_TYPES.test(String(draft.video.type ?? ''))) errors.video = 'Use an MP4, WebM or MOV video.';
  if (draft.video && draft.video.size > MAX_UPLOAD_BYTES) errors.video = 'The video must be 10 MB or smaller.';
  if (!draft.declaration) errors.declaration = 'Confirm the ownership declaration before submitting.';

  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateResetPassword(values) {
  const errors = {};
  if (!values.password || String(values.password).length < 12) {
    errors.password = 'Use at least 12 characters; avoid your name or phone number.';
  }
  if (values.confirm !== values.password) {
    errors.confirm = 'Both passwords must match.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}
