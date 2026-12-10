import { devices, expect, test, type Browser, type Page } from '@playwright/test';

const BASE = 'http://localhost:4180';
/** Un dispositivo nuovo (cookie propri): il tester su un telefono, l'admin su un altro. */
async function device(browser: Browser, ip?: string) {
  // `ip`: indirizzo finto per il limite di iscrizioni per indirizzo (wrangler dev in locale lo prende dall'intestazione)
  const ctx = await browser.newContext({ ...devices['Pixel 7'], baseURL: BASE, ...(ip ? { extraHTTPHeaders: { 'CF-Connecting-IP': ip } } : {}) });
  // chi apre l'app per la prima volta passa dai livelli «Come si gioca»: nei test si parte dalla home come in e2e/
  await ctx.addInitScript(() => {
    if (!localStorage.getItem('totem.settings.v1')) localStorage.setItem('totem.settings.v1', JSON.stringify({ tutorialSeen: true }));
  });
  return { ctx, page: await ctx.newPage() };
}

async function signup(page: Page, name: string, email: string, nick?: string) {
  await page.goto('/');
  await expect(page.getByTestId('intro')).toBeVisible();
  await expect(page.getByTestId('goto-signup')).toHaveText('Diventa playtester');
  await page.getByTestId('goto-signup').click();
  await page.getByTestId('signup-name').fill(name);
  await page.getByTestId('signup-email').fill(email);
  await page.getByTestId('signup-next').click(); // passo 2: cosa chiediamo e citazione facoltativa
  if (nick) {
    // citazione facoltativa: di default nessuna; con un nickname serve il testo
    await expect(page.getByTestId('credit-mode-no')).toBeChecked();
    await expect(page.getByTestId('credit-text')).toHaveCount(0);
    await page.getByTestId('credit-mode-nick').check();
    await page.getByTestId('credit-text').fill(nick);
  }
  await page.getByTestId('signup-next').click(); // passo 3: accordo e consenso
  // senza i due consensi non si invia
  await expect(page.getByTestId('signup-submit')).toBeDisabled();
  await page.getByTestId('signup-privacy').check();
  await expect(page.getByTestId('signup-submit')).toBeDisabled();
  await page.getByTestId('signup-nda').check();
  await page.getByTestId('signup-submit').click();
  await expect(page.getByTestId('status-badge')).toHaveText('In attesa');
}

/** Il link personale appena generato, in cima alla pagina dell'admin. */
async function approvedLink(page: Page): Promise<string> {
  const box = page.getByTestId('personal-link').first();
  await expect(box).toBeVisible();
  return (await box.locator('code').textContent())!;
}

test('iscrizione → approvazione → link personale → app dei tester', async ({ browser }) => {
  const email = `giulia-${Date.now()}@example.com`;
  const tester = await device(browser);
  await signup(tester.page, 'Giulia Rossi', email, 'Falco Grigio');
  await expect(tester.page.getByTestId('status')).toContainText(/T-\d{3}/); // numero casuale 1–999

  // un non approvato non entra
  const closed = await tester.page.goto('/gioca/');
  expect(closed?.status()).toBe(401);
  await expect(tester.page.getByText('Accesso riservato')).toBeVisible();
  await expect(tester.page.getByRole('textbox', { name: /link personale/i })).toBeVisible();

  // l'autore approva dall'area admin e copia il link personale
  const admin = await device(browser);
  await admin.page.goto('/admin/');
  const card = admin.page.locator('[data-testid^="tester-"]', { hasText: email });
  await expect(card).toBeVisible();
  await expect(card.getByTestId('tester-credit')).toContainText('nickname «Falco Grigio» · 0/30 partite · questionario no');
  await card.getByTestId('approve').click();
  // il tester esce dalla lista «In attesa», ma il link resta in vista per essere copiato
  const link = (await approvedLink(admin.page)).trim();
  expect(link).toMatch(/\/#\/entra\/[\w-]{40,}$/);
  await admin.page.getByTestId('tab-approved').click();
  await expect(admin.page.locator('[data-testid^="tester-"]', { hasText: email }).getByTestId('tester-status')).toHaveText('Approvato');
  await admin.ctx.close();

  // il tester apre il link da un altro dispositivo
  const phone = await device(browser);
  await phone.page.goto(link);
  await expect(phone.page.getByTestId('area')).toBeVisible();
  await expect(phone.page.getByTestId('tester-code')).toHaveText(/^T-\d{3}$/);
  const code = (await phone.page.getByTestId('tester-code').textContent())!;
  // il gioco è in primo piano, il percorso sta sotto: le righe si aprono con un tocco
  await expect(phone.page.getByTestId('open-game')).toBeVisible();
  await expect(phone.page.getByTestId('path-note')).toContainText('Gioca la prima partita');
  await phone.page.getByTestId('credit-card-toggle').click();
  await phone.page.getByTestId('notes-card-toggle').click();
  await phone.page.getByTestId('install-card-toggle').click();
  // citazione: la scelta dell'iscrizione c'è, i progressi sono sulla soglia, si può cambiare e togliere
  await expect(phone.page.getByTestId('credit-progress')).toContainText('0 su 30');
  await expect(phone.page.getByTestId('notes-locked')).toContainText('0');
  await phone.page.getByRole('button', { name: 'iPhone' }).click();
  await expect(phone.page.getByTestId('install-card')).toContainText('Aggiungi alla schermata Home');
  await expect(phone.page.getByTestId('credit-mode-nick')).toBeChecked();
  await expect(phone.page.getByTestId('credit-text')).toHaveValue('Falco Grigio');
  await phone.page.getByTestId('credit-mode-name').check();
  await phone.page.getByTestId('credit-text').fill('Giulia R.');
  await phone.page.getByTestId('credit-save').click();
  await expect(phone.page.getByTestId('credit-saved')).toBeVisible();
  await phone.page.reload();
  await phone.page.getByTestId('credit-card-toggle').click();
  await expect(phone.page.getByTestId('credit-text')).toHaveValue('Giulia R.');
  await phone.page.getByTestId('open-game').click();

  // primo ingresso: promemoria di riservatezza
  await expect(phone.page.getByTestId('pt-notice')).toBeVisible();
  await expect(phone.page.getByTestId('pt-notice')).toContainText(code);
  await phone.page.getByTestId('pt-notice-ok').click();

  // l'app di playtest: home, fascia, filigrana con il codice
  await expect(phone.page.getByTestId('home')).toBeVisible();
  await expect(phone.page.getByTestId('pt-band')).toHaveText('Playtest · Riservato');
  await expect(phone.page.getByTestId('pt-watermark')).toBeAttached();
  await expect(phone.page.locator('.pt-wm__corner')).toHaveText(code);
  expect(await phone.page.locator('meta[name="robots"]').getAttribute('content')).toBe('noindex, nofollow');
  await phone.page.getByTestId('pt-band').click();
  await expect(phone.page.getByTestId('pt-info')).toContainText('© 2026 D. Mansetti. Tutti i diritti riservati.');

  // ricaricando non rivede il promemoria
  await phone.page.reload();
  await expect(phone.page.getByTestId('home')).toBeVisible();
  await expect(phone.page.getByTestId('pt-notice')).toHaveCount(0);

  // installabile sul telefono: manifest dell'app di prova, service worker senza cache, pulsante «Installa l'app» quando il browser lo offre
  const manifestHref = await phone.page.locator('link[rel="manifest"]').getAttribute('href');
  expect(manifestHref).toBe('/gioca/manifest.webmanifest');
  const manifest = (await (await phone.page.request.get(manifestHref!)).json()) as { name: string; start_url: string; scope: string; display: string; icons: { src: string }[] };
  expect(manifest).toMatchObject({ name: 'Makoka Playtest', start_url: '/gioca/', scope: '/gioca/', display: 'standalone' });
  for (const icon of manifest.icons) expect((await phone.page.request.get(icon.src)).status(), icon.src).toBe(200);
  const sw = await phone.page.evaluate(async () => (await navigator.serviceWorker.ready).scope);
  expect(sw).toMatch(/\/gioca\/$/);
  await phone.page.evaluate(() => {
    const ev = new Event('beforeinstallprompt', { cancelable: true }) as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
    ev.prompt = () => Promise.resolve();
    ev.userChoice = Promise.resolve({ outcome: 'dismissed' });
    window.dispatchEvent(ev);
  });
  await phone.page.getByTestId('pt-band').click();
  await expect(phone.page.getByTestId('install-app')).toBeVisible();
  await phone.page.getByTestId('pt-band').click();

  // la richiesta del primo telefono è ancora "senza accesso"
  await tester.page.reload();
  expect((await tester.page.goto('/gioca/'))?.status()).toBe(401);
  // l'app installata può aprirsi senza la sessione del browser: dal modulo si rientra incollando il link personale
  await tester.page.getByRole('textbox', { name: /link personale/i }).fill(link);
  await tester.page.getByRole('button', { name: 'Entra' }).click();
  await expect(tester.page.getByTestId('pt-notice').or(tester.page.getByTestId('home'))).toBeVisible();
  expect(new URL(tester.page.url()).pathname).toBe('/gioca/');
  await tester.ctx.close();
  await phone.ctx.close();
});

test("l'app dei tester non ha classifica, amici né laboratorio; gioca online solo fra tester e i bot restano", async ({ browser }) => {
  const email = `luca-${Date.now()}@example.com`;
  const t = await device(browser);
  await signup(t.page, 'Luca Bianchi', email);
  const admin = await device(browser);
  await admin.page.goto('/admin/');
  const card = admin.page.locator('[data-testid^="tester-"]', { hasText: email });
  await card.getByTestId('approve').click();
  const link = (await approvedLink(admin.page)).trim();
  await admin.ctx.close();

  const phone = await device(browser);
  await phone.page.addInitScript(() => localStorage.setItem('makoka.intro.v1', 'true')); // niente introduzione automatica
  const calls: string[] = [];
  phone.page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/api/')) calls.push(u.pathname);
  });
  await phone.page.goto(link);
  await phone.page.getByTestId('open-game').click();
  await phone.page.getByTestId('pt-notice-ok').click();
  await expect(phone.page.getByTestId('home')).toBeVisible();

  await phone.page.getByTestId('play').click();
  await expect(phone.page.getByTestId('play-sheet')).toBeVisible();
  await expect(phone.page.getByTestId('play-training')).toBeVisible();
  await expect(phone.page.getByTestId('home-online')).toContainText('Contro un tester');
  await expect(phone.page.getByTestId('play-friend')).toHaveCount(0);
  await phone.page.keyboard.press('Escape');
  await expect(phone.page.getByTestId('home-board')).toHaveCount(0);
  await expect(phone.page.getByTestId('home-friends')).toHaveCount(0);
  for (const hidden of ['board', 'friends', 'lab']) {
    await phone.page.goto(`/gioca/#/${hidden}`);
    await expect(phone.page.getByTestId('home')).toBeVisible();
  }
  await phone.page.waitForTimeout(1500);
  // solo le API del playtest (portale, sessioni, conteggio dei tester collegati): niente account né classifica
  expect([...new Set(calls)].filter((p) => !p.startsWith('/api/pt/') && p !== '/api/stats')).toEqual([]);
  await phone.ctx.close();
  await t.ctx.close();
});

test('nuova versione delle condizioni: si riaccetta prima di giocare; un blocco chiude subito', async ({ browser }) => {
  const email = `marta-${Date.now()}@example.com`;
  const t = await device(browser);
  await signup(t.page, 'Marta Verdi', email);
  const admin = await device(browser);
  await admin.page.goto('/admin/');
  const card = admin.page.locator('[data-testid^="tester-"]', { hasText: email });
  await card.getByTestId('approve').click();
  const link = (await approvedLink(admin.page)).trim();

  const phone = await device(browser);
  await phone.page.goto(link);
  await expect(phone.page.getByTestId('area')).toBeVisible();
  expect((await phone.page.goto('/gioca/'))?.status()).toBe(200);

  // l'autore pubblica la versione 2 delle condizioni
  admin.page.on('dialog', (d) => void d.accept());
  await admin.page.getByTestId('tab-terms').click();
  const editor = admin.page.getByTestId('terms-editor');
  const cur = await editor.inputValue();
  await editor.fill(cur + '\n\n9. Clausola di prova aggiunta per il test.');
  await admin.page.getByTestId('terms-publish').click();
  await expect(admin.page.getByText('Pubblicata la versione')).toBeVisible();

  // al primo accesso dopo la modifica il gioco è chiuso, finché il tester non riaccetta dal portale
  const gate = await phone.page.goto('/gioca/');
  expect(gate?.status()).toBe(403);
  await expect(phone.page.getByText('Condizioni aggiornate')).toBeVisible();
  await phone.page.goto('/#/area');
  await expect(phone.page.getByTestId('area-terms')).toBeVisible();
  await phone.page.getByTestId('accept-terms').click();
  await expect(phone.page.getByTestId('area')).toBeVisible();
  expect((await phone.page.goto('/gioca/'))?.status()).toBe(200);

  // l'elenco delle accettazioni mostra le due versioni
  await admin.page.getByTestId('tab-acceptances').click();
  await expect(admin.page.getByTestId('acceptances').locator('tbody tr')).not.toHaveCount(0);

  // blocco: perde subito l'accesso
  await admin.page.getByTestId('tab-approved').click();
  const again = admin.page.locator('[data-testid^="tester-"]', { hasText: email });
  await again.getByTestId('block').click();
  await expect(admin.page.locator('[data-testid^="tester-"]', { hasText: email })).toHaveCount(0);
  const blocked = await phone.page.goto('/gioca/');
  expect(blocked?.status()).toBe(401);
  await admin.ctx.close();
  await phone.ctx.close();
  await t.ctx.close();
});

test('una pagina senza accesso non rivela nulla e non si indicizza', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(await robots.text()).toContain('Disallow: /');
  const asset = await request.get('/gioca/index.html');
  expect(asset.status()).toBe(401);
  expect(asset.headers()['x-robots-tag']).toBe('noindex, nofollow');
  const portal = await request.get('/');
  expect(portal.headers()['x-robots-tag']).toBe('noindex, nofollow');
  expect(await portal.text()).toContain('noindex');
});

/** Un tester approvato, entrato nell'app (promemoria confermato), con le animazioni spente. */
async function enterTester(browser: Browser, name: string, email: string, ip: string) {
  const t = await device(browser, ip);
  await signup(t.page, name, email);
  const admin = await device(browser);
  await admin.page.goto('/admin/');
  await admin.page.locator('[data-testid^="tester-"]', { hasText: email }).getByTestId('approve').click();
  const link = (await approvedLink(admin.page)).trim();
  await admin.ctx.close();
  await t.ctx.close();
  const phone = await device(browser);
  await phone.page.addInitScript(() => {
    localStorage.setItem('makoka.intro.v1', 'true');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
  await phone.page.goto(link);
  await phone.page.getByTestId('open-game').click();
  await phone.page.getByTestId('pt-notice-ok').click();
  await expect(phone.page.getByTestId('home')).toBeVisible();
  return phone;
}

/** Se tocca a questo giocatore, ruota un gruppo qualsiasi di uno scatto (come negli e2e dell'app). */
async function playIfMyTurn(p: Page): Promise<boolean> {
  if (!((await p.getByTestId('turn-label').textContent()) ?? '').includes('tocca a te')) return false;
  for (let pos = 1; pos <= 6; pos++) {
    if (!(await p.getByTestId(`hit-${pos}`).count())) break;
    await p.getByTestId(`hit-${pos}`).click({ force: true, timeout: 1500 }).catch(() => undefined);
    if (await p.getByTestId('ring').count()) {
      if ((await p.getByTestId('ring').getAttribute('data-steps')) === '') {
        await p.getByTestId('stone-0').click({ force: true });
        continue;
      }
      await p.getByTestId('stone-1').click({ force: true });
      return true;
    }
  }
  return false;
}

/** A fine partita il questionario non si apre di scatto: la scheda di fine propone un invito, e il foglio si apre con «Compila ora». */
async function openInvite(p: Page) {
  await expect(p.getByTestId('survey')).toHaveCount(0); // non è comparso da solo
  await expect(p.getByTestId('survey-invite')).toBeVisible({ timeout: 15_000 });
  await p.getByTestId('survey-invite-open').click();
}

/** Compila il questionario aperto: N.V. alle affermazioni, la prima opzione alle scelte, niente alle aperte; pagina per pagina fino a «Invia». */
async function fillSurvey(p: Page) {
  const sheet = p.getByTestId('survey');
  await expect(sheet).toBeVisible({ timeout: 15_000 });
  for (let i = 0; i < 12 && (await sheet.count()); i++) {
    for (const nv of await sheet.locator('[data-testid$="-nv"]').all()) await nv.click();
    for (const q of await sheet.locator('.pt-q__choices').all()) await q.locator('button').first().click();
    await p.getByTestId('survey-next').click();
    await p.waitForTimeout(150);
  }
  await expect(sheet).toHaveCount(0);
}

test('partite fra tester: sessione dall\'admin, coda con le regole della sessione, partita nell\'archivio con le mosse', async ({ browser }) => {
  test.setTimeout(150_000);
  const stamp = Date.now();
  // l'autore crea e attiva una sessione: 4 teste, Scintilla, 1 Magia, senza Volo né orologio
  const admin = await device(browser);
  await admin.page.goto('/admin/');
  await admin.page.getByTestId('tab-sessions').click();
  await admin.page.getByTestId('session-new').click();
  await admin.page.getByTestId('s-name').fill(`Prova ${stamp}`);
  await admin.page.getByTestId('s-mode').selectOption('scintilla');
  await admin.page.getByTestId('s-height').selectOption('4');
  await admin.page.getByTestId('s-magie').selectOption('1');
  await admin.page.getByTestId('s-volo').uncheck();
  await admin.page.getByTestId('s-clock').selectOption('none');
  await admin.page.getByTestId('s-active').check();
  await admin.page.getByTestId('s-save').click();
  const card = admin.page.locator('[data-testid^="session-"]', { hasText: `Prova ${stamp}` });
  await expect(card.getByTestId('session-rules')).toHaveText('Scintilla · 4 teste · 1 Magia · senza Volo · senza orologio');
  await expect(card).toContainText('Aperta');
  if (process.env.SHOTS) await admin.page.screenshot({ path: 'test-results/pt-sessions.png', fullPage: true });

  const a = await enterTester(browser, 'Anna Neri', `anna-${stamp}@example.com`, '10.20.0.1');
  const b = await enterTester(browser, 'Bruno Gialli', `bruno-${stamp}@example.com`, '10.20.0.2');
  for (const p of [a, b]) {
    await p.page.getByTestId('play').click();
    await p.page.getByTestId('home-online').click();
    const rules = p.page.getByTestId('pt-rules');
    await expect(rules).toContainText('Scintilla');
    await expect(rules).toContainText('1 Magia');
    await expect(rules).toContainText('Senza Volo');
    await expect(rules).toContainText('Senza orologio');
  }
  if (process.env.SHOTS) await a.page.screenshot({ path: 'test-results/pt-hub.png' });
  // le sessioni attive degli altri test possono esserci: si sceglie questa
  const sid = await a.page.getByTestId('pt-rules').getAttribute('data-session');
  for (const p of [a, b]) {
    const pick = p.page.getByTestId(`pt-session-${sid}`);
    if (await pick.count()) await pick.click();
  }
  await a.page.getByTestId('queue-start').click();
  await expect(a.page.getByTestId('queue-waiting')).toContainText('tester');
  if (process.env.SHOTS) await a.page.screenshot({ path: 'test-results/pt-queue.png' });
  await b.page.getByTestId('queue-start').click();
  for (const p of [a, b]) await expect(p.page.getByTestId('incastro')).toBeVisible({ timeout: 20_000 });
  // senza orologio: niente tempi
  for (const p of [a, b]) await expect(p.page.getByTestId('clock-0')).toHaveCount(0);

  // qualche mossa a testa, poi Anna abbandona
  let moves = 0;
  for (let i = 0; i < 60 && moves < 6; i++) {
    if (await playIfMyTurn(a.page)) moves++;
    if (await playIfMyTurn(b.page)) moves++;
    await a.page.waitForTimeout(150);
  }
  expect(moves).toBeGreaterThanOrEqual(4);
  await a.page.getByTestId('match-menu-btn').click();
  await a.page.getByTestId('resign').click();
  await a.page.getByTestId('resign-yes').click();
  await expect(b.page.getByTestId('winner')).toBeVisible({ timeout: 10_000 });

  // la partita è nell'archivio, con tutte le mosse
  await admin.page.getByTestId('tab-sessions').click();
  await admin.page.locator('[data-testid^="session-"]', { hasText: `Prova ${stamp}` }).getByTestId('session-games').click();
  const row = admin.page.getByTestId('game-row');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Abbandona');
  await row.getByTestId('game-open').click();
  await expect(admin.page.getByTestId('game-detail')).toContainText('Scintilla · 4 teste · 1 Magia');
  expect(await admin.page.getByTestId('game-moves').locator('tbody tr').count()).toBeGreaterThanOrEqual(moves);
  await expect(admin.page.getByTestId('game-moves')).toContainText('Ruota la testa');
  if (process.env.SHOTS) await admin.page.screenshot({ path: 'test-results/pt-game.png', fullPage: true });
  for (const c of [admin, a, b]) await c.ctx.close();
});

test('partite fra tester con le regole ufficiali: senza sessione si scelgono teste e modalità, la partita va nell\'archivio', async ({ browser }) => {
  test.setTimeout(150_000);
  const stamp = Date.now();
  const a = await enterTester(browser, 'Carla Verdi', `carla-${stamp}@example.com`, '10.30.0.1');
  const b = await enterTester(browser, 'Dario Rossi', `dario-${stamp}@example.com`, '10.30.0.2');
  for (const p of [a, b]) {
    await p.page.getByTestId('play').click();
    await p.page.getByTestId('home-online').click();
    await expect(p.page.getByTestId('queue-start')).toBeVisible(); // atrio caricato
    // le sessioni aperte dagli altri test possono esserci: si scelgono le regole ufficiali
    const official = p.page.getByTestId('pt-session-0');
    if (await official.count()) await official.click();
    await expect(p.page.getByTestId('pt-rules')).toHaveCount(0);
    await p.page.getByTestId('o-mode-scintilla').click();
    await p.page.getByTestId('o-height-4').click();
  }
  if (process.env.SHOTS) await a.page.screenshot({ path: 'test-results/pt-hub-ufficiali.png' });
  await a.page.getByTestId('queue-start').click();
  await expect(a.page.getByTestId('queue-waiting')).toContainText('tester');
  await b.page.getByTestId('queue-start').click();
  for (const p of [a, b]) await expect(p.page.getByTestId('incastro')).toBeVisible({ timeout: 20_000 });

  let moves = 0;
  for (let i = 0; i < 60 && moves < 4; i++) {
    if (await playIfMyTurn(a.page)) moves++;
    if (await playIfMyTurn(b.page)) moves++;
    await a.page.waitForTimeout(150);
  }
  expect(moves).toBeGreaterThanOrEqual(2);
  // «Segnala» dal menu della partita: tipo, una frase, conferma
  await a.page.getByTestId('match-menu-btn').click();
  await a.page.getByTestId('report-open').click();
  await expect(a.page.getByTestId('report-send')).toBeDisabled();
  await a.page.getByTestId('report-kind-effetto').click();
  await a.page.getByTestId('report-text').fill('Non ho capito perché la testa si è fermata');
  await a.page.getByTestId('report-send').click();
  await expect(a.page.getByTestId('report-sent')).toBeVisible();
  await a.page.getByTestId('report-close').click();
  await a.page.getByTestId('match-menu-btn').click();
  await a.page.getByTestId('resign').click();
  await a.page.getByTestId('resign-yes').click();
  await expect(b.page.getByTestId('winner')).toBeVisible({ timeout: 10_000 });

  // a fine partita ognuno ha il suo questionario rapido; la rivincita parte solo quando l'hanno inviato entrambi
  for (const p of [a, b]) await openInvite(p.page);
  for (const p of [a, b]) await expect(p.page.getByTestId('survey')).toHaveAttribute('data-survey', 'rapido');
  await fillSurvey(a.page);
  await a.page.getByTestId('rematch').click();
  await expect(a.page.getByTestId('rematch')).toBeDisabled(); // in attesa dell'altro
  await b.page.getByTestId('survey-later').click();
  await b.page.getByTestId('rematch').click();
  await expect(b.page.getByTestId('survey')).toBeVisible(); // il questionario torna, la rivincita no
  await expect(a.page.getByTestId('rematch')).toBeDisabled();
  await fillSurvey(b.page);
  await b.page.getByTestId('rematch').click();
  for (const p of [a, b]) await expect(p.page.getByTestId('incastro')).toHaveAttribute('data-over', 'false', { timeout: 15_000 });

  const admin = await device(browser);
  await admin.page.goto('/admin/');
  await admin.page.getByTestId('tab-games').click();
  await admin.page.getByTestId('games-session').selectOption('0');
  const row = admin.page.getByTestId('game-row').first();
  await expect(row).toContainText('Regole ufficiali');
  await row.getByTestId('game-open').click();
  await expect(admin.page.getByTestId('game-detail')).toContainText('Scintilla · 4 teste');
  for (const c of [admin, a, b]) await c.ctx.close();
});

test('allenamento contro gli spiriti: la partita finita va nell\'archivio, con lo spirito e la versione dell\'app', async ({ browser }) => {
  test.setTimeout(180_000);
  const stamp = Date.now();
  const t = await enterTester(browser, 'Elena Blu', `elena-${stamp}@example.com`, '10.40.0.1');
  await t.page.getByTestId('play').click();
  await t.page.getByTestId('play-training').click();
  await expect(t.page.getByTestId('incastro-setup')).toBeVisible();
  // le sessioni aperte degli altri test possono esserci: regole ufficiali
  const official = t.page.getByTestId('train-rules-0');
  if (await official.count()) await official.click();
  await t.page.getByTestId('mode-scintilla').click();
  await t.page.getByTestId('height-4').click();
  await t.page.getByTestId('opp-0').click();
  await t.page.getByTestId('incastro-start').click();
  await expect(t.page.getByTestId('incastro')).toBeVisible();
  const sent = t.page.waitForResponse((r) => r.url().endsWith('/api/pt/games') && r.request().method() === 'POST', { timeout: 150_000 });
  for (let i = 0; i < 400 && !(await t.page.getByTestId('winner').count()); i++) {
    if (!(await playIfMyTurn(t.page))) await t.page.waitForTimeout(150);
  }
  await expect(t.page.getByTestId('winner')).toBeVisible();
  expect((await sent).status()).toBe(200);

  // il questionario sullo spirito si propone nella scheda di fine (invito, non si apre di scatto); la prima volta chiede anche l'esperienza
  const sheet = t.page.getByTestId('survey');
  await openInvite(t.page);
  await expect(sheet).toHaveAttribute('data-survey', 'bot-rapido');
  await expect(t.page.getByTestId('q-esperienza')).toBeVisible();
  await t.page.getByTestId('q-esperienza-c2').click();
  await t.page.getByTestId('q-g4-text').fill('Non ho capito una mossa della lepre');
  await t.page.waitForTimeout(800); // la bozza si salva da sola
  // «Più tardi»: rivincita, Allenati e Cerca un tester riaprono il questionario
  await t.page.getByTestId('survey-later').click();
  await expect(sheet).toHaveCount(0);
  await t.page.getByTestId('rematch').click();
  await expect(sheet).toBeVisible();
  // ricaricando, le risposte date ci sono ancora
  await t.page.reload();
  await expect(t.page.getByTestId('home').or(t.page.getByTestId('incastro-setup'))).toBeVisible();
  await t.page.goto(t.page.url().replace(/#.*$/, '#/incastro'));
  await t.page.getByTestId('incastro-start').click();
  await expect(sheet).toBeVisible();
  await expect(t.page.getByTestId('q-esperienza-c2')).toHaveAttribute('aria-checked', 'true');
  await expect(t.page.getByTestId('q-g4-text')).toHaveValue('Non ho capito una mossa della lepre');
  await t.page.getByTestId('survey-later').click();
  await t.page.goto(t.page.url().replace(/#.*$/, '#/online'));
  await t.page.getByTestId('queue-start').click();
  await expect(sheet).toBeVisible();
  await expect(t.page.getByTestId('queue-waiting')).toHaveCount(0);
  // inviato, si gioca
  await fillSurvey(t.page);
  await t.page.goto(t.page.url().replace(/#.*$/, '#/incastro'));
  await t.page.getByTestId('incastro-start').click();
  await expect(t.page.getByTestId('incastro')).toBeVisible();

  const admin = await device(browser);
  await admin.page.goto('/admin/');
  await admin.page.getByTestId('tab-games').click();
  await admin.page.getByTestId('games-session').selectOption('0');
  const row = admin.page.getByTestId('game-row').first();
  await expect(row).toContainText('contro Lepre Veloce');
  await expect(row).toContainText('Makoka');
  await row.getByTestId('game-open').click();
  await expect(admin.page.getByTestId('game-detail')).toContainText('Scintilla · 4 teste');
  await expect(admin.page.getByTestId('game-detail')).toContainText('App:');
  // statistiche: un riquadro per lo spirito, il questionario con le risposte aperte, i CSV
  await admin.page.getByTestId('tab-stats').click();
  await expect(admin.page.getByTestId('stats-note')).toContainText('I numeri descrivono, non dimostrano');
  const spirit = admin.page.getByTestId('stats-spirito:0');
  await expect(spirit).toContainText('Contro Lepre Veloce');
  await expect(spirit.getByTestId('stats-survey-bot-rapido')).toBeVisible();
  await expect(spirit.getByTestId('stats-open')).toContainText('Non ho capito una mossa della lepre');
  await expect(admin.page.getByTestId('stats-lab')).toContainText('laboratorio');
  const csv = await admin.page.request.get('/api/pt/admin/export/mosse.csv');
  expect(csv.status()).toBe(200);
  expect((await csv.text()).replace(/^\uFEFF/, '').split('\r\n')[0]).toBe('partita;n;posto;tester;pos;steps;to;tipo;ora;riflessione_ms');
  for (const c of [admin, t]) await c.ctx.close();
});
