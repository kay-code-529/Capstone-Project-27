export default function definePolicySetting(sequelize, DataTypes) {
  return sequelize.define(
    'PolicySetting',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        allowNull: false,
        primaryKey: true,
      },
      key: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      value: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      label: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      tableName: 'policySettings',
      timestamps: true,
    },
  );
}
