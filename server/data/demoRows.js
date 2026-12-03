import { createHash } from 'node:crypto';
import { createInitialState, DEMO_CREDENTIALS } from '../../src/data/seed.js';
import { DEMO_ID_PREFIX } from '../../shared/demo.js';
import { ADVANCE_LIMIT_MONTHS } from '../../shared/policy.js';
import { calculateTrust } from '../../shared/trust.js';

// The labelled sample records. Used by the database seeder and by browser storage mode.
export const SEEDED_AT = new Date('2026-11-30T00:00:00.000Z');
export { DEMO_ID_PREFIX };

// Stable, clearly demo-scoped UUIDs keep sample references reproducible and
// give rollback an immutable discriminator independent of src/data/seed.js.
function demoUuid(kind, key) {
  const hex = createHash('sha256').update(`rentsafe-demo:${kind}:${key}`).digest('hex');
  const body = hex.slice(0, 32);
  return `${DEMO_ID_PREFIX}-${body.slice(8, 12)}-4${body.slice(13, 16)}-a${body.slice(17, 20)}-${body.slice(20, 32)}`;
}

const stamp = (row) => ({ ...row, createdAt: SEEDED_AT, updatedAt: SEEDED_AT });
const toDate = (value) => (value ? new Date(value) : null);

export const DEMO_SEED_COUNTS = Object.freeze({
  users: 4,
  passwordResetTokens: 0,
  properties: 15,
  mediaAssets: 44,
  inspections: 10,
  trustAssessments: 15,
  duplicateFlags: 2,
  reviews: 2,
  viewingRequests: 1,
  savedProperties: 0,
  reports: 1,
  notifications: 1,
  escrowSimulations: 1,
  policySettings: 1,
  auditLogs: 1,
});

export function buildDemoRows() {
  const { properties: seedProperties, escrow: seedEscrow } = createInitialState();

  const roleEntries = [
    ['renter', DEMO_CREDENTIALS.renter],
    ['landlord', DEMO_CREDENTIALS.landlord],
    ['inspector', DEMO_CREDENTIALS.inspector],
    ['admin', DEMO_CREDENTIALS.admin],
  ];
  const users = roleEntries.map(([role, demo]) =>
    stamp({
      id: demoUuid('user', role),
      email: demo.email,
      // Deliberately not a usable password hash: these are labelled sample accounts.
      passwordHash: 'SAMPLE_ACCOUNT_PASSWORD_DISABLED',
      fullName: demo.name,
      phone: null,
      role,
      status: 'active',
    }),
  );
  const userByRole = Object.fromEntries(users.map((user) => [user.role, user]));
  const propertyId = (reference) => demoUuid('property', reference);

  const properties = seedProperties.map((property) =>
    stamp({
      id: propertyId(property.id),
      reference: property.id,
      landlordId: userByRole.landlord.id,
      landlordName: property.landlord.name,
      landlordIdChecked: property.landlord.idChecked,
      landlordRating: property.landlord.rating,
      landlordReviewCount: property.landlord.reviews,
      title: property.title,
      type: property.type,
      area: property.area,
      city: property.city,
      region: property.region,
      addressLabel: property.addressLabel,
      description: property.description,
      amenities: JSON.stringify(property.amenities),
      monthlyRent: property.monthlyRent,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      advanceMonths: property.advanceMonths,
      status: property.status,
      submittedAt: toDate(property.submittedAt),
      inspectedAt: toDate(property.inspectedAt),
      verifiedAt: toDate(property.verifiedAt),
      duplicateFlag: property.duplicateFlag,
      priceOutlier: property.priceOutlier,
      reportCount: property.reportCount,
    }),
  );

  const inspections = seedProperties
    .filter((property) => property.inspection)
    .map((property) =>
      stamp({
        id: demoUuid('inspection', property.id),
        propertyId: propertyId(property.id),
        inspectorId: userByRole.inspector.id,
        status: property.status === 'changes_requested' ? 'changes_requested' : 'completed',
        items: JSON.stringify(property.inspection.items),
        notes: property.inspection.notes,
        completedAt: toDate(property.inspectedAt),
        landlordIdSeen: property.status !== 'changes_requested' && property.landlord.idChecked === true,
        evidence: JSON.stringify([]),
      }),
    );

  const trustAssessments = seedProperties.map((property) => {
    const { score, band, factors } = calculateTrust(property);
    const assessedAt = property.verifiedAt || property.inspectedAt || property.submittedAt;
    return stamp({
      id: demoUuid('trust', property.id),
      propertyId: propertyId(property.id),
      actorId: property.verifiedAt ? userByRole.admin.id : null,
      score,
      band,
      factors: JSON.stringify(factors),
      assessedAt: toDate(assessedAt) || SEEDED_AT,
    });
  });

  const mediaAssets = seedProperties.flatMap((property) =>
    property.images.map((image, index) => {
      const originalName = image.src.split('/').pop();
      return stamp({
        id: demoUuid('media', `${property.id}:photo:${index}`),
        propertyId: propertyId(property.id),
        uploaderId: userByRole.landlord.id,
        kind: 'photo',
        storageKey: `demo/${property.id}/${image.src.replace('/assets/', '')}`,
        originalName,
        mimeType: originalName.endsWith('.jpg') ? 'image/jpeg' : 'image/svg+xml',
        size: null,
        checksum: null,
        altText: image.alt,
      });
    }),
  );
  for (const property of seedProperties.filter((item) => item.videoTour?.src)) {
    const originalName = property.videoTour.src.split('/').pop();
    mediaAssets.push(
      stamp({
        id: demoUuid('media', `${property.id}:video`),
        propertyId: propertyId(property.id),
        uploaderId: userByRole.landlord.id,
        kind: 'video',
        storageKey: `demo/${property.id}/${property.videoTour.src.replace('/assets/', '')}`,
        originalName,
        mimeType: 'video/mp4',
        size: null,
        checksum: null,
        altText: property.videoTour.label,
      }),
    );
  }

  const flagged = seedProperties.filter((property) => property.duplicateFlag);
  const duplicateFlags = flagged.map((property, index) =>
    stamp({
      id: demoUuid('duplicate', property.id),
      propertyId: propertyId(property.id),
      matchedPropertyId: propertyId(flagged[(index + 1) % flagged.length].id),
      reason: property.description,
      evidence: JSON.stringify({
        reference: property.id,
        landlordName: property.landlord.name,
      }),
      status: 'open',
      resolverId: null,
      resolvedAt: null,
    }),
  );

  // Tenant feedback quoted verbatim from docs/source/figma-copy-inventory.md.
  const reviews = [
    {
      authorLabel: 'Kwesi A.',
      body: '“Smooth process and true to the photos. Water supply has been steady and electricity meter is dedicated as advertised.”',
    },
    {
      authorLabel: 'Akua B.',
      body: '“Very responsive landlord. Rent advance was strictly kept at 6 months without any hidden agent markups.”',
    },
  ].map((review, index) =>
    stamp({
      id: demoUuid('review', index),
      propertyId: propertyId('RS-2894'),
      userId: null,
      authorLabel: review.authorLabel,
      rating: null,
      body: review.body,
      status: 'published',
    }),
  );

  const viewingRequests = [
    stamp({
      id: demoUuid('viewing', 'VR-2894'),
      propertyId: propertyId('RS-2894'),
      renterId: userByRole.renter.id,
      requestedAt: new Date('2026-11-12T10:00:00.000Z'),
      message: 'I would like to view the apartment and check the water supply.',
      phone: '024 555 0187',
      status: 'pending',
      respondedAt: null,
    }),
  ];

  const reports = [
    stamp({
      id: demoUuid('report', '#DP-1042'),
      reporterId: userByRole.renter.id,
      propertyId: propertyId('RS-2894'),
      caseRef: '#DP-1042',
      issueType: 'Property does not match the listing',
      description: 'Related listing: #RS-2894',
      contactEmail: DEMO_CREDENTIALS.renter.email,
      evidence: JSON.stringify([{ label: 'water-meter.jpg • 1 attachment' }]),
      status: 'awaiting_review',
    }),
  ];

  const notifications = [
    stamp({
      id: demoUuid('notification', 'viewing-request-sent'),
      userId: userByRole.renter.id,
      type: 'viewing_request',
      title: 'Viewing request sent',
      body: 'A request is not a confirmed appointment.',
      readAt: null,
    }),
  ];

  const escrowSimulations = [
    stamp({
      id: demoUuid('escrow', seedEscrow.reference),
      reference: seedEscrow.reference,
      propertyId: propertyId('RS-2894'),
      renterId: userByRole.renter.id,
      amount: seedEscrow.amount,
      status: seedEscrow.status,
      attempts: seedEscrow.attempts,
      checks: JSON.stringify(seedEscrow.walkthroughChecks),
      idempotencyKey: `demo:${seedEscrow.reference}`,
    }),
  ];

  const policySettings = [
    stamp({
      id: demoUuid('policy', 'advanceLimitMonths'),
      key: 'advanceLimitMonths',
      value: String(ADVANCE_LIMIT_MONTHS),
      label: 'Demo Advance Policy Check',
    }),
  ];

  const auditLogs = [
    stamp({
      id: demoUuid('audit', 'RS-2894:review'),
      actorId: userByRole.admin.id,
      action: 'SAMPLE_DEMO_REVIEW',
      entityType: 'Property',
      entityId: propertyId('RS-2894'),
      reason: seedProperties.find((property) => property.id === 'RS-2894').review.note,
    }),
  ];

  return {
    users,
    passwordResetTokens: [],
    properties,
    mediaAssets,
    inspections,
    trustAssessments,
    duplicateFlags,
    reviews,
    viewingRequests,
    savedProperties: [],
    reports,
    notifications,
    escrowSimulations,
    policySettings,
    auditLogs,
  };
}

export const INSERT_ORDER = [
  'users',
  'passwordResetTokens',
  'properties',
  'mediaAssets',
  'inspections',
  'trustAssessments',
  'duplicateFlags',
  'reviews',
  'viewingRequests',
  'savedProperties',
  'reports',
  'notifications',
  'escrowSimulations',
  'policySettings',
  'auditLogs',
];
