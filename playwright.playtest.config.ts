/** Prove e2e del playtest: Worker «makoka-playtest» in locale (wrangler dev con D1 locale), portale, admin e app dei tester. */
import { defineConfig, devices } from '@playwright/test';

const PORT = 4180;

export default defineConfig({
  testDir: './e2e-playtest',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'off', ...devices['Pixel 7'], browserName: 'chromium' },
  webServer: {
    // database locale nuovo a ogni avvio; DEV_ADMIN apre l'admin solo su localhost (in produzione serve Cloudflare Access)
    command: `npm run build:playtest && rm -rf .wrangler/e2e-playtest && npx wrangler dev -c playtest/wrangler.jsonc --port ${PORT} --var DEV_ADMIN:1 --persist-to .wrangler/e2e-playtest`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
