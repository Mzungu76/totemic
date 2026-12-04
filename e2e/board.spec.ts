import { expect, test } from '@playwright/test';

test('classifica: spiriti del campo dichiarati, posizione, grado e traguardi', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    const d = new Date().toISOString().slice(0, 7);
    const days = Array.from({ length: 18 }, (_, i) => `${d}-${String(i + 1).padStart(2, '0')}`);
    localStorage.setItem('makoka.progress.v1', JSON.stringify({ total: 800, seasons: { [d]: 800 }, day: { date: '', bot: 0, online: 0 }, awarded: [], best: 7, claimed: [3, 7], rating: { rating: 1250, games: 30 }, training: { rating: 1100, games: 30 }, active: { [d]: days } }));
  });
  await page.goto('/');
  await page.getByTestId('home-board').click();
  await expect(page.getByTestId('board')).toBeVisible();
  await expect(page.getByTestId('board-rank')).toContainText('su 500');
  await expect(page.getByTestId('board-points')).toContainText('1340 punti = 1250 bravura + 90 costanza');
  await expect(page.getByTestId('board-training')).toContainText('Allenamento (simulato): 1100');
  await expect(page.getByTestId('board-grade')).toHaveText('Cacciatore');
  await expect(page.getByTestId('board-how')).toContainText('5 punti per ogni giorno');
  await expect(page.getByText('competitor')).toHaveCount(0); // niente etichetta sugli spiriti
  await expect(page.getByTestId('board-full')).toContainText('Mostra tutta la classifica (500)');
  await page.getByTestId('board-full').click();
  await expect(page.locator('.n-brow')).toHaveCount(500);
  await expect(page.getByTestId('board-me')).toBeVisible();
  // traguardi: 3 e 7 giorni raggiunti, 14 no
  await expect(page.getByTestId('ms-7')).toHaveClass(/on/);
  await expect(page.getByTestId('ms-14')).not.toHaveClass(/on/);
  await page.getByTestId('board-back').click();
  await expect(page.getByTestId('home')).toBeVisible();
});

test('album delle stelle: calendario del mese, giorni risolti e giorno passato in allenamento', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    // ieri risolto con tre stelle (se è almeno il giorno di lancio); oggi non ancora giocato
    const y = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    localStorage.setItem('makoka.puzzle.v1', JSON.stringify({ days: { [y]: { tries: 1, solved: true, stars: 3 } } }));
  });
  await page.goto('/#/album');
  await expect(page.getByTestId('album')).toBeVisible();
  const today = new Date().toISOString().slice(0, 10);
  const y = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  await expect(page.getByTestId(`album-day-${today.slice(8)}`)).toBeEnabled();
  if (y.slice(0, 7) === today.slice(0, 7) && y >= '2026-11-25') {
    await expect(page.getByTestId('album-total')).toContainText('1 giorno risolto · 3 stelle · 1 con tre stelle');
    // un giorno passato si apre in allenamento: niente tentativo ufficiale
    await page.getByTestId(`album-day-${y.slice(8)}`).click();
    await expect(page.getByTestId('puzzle-solved')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('puzzle-start')).toHaveText('Allenati');
    await expect(page.getByTestId('puzzle-solution-btn')).toBeVisible();
  }
});
