export default function defineInspection(sequelize, DataTypes) {
  return sequelize.define(
    'Inspection',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        allowNull: false,
        primaryKey: true,
      },
      propertyId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'properties', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      inspectorId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      status: {
        type: DataTypes.ENUM('scheduled', 'in_progress', 'completed', 'changes_requested'),
        allowNull: false,
        defaultValue: 'scheduled',
      },
      // The five on-site checks in shared/inspection.js, keyed by check key.
      items: {
        type: DataTypes.JSON,
        allowNull: false,
      },
      // The inspector saw the landlord's Ghana Card in person. The ID number itself is never stored.
      landlordIdSeen: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      // [{ mediaId, label }] files the inspector uploaded as evidence.
      evidence: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      completedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: 'inspections',
      timestamps: true,
    },
  );
}
