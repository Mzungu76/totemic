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


test('variante di prova «Con la Rabbia»: si sceglie, compare la pietra «Grr», lo stato, il badge, e passa dopo una mossa', async ({ page }) => {
  await prepare(page, 4); // seme pari: inizia il giocatore 0
  await begin(page, 4);
  await expect(page.getByTestId('rg-ready-0')).toBeVisible();
  await expect(page.getByTestId('rg-ready-1')).toBeVisible();
  // alla prima mossa non ci sono azioni speciali
  await expect(page.getByTestId('stone-rage')).toHaveCount(0);
  const first = await turnText(page);
  expect(await turnSomething(page)).toBe(true);
  await expect.poll(() => turnText(page)).not.toBe(first);
  // ora tocca all'altro giocatore: toccando una testa compaiono la pietra «Zz» e la pietra «Grr»
  await page.getByTestId('hit-2').click();
  await expect(page.getByTestId('ring')).toHaveAttribute('data-rage', 'offered');
  await expect(page.getByTestId('stone-zz')).toBeVisible();
  await expect(page.getByTestId('stone-rage')).toBeVisible();
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/rage-ring.png' });
  await page.getByTestId('stone-rage').click({ force: true });
  await expect(page.getByTestId('ring')).toHaveAttribute('data-rage', 'armed');
  await expect(page.getByTestId('stone-rage')).toContainText('Conferma');
  await page.getByTestId('stone-rage').click({ force: true }); // conferma
  await expect(page.getByTestId('ring')).toHaveCount(0);
  await expect(page.getByTestId('rage-status')).toContainText('arrabbiato');
  await expect(page.getByTestId('grr-2')).toBeVisible();
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/rage-angry.png' });
  await expect(page.getByTestId('rg-used-1')).toBeVisible();
  await expect(page.getByTestId('rg-ready-0')).toBeVisible();
  // finché c'è un animale arrabbiato non si può usare nessuna azione speciale
  await page.getByTestId('hit-3').click();
  if (await page.getByTestId('ring').count()) {
    await expect(page.getByTestId('stone-zz')).toHaveCount(0);
    await expect(page.getByTestId('stone-rage')).toHaveCount(0);
    await page.getByTestId('stone-0').click({ force: true });
  } else await page.getByRole('button', { name: 'Ok' }).click();
  // il giocatore 0 muove: la rabbia passa
  expect(await turnSomething(page)).toBe(true);
  await expect(page.getByTestId('rage-status')).toHaveCount(0);
  await expect(page.getByTestId('grr-2')).toHaveCount(0);
  // il giocatore 1 ha usato la sua rabbia: nel suo cerchio non c'è più la pietra «Grr»
  await page.getByTestId('hit-3').click();
  if (await page.getByTestId('ring').count()) {
    await expect(page.getByTestId('stone-rage')).toHaveCount(0);
    await page.getByTestId('stone-0').click({ force: true });
  } else await page.getByRole('button', { name: 'Ok' }).click();
});

test('la scelta della variante resta salvata e le altre opzioni la sostituiscono', async ({ page }) => {
  await prepare(page);
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('rage-on').click();
  await expect(page.getByTestId('pie-on')).toHaveCount(0); // niente regola della torta con le varianti di prova
  await page.getByTestId('firelast-on').click();
  await expect(page.getByTestId('rage-hint')).toHaveCount(0);
  await expect(page.getByTestId('firelast-hint')).toBeVisible();
  await page.getByTestId('rage-on').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toBeVisible();
  await expect(page.getByTestId('rg-ready-0')).toBeVisible();
  await page.goto('/');
  await page.getByTestId('play').click();
  await expect(page.getByTestId('rage-hint')).toBeVisible();
});

test('partita completa contro il bot con la Rabbia: il bot gioca, finisce, non dà punti e si rivede', async ({ page }) => {
  await prepare(page, 5);
  await begin(page, 2, 4);
  for (let i = 0; i < 80; i++) {
    await expect.poll(async () => (await page.getByTestId('incastro-end').count()) > 0 || (await turnText(page)).includes('tocca a te'), { timeout: 30_000 }).toBe(true);
    if (await page.getByTestId('incastro-end').count()) break;
    // al proprio turno si prova a far arrabbiare, poi si gira: copre entrambi i percorsi
    if (i === 1) {
      await page.getByTestId('hit-1').click();
      if (await page.getByTestId('stone-rage').count()) {
        await page.getByTestId('stone-rage').click({ force: true });
        await page.getByTestId('stone-rage').click({ force: true });
        continue;
      }
      if (await page.getByTestId('ring').count()) await page.getByTestId('stone-0').click({ force: true });
      else if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
    }
    if (!(await turnSomething(page))) break;
  }
  await expect(page.getByTestId('incastro-end')).toBeVisible({ timeout: 30_000 });
  const progress = await page.evaluate(() => JSON.parse(localStorage.getItem('makoka.progress.v1') ?? 'null'));
  expect(progress?.rating?.games ?? 0).toBe(0); // le varianti di prova non danno punti
  await page.getByTestId('replay-open').click();
  await expect(page.getByTestId('replay')).toBeVisible();
  const total = await page.locator('[data-testid^="rtick-"]').count();
  expect(total).toBeGreaterThan(2);
  for (let k = 1; k <= total; k++) await page.getByTestId(`rtick-${k}`).click();
  await expect(page.getByTestId('replay-caption')).toBeVisible();
});

test('toccando le icone degli effetti accanto al giocatore compare un popup che li spiega', async ({ page }) => {
  await prepare(page, 4);
  await begin(page, 4);
  await page.getByTestId('rg-ready-0').click();
  await expect(page.getByTestId('effect-help')).toHaveAttribute('data-effect', 'rage');
  await expect(page.getByTestId('effect-help')).toContainText('far arrabbiare');
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/effect-help.png' });
  await page.getByTestId('effect-help-close').click();
  await expect(page.getByTestId('effect-help')).toHaveCount(0);
  await page.getByTestId('zz-ready-1').click();
  await expect(page.getByTestId('effect-help')).toHaveAttribute('data-effect', 'sleep');
  await expect(page.getByTestId('effect-help')).toContainText('addormentare');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('effect-help')).toHaveCount(0);
});

// Il volto arrabbiato resta finché l'avversario ha finito la sua mossa, poi si calma.
test('Rabbia: il volto resta arrabbiato durante la mossa dell’avversario e poi si calma', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretBotDelay', '300');
    localStorage.setItem('totem.secretStart', '1,2,3,4');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('rage-on').click();
  await page.getByTestId('opp-0').click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId('height-4').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'me', { timeout: 20_000 }); // il bot ha fatto la prima mossa
  // osserva il DOM: quando compare «si calma» quanti volti arrabbiati ci sono in quello stesso istante?
  await page.evaluate(() => {
    const w = window as unknown as { __calm: number | null };
    w.__calm = null;
    new MutationObserver(() => {
      const cap = document.querySelector('[data-testid="caption"]');
      if (w.__calm === null && cap?.textContent?.includes('si calma')) w.__calm = document.querySelectorAll('[data-testid^="grr-"]').length;
    }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true });
  });
  const ids = await page.locator('[data-testid^="hit-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!));
  let raged = false;
  for (const id of ids) {
    await page.getByTestId(id).click();
    if (await page.getByTestId('stone-rage').count()) {
      await page.getByTestId('stone-rage').click({ force: true });
      await page.getByTestId('stone-rage').click({ force: true });
      raged = true;
      break;
    }
    if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
  }
  expect(raged).toBe(true);
  await expect(page.locator('[data-testid^="grr-"]')).toHaveCount(1);
  // il bot muove (l'arrabbiato non si allinea): subito dopo la sua mossa il volto è ancora arrabbiato, poi si calma
  await expect.poll(() => page.evaluate(() => (window as unknown as { __calm: number | null }).__calm), { timeout: 15_000 }).not.toBeNull();
  expect(await page.evaluate(() => (window as unknown as { __calm: number | null }).__calm)).toBe(1); // la didascalia «si calma» compare con il volto ancora arrabbiato
  await expect(page.locator('[data-testid^="grr-"]')).toHaveCount(0, { timeout: 5000 }); // poi si calma
});
