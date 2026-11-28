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
  await page.getByTestId('rage-on').click();
  await expect(page.getByTestId('rage-hint')).toBeVisible();
  await page.getByTestId(`opp-${opp}`).click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId(`height-${height}`).click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toBeVisible();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
}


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



test('gli animali che hanno ricevuto un effetto portano un segno vicino al muso, che resta anche dopo che l\'effetto è passato', async ({ page }) => {
  await prepare(page, 4);
  await begin(page, 4, 5);
  expect(await turnSomething(page)).toBe(true);
  // il secondo giocatore fa arrabbiare l'animale 2
  await page.getByTestId('hit-2').click();
  await expect(page.getByTestId('stone-rage')).toBeVisible();
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/fx-ring.png' });
  await page.getByTestId('stone-rage').click({ force: true });
  await page.getByTestId('stone-rage').click({ force: true });
  await expect(page.getByTestId('fx-2')).toHaveAttribute('data-effect', 'rage');
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/fx-rage.png' });
  // il primo muove: la rabbia passa, il segno resta
  expect(await turnSomething(page)).toBe(true);
  await expect(page.getByTestId('rage-status')).toHaveCount(0);
  await expect(page.getByTestId('fx-2')).toHaveAttribute('data-effect', 'rage');
  // il secondo addormenta l'animale 4
  await page.getByTestId('hit-4').click();
  await page.getByTestId('stone-zz').click({ force: true });
  await page.getByTestId('stone-zz').click({ force: true });
  await expect(page.getByTestId('fx-4')).toHaveAttribute('data-effect', 'sleep');
  await expect(page.getByTestId('fx-2')).toHaveAttribute('data-effect', 'rage');
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/fx-both.png' });
  expect(await turnSomething(page)).toBe(true);
  await expect(page.getByTestId('zz-4')).toHaveCount(0); // si è svegliato
  await expect(page.getByTestId('fx-4')).toHaveAttribute('data-effect', 'sleep'); // ma il segno resta
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/fx-after.png' });
  await expect(page.getByTestId('fx-1')).toHaveCount(0); // chi non ha ricevuto nulla non ha segni
});
