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
  // Seeded photos and photo tours are static sample files under /assets/.
  // An older seeded video row pointed at no file at all.
  return key.endsWith('placeholder') ? null : key.replace(SEEDED_KEY, '/assets/');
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
