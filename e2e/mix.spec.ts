import { expect, test, type Page } from '@playwright/test';

async function prepare(page: Page, seed = 4) {
  await page.addInitScript(
    ([s]) => {
      localStorage.setItem('totem.secretSeed', String(s));
      localStorage.setItem('totem.secretBotDelay', '40');
      localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    },
    [seed],
  );
}

test.describe('Variante «Mix»', () => {
  test('si sceglie nelle regole: da 4 a 6 teste, totem allineato, nessuno ha il Sonno all’inizio', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('rules-mix').click();
    await expect(page.getByTestId('mix-hint')).toContainText('vince il Sonno');
    await expect(page.getByTestId('height-3')).toHaveCount(0);
    await expect(page.getByTestId('pie-on')).toHaveCount(0);
    await expect(page.getByTestId('mode-caos')).toHaveCount(0);
    await page.getByTestId('opp-4').click();
    await page.getByTestId('fmt-single').click();
    await page.getByTestId('height-5').click();
    await page.getByTestId('incastro-start').click();
    const board = page.getByTestId('incastro');
    await expect(board).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
    await expect(board).toHaveAttribute('data-o', '0,0,0,0,0');
    await expect(board).toHaveAttribute('data-laps', '0,0,0,0,0');
    await expect(page.getByTestId('zz-ready-0')).toHaveCount(0);
    await expect(page.getByTestId('zz-ready-1')).toHaveCount(0);
  });

  test('con 3 teste scelte prima, il Mix parte da 4', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('height-3').click();
    await page.getByTestId('rules-mix').click();
    await expect(page.getByTestId('height-4')).toHaveAttribute('aria-checked', 'true');
    await page.getByTestId('opp-4').click();
    await page.getByTestId('fmt-single').click();
    await page.getByTestId('incastro-start').click();
    await expect(page.getByTestId('incastro')).toHaveAttribute('data-o', '0,0,0,0', { timeout: 10_000 });
  });

  test('contro il bot la partita va avanti (il bot gioca nel Web Worker)', async ({ page }) => {
    await prepare(page, 5); // seme dispari: inizia il bot
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('rules-mix').click();
    await page.getByTestId('opp-3').click();
    await page.getByTestId('fmt-single').click();
    await page.getByTestId('height-4').click();
    await page.getByTestId('incastro-start').click();
    const board = page.getByTestId('incastro');
    await expect(board).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
    await expect(board).not.toHaveAttribute('data-turn', '0', { timeout: 20_000 });
    const o = ((await board.getAttribute('data-o')) ?? '').split(',').map(Number);
    expect(o.filter((x) => x !== 0)).toHaveLength(1); // la prima mossa gira una sola testa
  });
});

test.describe('Mix: premio del Sonno', () => {
  async function startAt(page: Page, seed: number, opp: string) {
    await prepare(page, seed);
    await page.addInitScript(() => localStorage.setItem('totem.secretMix', '5,12,12,12'));
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('rules-mix').click();
    await page.getByTestId(opp).click();
    await page.getByTestId('fmt-single').click();
    await page.getByTestId('height-4').click();
    await page.getByTestId('incastro-start').click();
    const board = page.getByTestId('incastro');
    await expect(board).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
    return board;
  }

  test('chi porta l’ultima testa sul Fuoco vince il Sonno: compare il popup e il gioco aspetta «Ok»', async ({ page }) => {
    const board = await startAt(page, 4, 'opp-4');
    await page.getByTestId('hit-1').click(); // la base, l'unica testa non arrivata: 5 → 6, sul Fuoco
    await page.getByTestId('stone-1').dispatchEvent('click');
    await expect(board).toHaveAttribute('data-turn', '3');
    await expect(page.getByTestId('reward')).toBeVisible({ timeout: 6000 });
    await expect(page.getByTestId('reward')).toHaveAttribute('data-kind', 'sleep');
    await expect(page.getByTestId('reward')).toContainText('il Sonno');
    await page.getByTestId('reward-ok').click();
    await expect(page.getByTestId('reward')).toHaveCount(0);
    await expect(board).toHaveAttribute('data-turn', '3');
  });

  test('se il Sonno va al bot il popup si chiude da solo', async ({ page }) => {
    await startAt(page, 5, 'opp-1'); // seme dispari: tocca al bot
    await expect(page.getByTestId('reward')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('reward')).toHaveAttribute('data-auto', 'true');
    await expect(page.getByTestId('reward-ok')).toHaveCount(0);
    await expect(page.getByTestId('reward')).toHaveCount(0, { timeout: 6000 });
  });
});
