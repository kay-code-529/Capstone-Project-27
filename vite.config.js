import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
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
  },
});
