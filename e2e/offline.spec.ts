import { expect, test } from '@playwright/test';
import { prepare } from './helpers';

test('PWA: manifest presente e partita giocabile offline dopo il primo caricamento', async ({ page, context }) => {
  await prepare(page);
  await page.goto('/');
  const manifest = await page.evaluate(async () => (await fetch('/manifest.webmanifest')).json());
  expect(manifest.name).toBe('TOTEM');
  expect(manifest.display).toBe('standalone');
  // Attende che il service worker sia attivo e controlli la pagina.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('home')).toBeVisible();
  await page.getByTestId('new-game').click();
  await page.getByTestId('seat-2-level-2').click();
  await page.getByTestId('variant-single').click();
  await page.getByTestId('start-game').click();
  await expect(page.getByTestId('game-screen')).toBeVisible();
  for (let i = 1; i <= 6; i++) await expect(page.getByTestId(`block-${i}`)).toBeVisible();
  // Il bot (Web Worker in cache) risponde anche offline: la partita procede.
  await expect(page.getByTestId('last-move').or(page.getByTestId('turn-status'))).toBeVisible();
  await context.setOffline(false);
});
