import { expect, test } from '@playwright/test';

test('opzioni nel Profilo: le scelte restano, si cambia il volto', async ({ page }) => {
  await page.addInitScript(() => { if (!localStorage.getItem('totem.settings.v1')) localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true })); });
  await page.goto('/');
  await page.getByTestId('home-profile').click();
  await expect(page.getByTestId('settings')).toBeVisible();
  await expect(page.locator('[role="radio"][aria-checked="true"]').first()).toBeVisible();
  await page.getByTestId('speed-fast').click();
  await expect(page.getByTestId('speed-fast')).toHaveAttribute('aria-checked', 'true');
  await page.reload();
  await expect(page.getByTestId('speed-fast')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('ruler-true')).toHaveCount(0); // l'opzione «Aiuti sul totem» non c'è più: gli aiuti sul cerchio sono sempre attivi
  // si cambia il volto anche da qui
  await page.getByTestId('open-profile').click();
  await page.getByTestId('profile-nick').fill('Mzu');
  await page.getByTestId('profile-save').click();
  await expect(page.getByTestId('profile-name')).toHaveText('Mzu');
});

test('opzioni: la vibrazione si può spegnere e la scelta resta', async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('totem.settings.v1')) localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
  await page.goto('/#/settings');
  await expect(page.getByTestId('vibration-true')).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('vibration-false').click();
  await expect(page.getByTestId('vibration-false')).toHaveAttribute('aria-checked', 'true');
  await page.reload();
  await expect(page.getByTestId('vibration-false')).toHaveAttribute('aria-checked', 'true');
});
