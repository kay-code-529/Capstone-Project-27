export default function defineMediaAsset(sequelize, DataTypes) {
  return sequelize.define(
    'MediaAsset',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        allowNull: false,
        primaryKey: true,
      },
      propertyId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'properties', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      uploaderId: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      kind: {
        type: DataTypes.ENUM('photo', 'video', 'id_document', 'evidence'),
        allowNull: false,
        defaultValue: 'photo',
      },
      storageKey: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      originalName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      mimeType: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      size: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      checksum: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      altText: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      tableName: 'mediaAssets',
      timestamps: true,
    },
  );
}
