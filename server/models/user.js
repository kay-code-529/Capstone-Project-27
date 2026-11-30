import { protectSerializedSecrets } from './serialization.js';

export default function defineUser(sequelize, DataTypes) {
  const User = sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        allowNull: false,
        primaryKey: true,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: { isEmail: true },
      },
      passwordHash: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      fullName: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      phone: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      role: {
        type: DataTypes.ENUM('renter', 'landlord', 'inspector', 'admin'),
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM('active', 'suspended', 'pending'),
        allowNull: false,
        defaultValue: 'active',
      },
    },
    {
      tableName: 'users',
      timestamps: true,
      defaultScope: {
        attributes: { exclude: ['passwordHash'] },
      },
      scopes: {
        withSecrets: {
          attributes: { exclude: [] },
          includeSecrets: true,
        },
      },
    },
  );

  return protectSerializedSecrets(User, ['passwordHash']);
}
