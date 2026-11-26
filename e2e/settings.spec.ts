import { expect, test } from '@playwright/test';

test('opzioni: nuovo stile, le scelte restano e il sottotitolo della home è quello nuovo', async ({ page }) => {
  await page.addInitScript(() => { if (!localStorage.getItem('totem.settings.v1')) localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true })); });
  await page.goto('/');
  await expect(page.getByText('Sei tu il migliore sciamano?')).toBeVisible();
  await page.getByTestId('open-settings').click();
  await expect(page.getByTestId('settings')).toBeVisible();
  await expect(page.locator('[role="radio"][aria-checked="true"]').first()).toBeVisible();
  await page.getByTestId('speed-fast').click();
  await expect(page.getByTestId('speed-fast')).toHaveAttribute('aria-checked', 'true');
  await page.reload();
  await expect(page.getByTestId('speed-fast')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('ruler-true')).toHaveCount(0); // l'opzione «Aiuti sul totem» non c'è più: gli aiuti sul cerchio sono sempre attivi
  // si cambia il volto anche da qui
  await page.getByTestId('settings-profile').click();
  await page.getByTestId('profile-nick').fill('Mzu');
  await page.getByTestId('profile-save').click();
  await page.getByTestId('settings-back').click();
  await expect(page.getByTestId('open-profile')).toContainText('Mzu');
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
