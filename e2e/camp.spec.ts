import { expect, test } from '@playwright/test';

test.describe('accampamento', () => {
  test('dalla home si apre l’accampamento: totem con sei teste, fuoco e tende, senza carte né dado', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('open-camp').click();
    await expect(page.getByTestId('camp-screen')).toBeVisible();
    for (let i = 1; i <= 6; i++) await expect(page.getByTestId(`block-${i}`)).toBeAttached();
    await expect(page.getByTestId('turn-left')).toBeVisible();
    await expect(page.getByTestId('turn-right')).toBeVisible();
    await expect(page.locator('.fan, .pile, [data-testid="cards-draw"]')).toHaveCount(0);
    // nessun comando di navigazione libera: né trascinamento né pulsanti del piatto
    await expect(page.getByTestId('orbit-left')).toHaveCount(0);
  });

  test('le frecce a terra girano tutto il paesaggio a passi di 60° senza cambiare l’inclinazione', async ({ page }) => {
    await page.goto('/#/camp');
    const stage = page.getByTestId('totem-stage');
    const yaw0 = Number(await stage.getAttribute('data-yaw'));
    const pitch0 = await stage.getAttribute('data-pitch');
    await page.getByTestId('turn-right').dispatchEvent('click');
    await expect.poll(async () => Number(await stage.getAttribute('data-yaw'))).toBeCloseTo(yaw0 + 60, 0);
    await page.getByTestId('turn-left').dispatchEvent('click');
    await page.getByTestId('turn-left').dispatchEvent('click');
    await expect.poll(async () => Number(await stage.getAttribute('data-yaw'))).toBeCloseTo(yaw0 - 60, 0);
    expect(await stage.getAttribute('data-pitch')).toBe(pitch0);
  });

  test('trascinare non gira più il totem', async ({ page }) => {
    await page.goto('/#/camp');
    const stage = page.getByTestId('totem-stage');
    const box = (await stage.boundingBox())!;
    const before = await stage.getAttribute('data-yaw');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 3, { steps: 6 });
    await page.mouse.up();
    expect(await stage.getAttribute('data-yaw')).toBe(before);
  });

  test('girando cambia la vista degli sprite e compaiono le tende', async ({ page }) => {
    await page.goto('/#/camp');
    const tents = () => page.locator('svg.camp-svg image[href*="tent"][visibility="visible"]').count();
    // le tende sono immagini del mondo: ne compare almeno una in qualche angolo del giro
    let max = 0;
    for (let i = 0; i < 12; i++) {
      max = Math.max(max, await tents());
      await page.getByTestId('turn-right').dispatchEvent('click');
      await page.waitForTimeout(450);
    }
    expect(max).toBeGreaterThan(0);
  });

  test('a ogni tocco tutte le teste cambiano vista e nessuna si ferma di profilo (90° o 270°)', async ({ page }) => {
    await page.goto('/#/camp');
    const stage = page.getByTestId('totem-stage');
    const views = async () =>
      Promise.all(
        [1, 2, 3, 4, 5, 6].map(async (i) => {
          const blk = page.locator(`[data-testid="block-${i}"]`);
          const animal = await blk.getAttribute('data-animal');
          // vista in primo piano = l'ultima finestra sull'atlante: tessera = angolo/30 (4 colonne, tessere 352×240)
          const vb = ((await blk.locator('svg').last().getAttribute('viewBox')) ?? '0 0 0 0').split(' ').map(Number);
          return `${animal}-${((vb[1] / 240) * 4 + vb[0] / 352) * 30}`;
        }),
      );
    let prev = await views();
    const seen: string[][] = [prev];
    for (let k = 1; k <= 6; k++) {
      const target = ((k * 60 + 180) % 360) - 180;
      await page.getByTestId('turn-right').dispatchEvent('click');
      await expect.poll(async () => Math.round(Number(await stage.getAttribute('data-yaw')))).toBe(target === -180 ? 180 : target);
      await page.waitForTimeout(150);
      const now = await views();
      for (let i = 0; i < 6; i++) expect(now[i], `blocco ${i + 1} al passo ${k}`).not.toBe(prev[i]);
      prev = now;
      seen.push(now);
    }
    for (const v of seen.flat()) expect(v).not.toMatch(/-(90|270)$/);
    // dopo un giro intero si torna alle stesse viste
    expect(seen[6]).toEqual(seen[0]);
  });
});
