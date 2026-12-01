import { expect, test, type Page } from '@playwright/test';

async function prepare(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretBotDelay', '40');
    localStorage.setItem('totem.secretStart', '1,2,3,4');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    localStorage.setItem('totem.secretClassic', '1'); // gioco classico (gli effetti si provano qui)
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

async function turnSomething(page: Page): Promise<boolean> {
  const blocks = await page.locator('[data-testid^="hit-"]').count();
  for (let pos = 1; pos <= blocks; pos++) {
    await page.getByTestId(`hit-${pos}`).click();
    if (await page.getByTestId('ring').count()) {
      if ((await page.getByTestId('ring').getAttribute('data-max')) === '0') {
        await page.getByTestId('stone-0').click({ force: true });
        continue;
      }
      await hold(page);
      return true;
    }
    if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
  }
  return false;
}

test('Inseguimento: terza medaglia, pietra «Insegui», scelta della testa che scappa, conferma e didascalia', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('opp-4').click(); // due persone sullo stesso telefono
  await page.getByTestId('fmt-single').click();
  await page.getByTestId('height-4').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  for (const i of [0, 1]) await expect(page.getByTestId(`ch-ready-${i}`)).toBeVisible();
  // la prima mossa è una rotazione (gli effetti non si giocano alla prima mossa)
  const firstPlayer = await page.getByTestId('incastro').getAttribute('data-current');
  expect(await turnSomething(page)).toBe(true);
  await expect(page.getByTestId('incastro')).not.toHaveAttribute('data-current', firstPlayer!);
  const second = Number(await page.getByTestId('incastro').getAttribute('data-current'));
  // il secondo giocatore prova ogni testa finché compare la pietra «Insegui»
  let armed = 0;
  const blocks = await page.locator('[data-testid^="hit-"]').count();
  for (let pos = 1; pos <= blocks && !armed; pos++) {
    await page.getByTestId(`hit-${pos}`).click({ force: true });
    if (await page.getByTestId('stone-chase').count()) armed = pos;
    else if (await page.getByTestId('ring').count()) await page.getByTestId('stone-0').click({ force: true });
    else if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
  }
  expect(armed).toBeGreaterThan(0);
  await page.getByTestId('stone-chase').click({ force: true });
  await expect(page.getByTestId('chase-status')).toBeVisible();
  // l'inseguitore si colora, le altre teste sono in grigio; se sopra c'è qualcuno si tocca l'inseguito
  if (armed < blocks) {
    await expect(page.getByTestId('chase-status')).toHaveAttribute('data-phase', 'who');
    await page.getByTestId(`hit-${armed + 1}`).click({ force: true }); // una testa che sta sopra
  }
  await expect(page.getByTestId('chase-status')).toHaveAttribute('data-phase', 'rot');
  // compaiono i cerchi degli spiriti sulle due teste (uno solo se l'inseguitore è in cima): si scelgono gli scatti
  await expect(page.getByTestId('ring-chase-a')).toBeVisible();
  await page.getByTestId('ring-chase-a').getByTestId('stone-2').click({ force: true });
  if (armed < blocks) {
    await expect(page.getByTestId('ring-chase-b')).toBeVisible();
    await expect(page.getByTestId('stone-chase')).toContainText('Scatti?');
    await page.getByTestId('ring-chase-b').getByTestId('stone-3').click({ force: true });
  }
  await expect(page.getByTestId('chase-status')).toHaveAttribute('data-phase', 'ready');
  await expect(page.getByTestId('stone-chase')).toContainText('Conferma');
  await page.getByTestId('stone-chase').click({ force: true });
  await expect(page.getByTestId('ring')).toHaveCount(0);
  await expect(page.getByTestId(`ch-used-${second}`)).toBeVisible();
  await expect(page.getByTestId(`ch-ready-${1 - second}`)).toBeVisible();
  await expect(page.getByTestId('caption')).toContainText('insegue');
  await expect(page.getByTestId('caption')).toContainText('ruota di 2 scatti');
  // la medaglia spiega l'effetto
  await page.getByTestId(`ch-used-${second}`).click();
  await expect(page.getByTestId('effect-help')).toHaveAttribute('data-effect', 'chase');
});
