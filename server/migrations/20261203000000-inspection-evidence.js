// Inspections record that the landlord's ID was seen in person, and evidence files.
export async function up(queryInterface, DataTypes) {
  await queryInterface.addColumn('inspections', 'landlordIdSeen', {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  });
  await queryInterface.addColumn('inspections', 'evidence', { type: DataTypes.JSON, allowNull: true });
}

export async function down(queryInterface) {
  await queryInterface.removeColumn('inspections', 'evidence');
  await queryInterface.removeColumn('inspections', 'landlordIdSeen');
}
