import { expect, test, type Page } from '@playwright/test';

async function prepare(page: Page, seed = 4, start?: string) {
  await page.addInitScript(
    ([s, st]) => {
      localStorage.setItem('totem.secretSeed', String(s));
      localStorage.setItem('totem.secretBotDelay', '40');
      localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
      if (st) localStorage.setItem('totem.secretMix', String(st));
    },
    [seed, start ?? ''] as const,
  );
}

test.describe('Variante «Speed»', () => {
  test('si sceglie nelle regole: da 4 a 6 teste, totem allineato, niente effetti', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('rules-speed').click();
    await expect(page.getByTestId('speed-hint')).toContainText('non c\'è limite di scatti');
    await expect(page.getByTestId('height-3')).toHaveCount(0);
    await expect(page.getByTestId('pie-on')).toHaveCount(0);
    await page.getByTestId('opp-4').click();
    await page.getByTestId('fmt-single').click();
    await page.getByTestId('height-5').click();
    await page.getByTestId('incastro-start').click();
    const board = page.getByTestId('incastro');
    await expect(board).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
    await expect(board).toHaveAttribute('data-o', '0,0,0,0,0');
    await expect(board).toHaveAttribute('data-laps', '0,0,0,0,0');
    await expect(page.getByTestId('zz-ready-0')).toHaveCount(0);
  });

  test('una testa ferma davanti al Fuoco riparte subito e fa il giro intero in una mossa (pietra 6)', async ({ page }) => {
    await prepare(page, 4, '6,1,2,3');
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('rules-speed').click();
    await page.getByTestId('opp-4').click();
    await page.getByTestId('fmt-single').click();
    await page.getByTestId('height-4').click();
    await page.getByTestId('incastro-start').click();
    const board = page.getByTestId('incastro');
    await expect(board).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
    await page.getByTestId('hit-1').click();
    await expect(page.getByTestId('ring')).toHaveAttribute('data-max', '6');
    await page.getByTestId('stone-6').dispatchEvent('click'); // sceglie
    await expect(page.getByTestId('ring')).toHaveAttribute('data-steps', '6');
    await page.getByTestId('stone-6').dispatchEvent('click'); // conferma
    await expect(board).toHaveAttribute('data-turn', '3');
    await expect(board).toHaveAttribute('data-laps', '2,0,0,0');
    await expect(board).toHaveAttribute('data-o', '0,1,2,3');
  });

  test('contro il bot la partita va avanti', async ({ page }) => {
    await prepare(page, 5); // seme dispari: inizia il bot
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('rules-speed').click();
    await page.getByTestId('opp-2').click();
    await page.getByTestId('fmt-single').click();
    await page.getByTestId('height-4').click();
    await page.getByTestId('incastro-start').click();
    const board = page.getByTestId('incastro');
    await expect(board).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
    await expect(board).not.toHaveAttribute('data-turn', '0', { timeout: 20_000 });
  });
});
