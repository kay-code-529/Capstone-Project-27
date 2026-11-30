export default function defineEscrowSimulation(sequelize, DataTypes) {
  return sequelize.define(
    'EscrowSimulation',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        allowNull: false,
        primaryKey: true,
      },
      reference: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      propertyId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'properties', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      renterId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      amount: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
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
      attempts: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      checks: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: {},
      },
      idempotencyKey: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
    },
    {
      tableName: 'escrowSimulations',
      timestamps: true,
    },
  );
}
