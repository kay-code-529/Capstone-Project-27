import { Sequelize } from 'sequelize';
import { env } from './env.js';

const sequelize = env.databaseUrl
  ? new Sequelize(env.databaseUrl, {
      dialect: 'postgres',
      logging: false,
      dialectOptions: { connectionTimeoutMillis: 2000 },
    })
  : null;

export function getSequelize() {
  return sequelize;
}

export async function getDatabaseStatus() {
  if (!sequelize) {
    return 'unavailable';
  }

  try {
    await sequelize.authenticate();
    return 'ok';
  } catch {
    return 'unavailable';
  }
}

export async function closeDatabase() {
  if (sequelize) {
    await sequelize.close();
  }
}
