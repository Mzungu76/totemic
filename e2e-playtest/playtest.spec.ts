import { devices, expect, test, type Browser, type Page } from '@playwright/test';

const BASE = 'http://localhost:4180';
/** Un dispositivo nuovo (cookie propri): il tester su un telefono, l'admin su un altro. */
async function device(browser: Browser) {
  const ctx = await browser.newContext({ ...devices['Pixel 7'], baseURL: BASE });
  return { ctx, page: await ctx.newPage() };
}

async function signup(page: Page, name: string, email: string) {
  await page.goto('/');
  await expect(page.getByTestId('intro')).toBeVisible();
  await page.getByTestId('goto-signup').click();
  await page.getByTestId('signup-name').fill(name);
  await page.getByTestId('signup-email').fill(email);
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
  await signup(tester.page, 'Giulia Rossi', email);
  await expect(tester.page.getByTestId('status')).toContainText('T-0');

  // un non approvato non entra
  const closed = await tester.page.goto('/gioca/');
  expect(closed?.status()).toBe(401);
  await expect(tester.page.getByText('Accesso riservato')).toBeVisible();

  // l'autore approva dall'area admin e copia il link personale
  const admin = await device(browser);
  await admin.page.goto('/admin/');
  const card = admin.page.locator('[data-testid^="tester-"]', { hasText: email });
  await expect(card).toBeVisible();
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

  // la richiesta del primo telefono è ancora "senza accesso"
  await tester.page.reload();
  expect((await tester.page.goto('/gioca/'))?.status()).toBe(401);
  await tester.ctx.close();
  await phone.ctx.close();
});

test("l'app dei tester non ha coda pubblica, classifica, amici né laboratorio e non parla con le API pubbliche", async ({ browser }) => {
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
  await expect(phone.page.getByTestId('home-online')).toHaveCount(0);
  await expect(phone.page.getByTestId('play-friend')).toHaveCount(0);
  await phone.page.keyboard.press('Escape');
  await expect(phone.page.getByTestId('home-board')).toHaveCount(0);
  await expect(phone.page.getByTestId('home-friends')).toHaveCount(0);
  for (const hidden of ['board', 'friends', 'online', 'lab']) {
    await phone.page.goto(`/gioca/#/${hidden}`);
    await expect(phone.page.getByTestId('home')).toBeVisible();
  }
  await phone.page.waitForTimeout(1500);
  expect([...new Set(calls)].filter((p) => !p.startsWith('/api/pt/'))).toEqual([]);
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
