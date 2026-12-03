// Administrators record the outcome of a case for the person who opened it.
export async function up(queryInterface, DataTypes) {
  await queryInterface.addColumn('reports', 'adminNote', { type: DataTypes.TEXT, allowNull: true });
}

export async function down(queryInterface) {
  await queryInterface.removeColumn('reports', 'adminNote');
}
