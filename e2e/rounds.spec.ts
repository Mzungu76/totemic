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
  await page.getByTestId('play-training').click();
  await page.getByTestId(`mode-${mode}`).click();
  await page.getByTestId(opp).click();
  await page.getByTestId(`height-${h}`).click();
  await page.getByTestId('incastro-start').click();
  const board = page.getByTestId('incastro');
  await expect(board).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  return board;
}

test.describe('Variante «Tre giri»', () => {
  test('si sceglie nelle regole: totem allineato, 3 effetti a testa, giro 1 di 3', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('play-training').click();
    await expect(page.getByTestId('mode-lune')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('height-3')).toHaveCount(0);
    const board = await start(page, 'opp-4', 5);
    await expect(board).toHaveAttribute('data-o', '0,0,0,0,0');
    await expect(page.getByTestId('round-pill')).toHaveAttribute('aria-label', 'Tre Lune · Luna 1 di 3 · 0–0');
    await expect(page.getByTestId('round-pill')).toHaveText('Luna 1 di 3');
    await expect(page.getByTestId('zz-ready-0')).toHaveCount(0);
    await expect(page.getByTestId('tok-0')).toHaveAttribute('data-left', '3');
    await expect(page.getByTestId('tok-1')).toHaveAttribute('data-left', '3');
    // in apertura nessun effetto: il cerchio offre solo le rotazioni
    await page.getByTestId('hit-2').click();
    await expect(page.getByTestId('ring')).toBeVisible();
    await expect(page.getByTestId('stone-zz')).toHaveCount(0);
    await expect(page.getByTestId('stone-rage')).toHaveCount(0);
    // toccando i gettoni si apre la spiegazione
    await page.getByTestId('stone-0').click({ force: true });
    await page.getByTestId('tok-0').click();
    await expect(page.getByTestId('effect-help')).toHaveAttribute('data-effect', 'tok');
    await expect(page.getByTestId('effect-help')).toContainText('spareggio');
    await page.getByTestId('effect-help-close').click();
  });

  test('gettoni: dopo l’apertura Sonno o Rabbia al posto della mossa, ciascuno costa un gettone', async ({ page }) => {
    await prepare(page, 4, '0,2,2,4');
    const board = await start(page, 'opp-4', 4);
    await expect(board).toHaveAttribute('data-current', '0');
    await page.getByTestId('hit-2').click(); // il bisonte, allineato al lupo
    await expect(page.getByTestId('ring')).toHaveAttribute('data-sleep', 'offered');
    await expect(page.getByTestId('ring')).toHaveAttribute('data-rage', 'offered');
    await page.getByTestId('stone-zz').click({ force: true });
    await page.getByTestId('stone-zz').click({ force: true }); // conferma
    await expect(page.getByTestId('sleep-status')).toContainText('dorme');
    await expect(page.getByTestId('tok-0')).toHaveAttribute('data-left', '2');
    await expect(page.getByTestId('tok-1')).toHaveAttribute('data-left', '3');
    await expect(board).toHaveAttribute('data-current', '1');
  });

  test('toccando una testa a metà gruppo gira tutto il gruppo, niente sigilli', async ({ page }) => {
    await prepare(page, 4, '0,0,3,3');
    const board = await start(page, 'opp-4', 4);
    await page.getByTestId('hit-4').click(); // la testa più in alto del gruppo Lupo–Puma: gira tutto il gruppo
    await page.getByTestId('stone-1').dispatchEvent('click');
    await expect(board).toHaveAttribute('data-o', /^0,0,4,4/);
    await expect(page.locator('[data-testid^="seal-"]')).toHaveCount(0);
    await expect(page.locator('[data-testid^="fx-break"]')).toHaveCount(0);
  });

  test('chi completa il totem vince il giro: popup, punteggio, si riparte dal totem allineato', async ({ page }) => {
    await prepare(page, 4, '0,0,0,5');
    const board = await start(page, 'opp-4', 4);
    await page.getByTestId('hit-4').click(); // la testa in cima torna al Fuoco: totem completo
    await page.getByTestId('stone-1').dispatchEvent('click');
    await expect(page.getByTestId('lap-pop')).toBeVisible({ timeout: 6000 });
    await expect(page.getByTestId('lap-pop')).toContainText('vince la Luna 1');
    await expect(page.getByTestId('lap-tok')).toContainText('3');
    await page.getByTestId('lap-ok').click();
    await expect(page.getByTestId('lap-pop')).toHaveCount(0);
    await expect(page.getByTestId('round-pill')).toHaveAttribute('aria-label', /Tre Lune · Luna 2 di 3 · (1–0|0–1)/);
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
