import { describe, expect, it } from 'vitest';
import { loadEnv } from '../config/env.js';

describe('loadEnv', () => {
  it('defaults an empty PORT to 3000', () => {
    expect(loadEnv({ PORT: '' }).port).toBe(3000);
  });

  it('rejects a non-numeric PORT', () => {
    expect(() => loadEnv({ PORT: 'not-a-port' })).toThrow(/Invalid PORT/);
  });
});
