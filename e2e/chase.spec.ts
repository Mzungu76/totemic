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

async function begin(page: Page, opp: number, height = 4) {
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('chase-on').click();
  await expect(page.getByTestId('chase-hint')).toBeVisible();
  await page.getByTestId(`opp-${opp}`).click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId(`height-${height}`).click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toBeVisible();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
}

const turnText = async (page: Page) => (await page.getByTestId('turn-label').textContent()) ?? '';

async function hold(page: Page) {
  const pt = await page.getByTestId('ring-hold').evaluate((el) => {
    const r = el.getBoundingClientRect();
    for (let f = 0.9; f > 0.05; f -= 0.05) {
      for (const dx of [0, -0.25, 0.25]) {
        const x = r.left + r.width * (0.5 + dx);
        const y = r.top + r.height * f;
        const free = [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]].every(([ox, oy]) => document.elementFromPoint(x + ox, y + oy) === el);
        if (free) return { x, y };
      }
    }
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.move(pt.x, pt.y);
  await page.mouse.down();
  await expect(page.getByTestId('ring')).toHaveCount(0, { timeout: 4000 });
  await page.mouse.up();
}

async function turnSomething(page: Page): Promise<boolean> {
  const blocks = await page.locator('[data-testid^="hit-"]').count();
  for (let pos = 1; pos <= blocks; pos++) {
    await page.getByTestId(`hit-${pos}`).click();
    if (await page.getByTestId('ring').count()) {
      await hold(page);
      return true;
    }
    if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
  }
  return false;
}


test('variante di prova «Rabbia e Inseguimento»: pietra «Insegui», scelta di chi insegue, conferma, badge e didascalia', async ({ page }) => {
  await prepare(page, 4);
  await begin(page, 4, 5);
  for (const i of [0, 1]) await expect(page.getByTestId(`ch-ready-${i}`)).toBeVisible();
  // alla prima mossa non ci sono azioni speciali
  await expect(page.getByTestId('stone-chase')).toHaveCount(0);
  const first = await turnText(page);
  expect(await turnSomething(page)).toBe(true);
  await expect.poll(() => turnText(page)).not.toBe(first);
  // il secondo giocatore: tocca una testa, compare «Insegui»; si prova ogni testa finché l'inseguimento è possibile
  const blocks = await page.locator('[data-testid^="hit-"]').count();
  let started = false;
  for (let pos = 1; pos <= blocks && !started; pos++) {
    await page.getByTestId(`hit-${pos}`).click();
    if (await page.getByTestId('stone-chase').count()) {
      await page.getByTestId('stone-chase').click({ force: true });
      if ((await page.getByTestId('ring').getAttribute('data-chase')) === 'choosing') started = true;
    }
    if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
  }
  expect(started).toBe(true);
  await expect(page.getByTestId('chase-status')).toContainText('Tocca');
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/chase-choose.png' });
  // si tocca un animale alla volta finché uno è un inseguitore valido
  const ids = await page.locator('[data-testid^="hit-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!));
  for (const id of ids) {
    await page.getByTestId(id).click({ force: true });
    if ((await page.getByTestId('ring').getAttribute('data-chase')) === 'armed') break;
    if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
  }
  await expect(page.getByTestId('ring')).toHaveAttribute('data-chase', 'armed');
  await expect(page.getByTestId('stone-chase')).toContainText('Conferma');
  await page.getByTestId('stone-chase').click({ force: true });
  await expect(page.getByTestId('ring')).toHaveCount(0);
  await expect(page.getByTestId('ch-used-1')).toBeVisible();
  await expect(page.getByTestId('ch-ready-0')).toBeVisible();
  await expect(page.getByTestId('caption')).toContainText('insegue');
  // il badge si apre con la spiegazione
  await page.getByTestId('ch-used-1').click();
  await expect(page.getByTestId('effect-help')).toHaveAttribute('data-effect', 'chase');
});

for (const width of [320, 360, 412]) {
  test(`le sedie con tre effetti stanno nello schermo a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 780 });
    await prepare(page, 4);
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('chase-on').click();
    await page.getByTestId('opp-2').click();
    await page.getByTestId('fmt-single').click();
    await page.getByTestId('incastro-start').click();
    await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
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
