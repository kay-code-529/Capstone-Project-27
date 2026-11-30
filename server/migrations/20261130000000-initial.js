// Application models generate UUIDv4 values client-side, so the schema keeps
// plain UUID columns and does not depend on the uuid-ossp extension.
const uuid = (DataTypes, { primary = false, allowNull = false } = {}) => ({
  type: DataTypes.UUID,
  allowNull,
  primaryKey: primary,
});

const fk = (DataTypes, model, { allowNull = false, onDelete = 'CASCADE' } = {}) => ({
  type: DataTypes.UUID,
  allowNull,
  references: { model, key: 'id' },
  onUpdate: 'CASCADE',
  onDelete,
});

const timestamps = (DataTypes) => ({
  createdAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  updatedAt: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
});

const TABLES_IN_REVERSE_ORDER = [
  'auditLogs',
  'policySettings',
  'escrowSimulations',
  'notifications',
  'reports',
  'savedProperties',
  'viewingRequests',
  'reviews',
  'duplicateFlags',
  'trustAssessments',
  'inspections',
  'mediaAssets',
  'passwordResetTokens',
  'properties',
  'users',
];

export const ENUM_TYPES = [
  'enum_users_role',
  'enum_users_status',
  'enum_properties_status',
  'enum_mediaAssets_kind',
  'enum_inspections_status',
  'enum_trustAssessments_band',
  'enum_duplicateFlags_status',
  'enum_reviews_status',
  'enum_viewingRequests_status',
  'enum_reports_status',
  'enum_escrowSimulations_status',
];

export async function up(queryInterface, DataTypes) {
  await queryInterface.createTable('users', {
    id: uuid(DataTypes, { primary: true }),
    email: { type: DataTypes.STRING, allowNull: false },
    passwordHash: { type: DataTypes.STRING, allowNull: false },
    fullName: { type: DataTypes.STRING, allowNull: false },
    phone: { type: DataTypes.STRING, allowNull: true },
    role: {
      type: DataTypes.ENUM('renter', 'landlord', 'inspector', 'admin'),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('active', 'suspended', 'pending'),
      allowNull: false,
      defaultValue: 'active',
    },
    ...timestamps(DataTypes),
  });

  await queryInterface.createTable('passwordResetTokens', {
    id: uuid(DataTypes, { primary: true }),
    userId: fk(DataTypes, 'users', { onDelete: 'CASCADE' }),
    tokenHash: { type: DataTypes.STRING, allowNull: false },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
    usedAt: { type: DataTypes.DATE, allowNull: true },
    ...timestamps(DataTypes),
  });

  await queryInterface.createTable('properties', {
    id: uuid(DataTypes, { primary: true }),
    reference: { type: DataTypes.STRING, allowNull: true },
    landlordId: fk(DataTypes, 'users', { onDelete: 'RESTRICT' }),
    landlordName: { type: DataTypes.STRING, allowNull: true },
    landlordIdChecked: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    landlordRating: { type: DataTypes.DECIMAL(3, 2), allowNull: true },
    landlordReviewCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    title: { type: DataTypes.STRING, allowNull: false },
    type: { type: DataTypes.STRING, allowNull: false },
    area: { type: DataTypes.STRING, allowNull: true },
    city: { type: DataTypes.STRING, allowNull: true },
    region: { type: DataTypes.STRING, allowNull: true },
    addressLabel: { type: DataTypes.STRING, allowNull: true },
    description: { type: DataTypes.TEXT, allowNull: true },
    amenities: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
    monthlyRent: { type: DataTypes.INTEGER, allowNull: false },
    bedrooms: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    bathrooms: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
    advanceMonths: { type: DataTypes.INTEGER, allowNull: false },
    status: {
      type: DataTypes.ENUM(
        'draft',
        'submitted',
        'inspection_scheduled',
        'inspection_complete',
        'changes_requested',
        'resubmitted',
        'verified',
        'rejected',
      ),
      allowNull: false,
      defaultValue: 'draft',
    },
    submittedAt: { type: DataTypes.DATE, allowNull: true },
    inspectedAt: { type: DataTypes.DATE, allowNull: true },
    verifiedAt: { type: DataTypes.DATE, allowNull: true },
    duplicateFlag: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    priceOutlier: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    reportCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    ...timestamps(DataTypes),
  });

  await queryInterface.createTable('mediaAssets', {
    id: uuid(DataTypes, { primary: true }),
    propertyId: fk(DataTypes, 'properties', { allowNull: true, onDelete: 'SET NULL' }),
    uploaderId: fk(DataTypes, 'users', { allowNull: true, onDelete: 'SET NULL' }),
    kind: {
      type: DataTypes.ENUM('photo', 'video', 'id_document', 'evidence'),
      allowNull: false,
      defaultValue: 'photo',
    },
    storageKey: { type: DataTypes.STRING, allowNull: false },
    originalName: { type: DataTypes.STRING, allowNull: true },
    mimeType: { type: DataTypes.STRING, allowNull: true },
    size: { type: DataTypes.INTEGER, allowNull: true },
    checksum: { type: DataTypes.STRING, allowNull: true },
    altText: { type: DataTypes.STRING, allowNull: true },
    ...timestamps(DataTypes),
  });

  await queryInterface.createTable('inspections', {
    id: uuid(DataTypes, { primary: true }),
    propertyId: fk(DataTypes, 'properties'),
    inspectorId: fk(DataTypes, 'users', { onDelete: 'RESTRICT' }),
    status: {
      type: DataTypes.ENUM('scheduled', 'in_progress', 'completed', 'changes_requested'),
      allowNull: false,
      defaultValue: 'scheduled',
    },
    items: { type: DataTypes.JSON, allowNull: false },
    notes: { type: DataTypes.TEXT, allowNull: true },
    completedAt: { type: DataTypes.DATE, allowNull: true },
    ...timestamps(DataTypes),
  });

  await queryInterface.createTable('trustAssessments', {
    id: uuid(DataTypes, { primary: true }),
    propertyId: fk(DataTypes, 'properties'),
    actorId: fk(DataTypes, 'users', { allowNull: true, onDelete: 'SET NULL' }),
    score: { type: DataTypes.INTEGER, allowNull: false },
    band: {
      type: DataTypes.ENUM('Low', 'Medium', 'High'),
      allowNull: false,
    },
    factors: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
    assessedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    ...timestamps(DataTypes),
  });

  await queryInterface.createTable('duplicateFlags', {
    id: uuid(DataTypes, { primary: true }),
    propertyId: fk(DataTypes, 'properties'),
    matchedPropertyId: fk(DataTypes, 'properties', { allowNull: true, onDelete: 'SET NULL' }),
    reason: { type: DataTypes.TEXT, allowNull: false },
    evidence: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
    status: {
      type: DataTypes.ENUM('open', 'under_review', 'resolved_keep_both', 'resolved_remove_one'),
      allowNull: false,
      defaultValue: 'open',
    },
    resolverId: fk(DataTypes, 'users', { allowNull: true, onDelete: 'SET NULL' }),
    resolvedAt: { type: DataTypes.DATE, allowNull: true },
    ...timestamps(DataTypes),
  });

  await queryInterface.createTable('reviews', {
    id: uuid(DataTypes, { primary: true }),
    propertyId: fk(DataTypes, 'properties'),
    userId: fk(DataTypes, 'users', { allowNull: true, onDelete: 'SET NULL' }),
    authorLabel: { type: DataTypes.STRING, allowNull: false },
    rating: { type: DataTypes.DECIMAL(3, 2), allowNull: true },
    body: { type: DataTypes.TEXT, allowNull: false },
    status: {
      type: DataTypes.ENUM('pending', 'published', 'hidden'),
      allowNull: false,
      defaultValue: 'published',
    },
    ...timestamps(DataTypes),
  });

  await queryInterface.createTable('viewingRequests', {
    id: uuid(DataTypes, { primary: true }),
    propertyId: fk(DataTypes, 'properties'),
    renterId: fk(DataTypes, 'users', { onDelete: 'RESTRICT' }),
    requestedAt: { type: DataTypes.DATE, allowNull: false },
    message: { type: DataTypes.TEXT, allowNull: true },
    phone: { type: DataTypes.STRING, allowNull: true },
    status: {
      type: DataTypes.ENUM('pending', 'confirmed', 'rescheduled', 'cancelled', 'declined'),
      allowNull: false,
      defaultValue: 'pending',
    },
    respondedAt: { type: DataTypes.DATE, allowNull: true },
    ...timestamps(DataTypes),
  });

  await queryInterface.createTable('savedProperties', {
    userId: { ...fk(DataTypes, 'users'), primaryKey: true },
    propertyId: { ...fk(DataTypes, 'properties'), primaryKey: true },
    ...timestamps(DataTypes),
  });

  await queryInterface.createTable('reports', {
    id: uuid(DataTypes, { primary: true }),
    reporterId: fk(DataTypes, 'users', { onDelete: 'RESTRICT' }),
    propertyId: fk(DataTypes, 'properties', { allowNull: true, onDelete: 'SET NULL' }),
    caseRef: { type: DataTypes.STRING, allowNull: false },
    issueType: { type: DataTypes.STRING, allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
    contactEmail: { type: DataTypes.STRING, allowNull: true },
    evidence: { type: DataTypes.JSON, allowNull: false, defaultValue: [] },
    status: {
      type: DataTypes.ENUM('awaiting_review', 'in_review', 'resolved', 'dismissed'),
      allowNull: false,
      defaultValue: 'awaiting_review',
    },
    ...timestamps(DataTypes),
  });

  await queryInterface.createTable('notifications', {
    id: uuid(DataTypes, { primary: true }),
    userId: fk(DataTypes, 'users'),
    type: { type: DataTypes.STRING, allowNull: false },
    title: { type: DataTypes.STRING, allowNull: false },
    body: { type: DataTypes.TEXT, allowNull: false },
    readAt: { type: DataTypes.DATE, allowNull: true },
    ...timestamps(DataTypes),
  });

  await queryInterface.createTable('escrowSimulations', {
    id: uuid(DataTypes, { primary: true }),
    reference: { type: DataTypes.STRING, allowNull: false },
    propertyId: fk(DataTypes, 'properties', { onDelete: 'RESTRICT' }),
    renterId: fk(DataTypes, 'users', { onDelete: 'RESTRICT' }),
    amount: { type: DataTypes.INTEGER, allowNull: false },
    status: {
      type: DataTypes.ENUM(
        'not_started',
        'deposit_held',
        'walkthrough_in_progress',
        'move_in_confirmed',
        'funds_released',
        'failed',
      ),
      allowNull: false,
      defaultValue: 'not_started',
    },
    attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    checks: { type: DataTypes.JSON, allowNull: false, defaultValue: {} },
    idempotencyKey: { type: DataTypes.STRING, allowNull: false },
    ...timestamps(DataTypes),
  });

  await queryInterface.createTable('policySettings', {
    id: uuid(DataTypes, { primary: true }),
    key: { type: DataTypes.STRING, allowNull: false },
    value: { type: DataTypes.STRING, allowNull: false },
    label: { type: DataTypes.STRING, allowNull: true },
    ...timestamps(DataTypes),
  });

  await queryInterface.createTable('auditLogs', {
    id: uuid(DataTypes, { primary: true }),
    actorId: fk(DataTypes, 'users', { allowNull: true, onDelete: 'SET NULL' }),
    action: { type: DataTypes.STRING, allowNull: false },
    entityType: { type: DataTypes.STRING, allowNull: false },
    entityId: { type: DataTypes.UUID, allowNull: false },
    reason: { type: DataTypes.TEXT, allowNull: false },
    ...timestamps(DataTypes),
  });

  await queryInterface.addIndex('users', ['email'], {
    name: 'users_email_unique',
    unique: true,
  });
  await queryInterface.addIndex('passwordResetTokens', ['tokenHash'], {
    name: 'passwordResetTokens_tokenHash_unique',
    unique: true,
  });
  await queryInterface.addIndex('mediaAssets', ['storageKey'], {
    name: 'mediaAssets_storageKey_unique',
    unique: true,
  });
  await queryInterface.addIndex('reports', ['caseRef'], {
    name: 'reports_caseRef_unique',
    unique: true,
  });
  await queryInterface.addIndex('escrowSimulations', ['idempotencyKey'], {
    name: 'escrowSimulations_idempotencyKey_unique',
    unique: true,
  });
  await queryInterface.addIndex('policySettings', ['key'], {
    name: 'policySettings_key_unique',
    unique: true,
  });
}

export async function down(queryInterface) {
  for (const table of TABLES_IN_REVERSE_ORDER) {
    await queryInterface.dropTable(table);
  }

  for (const enumType of ENUM_TYPES) {
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "${enumType}"`);
  }
}
