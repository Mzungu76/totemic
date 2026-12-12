import { expect, test } from '@playwright/test';

// Senza Magie (in prova, solo in Allenamento): niente Sonno né Rabbia, restano Volo e Balzo; il bot gioca e la scelta resta per la volta dopo.
test('Senza Magie in prova: nessuna Magia in mano, il bot risponde, la scelta si ricorda', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretBotDelay', '40');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('play-training').click();
  await page.getByTestId('opp-0').click();
  await page.getByTestId('height-4').click();
  await expect(page.getByTestId('senza-magie-hint')).toHaveCount(0);
  await page.getByTestId('senza-magie-on').click();
  await expect(page.getByTestId('senza-magie-hint')).toBeVisible();
  await page.getByTestId('incastro-start').click();
  const game = page.getByTestId('incastro');
  await expect(game).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  // niente Magie per nessuno dei due
  await expect(page.getByTestId('tok-0')).toHaveCount(0);
  await expect(page.getByTestId('tok-1')).toHaveCount(0);
  // il bot gioca la sua mossa d'apertura e tocca a me
  await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'me', { timeout: 20_000 });
  // la scelta resta salvata per la prossima volta
  expect(await page.evaluate(() => localStorage.getItem('totem.incastro.senzaMagie.v1'))).toBe('true');
});

// Variante libera (in prova): come Senza Magie, con Volo e Balzo anche da allineati; il bot (con le tabelle esatte) risponde.
test('Variante libera in prova: si sceglie, il bot risponde, la scelta si ricorda', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretBotDelay', '40');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('play-training').click();
  await page.getByTestId('opp-0').click();
  await page.getByTestId('height-5').click();
  await page.getByTestId('libera-on').click();
  await expect(page.getByTestId('libera-hint')).toBeVisible();
  await expect(page.getByTestId('senza-magie-hint')).toHaveCount(0);
  await page.getByTestId('incastro-start').click();
  const game = page.getByTestId('incastro');
  await expect(game).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('tok-0')).toHaveCount(0);
  await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'me', { timeout: 30_000 });
  expect(await page.evaluate(() => localStorage.getItem('totem.incastro.libera.v1'))).toBe('true');
});
