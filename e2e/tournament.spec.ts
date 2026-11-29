import { expect, test, type Page } from '@playwright/test';

async function prepare(page: Page, botDelay = '40') {
  await page.addInitScript(
    ([d]) => {
      localStorage.setItem('totem.secretSeed', '4'); // seme pari: comincia il giocatore
      localStorage.setItem('totem.secretBotDelay', d);
      localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    },
    [botDelay],
  );
}

async function begin(page: Page, opp: number, height: number) {
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('tournament-on').click();
  await expect(page.getByTestId('tournament-hint')).toBeVisible();
  await page.getByTestId(`opp-${opp}`).click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId(`height-${height}`).click();
  await page.getByTestId('incastro-start').click();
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

/** Gira la testa `pos` (1 = base) di uno scatto, se si può. */
async function turnHead(page: Page, pos: number): Promise<boolean> {
  await page.getByTestId(`hit-${pos}`).click({ force: true });
  if (await page.getByRole('button', { name: 'Ok' }).count()) {
    await page.getByRole('button', { name: 'Ok' }).click();
    return false;
  }
  if (!(await page.getByTestId('ring').count())) return false;
  await hold(page); // toccando una testa è già scelto uno scatto
  return true;
}

test('variante da torneo: opzione, 4–6 teste, totem allineato, niente torta né prima mossa a uno scatto', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('tournament-on').click();
  await expect(page.getByTestId('tournament-hint')).toContainText('nessun totem casuale');
  await expect(page.getByTestId('height-3')).toHaveCount(0); // da 4 a 6 teste
  await expect(page.getByTestId('pie-on')).toHaveCount(0); // niente regola della torta
  await page.getByTestId('opp-0').click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId('height-5').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-o', '0,0,0,0,0');
  await expect(page.getByTestId('opening-banner')).toContainText('mancano 5 teste');
  await expect(page.getByTestId('opening-banner')).toContainText('Caos');
  await expect(page.getByTestId('phase-pill')).toContainText('Caos');
  await expect(page.getByTestId('first-rule')).toHaveCount(0);
  await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'me');
});

for (const height of [4, 6]) {
  test(`variante da torneo a ${height} teste: l'apertura finisce quando tutte le teste hanno lasciato il Fuoco`, async ({ page }) => {
    await prepare(page, '300');
    await begin(page, 0, height);
    let ended = false;
    for (let i = 0; i < 4 * height && !ended; i++) {
      await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'me', { timeout: 20_000 });
      if ((await page.getByTestId('opening-banner').count()) === 0) {
        await expect(page.getByTestId('opening-end')).toContainText('Ordine');
        ended = true;
        break;
      }
      // tocca una testa dopo l'altra, finché una gira
      for (let k = 0; k < height; k++) if (await turnHead(page, ((i + k) % height) + 1)) break;
      if ((await page.getByTestId('opening-banner').count()) === 0) {
        await expect(page.getByTestId('opening-end')).toBeVisible();
        ended = true;
      }
    }
    expect(ended).toBe(true);
    await expect(page.getByTestId('phase-pill')).toContainText('Ordine');
    await expect(page.getByTestId('incastro')).toHaveAttribute('data-over', 'false');
  });
}

test('versione torneo 2: opzione, Caos, Paura che allinea (si gioca o si toglie)', async ({ page }) => {
  await prepare(page, '300');
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('tournament2-on').click();
  await expect(page.getByTestId('tournament2-hint')).toContainText('Effetti contemporanei');
  await expect(page.getByTestId('height-3')).toHaveCount(0);
  await page.getByTestId('opp-0').click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId('height-4').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('phase-pill')).toContainText('Caos');
  await expect(page.getByTestId('fe-ready-0')).toBeVisible();
  // prima mossa: una rotazione (gli effetti non si giocano alla prima mossa)
  await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'me');
  expect(await turnHead(page, 2)).toBe(true);
  await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'me', { timeout: 20_000 });
  const pending = await page.getByTestId('fear-pending').count();
  if (pending) {
    // il bot ha già spaventato una testa: si può togliere la paura con la propria
    await expect(page.getByTestId('fear-cancel')).toBeVisible();
    await page.getByTestId('fear-cancel').click();
    await expect(page.getByTestId('fe-used-0')).toBeVisible();
    return;
  }
  // si prova ogni testa finché compare la pietra «Paura»
  let armed = false;
  for (let pos = 1; pos <= 4 && !armed; pos++) {
    await page.getByTestId(`hit-${pos}`).click({ force: true });
    if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
    if (await page.getByTestId('stone-fear').count()) {
      await page.getByTestId('stone-fear').click({ force: true });
      armed = (await page.getByTestId('ring').getAttribute('data-fear')) === 'armed';
    }
  }
  expect(armed).toBe(true);
  await hold(page);
  await expect(page.getByTestId('fear-pending')).toBeVisible();
  await expect(page.getByTestId('fe-used-0')).toBeVisible();
  await expect(page.getByTestId('fear-pending')).toContainText('spaventato');
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/torneo2-paura.png' });
  // il bot muove; poi la Paura scatta (o il bot la toglie): lo dice la didascalia
  await expect(page.getByTestId('caption')).toContainText(/Scatta la Paura|toglie la paura/, { timeout: 20_000 });
});
