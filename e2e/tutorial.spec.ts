import { expect, test } from '@playwright/test';

test('nuovo giocatore: la home lo invita a scegliere nome e volto', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant' })));
  await page.goto('/');
  // alla prima apertura si presenta da solo «Come si gioca»
  await expect(page.getByTestId('incastro-rules')).toBeVisible();
  await expect(page.getByTestId('howto-tutorial')).toBeVisible();
  await page.getByTestId('incastro-help-close').click();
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

test('Impara: sei scene, poi il regolamento con le cinque schede disegnate', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true })));
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('home-help').click();
  await expect(page.getByTestId('learn')).toBeVisible();
  await expect(page.locator('[data-testid^="learn-scene-"]')).toHaveCount(6);
  await expect(page.getByTestId('learn-guided')).toBeVisible();
  await page.getByTestId('learn-rules').click();
  const rules = page.getByTestId('incastro-rules');
  await expect(rules).toBeVisible();
  await expect(rules.locator('.howto__slide')).toHaveCount(5);
  await expect(rules).toContainText('MAKOKA');
  await expect(page.getByTestId('howto-tutorial')).toBeVisible();
  await page.getByTestId('incastro-help-close').click();
  await expect(rules).toHaveCount(0);
});

test('partita guidata: i suggerimenti seguono le mosse e si possono saltare; non tornano', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretBotDelay', '40');
    if (!localStorage.getItem('totem.settings.v1')) localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant' }));
  });
  await page.goto('/');
  await page.getByTestId('incastro-help-close').click(); // l'introduzione della prima apertura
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

test('«Partita guidata» da Impara parte subito', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretBotDelay', '40');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('home-help').click();
  await page.getByTestId('learn-guided').click();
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
  await expect(page.getByTestId('incastro-rules')).toBeVisible();
  await page.getByTestId('incastro-help-close').click();
  await page.reload();
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.getByTestId('incastro-rules')).toHaveCount(0); // già mostrato
});

test('«Prova con una partita guidata» dall\'introduzione iniziale avvia il tutorial', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('howto-tutorial').click();
  await expect(page.getByTestId('incastro')).toBeVisible();
});
