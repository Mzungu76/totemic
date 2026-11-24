import { expect, test, type Page } from '@playwright/test';

async function prepare(page: Page, seed = 5) {
  await page.addInitScript(
    ([s]) => {
      localStorage.setItem('totem.secretSeed', String(s));
      localStorage.setItem('totem.secretBotDelay', '40');
      localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    },
    [seed],
  );
}

async function begin(page: Page, opp: number, fmt: 'single' | 'bo3' = 'single') {
  await page.goto('/');
  await page.getByTestId('new-incastro').click();
  await page.getByTestId(`opp-${opp}`).click();
  await page.getByTestId(`fmt-${fmt}`).click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toBeVisible();
}

const turnText = async (page: Page) => (await page.getByTestId('turn-label').textContent()) ?? '';

/** Aspetta il proprio turno (o la fine). */
async function myTurn(page: Page, text = 'Tocca a te') {
  await expect.poll(async () => (await page.getByTestId('incastro-end').count()) > 0 || (await turnText(page)).includes(text), { timeout: 25_000 }).toBe(true);
}

/** Gira un gruppo qualsiasi che si possa muovere, di un solo scatto. */
async function turnSomething(page: Page): Promise<boolean> {
  for (let pos = 1; pos <= 6; pos++) {
    await page.getByTestId(`hit-${pos}`).click();
    if (await page.getByTestId('step-bubble').count()) {
      await page.getByTestId('rotate-confirm').click();
      return true;
    }
    // gruppo incollato al fuoco: avviso da chiudere
    if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
  }
  return false;
}

test.describe('Nim a incastro', () => {
  test('creazione: scelta dell\'avversario e regole', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByTestId('new-incastro').click();
    await expect(page.getByTestId('incastro-setup')).toBeVisible();
    await expect(page.locator('[data-testid^="opp-"]')).toHaveCount(5);
    await expect(page.locator('[data-testid^="fmt-"]')).toHaveCount(2);
    await page.getByTestId('incastro-help').click();
    await expect(page.getByTestId('incastro-rules')).toContainText("l'ultimo collegamento");
    await expect(page.getByTestId('incastro-rules')).toContainText('un solo scatto');
    await expect(page.getByTestId('incastro-setup-rules')).toContainText('tira un dado');
    await expect(page.getByTestId('incastro-setup-rules')).toContainText('più di due');
    await page.getByTestId('incastro-help-close').click();
  });

  test('numeri accanto ai blocchi, tocchi e scatti: mai oltre il massimo; partita completa contro il bot', async ({ page }) => {
    await prepare(page);
    await begin(page, 0);
    await myTurn(page);
    // ogni blocco con un collegamento aperto mostra i suoi scatti verso il sotto (e verso il sopra se c'è un vicino aperto)
    const belows = page.locator('[data-testid^="below-"]');
    expect(await belows.count()).toBeGreaterThan(0);
    const vals = await belows.evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-n'))));
    expect(vals.every((v) => v >= 1 && v <= 5)).toBe(true);
    // azzurro = scatti al blocco sotto (punta in basso), giallo = al blocco sopra (punta in alto)
    await expect(belows.first()).toHaveClass(/blue/);
    const aboves = page.locator('[data-testid^="above-"]');
    if (await aboves.count()) await expect(aboves.first()).not.toHaveClass(/blue/);
    await expect(belows.first().locator('.mneed__tip.down')).toHaveCount(1);
    if (await aboves.count()) await expect(aboves.first().locator('.mneed__tip.up')).toHaveCount(1);
    // scatti: salgono a ogni tocco, ripartono da 1 dopo il massimo
    await page.getByTestId('hit-1').click();
    if (await page.getByTestId('step-bubble').count()) {
      const max = Number(await page.getByTestId('step-badge').getAttribute('data-max'));
      for (let k = 2; k <= max; k++) {
        await page.getByTestId('step-badge').click();
        await expect(page.getByTestId('step-badge')).toHaveAttribute('data-steps', String(k));
      }
      await page.getByTestId('step-badge').click();
      await expect(page.getByTestId('step-badge')).toHaveAttribute('data-steps', '1');
      await page.getByTestId('step-cancel').click();
    } else {
      await page.getByRole('button', { name: 'Ok' }).click();
    }
    // si gioca fino alla fine
    for (let i = 0; i < 60; i++) {
      await myTurn(page);
      if (await page.getByTestId('incastro-end').count()) break;
      if (!(await turnSomething(page))) break;
    }
    await expect(page.getByTestId('incastro-end')).toBeVisible();
    await expect(page.getByTestId('winner')).toContainText(/Hai vinto|Vince/);
    // l'ultima mossa incolla un collegamento: effetto sulle teste e luce sullo sciamano che l'ha fatta; nessun effetto di rotazione
    await expect(page.getByTestId('fx-align').first()).toBeAttached();
    await expect(page.locator('[data-testid^="shaman-"][data-testid$="-flash"]')).toHaveCount(1);
    await expect(page.getByTestId('fx-moved')).toHaveCount(0);
    await page.getByTestId('rematch').click();
    await expect(page.getByTestId('incastro-end')).toHaveCount(0);
  });

  test('i bot non sono istantanei: prima annunciano, poi girano', async ({ page }) => {
    await prepare(page);
    await page.addInitScript(() => localStorage.setItem('totem.secretBotDelay', '500'));
    await begin(page, 1);
    // il seme 5 fa iniziare il bot
    await expect(page.getByTestId('turn-label')).toContainText('Medio');
    await expect(page.getByTestId('intent')).toBeVisible({ timeout: 8000 });
    await expect(page.getByTestId('caption')).toHaveCount(0);
    await expect(page.getByTestId('caption')).toContainText('Medio gira', { timeout: 8000 });
  });

  test('due persone: i turni si alternano sullo stesso telefono', async ({ page }) => {
    await prepare(page);
    await begin(page, 4);
    const first = await turnText(page);
    expect(first).toMatch(/Giocatore [12]/);
    expect(await turnSomething(page)).toBe(true);
    await expect.poll(() => turnText(page)).not.toBe(first);
    await expect(page.getByTestId('caption')).toContainText('Giocatore');
  });

  test('la prima mossa della partita è di un solo scatto, poi si torna al massimo normale', async ({ page }) => {
    await prepare(page, 4); // seme pari: inizi tu
    await begin(page, 4);
    await expect(page.getByTestId('first-rule')).toBeVisible();
    // il primo gruppo che si può muovere
    let found = false;
    for (let pos = 1; pos <= 6 && !found; pos++) {
      await page.getByTestId(`hit-${pos}`).click();
      if (await page.getByTestId('step-bubble').count()) found = true;
      else if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
    }
    expect(found).toBe(true);
    await expect(page.getByTestId('step-badge')).toHaveAttribute('data-max', '1');
    await expect(page.getByTestId('step-preview')).toContainText('un solo scatto');
    // un altro tocco non aumenta gli scatti
    await page.getByTestId('step-badge').click();
    await expect(page.getByTestId('step-badge')).toHaveAttribute('data-steps', '1');
    await page.getByTestId('rotate-confirm').click();
    await expect(page.getByTestId('first-rule')).toHaveCount(0);
    // dalla seconda mossa il massimo torna quello del gruppo (in generale più di 1)
    let maxSeen = 0;
    for (let pos = 1; pos <= 6; pos++) {
      await page.getByTestId(`hit-${pos}`).click();
      if (await page.getByTestId('step-bubble').count()) {
        maxSeen = Math.max(maxSeen, Number(await page.getByTestId('step-badge').getAttribute('data-max')));
        await page.getByTestId('step-cancel').click();
      } else if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
    }
    expect(maxSeen).toBeGreaterThan(1);
  });

  test('gli sciamani: a braccia aperte solo quello di chi muove', async ({ page }) => {
    await prepare(page, 4);
    await begin(page, 4);
    await expect(page.getByTestId('shaman-0')).toBeVisible();
    await expect(page.getByTestId('shaman-1')).toBeVisible();
    await expect(page.locator('[data-testid^="shaman-"][data-casting="true"]')).toHaveCount(1);
    await expect(page.getByTestId('tag-0')).toHaveClass(/on/);
    await expect(page.getByTestId('shaman-0')).toHaveAttribute('data-casting', 'true'); // seme pari: inizia il giocatore 1
    expect(await turnSomething(page)).toBe(true);
    await expect(page.getByTestId('shaman-1')).toHaveAttribute('data-casting', 'true');
    await expect(page.getByTestId('shaman-0')).toHaveAttribute('data-casting', 'false');
  });

  test('meglio di tre: serie fino a due partite vinte, chi perde inizia la successiva', async ({ page }) => {
    await prepare(page);
    await begin(page, 0, 'bo3');
    await expect(page.getByTestId('round-pill')).toContainText('Partita 1 di 3');
    let finished = false;
    for (let g = 0; g < 3 && !finished; g++) {
      for (let i = 0; i < 60; i++) {
        await myTurn(page);
        if (await page.getByTestId('incastro-end').count()) break;
        if (!(await turnSomething(page))) break;
      }
      await expect(page.getByTestId('incastro-end')).toBeVisible();
      if (await page.getByTestId('next-game').count()) {
        // serie ancora aperta: punteggio e chi inizia
        await expect(page.getByTestId('series-score')).toContainText(/Serie [0-2]–[0-2]/);
        await page.getByTestId('next-game').click();
        await expect(page.getByTestId('incastro-end')).toHaveCount(0);
        await expect(page.getByTestId('round-pill')).toContainText(`Partita ${g + 2} di 3`);
      } else {
        finished = true;
        await expect(page.getByTestId('winner')).toContainText('serie');
        await expect(page.getByTestId('rematch')).toBeVisible();
      }
    }
    expect(finished).toBe(true);
    // nuova serie: si riparte da 1 a 0 puntini
    await page.getByTestId('rematch').click();
    await expect(page.getByTestId('round-pill')).toContainText('Partita 1 di 3');
    await expect(page.locator('[data-testid^="tag-"] [data-wins="0"]')).toHaveCount(2);
  });

  test('gli sciamani stanno nel campo e cambiano vista quando la camera gira lato', async ({ page }) => {
    await prepare(page, 4);
    await begin(page, 4);
    const sh = page.getByTestId('shaman-0');
    await expect(sh).toBeAttached();
    const views = async () => [await page.getByTestId('shaman-0').getAttribute('data-view'), await page.getByTestId('shaman-1').getAttribute('data-view')];
    const v0 = await views();
    // le due figure non si guardano allo stesso modo: sono ai due lati del totem e guardano verso di lui
    expect(v0[0]).not.toBe(v0[1]);
    await page.locator('[data-testid^="view-stone-"][data-turns="1"]').dispatchEvent('click');
    await expect.poll(async () => (await views()).join()).not.toBe(v0.join());
    // dopo un giro intero (sei passi) tornano alla vista di partenza
    for (let k = 0; k < 5; k++) {
      await page.locator('[data-testid^="view-stone-"][data-turns="1"]').dispatchEvent('click');
      await page.waitForTimeout(450);
    }
    await expect.poll(async () => (await views()).join()).toBe(v0.join());
  });
});
