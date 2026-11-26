import { expect, test, type Page } from '@playwright/test';

async function setup(page: Page, opp: number, botDelay = 40) {
  await page.addInitScript((d) => {
    localStorage.setItem('totem.secretBotDelay', String(d));
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  }, botDelay);
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId(`opp-${opp}`).click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId('height-4').click();
  await page.getByTestId('pie-on').click();
  await expect(page.getByTestId('pie-on')).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('incastro-start').click();
}

test('regola della torta contro un bot: prepari il totem, il bot sceglie chi inizia, poi si gioca', async ({ page }) => {
  await setup(page, 1, 700); // il bot ci pensa abbastanza da vedere la schermata d'attesa
  await expect(page.getByTestId('pie-prep')).toBeVisible();
  await expect(page.getByTestId('pie-state')).toContainText('Tocca le teste');
  await page.getByTestId('pie-ready').click();
  await expect(page.getByTestId('pie-choose')).toHaveAttribute('data-waiting', 'true');
  await expect(page.getByTestId('pie-waiting')).toContainText('sta scegliendo');
  await expect(page.getByTestId('incastro')).toBeVisible({ timeout: 15_000 });
});

test('un totem non valido non si può consegnare: la base non può guardare il Fuoco', async ({ page }) => {
  await setup(page, 1);
  await expect(page.getByTestId('pie-prep')).toBeVisible();
  // gira la testa della base finché guarda il Fuoco (direzione 0)
  for (let i = 0; i < 6; i++) {
    if ((await page.getByTestId('pie-state').textContent())?.includes('base')) break;
    await page.getByTestId('hit-1').click({ force: true });
  }
  await expect(page.getByTestId('pie-state')).toContainText('La base non può guardare il Fuoco');
  await expect(page.getByTestId('pie-ready')).toBeDisabled();
  await page.getByTestId('pie-random').click();
  await expect(page.getByTestId('pie-ready')).toBeEnabled();
});

test('regola della torta in due sullo stesso telefono: chi sceglie può iniziare o lasciare iniziare', async ({ page }) => {
  await setup(page, 4);
  await page.getByTestId('pie-ready').click();
  await expect(page.getByTestId('pie-choose')).toHaveAttribute('data-waiting', 'false');
  await page.getByTestId('pie-first').click(); // sceglie il secondo giocatore: inizia lui
  await expect(page.getByTestId('incastro')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('turn-label')).toContainText('Ospite');
  await expect(page.locator('[data-seat="1"]')).toHaveAttribute('data-active', 'true');
});
