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
      // Exact five-item checklist from the design spec.
      items: {
        type: DataTypes.JSON,
        allowNull: false,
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
