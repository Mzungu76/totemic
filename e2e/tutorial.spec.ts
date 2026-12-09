import { expect, test, type Page } from '@playwright/test';

/** Le schermate di «Come si gioca» in ordine, dalla prima scheda fino a «Iniziamo!». */
const WALK = ['Scheda1-Intro', 'Scheda1-Totem', 'Scheda1-Direzioni', 'Scheda2-Scopo', 'Scheda2-Scopo-Makoka', 'Scheda3-Gira', 'Scheda3-Gira-Fatto', 'Scheda3-Gruppi', 'Scheda3-Base', 'Scheda4-Regole', 'Scheda4-Volo', 'Scheda4-Volo-Dove', 'Scheda4-Volo-Dopo', 'Scheda5-Lune', 'Scheda5-Fasi', 'Scheda5-Fasi-Partita', 'Scheda5-Fasi-Lune', 'Scheda6-Magie', 'Scheda6-Regole', 'Scheda6-Magie-Sonno', 'Scheda6-Magie-Dorme', 'Scheda6-Magie-Rabbia', 'Riepilogo'];

type Tut = ReturnType<Page['getByTestId']>;
const spot = (t: Tut, n: string) => t.locator(`[data-spot="${n}"]`);
const choice = (t: Tut, n: string) => t.locator(`[data-choice="${n}"]`);

/** Quello che l'utente deve fare in ogni scheda interattiva per poter andare avanti («Avanti» resta spento finché non lo fa). */
const quiz = (answers: string[]) => async (t: Tut) => {
  for (const a of answers) {
    await choice(t, a).click();
    await choice(t, 'continua').click();
  }
};
const ACT: Record<string, (t: Tut) => Promise<void>> = {
  'Scheda1-Direzioni': async (t) => {
    for (let i = 0; i < 4; i++) await choice(t, 'scatto').click();
  },
  'Scheda2-Scopo': async (t) => void (await spot(t, 'Ruota il Puma').click()),
  'Scheda3-Gira': async (t) => {
    await spot(t, 'Puma').click();
    await spot(t, 'stone-4').click();
    await choice(t, 'ruota-4').click();
  },
  'Scheda3-Gruppi': async (t) => {
    await spot(t, 'Puma').click();
    await spot(t, 'stone-4').click();
  },
  'Scheda3-Base': async (t) => {
    await spot(t, 'lupo').click();
    await spot(t, 'bisonte').click();
  },
  'Scheda4-Regole': quiz(['si', 'no', 'no', 'si']),
  'Scheda5-Fasi': async (t) => {
    for (const h of ['Aquila', 'Gufo', 'Puma', 'Lupo', 'Bisonte']) await choice(t, h).click();
  },
  'Scheda5-Fasi-Partita': async (t) => void (await choice(t, 'Ruota').click()),
  'Scheda5-Fasi-Lune': async (t) => {
    await choice(t, 'vinco').click();
    await choice(t, 'vinco').click();
  },
  'Scheda6-Regole': quiz(['si', 'no', 'no', 'no']),
  'Scheda6-Magie-Sonno': async (t) => {
    await spot(t, 'medal-sleep').click();
    await spot(t, 'puma').click();
  },
  'Scheda6-Magie-Rabbia': async (t) => {
    await spot(t, 'medal-rage').click();
    await spot(t, 'puma').click();
  },
};
/** Schede in cui l'azione stessa porta alla schermata successiva. */
const AUTO = new Set(['Scheda2-Scopo', 'Scheda3-Gira', 'Scheda6-Magie-Sonno']);

/** Scorre tutto il tutorial facendo quello che chiede ogni scheda, poi «Iniziamo!». */
async function walkTutorial(page: Page) {
  const tut = page.getByTestId('tutorial');
  for (let i = 0; i < WALK.length; i++) {
    await expect(tut).toHaveAttribute('data-screen', WALK[i]);
    await ACT[WALK[i]]?.(tut);
    if (i === WALK.length - 1) await tut.locator('[data-go="__start"]').click();
    else if (!AUTO.has(WALK[i])) await tut.locator(`[data-go="${WALK[i + 1]}"]`).last().click();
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
  await expect(tut.locator('[data-go="Scheda2-Scopo"]')).toBeVisible();
  // una domanda sbagliata spiega il perché e si può riprovare
  await page.getByTestId('tutorial').locator('[data-go="Scheda2-Scopo"]').click();
  await tut.locator('[data-go="__close"]').click();
  await page.getByTestId('profile-help').click();
  await tut.locator('[data-go="Scheda4-Regole"]').click();
  await choice(tut, 'no').click();
  await expect(page.getByTestId('tf-toast')).toContainText('Non proprio');
  await choice(tut, 'si').click();
  await expect(page.getByTestId('tf-toast')).toContainText('Giusto');
  // le pietre sbagliate dicono perché non vanno bene
  await tut.locator('[data-go="__close"]').click();
  await page.getByTestId('profile-help').click();
  await tut.locator('[data-go="Scheda3-Gira"]').click();
  await spot(tut, 'Puma').click();
  await spot(tut, 'stone-2').click();
  await expect(page.getByTestId('tf-toast')).toContainText('non si allinea ancora');
});

test('«Come si gioca»: il medaglione trascinato fuori dal totem annulla la Magia, sul Puma la usa', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true })));
  await page.goto('/');
  await page.getByTestId('home-profile').click();
  await page.getByTestId('profile-help').click();
  const tut = page.getByTestId('tutorial');
  await tut.locator('[data-go="Scheda6-Magie"]').click();
  await tut.locator('[data-go="Scheda6-Regole"]').click();
  await quiz(['si', 'no', 'no', 'no'])(tut);
  await tut.locator('[data-go="Scheda6-Magie-Sonno"]').click();
  const medal = spot(tut, 'medal-sleep');
  const stage = (await tut.locator('[data-frame]').boundingBox())!;
  const sc = stage.width / 390;
  const mb = (await medal.boundingBox())!;
  const at = (x: number, y: number) => [stage.x + x * sc, stage.y + y * sc] as const;
  await page.mouse.move(mb.x + mb.width / 2, mb.y + mb.height / 2);
  await page.mouse.down();
  await page.mouse.move(...at(40, 560), { steps: 6 });
  await page.mouse.up();
  await expect(page.getByTestId('tf-toast')).toContainText('annullata');
  await expect(medal).toBeVisible();
  // di nuovo, stavolta sul Puma: la Magia è usata e si vede il Puma che dorme
  const mb2 = (await medal.boundingBox())!;
  await page.mouse.move(mb2.x + mb2.width / 2, mb2.y + mb2.height / 2);
  await page.mouse.down();
  await page.mouse.move(...at(195, 385), { steps: 6 });
  await page.mouse.up();
  await expect(tut).toHaveAttribute('data-screen', 'Scheda6-Magie-Dorme');
});
