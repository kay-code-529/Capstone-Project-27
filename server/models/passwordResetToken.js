import { protectSerializedSecrets } from './serialization.js';

export default function definePasswordResetToken(sequelize, DataTypes) {
  const PasswordResetToken = sequelize.define(
    'PasswordResetToken',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        allowNull: false,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      tokenHash: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      expiresAt: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      usedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: 'passwordResetTokens',
      timestamps: true,
      defaultScope: {
        attributes: { exclude: ['tokenHash'] },
      },
      scopes: {
        withSecrets: {
          attributes: { exclude: [] },
          includeSecrets: true,
        },
      },
    },
  );

  return protectSerializedSecrets(PasswordResetToken, ['tokenHash']);
}
