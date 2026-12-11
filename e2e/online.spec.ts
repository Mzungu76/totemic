import { expect, test, type Browser, type Page } from '@playwright/test';

async function newPlayer(browser: Browser, nick: string, face: number): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: false });
  const page = await ctx.newPage();
  await page.addInitScript(
    ([n, f]) => {
      localStorage.setItem('totem.botDelay', '1');
      localStorage.setItem('totem.secretBotDelay', '40');
      localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
      localStorage.setItem('totem.profile.v1', JSON.stringify({ nick: n, face: f }));
    },
    [nick, face] as const,
  );
  await page.goto('/');
  return page;
}

const label = async (p: Page) => (await p.getByTestId('turn-label').textContent()) ?? '';

/** Se tocca a questo giocatore, gira un gruppo qualsiasi di uno scatto. */
async function playIfMyTurn(p: Page): Promise<boolean> {
  if (!(await label(p)).includes('tocca a te')) return false;
  for (let pos = 1; pos <= 6; pos++) {
    if (!(await p.getByTestId(`hit-${pos}`).count())) break;
    await p.getByTestId(`hit-${pos}`).click({ force: true, timeout: 1500 }).catch(() => undefined);
    if (await p.getByTestId('ring').count()) {
      // gruppo fermo (allineato al Fuoco): con il Sonno il cerchio mostra solo la pietra «Zz», niente scatti da girare
      if ((await p.getByTestId('ring').getAttribute('data-steps')) === '') {
        await p.getByTestId('stone-0').click({ force: true });
        continue;
      }
      await p.getByTestId('stone-1').click({ force: true });
      return true;
    }
    if (await p.getByRole('button', { name: 'Ok' }).count()) await p.getByRole('button', { name: 'Ok' }).click();
  }
  return false;
}

async function playToEnd(a: Page, b: Page) {
  for (let i = 0; i < 160; i++) {
    if ((await a.getByTestId('incastro-end').count()) && (await b.getByTestId('incastro-end').count())) return;
    await playIfMyTurn(a);
    await playIfMyTurn(b);
    await a.waitForTimeout(120);
  }
}

test.describe('Makoka online', () => {
  test('stanza privata (Scintilla): crea, entra con il codice, si gioca fino a Makoka e si chiede la rivincita', async ({ browser }) => {
    test.setTimeout(120_000); // una mossa alla volta di un solo scatto: con il Sonno le partite sono un po' più lunghe e sotto carico serve più tempo
    const a = await newPlayer(browser, 'Anna', 2);
    const b = await newPlayer(browser, 'Bruno', 9);
    await a.getByTestId('play').click();
    await a.getByTestId('home-online').click();
    await a.getByTestId('o-height-4').click();
    await a.getByTestId('o-mode-scintilla').click(); // un giro solo: la partita resta corta
    await a.getByTestId('room-create').click();
    await expect(a.getByTestId('online-room')).toHaveAttribute('data-phase', 'waiting');
    const code = (await a.getByTestId('room-code-big').textContent())!.trim();
    expect(code).toMatch(/^[A-Z2-9]{5}$/);

    await b.getByTestId('play').click();
    await b.getByTestId('home-online').click();
    await b.getByTestId('room-code').fill(code.toLowerCase());
    await b.getByTestId('room-join').click();

    for (const p of [a, b]) await expect(p.getByTestId('incastro')).toBeVisible({ timeout: 15_000 });
    // ognuno vede se stesso a sinistra e l'altro a destra, con i nomi giusti
    await expect(a.getByTestId('turn-label')).toContainText('Anna');
    await expect(a.getByTestId('turn-label')).toContainText('Bruno');
    await expect(b.getByTestId('turn-label')).toContainText('Bruno');
    await expect(b.getByTestId('turn-label')).toContainText('Anna');

    await playToEnd(a, b);
    for (const p of [a, b]) await expect(p.getByTestId('makoka')).toHaveAttribute('aria-label', 'Makoka');
    // uno solo ha vinto: «Hai vinto» per uno, «Vince …» per l'altro
    const ta = (await a.getByTestId('winner').textContent())!;
    const tb = (await b.getByTestId('winner').textContent())!;
    expect([ta, tb].filter((t) => t.includes('Hai vinto'))).toHaveLength(1);
    // ci si può aggiungere agli amici direttamente dalla fine della partita
    await expect(a.getByTestId('end-befriend')).toBeEnabled();
    if (process.env.SHOTS) {
      await a.waitForTimeout(2500);
      await a.screenshot({ path: 'test-results/online-end.png' });
    }
    await a.getByTestId('end-befriend').click();
    await expect(a.getByTestId('end-befriend')).toBeDisabled();
    await expect(a.getByTestId('end-befriend')).toContainText('Amici!');

    // rivincita: serve il «pronto» di entrambi
    await a.getByTestId('rematch').click();
    await expect(a.getByTestId('rematch')).toBeDisabled();
    await b.getByTestId('rematch').click();
    for (const p of [a, b]) await expect(p.getByTestId('incastro-end')).toHaveCount(0, { timeout: 10_000 });
    await expect(a.getByTestId('turn-label')).toContainText('Anna');
  });

  test('orologio del server e «Abbandona»: prima delle due mosse la partita è annullata', async ({ browser }) => {
    const a = await newPlayer(browser, 'Anna', 2);
    const b = await newPlayer(browser, 'Bruno', 9);
    await a.getByTestId('play').click();
    await a.getByTestId('home-online').click();
    await a.getByTestId('o-height-4').click();
    await a.getByTestId('room-create').click();
    const code = (await a.getByTestId('room-code-big').textContent())!.trim();
    await b.getByTestId('play').click();
    await b.getByTestId('home-online').click();
    await b.getByTestId('room-code').fill(code);
    await b.getByTestId('room-join').click();
    for (const p of [a, b]) await expect(p.getByTestId('incastro')).toBeVisible({ timeout: 15_000 });
    // l'orologio c'è per entrambi: 3 minuti con 4 teste
    for (const p of [a, b]) for (const c of ['clock-0', 'clock-1']) await expect(p.getByTestId(c)).toContainText(/[23]:\d\d/, { timeout: 10_000 });
    await a.getByTestId('match-menu-btn').click();
    await a.getByTestId('resign').click();
    await expect(a.getByTestId('resign-text')).toContainText('annullata');
    await a.getByTestId('resign-yes').click();
    for (const p of [a, b]) await expect(p.getByTestId('winner')).toContainText('Partita annullata', { timeout: 10_000 });
    await expect(a.getByTestId('series-score')).toContainText('Hai abbandonato');
    await expect(b.getByTestId('series-score')).toContainText('Anna ha abbandonato');
  });

  test('un terzo non può entrare in una stanza piena, un codice sbagliato dà un errore chiaro', async ({ browser }) => {
    const a = await newPlayer(browser, 'Anna', 2);
    const b = await newPlayer(browser, 'Bruno', 9);
    const c = await newPlayer(browser, 'Carlo', 4);
    await a.getByTestId('play').click();
    await a.getByTestId('home-online').click();
    await a.getByTestId('o-height-4').click();
    await a.getByTestId('room-create').click();
    const code = (await a.getByTestId('room-code-big').textContent())!.trim();
    await b.getByTestId('play').click();
    await b.getByTestId('home-online').click();
    await b.getByTestId('room-code').fill(code);
    await b.getByTestId('room-join').click();
    await expect(b.getByTestId('incastro')).toBeVisible({ timeout: 15_000 });
    await c.getByTestId('play').click();
    await c.getByTestId('home-online').click();
    await c.getByTestId('room-code').fill(code);
    await c.getByTestId('room-join').click();
    await expect(c.getByTestId('room-error')).toContainText('al completo', { timeout: 15_000 });
    await c.getByTestId('room-leave').click();
    await c.getByTestId('room-code').fill('ZZZZ9');
    await c.getByTestId('room-join').click();
    await expect(c.getByTestId('room-error')).toContainText('Non trovo questa stanza', { timeout: 30_000 });
  });

  test('Trova avversario: due sconosciuti con le stesse scelte vengono accoppiati', async ({ browser }) => {
    const a = await newPlayer(browser, 'Lia', 5);
    const b = await newPlayer(browser, 'Moro', 6);
    for (const p of [a, b]) {
      await p.getByTestId('play').click();
      await p.getByTestId('home-online').click();
      await p.getByTestId('o-height-4').click();
      await p.getByTestId('o-mode-scintilla').click();
      await p.getByTestId('queue-subscribe').click(); // la coda è per gli iscritti
      await expect(p.getByTestId('queue-start')).toBeVisible();
    }
    await a.getByTestId('queue-start').click();
    await expect(a.getByTestId('queue-waiting')).toBeVisible();
    await b.getByTestId('queue-start').click();
    for (const p of [a, b]) await expect(p.getByTestId('incastro')).toBeVisible({ timeout: 20_000 });
    await expect(a.getByTestId('turn-label')).toContainText('Moro');
    await expect(b.getByTestId('turn-label')).toContainText('Lia');
  });

  test('chi ricarica la pagina torna al proprio posto con la partita com\'era', async ({ browser }) => {
    const a = await newPlayer(browser, 'Anna', 2);
    const b = await newPlayer(browser, 'Bruno', 9);
    await a.getByTestId('play').click();
    await a.getByTestId('home-online').click();
    await a.getByTestId('o-height-4').click();
    await a.getByTestId('room-create').click();
    const code = (await a.getByTestId('room-code-big').textContent())!.trim();
    await b.getByTestId('play').click();
    await b.getByTestId('home-online').click();
    await b.getByTestId('room-code').fill(code);
    await b.getByTestId('room-join').click();
    for (const p of [a, b]) await expect(p.getByTestId('incastro')).toBeVisible({ timeout: 15_000 });
    for (let i = 0; i < 6; i++) {
      await playIfMyTurn(a);
      await playIfMyTurn(b);
      await a.waitForTimeout(200);
    }
    await b.reload();
    await expect(b.getByTestId('incastro')).toBeVisible({ timeout: 15_000 });
    await expect(b.getByTestId('turn-label')).toContainText('Bruno');
    await expect(b.getByTestId('turn-label')).toContainText('Anna');
  });

  test('avversario trovato, messaggi rapidi attraverso il server e giocatori collegati', async ({ browser }) => {
    // con le animazioni: compare la scheda «Avversario trovato»
    const player = async (nick: string, face: number) => {
      const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: false });
      const page = await ctx.newPage();
      await page.addInitScript(
        ([n, f]) => {
          localStorage.setItem('totem.settings.v1', JSON.stringify({ tutorialSeen: true }));
          localStorage.setItem('totem.profile.v1', JSON.stringify({ nick: n, face: f }));
          localStorage.setItem('makoka.h2h.v1', JSON.stringify({ 'bruno#9': [2, 1] }));
        },
        [nick, face] as const,
      );
      await page.goto('/');
      return page;
    };
    const a = await player('Anna', 2);
    const b = await player('Bruno', 9);
    await a.getByTestId('play').click();
    await a.getByTestId('home-online').click();
    await a.getByTestId('o-height-4').click();
    await a.getByTestId('room-create').click();
    const code = (await a.getByTestId('room-code-big').textContent())!.trim();
    await b.getByTestId('play').click();
    await b.getByTestId('home-online').click();
    await expect(b.getByTestId('online-count')).toBeVisible({ timeout: 15_000 });
    expect(Number(await b.getByTestId('online-count').getAttribute('data-n'))).toBeGreaterThanOrEqual(1); // Anna aspetta al tavolo
    await b.getByTestId('room-code').fill(code);
    await b.getByTestId('room-join').click();
    await expect(a.getByTestId('match-intro')).toBeVisible({ timeout: 15_000 });
    await expect(a.getByTestId('intro-h2h')).toHaveText('Tra voi: 2–1 per te');
    await expect(b.getByTestId('intro-h2h')).toHaveText('Prima sfida tra voi');
    await expect(a.getByTestId('intro-starter')).toContainText('La prima Luna');
    await expect(a.getByTestId('match-intro')).toHaveCount(0, { timeout: 8_000 }); // si chiude da sola
    await b.getByTestId('match-intro').click({ timeout: 2_000 }).catch(() => undefined);
    await a.getByTestId('quick-btn').click();
    await a.getByTestId('quick-1').click();
    await expect(a.getByTestId('bubble-me')).toHaveText('Bella mossa!');
    await expect(b.getByTestId('bubble-opp')).toHaveText('Bella mossa!', { timeout: 10_000 });
  });
});
