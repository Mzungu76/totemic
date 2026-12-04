import { expect, test } from '@playwright/test';

// Le due sedie (volto, nome, contrassegni Zz e Grr) devono stare dentro lo schermo anche su un telefono stretto.
for (const width of [320, 360, 412]) {
  test(`le sedie con Sonno e Rabbia stanno nello schermo a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 780 });
    await page.addInitScript(() => {
      localStorage.setItem('totem.secretSeed', '4');
      localStorage.setItem('totem.secretBotDelay', '40');
      localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
      localStorage.setItem('totem.secretClassic', '1'); // gioco classico (gli effetti si provano qui)
    });
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('play-training').click();
    await page.getByTestId('opp-2').click(); // Falco Notturno, il nome più lungo
    await page.getByTestId('incastro-start').click();
    await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
    if (process.env.SHOTS) await page.screenshot({ path: `test-results/seats-${width}.png` });
    const rects = await page.evaluate(() => {
      const r = (el: Element) => { const b = el.getBoundingClientRect(); return { left: b.left, right: b.right }; };
      return { seats: [...document.querySelectorAll('.mseat')].map(r), chips: [...document.querySelectorAll('.mseat__zz')].map(r), vw: window.innerWidth, sw: document.documentElement.scrollWidth };
    });
    expect(rects.seats).toHaveLength(2);
    for (const s of rects.seats) {
      expect(s.left).toBeGreaterThanOrEqual(-0.5);
      expect(s.right).toBeLessThanOrEqual(rects.vw + 0.5);
    }
    for (const c of rects.chips) expect(c.right).toBeLessThanOrEqual(rects.vw + 0.5);
    expect(rects.sw).toBeLessThanOrEqual(rects.vw);
    // le due sedie non si sovrappongono
    expect(rects.seats[0].right).toBeLessThanOrEqual(rects.seats[1].left + 0.5);
  });
}
