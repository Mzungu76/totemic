import { expect, test, type Page } from '@playwright/test';

/** Le schermate di «Come si gioca» in ordine, dalla prima scheda fino a «Iniziamo!». */
const WALK = ['Scheda1-Intro', 'Scheda1-Totem', 'Scheda1-Direzioni', 'Scheda2-Scopo', 'Scheda3-Gira', 'Scheda3-Gruppi', 'Scheda3-Base', 'Scheda4-Regole', 'Scheda4-Volo', 'Scheda5-Lune', 'Scheda5-Fasi', 'Scheda5-Fasi-Partita', 'Scheda5-Fasi-Lune', 'Scheda6-Magie', 'Scheda6-Regole', 'Scheda6-Magie-Sonno', 'Scheda6-Magie-Rabbia', 'Riepilogo'];

type Tut = ReturnType<Page['getByTestId']>;
const choice = (t: Tut, n: string) => t.locator(`[data-choice="${n}"]`);

/** Il totem vero: si tocca la testa (`hit-N`, N = posto dal basso, da 1) e si sceglie la pietra, come in partita. */
const rotate = async (t: Tut, hit: number, k: number) => {
  await t.getByTestId(`hit-${hit}`).click();
  await t.getByTestId(`stone-${k}`).click({ force: true }); // le pietre pulsano: mai ferme per Playwright
  await t.page().waitForTimeout(250); // sceglie la pietra; se non basta, la seconda pressione gira
  await t.getByTestId(`stone-${k}`).click({ force: true, timeout: 1500 }).catch(() => undefined); // seconda pressione: gira
};
const magic = async (t: Tut, stone: 'stone-zz' | 'stone-rage') => {
  await t.getByTestId('hit-3').click();
  await t.getByTestId(stone).click({ force: true });
  await expect(t.getByTestId(stone)).toContainText('Conferma');
  await t.getByTestId(stone).click({ force: true });
};

/** Quello che l'utente deve fare in ogni scheda interattiva per poter andare avanti («Avanti» resta spento finché non lo fa). */
const ACT: Record<string, (t: Tut, page: Page) => Promise<void>> = {
  'Scheda1-Direzioni': async (t) => {
    for (let i = 0; i < 4; i++) await choice(t, 'scatto').click();
  },
  'Scheda2-Scopo': (t) => rotate(t, 5, 2),
  'Scheda3-Gira': (t) => rotate(t, 3, 1),
  'Scheda3-Gruppi': (t) => rotate(t, 3, 1),
  'Scheda3-Base': async (t, page) => {
    for (const hit of [2, 1]) {
      await t.getByTestId(`hit-${hit}`).click();
      await page.getByRole('button', { name: 'Ok' }).click(); // «Questo gruppo è allineato al Fuoco: non si muove più»
    }
  },
  'Scheda4-Volo': async (t) => {
    await t.getByTestId('hit-5').click();
    await t.getByTestId('volo-5').click({ force: true });
    await t.getByTestId('hit-3').click({ force: true });
    await t.getByTestId('volo-confirm').click({ force: true });
  },
  'Scheda5-Fasi': async (t) => {
    for (const hit of [5, 4, 3, 2, 1]) await rotate(t, hit, 1);
  },
  'Scheda5-Fasi-Partita': (t) => rotate(t, 3, 1),
  'Scheda5-Fasi-Lune': async (t) => {
    await choice(t, 'vinco').click();
    await choice(t, 'vinco').click();
  },
  'Scheda6-Magie-Sonno': (t) => magic(t, 'stone-zz'),
  'Scheda6-Magie-Rabbia': (t) => magic(t, 'stone-rage'),
};

/** Scorre tutto il tutorial facendo quello che chiede ogni scheda, poi «Iniziamo!». */
async function walkTutorial(page: Page) {
  const tut = page.getByTestId('tutorial');
  for (let i = 0; i < WALK.length; i++) {
    await expect(tut).toHaveAttribute('data-screen', WALK[i]);
    await ACT[WALK[i]]?.(tut, page);
    if (i === WALK.length - 1) await tut.locator('[data-go="__start"]').click();
    else await tut.locator(`[data-go="${WALK[i + 1]}"]`).last().click();
  }
}

test('nuovo giocatore: la home lo invita a scegliere nome e volto', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant' })));
  await page.goto('/');
  // alla prima apertura si presenta da solo «Come si gioca»
  await expect(page.getByTestId('tutorial')).toHaveAttribute('data-screen', 'Scheda1-Intro');
  await page.getByTestId('tutorial').locator('[data-go="__close"]').click();
  await expect(page.getByTestId('tutorial')).toHaveCount(0);
  await expect(page.getByTestId('profile-coach')).toBeVisible();
  await page.getByTestId('profile-coach').click();
  await page.getByTestId('profile-nick').fill('Dario');
  await page.getByTestId('profile-save').click();
  await expect(page.getByTestId('profile-coach')).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('profile-coach')).toHaveCount(0);
  await page.getByTestId('home-profile').click();
  await expect(page.getByTestId('profile-name')).toHaveText('Dario');
  await expect(page.getByTestId('home-author')).toHaveText('Autore: D. Mansetti');
});

test('«Come si gioca»: dall\'indice alle schede e al regolamento completo', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true })));
  await page.goto('/');
  await page.getByTestId('home-profile').click();
  await page.getByTestId('profile-help').click();
  const tut = page.getByTestId('tutorial');
  await expect(tut).toHaveAttribute('data-screen', 'Main');
  await tut.locator('[data-go="Scheda4-Regole"]').click();
  await expect(tut).toHaveAttribute('data-screen', 'Scheda4-Regole');
  await expect(tut).toContainText('Il Volo');
  await tut.locator('[data-go="__close"]').click();
  await expect(tut).toHaveCount(0);
  await page.getByTestId('profile-help').click();
  await tut.locator('[data-go="__rules"]').click();
  await expect(page.getByTestId('rulebook')).toBeVisible();
  await expect(page.frameLocator('.rulebook__frame').locator('h1')).toContainText('MAKOKA');
  await page.getByTestId('rulebook-close').click();
  await expect(page.getByTestId('rulebook')).toHaveCount(0);
  await page.getByTestId('tutorial-close').click();
  await expect(tut).toHaveCount(0);
});

test('partita guidata: i suggerimenti seguono le mosse e si possono saltare; non tornano', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretBotDelay', '40');
    if (!localStorage.getItem('totem.settings.v1')) localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant' }));
  });
  await page.goto('/');
  await page.getByTestId('tutorial').locator('[data-go="__close"]').click(); // l'introduzione della prima apertura
  await page.getByTestId('play').click();
  await page.getByTestId('play-training').click();
  await page.getByTestId('opp-0').click();
  await page.getByTestId('height-4').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 15_000 });
  await expect(page.getByTestId('coach')).toBeVisible();
  await expect(page.getByTestId('coach')).toHaveAttribute('data-step', 'tap');
  await expect(page.locator('.coach__pulse')).toBeVisible();
  // tocca la testa che pulsa: passa al passo «gira»
  const mv = page.locator('.coach__pulse');
  const b = (await mv.boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await expect(page.getByTestId('coach')).toHaveAttribute('data-step', 'turn');
  await page.getByTestId('stone-1').click({ force: true });
  await expect(page.getByTestId('coach')).not.toHaveAttribute('data-step', 'turn');
  await page.getByTestId('coach-skip').click();
  await expect(page.getByTestId('coach')).toHaveCount(0);
  await page.goto('/#/');
  await page.reload();
  await expect(page.getByTestId('play')).toBeVisible();
  await page.getByTestId('play').click();
  await page.getByTestId('play-training').click();
  await page.getByTestId('opp-0').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 15_000 });
  await expect(page.getByTestId('coach')).toHaveCount(0);
});

test('Impara: tutte le schede, poi «Iniziamo!» avvia la partita guidata', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretBotDelay', '40');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('home-help').click();
  await expect(page.getByTestId('learn')).toBeVisible();
  await walkTutorial(page);
  await expect(page.getByTestId('incastro')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 15_000 });
  // una Scintilla da 4 teste, senza passare dalla schermata di creazione: comincia il giocatore, dall'apertura
  await expect(page.locator('[data-testid^="hit-"]')).toHaveCount(4);
  await expect(page.getByTestId('coach')).toHaveAttribute('data-step', 'tap');
  await expect(page.getByTestId('coach')).toContainText('Apertura');
  const b = (await page.locator('.coach__pulse').boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await expect(page.getByTestId('coach')).toHaveAttribute('data-step', 'turn');
  await page.getByTestId('stone-1').click({ force: true });
  await expect(page.getByTestId('coach')).toHaveAttribute('data-step', /opp|open/);
  await expect(page.getByTestId('coach')).toHaveAttribute('data-step', 'open', { timeout: 15_000 });
  await expect(page.getByTestId('coach')).toContainText('chiude l’apertura');
});

test('home: l\'icona Condividi copia il link dell\'app quando la condivisione di sistema non c\'è', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => {
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
  });
  await page.goto('/');
  await page.getByTestId('home-profile').click();
  await page.getByTestId('home-share').click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('Sei tu il migliore sciamano?');
});

test('la prima apertura mostra «Come si gioca» una volta sola; chi ha già visto il tutorial non lo vede', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('tutorial')).toBeVisible();
  await page.getByTestId('tutorial').locator('[data-go="__close"]').click();
  await page.reload();
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.getByTestId('tutorial')).toHaveCount(0); // già mostrato
});

test('«Iniziamo!» dall\'introduzione iniziale avvia la partita guidata', async ({ page }) => {
  await page.goto('/');
  await walkTutorial(page);
  await expect(page.getByTestId('incastro')).toBeVisible();
});

test('«Come si gioca»: «Avanti» si accende solo dopo che l\'utente ha fatto la mossa', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true })));
  await page.goto('/');
  await page.getByTestId('home-profile').click();
  await page.getByTestId('profile-help').click();
  const tut = page.getByTestId('tutorial');
  await tut.locator('[data-go="Scheda1-Intro"]').first().click();
  await tut.locator('[data-go="Scheda1-Totem"]').click();
  await tut.locator('[data-go="Scheda1-Direzioni"]').click();
  // le direzioni: «Avanti» è spento finché la testa non guarda il Fuoco (4 scatti da dove parte)
  await expect(tut.locator('[data-locked="true"]')).toBeVisible();
  for (let i = 0; i < 3; i++) await choice(tut, 'scatto').click();
  await expect(tut.locator('[data-locked="true"]')).toBeVisible();
  await choice(tut, 'scatto').click();
  await expect(tut.locator('[data-locked="true"]')).toHaveCount(0);
  await tut.locator('[data-go="Scheda2-Scopo"]').click();
  // lo scopo sul totem vero: un solo scatto non basta, il secondo fa MAKOKA
  await expect(tut.locator('[data-locked="true"]')).toBeVisible();
  await rotate(tut, 5, 1);
  await expect(page.getByTestId('tf-toast')).toContainText('Ancora uno scatto');
  await expect(tut.locator('[data-locked="true"]')).toBeVisible();
  await rotate(tut, 5, 1);
  await expect(page.getByTestId('tf-toast')).toContainText('MAKOKA');
  await expect(tut.locator('[data-locked="true"]')).toHaveCount(0);
  // «Rivedi» rimette il totem com'era
  await choice(tut, 'rivedi').click();
  await expect(tut.locator('[data-locked="true"]')).toBeVisible();
});

test('«Come si gioca»: il medaglione trascinato fuori dal totem annulla la Magia, sul Puma la usa', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true })));
  await page.goto('/');
  await page.getByTestId('home-profile').click();
  await page.getByTestId('profile-help').click();
  const tut = page.getByTestId('tutorial');
  await tut.locator('[data-go="Scheda6-Magie"]').click();
  await tut.locator('[data-go="Scheda6-Regole"]').click();
  await tut.locator('[data-go="Scheda6-Magie-Sonno"]').click();
  const medal = tut.getByTestId('medal-sleep');
  const drag = async (to: { x: number; y: number }) => {
    const mb = (await medal.boundingBox())!;
    await page.mouse.move(mb.x + mb.width / 2, mb.y + mb.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 8 });
    await page.mouse.up();
  };
  const frame = (await tut.locator('[data-frame]').boundingBox())!;
  await drag({ x: frame.x + 30, y: frame.y + frame.height * 0.45 }); // fuori dal totem
  await expect(tut.locator('[data-locked="true"]')).toBeVisible();
  await expect(medal).toBeVisible();
  await expect(medal).toHaveAttribute('aria-label', /trascinala/); // di nuovo disponibile
  await page.waitForTimeout(2000);
  // sul Puma: la Magia è usata e il Puma dorme
  const puma = (await tut.getByTestId('hit-3').boundingBox())!;
  await drag({ x: puma.x + puma.width / 2, y: puma.y + puma.height / 2 });
  await expect(page.getByTestId('tf-toast')).toContainText('dorme');
  await expect(tut.locator('[data-locked="true"]')).toHaveCount(0);
});
