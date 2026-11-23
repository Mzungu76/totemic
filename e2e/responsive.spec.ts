import { expect, test } from '@playwright/test';
import { BOT1, HUMAN, prepare } from './helpers';

const VIEWPORTS = [
  { width: 360, height: 640 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 414, height: 896 },
  { width: 430, height: 932 },
  { width: 1280, height: 800 },
];

for (const vp of VIEWPORTS) {
  test(`schermata di gioco ${vp.width}×${vp.height}: niente scroll, totem intero e non coperto`, async ({ page }, info) => {
    await page.setViewportSize(vp);
    await prepare(page, { orientations: [2, 2, 5, 5, 5, 1], players: [HUMAN, BOT1] });
    await page.goto('/#/game');
    await page.getByTestId('block-3').click();
    const noScroll = await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1 && document.documentElement.scrollWidth <= window.innerWidth + 1);
    expect(noScroll).toBe(true);
    const stage = (await page.getByTestId('totem-stage').boundingBox())!;
    const panel = (await page.locator('.control-panel').boundingBox())!;
    const chips = (await page.locator('.view-selector').boundingBox())!;
    expect(stage.y + stage.height).toBeLessThanOrEqual(chips.y + 1);
    expect(chips.y + chips.height).toBeLessThanOrEqual(panel.y + 1);
    expect(panel.y + panel.height).toBeLessThanOrEqual(vp.height + 1);
    // Tutti i blocchi dentro l'area del totem (non tagliati) e la faccia animale leggibile.
    for (let i = 1; i <= 6; i++) {
      const b = (await page.getByTestId(`block-${i}`).boundingBox())!;
      expect(b.y).toBeGreaterThanOrEqual(stage.y - 1);
      expect(b.y + b.height).toBeLessThanOrEqual(stage.y + stage.height + 1);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(vp.width);
    }
    const front = (await page.getByTestId('block-1').boundingBox())!;
    // Il blocco è abbastanza grande da leggere l'emblema (≥ 100 px di larghezza).
    expect(front.width).toBeGreaterThan(100);
    // Il pulsante RUOTA rispetta la dimensione di tocco minima.
    const rotate = (await page.getByTestId('rotate-button').boundingBox())!;
    expect(rotate.height).toBeGreaterThanOrEqual(48);
    await page.screenshot({ path: info.outputPath(`game-${vp.width}x${vp.height}.png`) });
  });
}

test('tutte le viste: screenshot di controllo a 390×844', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await prepare(page, { orientations: [0, 0, 1, 3, 5, 2], players: [HUMAN, BOT1] });
  await page.goto('/#/game');
  await page.getByTestId('block-3').click();
  for (const v of ['front', 'back', 'left', 'right', 'top', 'iso']) {
    await page.getByTestId(`view-${v}`).click();
    await expect(page.locator('svg.totem-svg')).toHaveAttribute('data-view', v);
    await page.getByTestId('totem-stage').screenshot({ path: info.outputPath(`view-${v}.png`) });
  }
});
