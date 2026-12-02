// Only these kinds may ever leave the server for a public listing. ID documents
// and report evidence stay private, including their file names.
const PUBLIC_KINDS = new Set(['photo', 'video']);
const SEEDED_KEY = /^demo\/[^/]+\//;

export function isPublicKind(kind) {
  return PUBLIC_KINDS.has(kind);
}

function plain(value) {
  if (!value) return {};
  return typeof value.get === 'function' ? value.get({ plain: true }) : { ...value };
}

function mediaUrl(row) {
  const key = String(row.storageKey ?? '');
  if (!SEEDED_KEY.test(key)) return `/api/uploads/${row.id}`;
  // Seeded photos are static sample files; the seeded video has no footage.
  return row.kind === 'photo' ? key.replace(SEEDED_KEY, '/assets/') : null;
}

export function toListingMedia(rows = []) {
  return rows
    .map(plain)
    .filter((row) => isPublicKind(row.kind))
    .map((row) => {
      const projected = { url: mediaUrl(row) };
      for (const field of ['id', 'propertyId', 'kind', 'originalName', 'mimeType', 'size', 'altText', 'createdAt']) {
        if (row[field] !== undefined) projected[field] = row[field];
      }
      return projected;
    });
}

export function toListingImages(rows = []) {
  return toListingMedia(rows)
    .filter((item) => item.kind === 'photo' && item.url)
    .map((item) => ({ src: item.url, alt: item.altText || 'Property photo' }));
}
