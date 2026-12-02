// The table connect-pg-simple expects for `tableName: 'sessions'`.
export async function up(queryInterface, DataTypes) {
  await queryInterface.createTable('sessions', {
    sid: { type: DataTypes.STRING, allowNull: false, primaryKey: true },
    sess: { type: DataTypes.JSON, allowNull: false },
    expire: { type: DataTypes.DATE(6), allowNull: false },
  });
  await queryInterface.addIndex('sessions', ['expire']);
}

export async function down(queryInterface) {
  await queryInterface.dropTable('sessions');
}
