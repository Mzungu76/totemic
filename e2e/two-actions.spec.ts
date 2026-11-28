import { expect, test, type Page } from '@playwright/test';

async function prepare(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretBotDelay', '40');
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

/** Gira un gruppo qualsiasi (tocca una testa, conferma con la pressione). */
async function turnSomething(page: Page): Promise<boolean> {
  const ids = await page.locator('[data-testid^="hit-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!));
  for (const id of ids) {
    await page.getByTestId(id).click();
    if (await page.getByTestId('ring').count()) {
      await hold(page);
      return true;
    }
    if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
  }
  return false;
}

test('variante «Due azioni per turno»: solo in due, ogni turno ha due azioni dello stesso giocatore', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('two-on').click();
  await expect(page.getByTestId('two-hint')).toBeVisible();
  // per ora Difficile e Maestro non sono selezionabili: restano Facile, Medio e l'Ospite sullo stesso telefono
  await expect(page.getByTestId('opp-2')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.getByTestId('opp-3')).toHaveAttribute('aria-disabled', 'true');
  await expect(page.getByTestId('opp-0')).not.toHaveAttribute('aria-disabled', 'true');
  await page.getByTestId('opp-4').click();
  await expect(page.getByTestId('opp-4')).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('fmt-single').click();
  await page.getByTestId('height-4').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('first-rule')).toContainText('Primo turno: due mosse');
  const banner = page.getByTestId('turn-banner');
  const who0 = await banner.getAttribute('data-who');
  await expect(page.getByTestId('action-count')).toContainText('azione 1 di 2');
  expect(await turnSomething(page)).toBe(true);
  // dopo la prima azione tocca ancora allo stesso giocatore, alla seconda
  await expect(page.getByTestId('action-count')).toContainText('azione 2 di 2');
  await expect(banner).toHaveAttribute('data-who', who0!);
  expect(await turnSomething(page)).toBe(true);
  // dopo la seconda tocca all'altro, di nuovo alla prima azione
  await expect(page.getByTestId('action-count')).toContainText('azione 1 di 2');
  await expect(banner).not.toHaveAttribute('data-who', who0!);
});

for (const [opp, name] of [[0, 'Facile'], [1, 'Medio']] as const) {
  test(`variante «Due azioni per turno» contro il ${name}: il bot fa le sue due azioni e poi tocca a te`, async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('two-on').click();
    await page.getByTestId(`opp-${opp}`).click();
    await page.getByTestId('fmt-single').click();
    await page.getByTestId('height-4').click();
    await page.getByTestId('incastro-start').click();
    await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
    const banner = page.getByTestId('turn-banner');
    const count = page.getByTestId('action-count');
    // se comincia il bot, aspetta che finisca le sue due azioni
    await expect(banner).toHaveAttribute('data-who', 'me', { timeout: 30_000 });
    await expect(count).toContainText('azione 1 di 2');
    expect(await turnSomething(page)).toBe(true);
    await expect(count).toContainText('azione 2 di 2');
    expect(await turnSomething(page)).toBe(true);
    // ora gioca il bot (due azioni) e poi torna il turno a te, alla prima azione
    await expect(banner).toHaveAttribute('data-who', 'opp');
    // (il bot può anche chiudere il totem con le sue due azioni: allora la partita finisce)
    await expect
      .poll(
        async () => {
          if (await page.getByTestId('incastro-end').count()) return 'fine';
          if ((await banner.count()) && (await banner.getAttribute('data-who')) === 'me') return 'me';
          return 'attesa';
        },
        { timeout: 30_000 },
      )
      .not.toBe('attesa');
    if (await page.getByTestId('incastro-end').count()) return;
    await expect(count).toContainText('azione 1 di 2');
  });
}
