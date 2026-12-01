import { expect, test } from '@playwright/test';

test('tempo per turno: se scade il turno passa all\'avversario', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4'); // seme pari: comincia il giocatore
    localStorage.setItem('totem.secretBotDelay', '40');
    localStorage.setItem('totem.secretTimeMs', '2500'); // solo per i test: 2,5 secondi invece di 30
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    localStorage.setItem('totem.secretClassic', '1'); // gioco classico (gli effetti si provano qui)
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('opp-4').click(); // due persone sullo stesso telefono
  await page.getByTestId('fmt-single').click();
  await page.getByTestId('height-4').click();
  for (const t of [0, 30, 60, 120, 300]) await expect(page.getByTestId(`time-${t}`)).toBeVisible();
  await page.getByTestId('time-30').click();
  await expect(page.getByTestId('time-hint')).toBeVisible();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('turn-clock')).toBeVisible();
  const first = await page.getByTestId('incastro').getAttribute('data-current');
  // nessuno muove: dopo il tempo il turno passa all'altro giocatore
  await expect(page.getByTestId('incastro')).not.toHaveAttribute('data-current', first!, { timeout: 15_000 });
  await expect(page.getByTestId('caption')).toContainText('ha finito il tempo');
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-over', 'false');
});

test('tempo per turno libero: nessun orologio', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    localStorage.setItem('totem.secretClassic', '1'); // gioco classico (gli effetti si provano qui)
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('opp-0').click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId('height-3').click();
  await expect(page.getByTestId('time-0')).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('turn-clock')).toHaveCount(0);
});
