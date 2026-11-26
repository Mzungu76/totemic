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

async function begin(page: Page, opp: number, fmt: 'single' | 'bo3' = 'single', height?: number) {
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId(`opp-${opp}`).click();
  await page.getByTestId(`fmt-${fmt}`).click();
  if (height) await page.getByTestId(`height-${height}`).click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toBeVisible();
}

/** Aspetta la fine dell'animazione di preparazione del totem. */
async function ready(page: Page) {
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
}

const turnText = async (page: Page) => (await page.getByTestId('turn-label').textContent()) ?? '';

/** Aspetta il proprio turno (o la fine). */
async function myTurn(page: Page, text = 'tocca a te') {
  await expect.poll(async () => (await page.getByTestId('incastro-end').count()) > 0 || (await turnText(page)).includes(text), { timeout: 25_000 }).toBe(true);
}

/** Tiene premuto sulla testa scelta finché il cerchio si chiude e il gruppo gira. */
async function hold(page: Page) {
  // un punto della testa che non sia coperto da una pietra del cerchio
  const pt = await page.getByTestId('ring-hold').evaluate((el) => {
    const r = el.getBoundingClientRect();
    for (let f = 0.9; f > 0.05; f -= 0.05) {
      for (const dx of [0, -0.25, 0.25]) {
        const x = r.left + r.width * (0.5 + dx);
        const y = r.top + r.height * f;
        // il punto e i suoi vicini devono essere liberi: le pietre pulsano e ingrandiscono il loro bordo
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

/** Gira un gruppo qualsiasi che si possa muovere, di un solo scatto. */
async function turnSomething(page: Page): Promise<boolean> {
  const blocks = await page.locator('[data-testid^="hit-"]').count();
  for (let pos = 1; pos <= blocks; pos++) {
    await page.getByTestId(`hit-${pos}`).click();
    if (await page.getByTestId('ring').count()) {
      await hold(page);
      return true;
    }
    // gruppo allineato al fuoco: avviso da chiudere
    if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
  }
  return false;
}

test.describe('Nim a incastro', () => {
  test('creazione: scelta dell\'avversario e regole', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByTestId('play').click();
    await expect(page.getByTestId('incastro-setup')).toBeVisible();
    await expect(page.locator('[data-testid^="opp-"]')).toHaveCount(5);
    await expect(page.locator('[data-testid^="fmt-"]')).toHaveCount(2);
    await page.getByTestId('incastro-help').click();
    await expect(page.getByTestId('incastro-rules')).toContainText('allinea tutto il totem');
    await expect(page.getByTestId('incastro-rules')).toContainText('un solo scatto');
    await expect(page.getByTestId('incastro-setup-rules')).toContainText('tira un dado');
    await expect(page.getByTestId('incastro-setup-rules')).toContainText('più di due');
    await page.getByTestId('incastro-strategy').locator('summary').click();
    await expect(page.getByTestId('incastro-strategy')).toContainText('Parti dalla fine');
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
    // azzurro = scatti al blocco sotto, giallo = al blocco sopra; stanno sul giunto: il giallo in alto a destra, l'azzurro in basso a sinistra
    await expect(belows.first()).toHaveClass(/blue/);
    const aboves = page.locator('[data-testid^="above-"]');
    if (await aboves.count()) await expect(aboves.first()).not.toHaveClass(/blue/);
    await expect(page.locator('.mneed__tip, .mneed__arc')).toHaveCount(0); // niente frecce né punte
    const i0 = Number((await belows.first().getAttribute('data-testid'))!.replace('below-', ''));
    const blk = (await page.getByTestId(`block-${i0 + 1}`).boundingBox())!;
    const bb = (await belows.first().boundingBox())!;
    expect(bb.x + bb.width / 2).toBeLessThan(blk.x + blk.width / 2); // a sinistra del totem
    const up = page.getByTestId(`above-${i0}`);
    if (await up.count()) {
      const ub = (await up.boundingBox())!;
      expect(ub.x + ub.width / 2).toBeGreaterThan(blk.x + blk.width / 2); // a destra
      expect(ub.y).toBeLessThan(bb.y); // il giunto sopra sta più in alto di quello sotto
    }
    // cerchio degli spiriti: una pietra per ogni scatto possibile, la pietra 0 annulla
    await page.getByTestId('hit-1').click();
    if (await page.getByTestId('ring').count()) {
      const max = Number(await page.getByTestId('ring').getAttribute('data-max'));
      // la pietra 1 è già scelta (toccarla di nuovo girerebbe): si provano le altre
      for (let k = 2; k <= max; k++) {
        await page.getByTestId(`stone-${k}`).click({ force: true }); // le pietre pulsano: mai ferme per Playwright
        await expect(page.getByTestId('ring')).toHaveAttribute('data-steps', String(k));
      }
      await page.getByTestId('stone-0').click({ force: true });
      await expect(page.getByTestId('ring')).toHaveCount(0);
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
    // la serie finita contro un bot dà punti (almeno quelli di partecipazione), registrati nel browser
    const progress = await page.evaluate(() => JSON.parse(localStorage.getItem('makoka.progress.v1') ?? 'null'));
    expect(progress?.total).toBeGreaterThan(0);
    expect(progress?.rating?.games).toBe(1); // la bravura è stata aggiornata una sola volta
    expect(Object.values(progress?.active ?? {}).flat().length).toBe(1); // e oggi conta come giorno di gioco
    // nessun effetto di rotazione: solo incastri e vittoria
    await expect(page.getByTestId('fx-moved')).toHaveCount(0);
    await expect(page.getByTestId('victory-fx')).toBeAttached(); // animazione di vittoria dietro il risultato
    await page.getByTestId('rematch').click();
    await expect(page.getByTestId('incastro-end')).toHaveCount(0);
  });

  test('i bot non sono istantanei: prima annunciano, poi girano', async ({ page }) => {
    await prepare(page);
    await page.addInitScript(() => localStorage.setItem('totem.secretBotDelay', '500'));
    await begin(page, 1);
    // il seme 5 fa iniziare il bot
    await expect(page.getByTestId('turn-label')).toContainText('Fiume Calmo');
    // il bot annuncia illuminando d'azzurro il gruppo che muoverà (niente cerchio di pietre)
    await expect(page.getByTestId('halo').first()).toHaveAttribute('data-tone', 'opp', { timeout: 8000 });
    await expect(page.getByTestId('ring-watch')).toHaveCount(0);
    await expect(page.getByTestId('caption')).toHaveCount(0);
    await expect(page.getByTestId('caption')).toContainText('Fiume Calmo gira', { timeout: 8000 });
  });

  test('due persone: i turni si alternano sullo stesso telefono', async ({ page }) => {
    await prepare(page);
    await begin(page, 4);
    await ready(page);
    const first = await turnText(page);
    expect(first).toContain('tocca a te');
    expect(await turnSomething(page)).toBe(true);
    await expect.poll(() => turnText(page)).not.toBe(first);
    await expect(page.getByTestId('caption')).toContainText(/Giocatore|Ospite/);
  });

  test('cerchio degli spiriti: toccando di nuovo la pietra scelta il gruppo gira', async ({ page }) => {
    await prepare(page, 4);
    await begin(page, 4);
    await ready(page);
    const first = await turnText(page);
    for (let pos = 1; pos <= 6; pos++) {
      await page.getByTestId(`hit-${pos}`).click();
      if (await page.getByTestId('ring').count()) break;
      if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
    }
    await expect(page.getByTestId('ring')).toHaveAttribute('data-steps', '1');
    await page.getByTestId('stone-1').click({ force: true }); // seconda pressione sulla pietra scelta: gira
    await expect(page.getByTestId('ring')).toHaveCount(0);
    await expect.poll(() => turnText(page)).not.toBe(first);
  });

  test('la prima mossa della partita è di un solo scatto, poi si torna al massimo normale', async ({ page }) => {
    await prepare(page, 4); // seme pari: inizi tu
    await begin(page, 4);
    await expect(page.getByTestId('first-rule')).toBeVisible();
    // il primo gruppo che si può muovere
    let found = false;
    for (let pos = 1; pos <= 6 && !found; pos++) {
      await page.getByTestId(`hit-${pos}`).click();
      if (await page.getByTestId('ring').count()) found = true;
      else if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
    }
    expect(found).toBe(true);
    await expect(page.getByTestId('ring')).toHaveAttribute('data-max', '1');
    await expect(page.getByTestId('ring')).toHaveAttribute('data-steps', '1');
    // la prima mossa è di un solo scatto: le pietre fuori portata non compaiono nemmeno
    await expect(page.getByTestId('stone-2')).toHaveCount(0);
    await expect(page.getByTestId('stone-1')).toHaveCount(1);
    await hold(page);
    await expect(page.getByTestId('first-rule')).toHaveCount(0);
    // dalla seconda mossa il massimo torna quello del gruppo (in generale più di 1)
    let maxSeen = 0;
    for (let pos = 1; pos <= 6; pos++) {
      await page.getByTestId(`hit-${pos}`).click();
      if (await page.getByTestId('ring').count()) {
        maxSeen = Math.max(maxSeen, Number(await page.getByTestId('ring').getAttribute('data-max')));
        await page.getByTestId('stone-0').click({ force: true });
      } else if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
    }
    expect(maxSeen).toBeGreaterThan(1);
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
    await expect(page.getByTestId('round-pill')).toContainText('0–0');
  });

  test('l\'aquila sta sempre in cima al totem', async ({ page }) => {
    await prepare(page);
    await begin(page, 4);
    await expect(page.getByTestId('block-6')).toHaveAttribute('data-animal', 'eagle');
    await expect(page.getByTestId('block-1')).not.toHaveAttribute('data-animal', 'eagle');
  });

  test('preparazione del totem: i blocchi cadono, poi si può giocare; la selezione illumina tutto il gruppo', async ({ page }) => {
    await prepare(page, 4);
    await page.addInitScript(() => localStorage.setItem('totem.secretBotDelay', '300'));
    await begin(page, 4);
    await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'true');
    await expect(page.getByText('Si prepara il totem')).toBeVisible();
    await expect(page.locator('.camp-block--drop')).toHaveCount(6);
    // durante la preparazione i blocchi non si toccano
    await expect(page.locator('[data-testid^="hit-"]')).toHaveCount(0);
    await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 8000 });
    await expect(page.getByTestId('turn-label')).toContainText('tocca a');
    await expect(page.locator('.camp-block--drop')).toHaveCount(0);
    // selezione: tutti i blocchi del gruppo brillano
    for (let pos = 1; pos <= 6; pos++) {
      await page.getByTestId(`hit-${pos}`).click();
      if (await page.getByTestId('ring').count()) break;
      if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
    }
    expect(await page.locator('.camp-block--sel').count()).toBeGreaterThanOrEqual(1);
  });

  test('vittoria: prima l\'animazione, poi compare il risultato; incastri con effetto sul giunto', async ({ page }) => {
    await prepare(page);
    await page.addInitScript(() => {
      localStorage.setItem('totem.secretBotDelay', '250');
      // registra l'istante in cui compaiono animazione di vittoria, risultato ed effetti di incastro
      const t: Record<string, number> = {};
      (window as unknown as { __t: Record<string, number> }).__t = t;
      new MutationObserver(() => {
        const q = (id: string) => document.querySelector(`[data-testid="${id}"]`);
        if (q('victory-fx') && t.victory === undefined) t.victory = performance.now();
        if (q('incastro-end') && t.end === undefined) t.end = performance.now();
        if ((q('fx-glue') || q('fx-fire')) && t.glue === undefined) t.glue = performance.now();
      }).observe(document, { childList: true, subtree: true });
    });
    await begin(page, 0);
    for (let i = 0; i < 60; i++) {
      await expect.poll(async () => (await page.getByTestId('incastro-end').count()) > 0 || (await page.getByTestId('victory-fx').count()) > 0 || (await turnText(page)).includes('tocca a te'), { timeout: 40_000 }).toBe(true);
      if ((await page.getByTestId('victory-fx').count()) || (await page.getByTestId('incastro-end').count())) break;
      if (!(await turnSomething(page))) break;
    }
    await expect(page.getByTestId('incastro-end')).toBeVisible({ timeout: 10_000 });
    const t = await page.evaluate(() => (window as unknown as { __t: Record<string, number> }).__t);
    expect(t.victory).toBeDefined();
    expect(t.end).toBeGreaterThan(t.victory + 300); // il risultato arriva dopo l'animazione, non subito
    expect(t.glue).toBeDefined(); // almeno un incastro ha avuto il suo effetto
  });

  test('altezza del totem: 3, 4, 5 o 6 blocchi, con l\'aquila sempre in cima', async ({ page }) => {
    await prepare(page, 4);
    await page.goto('/');
    await page.getByTestId('play').click();
    await expect(page.locator('[data-testid^="height-"]')).toHaveCount(4);
    await expect(page.getByTestId('height-6')).toHaveAttribute('aria-checked', 'true'); // il totem intero è il predefinito
    await page.getByTestId('height-3').click();
    await expect(page.getByTestId('height-3')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByTestId('incastro-setup')).toContainText('un solo scatto');
    await page.getByTestId('incastro-help').click();
    await expect(page.getByTestId('incastro-setup-rules')).toContainText('anche solo uno'); // a 3 blocchi nessuna coppia già allineata
    await page.getByTestId('incastro-help-close').click();
    await page.getByTestId('height-5').click();
    await expect(page.getByTestId('incastro-setup')).toContainText('un solo scatto');
  });

  for (const n of [3, 4, 5]) {
    test(`totem a ${n} blocchi: ${n} teste, aquila in cima, numeri e prima mossa giusti, si gioca fino in fondo`, async ({ page }) => {
      await prepare(page, 4); // seme pari: inizia la persona
      await begin(page, 0, 'single', n);
      await ready(page);
      await expect(page.locator('[data-testid^="block-"]')).toHaveCount(n);
      await expect(page.getByTestId(`block-${n}`)).toHaveAttribute('data-animal', 'eagle');
      await expect(page.getByTestId('block-1')).not.toHaveAttribute('data-animal', 'eagle');
      // il totem ingrandito resta sotto la fascia dei messaggi e dentro lo schermo
      const band = (await page.locator('.minfo').boundingBox())!;
      const top = (await page.getByTestId(`block-${n}`).boundingBox())!;
      expect(top.y + top.height * 0.25).toBeGreaterThanOrEqual(band.y + band.height - 10);
      // il limite della prima mossa
      await myTurn(page);
      for (let pos = 1; pos <= n; pos++) {
        await page.getByTestId(`hit-${pos}`).click();
        if (await page.getByTestId('ring').count()) break;
        if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
      }
      if (await page.getByTestId('ring').count()) {
        const max = Number(await page.getByTestId('ring').getAttribute('data-max'));
        expect(max).toBeLessThanOrEqual(1);
        await page.getByTestId('stone-0').click({ force: true });
      }
      // nel gioco non ci sono più le pietre: si gira con il dito
      await expect(page.locator('[data-testid^="view-stone-"]')).toHaveCount(0);
      for (let i = 0; i < 60; i++) {
        await myTurn(page);
        if (await page.getByTestId('victory-fx').count() || (await page.getByTestId('incastro-end').count())) break;
        if (!(await turnSomething(page))) break;
      }
      await expect(page.getByTestId('incastro-end')).toBeVisible({ timeout: 10_000 });
      await expect(page.getByTestId('winner')).toContainText(/Hai vinto|Vince/);
    });
  }

  test('profilo: volto e soprannome si scelgono dalla home e restano', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await expect(page.getByRole('img', { name: 'MAKOKA' })).toBeVisible();
    await page.getByTestId('open-profile').click();
    await page.getByTestId('profile-nick').fill('Cuor di Lupo');
    await page.getByTestId('face-7').click();
    await page.getByTestId('profile-save').click();
    await expect(page.getByTestId('open-profile')).toContainText('Cuor di Lupo');
    await page.reload();
    await expect(page.getByTestId('open-profile')).toContainText('Cuor di Lupo');
    // il nome compare anche in partita
    await page.getByTestId('play').click();
    await page.getByTestId('opp-4').click();
    await page.getByTestId('fmt-single').click();
    await page.getByTestId('incastro-start').click();
    await expect(page.getByTestId('turn-label')).toContainText('Cuor di Lupo');
  });

  test('Makoka e Rivedi: a fine partita compare la parola, si può rivedere ogni mossa con l\'analisi', async ({ page }) => {
    await prepare(page, 4);
    await begin(page, 4, 'single', 3);
    await ready(page);
    for (let i = 0; i < 80; i++) {
      if (await page.getByTestId('incastro-end').count()) break;
      await myTurn(page);
      if (await page.getByTestId('incastro-end').count()) break;
      await turnSomething(page);
      await page.waitForTimeout(80);
    }
    await expect(page.getByTestId('incastro-end')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId('makoka')).toHaveAttribute('aria-label', 'Makoka');
    await page.getByTestId('replay-open').click();
    await expect(page.getByTestId('replay')).toBeVisible();
    const total = await page.locator('[data-testid^="rtick-"]').count();
    expect(total).toBeGreaterThan(1);
    await expect(page.getByTestId('replay-pill')).toContainText(`Mossa ${total} di ${total}`);
    await page.getByTestId('rtick-1').click();
    await expect(page.getByTestId('replay-pill')).toContainText(`Mossa 1 di ${total}`);
    await expect(page.getByTestId('ring-watch')).toBeVisible();
    await page.getByTestId('replay-next').click();
    await expect(page.getByTestId('replay-pill')).toContainText(`Mossa 2 di ${total}`);
    await page.getByTestId('replay-analysis').click();
    await expect(page.getByTestId('replay-verdict')).toBeVisible();
    await page.getByTestId('replay-close').click();
    await expect(page.getByTestId('incastro-end')).toBeVisible();
  });

  test.describe('rotazione con il dito', () => {
    const yawOf = async (page: Page) => Number(await page.getByTestId('totem-stage').getAttribute('data-yaw'));
    /** Aspetta che il totem sia fermo su una faccia. */
    const settled = async (page: Page) => { await expect.poll(async () => { const v = await yawOf(page); return v % 60 === 0; }, { timeout: 3000 }).toBe(true); await page.waitForTimeout(80); };

    test('il totem segue il dito in modo continuo e poi si ferma su una faccia (multiplo di 60°)', async ({ page }) => {
      await prepare(page, 4);
      await begin(page, 4);
      await ready(page);
      const box = (await page.getByTestId('totem-stage').boundingBox())!;
      const y = box.y + box.height * 0.6;
      const x0 = box.x + 40; // fuori dal totem: nessun blocco da toccare
      expect(await yawOf(page)).toBe(0);
      await page.mouse.move(x0, y);
      await page.mouse.down();
      const seen = new Set<number>();
      for (let i = 1; i <= 14; i++) {
        await page.mouse.move(x0 + i * 9, y);
        await page.waitForTimeout(30);
        seen.add(await yawOf(page));
      }
      // continuo: tanti angoli intermedi diversi, e il totem sta seguendo il dito (non si muove a scatti di 60°)
      expect(seen.size).toBeGreaterThanOrEqual(8);
      expect([...seen].some((v) => Math.abs(v % 60) > 5)).toBe(true);
      expect(await page.getByTestId('totem-stage').getAttribute('data-dragging')).toBe('true');
      await page.mouse.up();
      // rilascio: continua per inerzia e si ferma su una faccia
      await settled(page);
      expect(Math.abs(await yawOf(page))).toBeGreaterThanOrEqual(60);
      await expect(page.getByTestId('totem-stage')).toHaveAttribute('data-dragging', 'false');
    });

    test('un tocco seleziona il blocco, un trascinamento che parte dal blocco lo gira senza selezionarlo', async ({ page }) => {
      await prepare(page, 4);
      await begin(page, 4);
      await ready(page);
      const hit = page.getByTestId('hit-2');
      const b = (await hit.boundingBox())!;
      const cx = b.x + b.width / 2;
      const cy = b.y + b.height / 2;
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      for (let i = 1; i <= 10; i++) await page.mouse.move(cx + i * 12, cy);
      await page.mouse.up();
      await settled(page);
      expect(Math.abs(await yawOf(page))).toBeGreaterThanOrEqual(60);
      await expect(page.getByTestId('ring')).toHaveCount(0); // niente selezione
      // un tocco normale seleziona ancora (e non gira)
      await settled(page);
      const yaw = await yawOf(page);
      for (let pos = 1; pos <= 6; pos++) {
        await page.getByTestId(`hit-${pos}`).click();
        if (await page.getByTestId('ring').count()) break;
        if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
      }
      await expect(page.getByTestId('ring')).toBeVisible();
      expect(await yawOf(page)).toBe(yaw);
    });

    test('con la tastiera le frecce girano di una faccia; il suggerimento sparisce dopo il primo giro', async ({ page }) => {
      await prepare(page, 4);
      await begin(page, 4);
      await ready(page);
      await expect(page.getByTestId('drag-hint')).toBeVisible();
      await page.getByTestId('totem-stage').focus();
      await page.keyboard.press('ArrowRight');
      await expect.poll(() => yawOf(page), { timeout: 3000 }).toBe(60);
      await page.keyboard.press('ArrowLeft');
      await page.keyboard.press('ArrowLeft');
      await expect.poll(() => yawOf(page), { timeout: 3000 }).toBe(-60);
      // il suggerimento resta finché non si trascina davvero
      await expect(page.getByTestId('drag-hint')).toBeVisible();
      const box = (await page.getByTestId('totem-stage').boundingBox())!;
      await page.mouse.move(box.x + 40, box.y + box.height * 0.6);
      await page.mouse.down();
      for (let i = 1; i <= 8; i++) await page.mouse.move(box.x + 40 + i * 10, box.y + box.height * 0.6);
      await page.mouse.up();
      await expect(page.getByTestId('drag-hint')).toHaveCount(0);
      await page.reload(); // l'indirizzo è #/incastro: si riparte dalla creazione partita
      await expect(page.getByTestId('incastro-setup')).toBeVisible();
      await page.getByTestId('incastro-start').click();
      await ready(page);
      await expect(page.getByTestId('drag-hint')).toHaveCount(0); // non ricompare
    });
  });
});

test.describe('turno evidente, luce dell\'avversario e vibrazione', () => {
  test('il turno si vede da una fascia; quando gioca il bot non c\'è il cerchio ma si illumina d\'azzurro il suo gruppo', async ({ page }) => {
    await prepare(page);
    await page.addInitScript(() => localStorage.setItem('totem.secretBotDelay', '700')); // un bot lento: si fa in tempo a guardarlo
    await begin(page, 1, 'single', 3);
    await ready(page);
    await myTurn(page);
    await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'me');
    await expect(page.getByTestId('turn-banner')).toHaveText('Tocca a te');
    await expect(page.getByTestId('halo')).toHaveCount(0);
    expect(await turnSomething(page)).toBe(true);
    // turno del bot: fascia azzurra con il suo nome, luce azzurra sul gruppo, nessun cerchio di pietre
    await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'opp', { timeout: 5000 });
    await expect(page.getByTestId('turn-banner')).toContainText('Tocca a Fiume Calmo');
    await expect(page.getByTestId('halo').first()).toHaveAttribute('data-tone', 'opp', { timeout: 8000 });
    await expect(page.getByTestId('ring')).toHaveCount(0);
  });

  test('vibra quando due teste si allineano e a fine partita; si può spegnere dalle opzioni', async ({ page }) => {
    for (const on of [true, false]) {
      const p = await page.context().newPage();
      await p.addInitScript(
        ([vib]) => {
          localStorage.setItem('totem.secretSeed', '5');
          localStorage.setItem('totem.secretBotDelay', '40');
          localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'normal', tutorialSeen: true, vibration: vib }));
          (window as unknown as { __vib: unknown[] }).__vib = [];
          Object.defineProperty(navigator, 'vibrate', { value: (pat: unknown) => ((window as unknown as { __vib: unknown[] }).__vib.push(pat), true), configurable: true });
        },
        [on],
      );
      await begin(p, 0, 'single', 3);
      await ready(p);
      for (let i = 0; i < 60; i++) {
        await myTurn(p);
        if (await p.getByTestId('incastro-end').count()) break;
        if (!(await turnSomething(p))) break;
      }
      await expect(p.getByTestId('incastro-end')).toBeVisible({ timeout: 30_000 });
      const vib = await p.evaluate(() => (window as unknown as { __vib: unknown[] }).__vib);
      if (on) {
        expect(vib.length).toBeGreaterThan(0);
        expect(vib.some((x) => Array.isArray(x) && x.length >= 5)).toBe(true); // il motivo di fine partita
      } else expect(vib).toEqual([]);
      await p.close();
    }
  });

  test('a fine partita il messaggio è grande: titolo, serie in evidenza e tono diverso se vinci o perdi', async ({ page }) => {
    await prepare(page);
    await begin(page, 0, 'bo3', 3);
    await ready(page);
    for (let i = 0; i < 60; i++) {
      await myTurn(page);
      if (await page.getByTestId('incastro-end').count()) break;
      if (!(await turnSomething(page))) break;
    }
    await expect(page.getByTestId('incastro-end')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.mk-end__who')).toHaveClass(/win|loss/);
    await expect(page.locator('.mk-end__score')).toContainText('Serie');
  });
});
