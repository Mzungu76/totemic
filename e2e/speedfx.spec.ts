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

async function start(page: Page, opp: string, h: number) {
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('rules-speedfx').click();
  await page.getByTestId(opp).click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId(`height-${h}`).click();
  await page.getByTestId('incastro-start').click();
  const board = page.getByTestId('incastro');
  await expect(board).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  return board;
}

test.describe('Variante «Speed con effetti»', () => {
  test('si sceglie nelle regole: da 4 a 5 teste, tutti e due hanno il Sonno', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('rules-speedfx').click();
    await expect(page.getByTestId('speedfx-hint')).toContainText('Inseguimento');
    await expect(page.getByTestId('height-3')).toHaveCount(0);
    await expect(page.getByTestId('height-6')).toHaveCount(0);
    const board = await start(page, 'opp-4', 5);
    await expect(board).toHaveAttribute('data-laps', '0,0,0,0,0');
    await expect(page.getByTestId('zz-ready-0')).toBeVisible();
    await expect(page.getByTestId('zz-ready-1')).toBeVisible();
  });

  test('chi chiude il primo giro sceglie il premio nel popup', async ({ page }) => {
    await prepare(page, 4, '5,6,6,6');
    const board = await start(page, 'opp-4', 4);
    await page.getByTestId('hit-1').click(); // la base, l'ultima testa prima del Fuoco: 5 → 6
    await page.getByTestId('stone-1').dispatchEvent('click');
    await expect(board).toHaveAttribute('data-turn', '3');
    await expect(page.getByTestId('reward')).toBeVisible({ timeout: 6000 });
    await expect(page.getByTestId('reward-sleep')).toBeVisible();
    await page.getByTestId('reward-chase').click();
    await expect(page.getByTestId('reward')).toHaveCount(0);
    await expect(board).toHaveAttribute('data-turn', '4');
    await expect(page.getByTestId('caption')).toContainText('scambia il Sonno con l\'Inseguimento');
  });

  test('se chiude il bot, sceglie da solo e il popup lo annuncia', async ({ page }) => {
    await prepare(page, 5, '12,12,12,5'); // seme dispari: tocca al bot, che può solo chiudere il giro
    await start(page, 'opp-3', 4);
    await expect(page.getByTestId('reward')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('reward')).toHaveAttribute('data-auto', 'true');
    await expect(page.getByTestId('reward')).toHaveCount(0, { timeout: 6000 });
  });
});
