import { Op, Sequelize } from 'sequelize';
import { buildDemoRows, DEMO_ID_PREFIX, INSERT_ORDER, SEEDED_AT } from '../data/demoRows.js';

export { buildDemoRows, DEMO_ID_PREFIX, DEMO_SEED_COUNTS, SEEDED_AT } from '../data/demoRows.js';

// Postgres has no LIKE operator for uuid columns, so cast to text first.
const demoIdPredicate = (column) =>
  Sequelize.where(Sequelize.cast(Sequelize.col(column), 'text'), {
    [Op.like]: `${DEMO_ID_PREFIX}%`,
  });

const DELETE_ORDER = [...INSERT_ORDER].reverse();

export async function up(queryInterface) {
  const rows = buildDemoRows();

  for (const table of INSERT_ORDER) {
    if (rows[table].length > 0) {
      // stamp() applies the stable SEEDED_AT marker to createdAt and updatedAt.
      await queryInterface.bulkInsert(table, rows[table]);
    }
  }
}

export async function down(queryInterface) {
  for (const table of DELETE_ORDER) {
    const discriminatorColumn = table === 'savedProperties' ? 'userId' : 'id';
    await queryInterface.bulkDelete(table, {
      createdAt: SEEDED_AT,
      [discriminatorColumn]: demoIdPredicate(discriminatorColumn),
    });
  }
}
