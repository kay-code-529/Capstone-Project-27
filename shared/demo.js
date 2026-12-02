// Seeded sample rows carry this fixed UUID prefix. Records created by real
// accounts use random UUIDs, so the prefix is what marks a listing as a sample.
export const DEMO_ID_PREFIX = '00000000';

export function isSampleId(id) {
  return String(id ?? '').startsWith(`${DEMO_ID_PREFIX}-`);
}
