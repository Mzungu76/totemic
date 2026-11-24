import { expect, test, type Page } from '@playwright/test';

/** Prepara il browser: seme fisso (partita ripetibile) e bot veloci. */
async function prepare(page: Page, seed = 7) {
  await page.addInitScript(
    ([s]) => {
      localStorage.setItem('totem.secretSeed', String(s));
      localStorage.setItem('totem.secretBotDelay', '40');
      localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    },
    [seed],
  );
}

/** Dalla home alla partita: `players` posti, il primo è una persona; gli altri bot. */
async function startMatch(page: Page, players = 4) {
  await page.goto('/');
  await page.getByTestId('new-match').click();
  await page.getByTestId(`players-${players}`).click();
  await page.getByTestId('deal-start').click();
  await revealAndContinue(page);
}

/** Tiene premuta la carta, legge la testa e va avanti. Restituisce l'indice della testa. */
async function revealAndContinue(page: Page): Promise<number> {
  await expect(page.getByTestId('deal-face')).toHaveCount(0);
  const back = page.getByTestId('deal-back');
  const box = (await back.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  const head = Number(await page.getByTestId('deal-face').getAttribute('data-head'));
  await page.mouse.up();
  await expect(page.getByTestId('deal-face')).toHaveCount(0);
  await page.getByTestId('deal-next').click();
  return head;
}

const turnText = (page: Page) => page.getByTestId('turn-label').innerText();

/** Aspetta il proprio turno (o la fine). */
async function myTurn(page: Page) {
  await expect.poll(async () => (await page.getByTestId('end').count()) > 0 || (await turnText(page)).includes('Tocca a te'), { timeout: 20_000 }).toBe(true);
}

/** Ruota un blocco: lo sceglie (1 scatto) e conferma. */
async function rotateSomething(page: Page): Promise<boolean> {
  for (let pos = 1; pos <= 6; pos++) {
    await page.getByTestId(`hit-${pos}`).click();
    if (await page.getByTestId('rotate-confirm').count()) {
      await page.getByTestId('rotate-confirm').click();
      return true;
    }
  }
  return false;
}

test.describe('nuovo gioco: identità segrete', () => {
  test('home, creazione e distribuzione: la carta si vede solo tenendo premuto', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    for (const name of ['Nuova partita', 'Come si gioca', 'Regole', 'Storia', 'Opzioni']) await expect(page.getByRole('button', { name })).toBeVisible();
    await page.getByTestId('new-match').click();
    await expect(page.getByTestId('newmatch')).toBeVisible();
    await page.getByTestId('players-6').click();
    await expect(page.getByTestId('seat-5')).toBeVisible();
    await page.getByTestId('players-3').click();
    await expect(page.getByTestId('seat-3')).toHaveCount(0);
    await page.getByTestId('deal-start').click();
    await expect(page.getByTestId('deal')).toBeVisible();
    const head = await revealAndContinue(page);
    expect(head).toBeGreaterThanOrEqual(0);
    await expect(page.getByTestId('match')).toBeVisible();
    // solo la propria testa è segnata come «mia»
    await expect(page.locator('[data-testid^="chip-"][data-mine="true"]')).toHaveCount(1);
    await expect(page.getByTestId(`chip-${head}`)).toHaveAttribute('data-mine', 'true');
  });

  test('senza persone al tavolo non si può iniziare', async ({ page }) => {
    await prepare(page);
    await page.goto('/#/newmatch');
    await page.getByTestId('seat-0-bot').click();
    await expect(page.getByTestId('deal-start')).toBeDisabled();
    await page.getByTestId('seat-0-human').click();
    await expect(page.getByTestId('deal-start')).toBeEnabled();
  });

  test('ruotare: tocchi la testa e gli scatti crescono a ogni tocco; vedi l’anteprima, poi muovono i bot', async ({ page }) => {
    await prepare(page);
    await startMatch(page, 3);
    await myTurn(page);
    const seq0 = Number(await page.getByTestId('match').getAttribute('data-seq'));
    await page.getByTestId('hit-3').click();
    await expect(page.getByTestId('step-bubble')).toBeVisible();
    await expect(page.getByTestId('step-badge')).toHaveAttribute('data-steps', '1');
    await page.getByTestId('hit-3').click();
    await expect(page.getByTestId('step-badge')).toHaveAttribute('data-steps', '2');
    await page.getByTestId('step-badge').click(); // anche toccando il numero
    await expect(page.getByTestId('step-badge')).toHaveAttribute('data-steps', '3');
    await expect(page.getByTestId('step-preview')).toBeVisible();
    await page.getByTestId('rotate-confirm').click();
    await expect(page.getByTestId('caption')).toContainText('Tu ruota');
    await myTurn(page);
    const seq1 = Number(await page.getByTestId('match').getAttribute('data-seq'));
    expect(seq1).toBeGreaterThanOrEqual(seq0 + 3); // la mia + due bot
  });

  test('dopo l’ultimo scatto si riparte da 1; annullare toglie la selezione', async ({ page }) => {
    await prepare(page);
    await startMatch(page, 3);
    await myTurn(page);
    await page.getByTestId('hit-2').click();
    for (const n of [2, 3, 4, 5, 1]) {
      await page.getByTestId('hit-2').click();
      await expect(page.getByTestId('step-badge')).toHaveAttribute('data-steps', String(n));
    }
    await page.getByTestId('step-cancel').click();
    await expect(page.getByTestId('step-bubble')).toHaveCount(0);
  });

  test('una testa che segna esplode: effetto sul totem, punti sulla testa e nel punteggio', async ({ page }) => {
    await prepare(page);
    await startMatch(page, 4);
    await myTurn(page);
    await page.getByTestId('hit-3').click();
    await page.getByTestId('hit-3').click(); // 2 scatti
    await expect(page.getByTestId('step-preview')).toContainText('Puma +2');
    await expect(page.getByTestId('halo')).toBeVisible();
    await page.getByTestId('rotate-confirm').click();
    await expect(page.getByTestId('fx-moved').first()).toBeVisible();
    await expect(page.getByTestId('fx-score').first()).toBeVisible();
    await expect(page.getByTestId('fx-score').first()).toHaveAttribute('data-points', '2');
    // i punti della testa salgono
    await expect(page.locator('[data-testid^="chip-"][data-points="2"]').first()).toBeVisible();
  });

  test('i bot non sono istantanei: prima annunciano la mossa (blocco scelto, scatti che salgono), poi la compiono', async ({ page }) => {
    await prepare(page);
    await page.addInitScript(() => localStorage.setItem('totem.secretBotDelay', '500'));
    await startMatch(page, 3);
    await myTurn(page);
    await page.getByTestId('hit-1').click();
    await page.getByTestId('rotate-confirm').click();
    const seq = Number(await page.getByTestId('match').getAttribute('data-seq'));
    // all'inizio il bot sta pensando: nessuna mossa ancora
    await expect(page.getByTestId('turn-label')).toContainText('pensa');
    expect(Number(await page.getByTestId('match').getAttribute('data-seq'))).toBe(seq);
    // poi annuncia: compare l'annuncio, ma lo stato non è ancora cambiato
    await expect(page.getByTestId('intent').first()).toBeVisible({ timeout: 5000 });
    expect(Number(await page.getByTestId('match').getAttribute('data-seq'))).toBe(seq);
    // infine compie la mossa
    await expect(page.getByTestId('match')).not.toHaveAttribute('data-seq', String(seq), { timeout: 5000 });
  });

  test('fuori dal proprio turno i comandi sono spenti', async ({ page }) => {
    await prepare(page);
    await page.addInitScript(() => localStorage.setItem('totem.secretBotDelay', '500')); // bot lenti: il tempo di provare
    await startMatch(page, 3);
    await myTurn(page);
    await page.getByTestId('hit-1').click();
    await page.getByTestId('rotate-confirm').click();
    // dopo la mossa i comandi spariscono e fuori turno non ricompaiono
    await expect(page.getByTestId('step-bubble')).toHaveCount(0);
    await expect(page.getByTestId('act-accuse')).toHaveCount(0);
    await myTurn(page);
    await page.getByTestId('hit-1').click();
    await expect(page.getByTestId('act-accuse')).toBeVisible();
  });

  test('accusa: serve scegliere giocatore e testa; con 2 giocatori decide la partita', async ({ page }) => {
    await prepare(page);
    await startMatch(page, 2);
    await myTurn(page);
    await page.getByTestId('hit-2').click();
    await page.getByTestId('act-accuse').click();
    await expect(page.getByTestId('accuse-sheet')).toBeVisible();
    await expect(page.getByTestId('accuse-confirm')).toBeDisabled();
    await page.getByTestId('accuse-who-1').click();
    // la propria testa non si può accusare
    const mine = await page.locator('[data-testid^="chip-"][data-mine="true"]').getAttribute('data-testid');
    const myHead = Number(mine!.replace('chip-', ''));
    await expect(page.getByTestId(`accuse-head-${myHead}`)).toBeDisabled();
    const other = [0, 1, 2, 3, 4, 5].find((h) => h !== myHead)!;
    await page.getByTestId(`accuse-head-${other}`).click();
    await expect(page.getByTestId('accuse-confirm')).toBeEnabled();
    await page.getByTestId('accuse-confirm').click();
    await expect(page.getByTestId('end')).toBeVisible();
    await expect(page.getByTestId('winner')).toContainText(/Vince|Hai vinto/);
    // a fine partita si rivelano le identità
    await expect(page.locator('[data-testid^="rank-"]')).toHaveCount(2);
  });

  test('la partita non si chiude prima: si gioca fino all’ultimo round, poi scatta il finale da solo', async ({ page }) => {
    await prepare(page, 11);
    await startMatch(page, 2);
    await myTurn(page);
    // non esiste più il comando «Chiudi»
    await expect(page.getByTestId('act-close')).toHaveCount(0);
    // i comandi compaiono toccando una testa: Ruota (+ Scambia se possibile) e Accusa
    await page.getByTestId('hit-2').click();
    await expect(page.getByTestId('rotate-confirm')).toBeVisible();
    await expect(page.getByTestId('act-accuse')).toBeVisible();
    await page.getByTestId('step-cancel').click();
    await expect(page.getByTestId('round-pill')).toContainText('Round 1/8');
    let sawFinal = false;
    for (let i = 0; i < 80; i++) {
      await myTurn(page);
      if (await page.getByTestId('end').count()) break;
      const phase = await page.getByTestId('match').getAttribute('data-phase');
      if (phase === 'final' && !sawFinal) {
        sawFinal = true;
        await expect(page.getByTestId('round-pill')).toContainText('Finale');
        await page.getByTestId('hit-2').click();
        await expect(page.getByTestId('rotate-confirm')).toBeVisible();
        await expect(page.getByTestId('act-accuse')).toHaveCount(0);
        await page.getByTestId('step-cancel').click();
        await expect(page.getByTestId('caption')).toContainText('inizia il finale');
      } else if (phase === 'free') {
        // fino al finale il numero del round non supera il limite
        const round = Number(await page.getByTestId('match').getAttribute('data-round'));
        expect(round).toBeLessThan(8);
      }
      if (!(await rotateSomething(page))) break;
    }
    await expect(page.getByTestId('end')).toBeVisible();
    expect(sawFinal).toBe(true);
    await expect(page.getByTestId('winner')).toContainText(/Vince|Hai vinto/);
    await page.getByTestId('rematch').click();
    await expect(page.getByTestId('deal')).toBeVisible();
  });

  test('un solo telefono: «Passa il telefono» tra una persona e l’altra', async ({ page }) => {
    await prepare(page);
    await page.goto('/#/newmatch');
    await page.getByTestId('players-2').click();
    await page.getByTestId('seat-1-human').click();
    await page.getByTestId('deal-start').click();
    await expect(page.getByTestId('deal')).toHaveAttribute('data-stage', 'pass');
    await page.getByTestId('deal-ready').click();
    const h0 = await revealAndContinue(page);
    await expect(page.getByTestId('deal')).toHaveAttribute('data-stage', 'pass');
    await page.getByTestId('deal-ready').click();
    const h1 = await revealAndContinue(page);
    expect(h1).not.toBe(h0);
    // in partita la mia testa non è evidenziata se non tengo premuto «occhio»
    await expect(page.getByTestId('handoff')).toBeVisible();
    await page.getByTestId('handoff-ready').click();
    await expect(page.locator('[data-testid^="chip-"][data-mine="true"]')).toHaveCount(0);
    await page.getByTestId('hit-2').click();
    await page.getByTestId('rotate-confirm').click();
    await expect(page.getByTestId('handoff')).toBeVisible();
    await expect(page.getByTestId('handoff')).toContainText('Passa il telefono');
  });

  test('regole e tutorial', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByTestId('open-rules').click();
    await expect(page.getByRole('heading', { name: /La tua testa è un segreto/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Accusa/ })).toBeVisible();
    await page.goto('/');
    await page.getByTestId('open-tutorial').click();
    await expect(page.getByTestId('tutorial')).toBeVisible();
    for (let i = 0; i < 6; i++) await page.getByTestId('tutorial-next').click();
    await expect(page.getByTestId('tutorial')).toHaveAttribute('data-step', '6');
    await page.getByTestId('tutorial-next').click();
    await expect(page.getByTestId('home')).toBeVisible();
  });

  test('nessuno scorrimento orizzontale a 360 px nelle schermate nuove', async ({ page }) => {
    await prepare(page);
    await page.setViewportSize({ width: 360, height: 640 });
    for (const route of ['/', '/#/newmatch', '/#/rules', '/#/tutorial']) {
      await page.goto(route);
      await page.waitForTimeout(300);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, route).toBeLessThanOrEqual(0);
    }
    await startMatch(page, 4);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test('accanto a ogni testa c\'è il numero di scatti per arrivare al fuoco', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('totem.secretBotDelay', '30'));
  await startMatch(page, 3);
  const needs = page.locator('[data-testid^="need-"]');
  await expect(needs).toHaveCount(6);
  const vals = await needs.evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-need'))));
  expect(vals.every((v) => v >= 0 && v <= 5)).toBe(true);
});

test.describe('modalità scommessa', () => {
  async function startBet(page: Page, players = 3) {
    await prepare(page);
    await page.goto('/');
    await page.getByTestId('new-match').click();
    await page.getByTestId('mode-bet').click();
    await page.getByTestId(`players-${players}`).click();
    await page.getByTestId('deal-start').click();
  }

  test('niente carta: si va dritti alla partita; puntare è gratis e resta segreto', async ({ page }) => {
    await startBet(page);
    await expect(page.getByTestId('match')).toBeVisible();
    await expect(page.getByTestId('deal')).toHaveCount(0);
    await expect(page.getByTestId('players-strip')).toBeVisible();
    await myTurn(page);
    await page.getByTestId('hit-3').click();
    await expect(page.getByTestId('act-bet')).toBeVisible();
    await expect(page.getByTestId('act-accuse')).toHaveCount(0); // primo round: niente accuse
    await page.getByTestId('act-bet').click();
    await expect(page.getByTestId('ask-text')).toContainText('Resta segreto');
    await page.getByTestId('ask-confirm').click();
    await expect(page.getByTestId('pl-0')).toHaveAttribute('data-bet', 'true');
    await expect(page.getByTestId('caption')).toContainText('puntato');
    // il turno è ancora mio: la puntata non lo consuma
    await expect(page.getByTestId('turn-label')).toContainText('Tocca a te');
    await page.getByTestId('hit-1').click();
    await page.getByTestId('rotate-confirm').click();
    // non si può puntare due volte
    await myTurn(page);
    await page.getByTestId('hit-3').click();
    await expect(page.getByTestId('act-bet')).toHaveCount(0);
  });

  test('accusa una testa: dal secondo round, con conferma', async ({ page }) => {
    await startBet(page, 2);
    await myTurn(page);
    for (let i = 0; i < 20; i++) {
      await myTurn(page);
      if (await page.getByTestId('end').count()) return;
      if (Number(await page.getByTestId('match').getAttribute('data-round')) >= 1) break;
      if (!(await rotateSomething(page))) break;
    }
    await page.getByTestId('hit-2').click();
    await page.getByTestId('act-accuse').click();
    await expect(page.getByTestId('ask-text')).toContainText('esci tu');
    await page.getByTestId('ask-confirm').click();
    // o la accusa è giusta (la testa esce dal totem) o sbagliata (esco io): con due giocatori la partita finisce
    await expect(page.getByTestId('end')).toBeVisible();
    await expect(page.getByTestId('winner')).toContainText(/Vince|Hai vinto/);
  });

  test('le regole hanno la scheda Scommessa', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('open-rules').click();
    await page.getByTestId('rules-tab-bet').click();
    await expect(page.getByTestId('rules-bet')).toContainText('Nessuno ha una testa');
  });
});
