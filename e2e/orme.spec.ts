import { expect, test } from '@playwright/test';

// Orme (in prova, dall'11/12/2026): una terza Magia. Si sceglie nelle opzioni dell'Allenamento; un gruppo ruota, poi un'altra testa lo segue.
test('Orme: dalle opzioni, il Puma ruota e l’Aquila lo segue girandosi dalla stessa parte', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretStart', '1,2,4,5');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('play-training').click();
  await page.getByTestId('mode-scintilla').click();
  await page.getByTestId('opp-4').click();
  await page.getByTestId('height-4').click();
  await expect(page.getByTestId('orme-hint')).toHaveCount(0);
  await page.getByTestId('orme-on').click();
  await expect(page.getByTestId('orme-hint')).toContainText('lo segue');
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/orme-setup.png', fullPage: true });
  await page.getByTestId('incastro-start').click();
  const board = page.getByTestId('incastro');
  await expect(board).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(board).toHaveAttribute('data-o', '1,2,4,5');
  // il medaglione delle Orme è nella barra; toccato senza gruppo scelto, spiega cosa fare
  await expect(page.getByTestId('medal-orme')).toBeVisible();
  await page.getByTestId('medal-orme').click();
  await expect(page.getByRole('dialog', { name: 'Orme' })).toContainText('tocca il gruppo che ruota');
  await page.getByRole('button', { name: 'Ok' }).click();
  // il Puma (testa 2) ruota di 2 scatti: guarda come il Gufo; poi le Orme
  await page.getByTestId('hit-2').click({ force: true });
  await page.getByTestId('stone-2').dispatchEvent('click');
  await expect(page.getByTestId('orme-start')).toBeVisible();
  await page.getByTestId('orme-start').click();
  await expect(page.getByTestId('orme-line')).toContainText('tocca la testa che lo segue');
  await expect(page.getByTestId('confirm-move')).toBeDisabled();
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/orme-pick.png' });
  // il Gufo guarda già da quella parte: non può seguire
  await page.getByTestId('hit-3').click({ force: true });
  await expect(page.getByRole('dialog', { name: 'Orme' })).toContainText('non può seguire');
  await page.getByRole('button', { name: 'Ok' }).click();
  await expect(page.getByTestId('orme-line')).toContainText('tocca la testa che lo segue');
  // l'Aquila (in cima) sì
  await page.getByTestId('hit-4').click({ force: true });
  await expect(page.getByTestId('orme-line')).toContainText('segue il Puma');
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/orme-ready.png' });
  await page.getByTestId('confirm-move').click();
  await expect(board).toHaveAttribute('data-o', '1,4,4,4');
  await expect(page.getByTestId('caption')).toContainText('usa le Orme');
  await expect(page.getByTestId('fx-4')).toHaveAttribute('data-effect', 'orme');
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/orme-done.png' });
});
