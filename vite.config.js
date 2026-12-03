import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const SERVER_ONLY = /[\/]server[\/](models[\/]index|config[\/]database)\.js$/;
const serverOnlyStub = fileURLToPath(new URL('./src/local/shims/serverOnly.js', import.meta.url));

/**
 * The server's default services import the database lazily. The page builds its
 * services from browser models instead, so those imports are swapped for a stub
 * and Sequelize never enters the browser bundle.
 */
function keepDatabaseOutOfBrowser() {
  return {
    name: 'rentsafe:keep-database-out-of-browser',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (!importer || !/[\/]server[\/]/.test(importer)) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      return resolved && SERVER_ONLY.test(resolved.id) ? serverOnlyStub : null;
    },
  };
}

export default defineConfig({
  plugins: [react(), keepDatabaseOutOfBrowser()],
  // Browser storage mode runs the server's services in the page (src/local/).
  resolve: {
    alias: {
      'node:crypto': fileURLToPath(new URL('./src/local/shims/crypto.js', import.meta.url)),
      'node:async_hooks': fileURLToPath(new URL('./src/local/shims/asyncHooks.js', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  test: {
    exclude: [...configDefaults.exclude, 'server/**'],
    environment: 'jsdom',
    setupFiles: ['./tests/setup.js'],
    globals: true,
    css: true,
    // Page tests stub fetch, so they run against the API client.
    env: { VITE_DATA_SOURCE: 'api' },
    // Form tests type character by character; on a loaded machine that can pass 5 s.
    testTimeout: 15000,
  },
});
