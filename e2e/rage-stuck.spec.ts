import { expect, test } from '@playwright/test';

// Partenza fissa [0,3,3,3]: la prima mossa (obbligata) porta il gruppo a [0,4,4,4]. Facendo arrabbiare la testa 2 si stacca a 5: la sua rotazione la allineerebbe alla base e il gruppo 4-4 si allineerebbe a lei, quindi chi deve muovere non ha mosse e perde.
test('Rabbia: senza mosse legali si perde, prima lo si spiega, poi il totem si chiude e parte il Makoka', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretBotDelay', '400');
    localStorage.setItem('totem.secretStart', '0,3,3,3');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    localStorage.setItem('totem.secretClassic', '1'); // gioco classico (gli effetti si provano qui)
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('play-training').click();
  await page.getByTestId('opp-0').click();
  await page.getByTestId('height-4').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'me', { timeout: 20_000 }); // il bot ha fatto la mossa obbligata
  await page.getByTestId('hit-2').click();
  await expect(page.getByTestId('stone-rage')).toBeVisible();
  await page.getByTestId('stone-rage').click({ force: true });
  await page.getByTestId('stone-rage').click({ force: true }); // conferma
  // prima la spiegazione…
  const banner = page.getByTestId('stuck-banner');
  await expect(banner).toBeVisible();
  await expect(banner).toContainText('Senza mosse');
  await expect(banner).toContainText('arrabbiato');
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/stuck-banner.png' });
  await expect(page.getByTestId('incastro-end')).toHaveCount(0);
  // …poi il totem si chiude da solo e compare il Makoka
  await expect(page.getByTestId('makoka')).toBeVisible({ timeout: 10_000 });
  await expect(banner).toHaveCount(0);
  await expect(page.getByTestId('winner')).toContainText('Hai vinto');
});
