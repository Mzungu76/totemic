import { expect, test, type Page } from '@playwright/test';

async function prepare(page: Page, start = '1,2,3,4', botDelay = '40') {
  await page.addInitScript(
    ([s, d]) => {
      localStorage.setItem('totem.secretSeed', '4');
      localStorage.setItem('totem.secretBotDelay', d);
      localStorage.setItem('totem.secretStart', s);
      localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    },
    [start, botDelay],
  );
}

async function begin(page: Page, opp: number, height: number) {
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('fear-on').click();
  await expect(page.getByTestId('fear-hint')).toBeVisible();
  await page.getByTestId(`opp-${opp}`).click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId(`height-${height}`).click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
}

test('variante di prova «Sonno, Rabbia e Paura»: pietra «Paura», scelta del posto, conferma, badge e segno che segue la testa', async ({ page }) => {
  await prepare(page, '1,2,3,4', '700'); // bot lento: la didascalia della Paura resta leggibile
  await begin(page, 0, 4);
  for (const i of [0, 1]) await expect(page.getByTestId(`fe-ready-${i}`)).toBeVisible();
  await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'me', { timeout: 20_000 }); // il bot ha fatto la prima mossa
  // si prova ogni testa finché la Paura è possibile
  const ids = await page.locator('[data-testid^="hit-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!));
  let started = false;
  for (const id of ids) {
    await page.getByTestId(id).click();
    if (await page.getByTestId('stone-fear').count()) {
      await page.getByTestId('stone-fear').click({ force: true });
      if ((await page.getByTestId('ring').getAttribute('data-fear')) === 'choosing') { started = true; break; }
    }
    if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
  }
  expect(started).toBe(true);
  // prima si sceglie la testa (tutte in grigio)…
  await expect(page.getByTestId('fear-status')).toHaveAttribute('data-phase', 'head');
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/fear-head.png' });
  const ids2 = await page.locator('[data-testid^="hit-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!));
  for (const id of ids2) {
    await page.getByTestId(id).click({ force: true });
    if ((await page.getByTestId('fear-status').getAttribute('data-phase')) === 'dest') break;
    if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
  }
  await expect(page.getByTestId('fear-status')).toHaveAttribute('data-phase', 'dest');
  await expect(page.getByTestId('stone-fear')).toContainText('Dove?');
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/fear-dest.png' });
  // …poi il posto: l'anteprima mostra subito il totem con la testa spostata
  for (const id of ids2) {
    await page.getByTestId(id).click({ force: true });
    if ((await page.getByTestId('fear-status').getAttribute('data-phase')) === 'ready') break;
    if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
  }
  await expect(page.getByTestId('fear-status')).toHaveAttribute('data-phase', 'ready');
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/fear-ready.png' });
  await expect(page.getByTestId('ring')).toHaveAttribute('data-fear', 'armed');
  await expect(page.getByTestId('stone-fear')).toContainText('Conferma');
  await page.getByTestId('stone-fear').click({ force: true });
  await expect(page.getByTestId('ring')).toHaveCount(0);
  await expect(page.getByTestId('fe-used-0')).toBeVisible();
  await expect(page.getByTestId('fe-ready-1')).toBeVisible();
  await expect(page.getByTestId('caption')).toContainText('fa scappare');
  // il segno della paura sta ora vicino al muso della testa spostata
  await expect(page.locator('[data-testid^="fx-"][data-effect="fear"]')).toHaveCount(1);
  await page.getByTestId('fe-used-0').click();
  await expect(page.getByTestId('effect-help')).toHaveAttribute('data-effect', 'fear');
});

for (const width of [320, 360, 412]) {
  test(`le sedie con tre effetti stanno nello schermo a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 780 });
    await prepare(page);
    await begin(page, 2, 4);
    const rects = await page.evaluate(() => {
      const r = (el: Element) => { const b = el.getBoundingClientRect(); return { left: b.left, right: b.right }; };
      return { seats: [...document.querySelectorAll('.mseat')].map(r), chips: [...document.querySelectorAll('.mseat__fx')].map(r), vw: window.innerWidth, sw: document.documentElement.scrollWidth };
    });
    expect(rects.chips).toHaveLength(6);
    for (const s of rects.seats) {
      expect(s.left).toBeGreaterThanOrEqual(-0.5);
      expect(s.right).toBeLessThanOrEqual(rects.vw + 0.5);
    }
    for (const c of rects.chips) expect(c.right).toBeLessThanOrEqual(rects.vw + 0.5);
    expect(rects.sw).toBeLessThanOrEqual(rects.vw);
    expect(rects.seats[0].right).toBeLessThanOrEqual(rects.seats[1].left + 0.5);
  });
}
