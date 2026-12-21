import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['server/**/*.test.js'],
    globals: true,
    // The first import of the app loads every route and model; on a busy
    // machine that alone can pass the 5 s default.
    testTimeout: 15000,
  },
});
