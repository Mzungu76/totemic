import { expect, test, type Page } from '@playwright/test';

async function prepare(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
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

/** Gira la prima testa che si può girare (un solo scatto). */
async function turnSomething(page: Page): Promise<boolean> {
  const blocks = await page.locator('[data-testid^="hit-"]').count();
  const o = ((await page.getByTestId('incastro').getAttribute('data-o')) ?? '').split(',').map(Number);
  // prima le teste ancora ferme sul Fuoco (in Caos servono per finire la fase), poi le altre
  const order = [...Array(blocks).keys()].map((k) => k + 1).sort((a, b) => Number(o[a - 1] !== 0) - Number(o[b - 1] !== 0)); // hit-k è la testa k-1
  for (const pos of order) {
    const hit = page.getByTestId(`hit-${pos}`);
    if (!(await hit.count())) continue;
    await hit.click();
    if (await page.getByTestId('ring').count()) {
      if ((await page.getByTestId('ring').getAttribute('data-max')) === '0') {
        await page.keyboard.press('Escape');
        continue;
      }
      await hold(page);
      return true;
    }
    if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
  }
  return false;
}

test('Caos e Ordine: titolo CAOS, teste grigie finché non si muovono, passaggio all\'Ordine con il suo titolo', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('rules-caccia').click();
  await page.getByTestId('opp-4').click(); // due persone sullo stesso telefono
  await page.getByTestId('fmt-single').click();
  await page.getByTestId('height-4').click();
  await expect(page.getByTestId('caos-hint')).toBeVisible();
  await expect(page.getByTestId('pie-on')).toHaveCount(0); // niente regola della torta
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('phase-title')).toContainText('CAOS');
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-o', '0,0,0,0');
  await expect(page.getByTestId('phase-title')).toHaveCount(0, { timeout: 5000 });
  await expect(page.getByTestId('opening-banner')).toContainText('mancano 4 teste');
  // una testa gira da sola
  expect(await turnSomething(page)).toBe(true);
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-turn', '1');
  const o = (await page.getByTestId('incastro').getAttribute('data-o'))!.split(',').map(Number);
  expect(o.filter((v) => v !== 0)).toHaveLength(1);
  await expect(page.getByTestId('opening-banner')).toContainText('mancano 3 teste');
  // si prosegue finché tutte le teste hanno lasciato il Fuoco: allora inizia l'Ordine
  for (let i = 0; i < 12; i++) {
    if (await page.getByTestId('phase-title').count()) break;
    const turn = Number(await page.getByTestId('incastro').getAttribute('data-turn'));
    if (!(await turnSomething(page))) break;
    await expect(page.getByTestId('incastro')).not.toHaveAttribute('data-turn', String(turn));
  }
  await expect(page.getByTestId('phase-title')).toContainText('ORDINE');
  await expect(page.getByTestId('phase-title')).toHaveCount(0, { timeout: 5000 });
  await expect(page.getByTestId('opening-end')).toBeVisible();
  await expect(page.getByTestId('opening-banner')).toHaveCount(0);
});

test('Caos e Ordine: la partita contro un bot arriva alla fine', async ({ page }) => {
  test.setTimeout(120_000);
  await prepare(page);
  await page.addInitScript(() => localStorage.setItem('totem.secretBotDelay', '30'));
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('rules-caccia').click();
  await page.getByTestId('opp-0').click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId('height-4').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  for (let i = 0; i < 60; i++) {
    if ((await page.getByTestId('incastro').getAttribute('data-over')) === 'true') break;
    if ((await page.getByTestId('incastro').getAttribute('data-current')) === '0' && !(await page.getByTestId('phase-title').count())) {
      const turn = await page.getByTestId('incastro').getAttribute('data-turn');
      if (await turnSomething(page)) await expect(page.getByTestId('incastro')).not.toHaveAttribute('data-turn', turn!, { timeout: 8000 });
    } else await page.waitForTimeout(300);
  }
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-over', 'true', { timeout: 20_000 });
});

test('Caos e Ordine: la doppia mossa non è mai suggerita; con due cerchi vince solo se la seconda chiude, altrimenti «Azione non possibile»', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretStart', '0,1,2'); // già nell'Ordine: 0,1,2 ha la doppia 1 scatto sulla testa 2, poi 4 scatti sulla 3
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('rules-caccia').click();
  await page.getByTestId('opp-4').click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-o', '0,1,2');
  await expect(page.getByTestId('phase-title')).toHaveCount(0);
  await expect(page.getByTestId('opening-banner')).toHaveCount(0);
  await expect(page.getByTestId('opening-end')).toHaveCount(0);
  // seconda azione sbagliata: tutto annullato, il turno resta
  await page.getByTestId('hit-2').click();
  await expect(page.getByTestId('ring')).toBeVisible();
  await page.getByTestId('hit-3').click();
  await expect(page.getByTestId('ring-dbl-a')).toBeVisible();
  await expect(page.getByTestId('ring-dbl-b')).toBeVisible();
  await expect(page.getByTestId('hunt-badge-1')).toContainText('1');
  await expect(page.getByTestId('hunt-badge-2')).toContainText('2');
  await page.getByTestId('ring-dbl-b').getByTestId('stone-1').click({ force: true });
  await page.screenshot({ path: 'test-results/caccia.png' });
  await page.getByTestId('hunt-go').click();
  await expect(page.getByText('Azione non possibile.')).toBeVisible();
  await page.getByRole('button', { name: 'Ok' }).click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-o', '0,1,2');
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-turn', '2');
  // doppia giusta: 1 scatto alla testa 2 (si allinea con la 3), poi 4 scatti: il gruppo torna al Fuoco
  await page.getByTestId('hit-2').click();
  await page.getByTestId('hit-3').click();
  await page.getByTestId('ring-dbl-b').getByTestId('stone-4').click({ force: true });
  await page.getByTestId('hunt-go').click();
  await expect(page.getByTestId('caption')).toContainText('lancia la caccia');
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-over', 'true', { timeout: 8000 });
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-o', '0,0,0');
});

test('Caccia con Caos e Ordine disattivato: totem casuale equilibrato, niente Caos, da 4 teste', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('rules-caccia').click();
  await page.getByTestId('caos-off').click();
  await expect(page.getByTestId('mode-off-hint')).toBeVisible();
  await expect(page.getByTestId('height-3')).toHaveCount(0); // senza Caos la variante parte da 4 teste
  await page.getByTestId('opp-4').click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId('height-4').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('phase-title')).toHaveCount(0);
  await expect(page.getByTestId('opening-banner')).toHaveCount(0);
  const o = (await page.getByTestId('incastro').getAttribute('data-o'))!.split(',').map(Number);
  expect(o).toHaveLength(4);
  expect(o.some((v) => v !== 0)).toBe(true);
  await expect(page.getByTestId('first-rule')).toBeVisible(); // la prima mossa è di un solo scatto
});

test('Bis: una mossa che allinea dà una seconda mossa; si può terminare il turno', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretStart', '1,2,4,5'); // già nell'Ordine: la base (1) con un solo scatto si allinea con la testa 2
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('rules-bis').click();
  await page.getByTestId('caos-on').click();
  await page.getByTestId('opp-4').click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('bis-banner')).toHaveCount(0);
  const who = await page.getByTestId('incastro').getAttribute('data-current');
  await page.getByTestId('hit-1').click();
  await expect(page.getByTestId('ring')).toBeVisible();
  await hold(page);
  await expect(page.getByTestId('bis-banner')).toBeVisible();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-current', who!); // muove ancora lo stesso
  await page.getByTestId('bis-end').click();
  await expect(page.getByTestId('bis-banner')).toHaveCount(0);
  await expect(page.getByTestId('incastro')).not.toHaveAttribute('data-current', who!);
});

test('Bis obbligatorio: dopo un allineamento la seconda mossa è obbligatoria, niente «Fine turno»', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretStart', '1,2,4,5');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('rules-bisobb').click();
  await page.getByTestId('caos-on').click();
  await page.getByTestId('opp-4').click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  const who = await page.getByTestId('incastro').getAttribute('data-current');
  await page.getByTestId('hit-1').click();
  await hold(page);
  await expect(page.getByTestId('bis-banner')).toContainText('devi muovere ancora');
  await expect(page.getByTestId('bis-end')).toHaveCount(0);
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-current', who!);
  // la seconda mossa: una testa qualsiasi che si può girare
  expect(await turnSomething(page)).toBe(true);
  await expect(page.getByTestId('bis-banner')).toHaveCount(0);
  await expect(page.getByTestId('incastro')).not.toHaveAttribute('data-current', who!);
});

test('Sonno e Rabbia ripetibili: si gioca sempre con la regola della torta, da 4 teste', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretBotDelay', '40');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('rules-sr').click();
  await expect(page.getByTestId('sr-hint')).toBeVisible();
  await expect(page.getByTestId('pie-on')).toHaveCount(0);
  await expect(page.getByTestId('caos-on')).toHaveCount(0); // con gli effetti il totem è sempre casuale
  await expect(page.getByTestId('height-3')).toHaveCount(0);
  await page.getByTestId('opp-1').click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId('height-4').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('pie-prep')).toBeVisible();
  await page.getByTestId('pie-ready').click();
  await expect(page.getByTestId('incastro')).toBeVisible({ timeout: 15_000 });
});
