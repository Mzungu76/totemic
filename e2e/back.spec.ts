import { expect, test } from '@playwright/test';

// Tasto indietro del telefono (history.back): chiude fogli e menu, non esce a metà partita, tra le schede torna alla Home.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretBotDelay', '40');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
});

test('indietro: chiude il foglio «Gioca», poi non cambia schermata', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('play').click();
  await expect(page.getByTestId('play-training')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('play-training')).toBeHidden();
  await expect(page).toHaveURL(/#\/?$|\/$/);
  // il foglio si può riaprire
  await page.getByTestId('play').click();
  await expect(page.getByTestId('play-training')).toBeVisible();
});

test('indietro: tra le schede si torna alla Home, anche cambiando scheda', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('home-board').click();
  await expect(page.getByTestId('board')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('play')).toBeVisible();
  await expect(page.getByTestId('board')).toBeHidden();
  // Home → Classifica → Amici → indietro = Home (le schede sono sorelle)
  await page.getByTestId('home-board').click();
  await expect(page.getByTestId('board')).toBeVisible();
  await page.getByTestId('home-friends').click();
  await expect(page.getByTestId('board')).toBeHidden();
  await page.goBack();
  await expect(page.getByTestId('board')).toBeHidden();
});

test('indietro: in partita apre il menu, un secondo indietro lo chiude, «Esci» torna alla Home', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('play-training').click();
  await page.getByTestId('opp-0').click();
  await page.getByTestId('height-4').click();
  await page.getByTestId('incastro-start').click();
  const game = page.getByTestId('incastro');
  await expect(game).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await page.goBack();
  await expect(page.getByTestId('leave')).toBeVisible();
  await expect(game).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('leave')).toBeHidden();
  await expect(game).toBeVisible(); // la partita è ancora lì
  await page.goBack();
  await expect(page.getByTestId('leave')).toBeVisible();
  await page.getByTestId('leave').click();
  await expect(page.getByTestId('play')).toBeVisible();
});
