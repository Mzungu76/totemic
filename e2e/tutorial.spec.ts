import { expect, test, type Page } from '@playwright/test';

/** Le schermate di «Come si gioca» in ordine, dalla prima scheda fino a «Iniziamo!». */
const WALK = ['Scheda1-Intro', 'Scheda2-Scopo', 'Scheda2-Scopo-Makoka', 'Scheda3-Gira', 'Scheda3-Gira-Fatto', 'Scheda4-Volo', 'Scheda4-Volo-Dove', 'Scheda4-Volo-Dopo', 'Scheda5-Fasi', 'Scheda5-Fasi-Partita', 'Scheda5-Fasi-Lune', 'Scheda6-Magie', 'Scheda6-Magie-Sonno', 'Scheda6-Magie-Dorme', 'Scheda6-Magie-Rabbia', '__start'];

/** Scorre tutto il tutorial toccando i punti che portano avanti, poi «Iniziamo!». */
async function walkTutorial(page: Page) {
  const tut = page.getByTestId('tutorial');
  for (let i = 0; i < WALK.length - 1; i++) {
    await expect(tut).toHaveAttribute('data-screen', WALK[i]);
    await tut.locator(`[data-go="${WALK[i + 1]}"]`).last().click();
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
  await tut.locator('[data-go="Scheda4-Volo"]').click();
  await expect(tut).toHaveAttribute('data-screen', 'Scheda4-Volo');
  await expect(tut).toContainText('Il Volo');
  await tut.locator('[data-go="__close"]').click();
  await expect(tut).toHaveCount(0);
  await page.getByTestId('profile-help').click();
  await tut.locator('[data-go="__rules"]').click();
  await expect(page.getByTestId('rulebook')).toBeVisible();
  await expect(page.frameLocator('.rulebook__frame').locator('h1')).toContainText('Makoka');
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
