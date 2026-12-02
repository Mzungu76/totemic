import { expect, test, type Page } from '@playwright/test';

async function prepare(page: Page, seed = 4, start?: string) {
  await page.addInitScript(
    ([s, st]) => {
      localStorage.setItem('totem.secretSeed', String(s));
      localStorage.setItem('totem.secretBotDelay', '40');
      localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
      if (st) localStorage.setItem('totem.secretStart', String(st));
    },
    [seed, start ?? ''] as const,
  );
}

async function start(page: Page, opp: string, h: number, mode = 'lune') {
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId(`mode-${mode}`).click();
  await page.getByTestId(opp).click();
  await page.getByTestId(`height-${h}`).click();
  await page.getByTestId('incastro-start').click();
  const board = page.getByTestId('incastro');
  await expect(board).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  return board;
}

test.describe('Variante «Tre giri»', () => {
  test('si sceglie nelle regole: totem allineato, senza effetti, giro 1 di 3', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByTestId('play').click();
    await expect(page.getByTestId('rules-hint')).toContainText('tre giri');
    await expect(page.getByTestId('height-3')).toHaveCount(0);
    const board = await start(page, 'opp-4', 5);
    await expect(board).toHaveAttribute('data-o', '0,0,0,0,0');
    await expect(page.getByTestId('round-pill')).toHaveText('Tre Lune · giro 1 · 0–0');
    await expect(page.getByTestId('zz-ready-0')).toHaveCount(0);
  });

  test('Spezza e Sigilla: toccando una testa a metà gruppo girano lei e quelle sopra, il giunto si sigilla', async ({ page }) => {
    await prepare(page, 4, '0,0,3,3');
    const board = await start(page, 'opp-4', 4);
    await page.getByTestId('hit-2').click(); // il Bisonte, incollato all'Orso sul Fuoco
    await page.getByTestId('stone-1').dispatchEvent('click');
    await expect(page.getByTestId('fx-break')).toHaveCount(1);
    await expect(board).toHaveAttribute('data-o', /^0,1,3,3/);
    await expect(page.getByTestId('seal-1')).toBeVisible();
    await expect(page.getByTestId('seal-0')).toHaveCount(0);
    // le due teste del giunto spezzato sono in lite: facce arrabbiate dello stesso colore, per la mossa dell'avversario
    await expect(page.getByTestId('grr-1')).toBeVisible();
    await expect(page.getByTestId('grr-2')).toBeVisible();
    const c1 = await page.getByTestId('grr-1').getAttribute('data-feud');
    expect(c1).toBeTruthy();
    await expect(page.getByTestId('grr-2')).toHaveAttribute('data-feud', c1!);
    await expect(page.getByTestId('grr-3')).toHaveCount(0);
  });

  test('chi completa il totem vince il giro: popup, punteggio, si riparte dal totem allineato', async ({ page }) => {
    await prepare(page, 4, '0,0,0,5');
    const board = await start(page, 'opp-4', 4);
    await page.getByTestId('hit-4').click(); // la testa in cima torna al Fuoco: totem completo
    await page.getByTestId('stone-1').dispatchEvent('click');
    await expect(page.getByTestId('lap-pop')).toBeVisible({ timeout: 6000 });
    await expect(page.getByTestId('lap-pop')).toContainText('vince il giro 1');
    await page.getByTestId('lap-ok').click();
    await expect(page.getByTestId('lap-pop')).toHaveCount(0);
    await expect(page.getByTestId('round-pill')).toHaveText(/Tre Lune · giro 2 · (1–0|0–1)/);
    await expect(board).toHaveAttribute('data-over', 'false');
    await expect(board).toHaveAttribute('data-o', '0,0,0,0');
  });

  test('contro il bot la partita va avanti', async ({ page }) => {
    await prepare(page, 5);
    const board = await start(page, 'opp-2', 4);
    await expect(board).not.toHaveAttribute('data-turn', '0', { timeout: 20_000 });
  });

  test('Scintilla: un giro solo, chi completa il totem vince la partita', async ({ page }) => {
    await prepare(page, 4, '0,0,0,5');
    const board = await start(page, 'opp-4', 4, 'scintilla');
    await expect(page.getByTestId('round-pill')).toHaveText('Scintilla');
    await page.getByTestId('hit-4').click();
    await page.getByTestId('stone-1').dispatchEvent('click');
    await expect(board).toHaveAttribute('data-over', 'true');
    await expect(page.getByTestId('lap-pop')).toHaveCount(0);
  });
});
