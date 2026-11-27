import { expect, test } from '@playwright/test';

test('variante di prova «Il Fuoco per ultimo»: si sceglie, nasconde la torta e la partita parte', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretBotDelay', '40');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await expect(page.getByTestId('pie-on')).toBeVisible();
  await page.getByTestId('firelast-on').click();
  await expect(page.getByTestId('firelast-hint')).toBeVisible();
  await expect(page.getByTestId('pie-on')).toHaveCount(0);
  await page.getByTestId('opp-3').click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId('height-4').click();
  await page.screenshot({ path: 'test-results/firelast-setup.png', fullPage: true });
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  // la scelta resta per la prossima volta
  await page.goto('/');
  await page.getByTestId('play').click();
  await expect(page.getByTestId('firelast-hint')).toBeVisible();
});
