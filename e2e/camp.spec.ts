import { expect, test } from '@playwright/test';

test.describe('accampamento', () => {
  test('dalla home si apre l’accampamento: totem con sei teste, fuoco e tende, senza carte né dado', async ({ page }) => {
    await page.goto('/?dev=1');
    await page.getByTestId('open-camp').click();
    await expect(page.getByTestId('camp-screen')).toBeVisible();
    for (let i = 1; i <= 6; i++) await expect(page.getByTestId(`block-${i}`)).toBeAttached();
    await expect(page.locator('[data-testid^="view-stone-"]')).toHaveCount(6);
    await expect(page.locator('[data-testid^="view-stone-"][data-here="true"]')).toHaveCount(1);
    await expect(page.locator('.fan, .pile, [data-testid="cards-draw"]')).toHaveCount(0);
    // nessun comando di navigazione libera: né trascinamento né pulsanti del piatto
    await expect(page.getByTestId('orbit-left')).toHaveCount(0);
  });

  test('le pietre luminose girano tutto il paesaggio a passi di 60° senza cambiare l’inclinazione', async ({ page }) => {
    await page.goto('/#/camp');
    const stage = page.getByTestId('totem-stage');
    const yaw0 = Number(await stage.getAttribute('data-yaw'));
    const pitch0 = await stage.getAttribute('data-pitch');
    await page.locator('[data-turns="1"]').dispatchEvent('click');
    await expect.poll(async () => Number(await stage.getAttribute('data-yaw'))).toBeCloseTo(yaw0 + 60, 0);
    await page.locator('[data-turns="-1"]').dispatchEvent('click');
    await page.locator('[data-turns="-1"]').dispatchEvent('click');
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
    const tents = () => page.locator('.camp-item[data-tile]:not([style*="hidden"])').count();
    // le tende sono immagini del mondo: ne compare almeno una in qualche angolo del giro
    let max = 0;
    for (let i = 0; i < 12; i++) {
      max = Math.max(max, await tents());
      await page.locator('[data-turns="1"]').dispatchEvent('click');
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
          // vista in primo piano: tessera dell'atlante = angolo/30
          return `${animal}-${Number(await blk.getAttribute('data-tile')) * 30}`;
        }),
      );
    let prev = await views();
    const seen: string[][] = [prev];
    for (let k = 1; k <= 6; k++) {
      const target = ((k * 60 + 180) % 360) - 180;
      await page.locator('[data-turns="1"]').dispatchEvent('click');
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

  test('toccando una pietra la camera va direttamente a guardare il totem da quel lato', async ({ page }) => {
    await page.goto('/#/camp');
    const stage = page.getByTestId('totem-stage');
    // la pietra due passi a destra: servono 120° di rotazione, in un solo tocco
    await page.locator('[data-turns="2"]').dispatchEvent('click');
    await expect.poll(async () => Math.round(Number(await stage.getAttribute('data-yaw')))).toBe(120);
    // ora quella pietra è di fronte, accesa e inattiva
    await expect(page.locator('[data-testid^="view-stone-"][data-here="true"]')).toHaveCount(1);
    await page.locator('[data-turns="-3"]').dispatchEvent('click'); // quella dietro: mezzo giro
    await expect.poll(async () => Math.abs(Math.round(Number(await stage.getAttribute('data-yaw'))))).toBe(60);
  });
});
