import { defineConfig } from 'vitest/config';

// Configurazione separata da vite.config.ts: i test del motore non hanno
// bisogno del plugin Cloudflare né della PWA.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'scripts/**/*.test.ts', 'playtest/**/*.test.ts'],
    environment: 'node',
    testTimeout: 60_000,
  },
});
