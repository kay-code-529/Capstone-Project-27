const VALID_NODE_ENVS = new Set(['development', 'test', 'production']);

function parsePort(value) {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT "${value}": expected an integer between 1 and 65535.`);
  }
  return port;
}

function requireProductionValue(name, value, description) {
  if (!value) {
    throw new Error(`${name} is required in production: ${description}.`);
  }
  return value;
}

export function loadEnv(source = process.env) {
  const nodeEnv = source.NODE_ENV || 'development';
  if (!VALID_NODE_ENVS.has(nodeEnv)) {
    throw new Error(`Invalid NODE_ENV "${nodeEnv}": expected development, test or production.`);
  }

  const isProduction = nodeEnv === 'production';
  const port = parsePort(source.PORT ?? '3000');
  const databaseUrl = source.DATABASE_URL ?? '';
  const testDatabaseUrl = source.TEST_DATABASE_URL ?? '';
  const sessionSecret = source.SESSION_SECRET ?? '';
  const clientOrigin =
    source.CLIENT_ORIGIN || (isProduction ? '' : 'http://localhost:5173');

  if (isProduction) {
    requireProductionValue('DATABASE_URL', databaseUrl, 'set a PostgreSQL connection string');
    requireProductionValue('SESSION_SECRET', sessionSecret, 'use a long random secret');
    requireProductionValue('CLIENT_ORIGIN', clientOrigin, 'set the browser origin for CORS');
    if (sessionSecret.length < 32) {
      throw new Error('SESSION_SECRET must be at least 32 characters in production.');
    }
  }

  return Object.freeze({
    nodeEnv,
    isProduction,
    port,
    databaseUrl,
    testDatabaseUrl,
    sessionSecret,
    clientOrigin,
  });
}

export const env = loadEnv();
