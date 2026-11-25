import { expect, test } from '@playwright/test';

test.describe('accampamento', () => {
  test('dalla home si apre l’accampamento: totem con sei teste, fuoco e tende, senza carte né dado', async ({ page }) => {
    await page.goto('/#/camp');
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

  test('la scena è un canvas: si disegna, e girando cambia davvero', async ({ page }) => {
    await page.goto('/#/camp');
    const cv = page.getByTestId('camp-canvas');
    await expect(cv).toHaveAttribute('data-ready', '1');
    const snap = () =>
      cv.evaluate((c: HTMLCanvasElement) => {
        const d = c.toDataURL('image/png');
        let h = 0;
        for (let i = 0; i < d.length; i += 7) h = (h * 31 + d.charCodeAt(i)) | 0;
        return { size: d.length, h };
      });
    const a = await snap();
    expect(a.size).toBeGreaterThan(50_000); // non è vuoto
    await page.locator('[data-turns="1"]').dispatchEvent('click');
    await page.waitForTimeout(700);
    expect((await snap()).h).not.toBe(a.h);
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
