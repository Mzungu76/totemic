import { expect, test } from '@playwright/test';

test('classifica: spiriti del campo dichiarati, posizione, grado e traguardi', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    const d = new Date().toISOString().slice(0, 7);
    localStorage.setItem('makoka.progress.v1', JSON.stringify({ total: 420, seasons: { [d]: 420 }, day: { date: '', bot: 0, online: 0 }, awarded: [], best: 7, claimed: [3, 7] }));
  });
  await page.goto('/');
  await page.getByTestId('home-board').click();
  await expect(page.getByTestId('board')).toBeVisible();
  await expect(page.getByTestId('board-rank')).toContainText('su 21');
  await expect(page.getByTestId('board-points')).toContainText('420 punti questo mese');
  await expect(page.getByTestId('board-grade')).toHaveText('Cacciatore');
  await expect(page.getByTestId('board-spirits-note')).toContainText('non persone');
  await expect(page.getByTestId('board-me')).toBeVisible();
  // traguardi: 3 e 7 giorni raggiunti, 14 no
  await expect(page.getByTestId('ms-7')).toHaveClass(/on/);
  await expect(page.getByTestId('ms-14')).not.toHaveClass(/on/);
  await page.getByTestId('board-back').click();
  await expect(page.getByTestId('home')).toBeVisible();
});
