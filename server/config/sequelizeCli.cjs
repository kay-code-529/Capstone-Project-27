require('dotenv/config');

const fromEnv = { use_env_variable: 'DATABASE_URL', dialect: 'postgres' };

module.exports = {
  development: fromEnv,
  production: fromEnv,
  test: { use_env_variable: 'TEST_DATABASE_URL', dialect: 'postgres' },
};
