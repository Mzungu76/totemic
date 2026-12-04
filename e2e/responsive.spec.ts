import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { width: 360, height: 640 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 414, height: 896 },
  { width: 430, height: 932 },
  { width: 1280, height: 800 },
];

for (const vp of VIEWPORTS) {
  test(`partita ${vp.width}×${vp.height}: niente scroll, totem intero e fascia dei messaggi libera`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.addInitScript(() => {
      localStorage.setItem('totem.secretSeed', '4');
      localStorage.setItem('totem.secretBotDelay', '40');
      localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
      localStorage.setItem('totem.secretClassic', '1'); // gioco classico (gli effetti si provano qui)
    });
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('play-training').click();
    await page.getByTestId('opp-4').click();
    await page.getByTestId('incastro-start').click();
    await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 8000 });
    const noScroll = await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1 && document.documentElement.scrollWidth <= window.innerWidth + 1);
    expect(noScroll).toBe(true);
    // il totem non finisce sotto i messaggi: la testa in cima è sotto la fascia
    const bar = (await page.locator('.minfo').boundingBox())!;
    const first = page.locator('.minfo__msg').first();
    const msgBottom = (await first.count()) ? (await first.boundingBox())!.y + (await first.boundingBox())!.height : bar.y + bar.height;
    const n = await page.locator('[data-testid^="block-"]').count();
    const top = (await page.getByTestId(`block-${n}`).boundingBox())!;
    expect(top.y + top.height * 0.25).toBeGreaterThanOrEqual(msgBottom - 8);
    for (let i = 1; i <= n; i++) {
      const b = (await page.getByTestId(`block-${i}`).boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(-1);
      expect(b.x + b.width).toBeLessThanOrEqual(vp.width + 1);
    }
  });
}
