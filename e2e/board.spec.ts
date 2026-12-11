import { expect, test } from '@playwright/test';

test('classifica da visitatore: posizione stimata e non ufficiale, con la bravura di allenamento', async ({ page }) => {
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
  await expect(page.getByTestId('board-mine')).toContainText(/1\.?100 punti/);
  await expect(page.getByTestId('board-rank')).toHaveAttribute('data-official', 'false');
  await expect(page.getByTestId('board-unofficial')).toContainText('non è ufficiale');
  await expect(page.getByTestId('board-points')).toContainText('bravura di allenamento');
  await expect(page.getByTestId('board-costanza-pts')).toContainText('90'); // 18 giorni × 5: a parte, non somma ai punti
  await expect(page.getByTestId('board-costanza-days')).toContainText('18 giorni giocati');
  await expect(page.getByTestId('board-training')).toContainText('Allenamento (simulato): 1100');
  await expect(page.getByTestId('board-grade')).toHaveText('Cacciatore');
  await expect(page.getByTestId('board-rule')).toContainText('Cerca un avversario');
  await expect(page.getByText('competitor').first()).toBeVisible(); // gli spiriti hanno l'etichetta (docs/campo.md)
  // di partenza: intorno a me (5 sopra, io, 5 sotto), con me evidenziato
  await expect(page.getByTestId('board-view-around')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('[data-testid=board-list] .n-brow')).toHaveCount(11);
  await expect(page.getByTestId('board-me')).toBeVisible();
  await page.getByTestId('board-more-up').click();
  await expect(page.locator('[data-testid=board-list] .n-brow')).toHaveCount(16);
  // primi 10
  await page.getByTestId('board-view-top').click();
  await expect(page.locator('[data-testid=board-list] .n-brow')).toHaveCount(10);
  await expect(page.getByTestId('board-goto-me')).toBeVisible();
  // tutti: a pagine e con la ricerca
  await page.getByTestId('board-view-all').click();
  await expect(page.locator('[data-testid=board-list] .n-brow')).toHaveCount(25);
  await page.getByTestId('board-full').click();
  await expect(page.locator('[data-testid=board-list] .n-brow')).toHaveCount(50);
  await page.getByTestId('board-search').fill('zzzzzz');
  await expect(page.getByTestId('board-list')).toContainText('Nessun giocatore');
  await page.getByTestId('board-search').fill('');
  await page.getByTestId('board-goto-me').click();
  await expect(page.getByTestId('board-view-around')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('board-me')).toBeVisible();
  // traguardi: 3 e 7 giorni raggiunti, 14 no
  await expect(page.getByTestId('ms-7')).toHaveClass(/on/);
  await expect(page.getByTestId('ms-14')).not.toHaveClass(/on/);
  // le regole stanno in una pagina a parte
  await page.getByTestId('board-how').click();
  await expect(page.getByTestId('score')).toBeVisible();
  await expect(page.getByTestId('score-which')).toContainText('Tre Lune · 6 teste · «Cerca un avversario»');
  await expect(page.getByTestId('score-costanza')).toContainText('5 punti per ogni giorno');
  await expect(page.getByTestId('score-costanza')).toContainText('non entra nei punti');
  await expect(page.getByTestId('score-grades')).toContainText('Cacciatore');
  await expect(page.getByTestId('score-elo')).not.toContainText('K =');
  await page.getByTestId('score-back').click();
  await expect(page.getByTestId('board')).toBeVisible();
  await page.getByTestId('board-back').click();
  await expect(page.getByTestId('home')).toBeVisible();
});

test('classifica da iscritto: posizione e bravura ufficiali, nessuna dicitura «non ufficiale»', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    localStorage.setItem('makoka.progress.v1', JSON.stringify({ total: 800, seasons: {}, day: { date: '', bot: 0, online: 0 }, awarded: [], best: 7, claimed: [], rating: { rating: 1250, games: 30 }, training: { rating: 1100, games: 30 }, active: {} }));
  });
  await page.route('**/api/me', (r) => r.fulfill({ json: { id: 'x', secret: 'y', code: 'ABCDEF', rating: 1250, games: 30, days: 0, friends: [], invites: [], premium: true } }));
  await page.goto('/');
  await page.getByTestId('home-board').click();
  await expect(page.getByTestId('board-rank')).toHaveAttribute('data-official', 'true');
  await expect(page.getByTestId('board-mine')).toContainText(/1\.?250 punti/);
  await expect(page.getByTestId('board-points')).toHaveText('bravura');
  await expect(page.getByTestId('board-unofficial')).toHaveCount(0);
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
