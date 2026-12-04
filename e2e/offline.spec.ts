import { expect, test } from '@playwright/test';

test('PWA: manifest presente e partita giocabile offline dopo il primo caricamento', async ({ page, context }) => {
  await page.addInitScript(() => localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true })));
  await page.goto('/');
  const manifest = await page.evaluate(async () => (await fetch('/manifest.webmanifest')).json());
  expect(manifest.name).toBe('MAKOKA');
  expect(manifest.display).toBe('standalone');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('home')).toBeVisible();
  await page.getByTestId('play').click();
  await page.getByTestId('play-training').click();
  await page.getByTestId('opp-0').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toBeVisible();
  for (let i = 1; i <= 6; i++) await expect(page.getByTestId(`block-${i}`)).toBeAttached();
  await context.setOffline(false);
});
