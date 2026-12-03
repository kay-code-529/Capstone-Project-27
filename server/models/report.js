export default function defineReport(sequelize, DataTypes) {
  return sequelize.define(
    'Report',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        allowNull: false,
        primaryKey: true,
      },
      reporterId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      propertyId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'properties', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      caseRef: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      issueType: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      contactEmail: {
        type: DataTypes.STRING,
        allowNull: true,
        validate: { isEmail: true },
      },
      evidence: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: [],
      },
      status: {
        type: DataTypes.ENUM('awaiting_review', 'in_review', 'resolved', 'dismissed'),
        allowNull: false,
        defaultValue: 'awaiting_review',
      },
      // What the administrator decided, shown to the person who opened the case.
      adminNote: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: 'reports',
      timestamps: true,
    },
  );
}
