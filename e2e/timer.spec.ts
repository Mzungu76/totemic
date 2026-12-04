import { expect, test } from '@playwright/test';

const setup = (ms?: number) => async ({ page }: { page: import('@playwright/test').Page }) => {
  await page.addInitScript((t) => {
    localStorage.setItem('totem.secretSeed', '4'); // seme pari: comincia il giocatore
    localStorage.setItem('totem.secretBotDelay', '40');
    if (t) localStorage.setItem('totem.secretTimeMs', String(t)); // solo per i test: tempo a testa in ms
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    localStorage.setItem('totem.secretClassic', '1'); // gioco classico (gli effetti si provano qui)
  }, ms);
  await page.goto('/');
};

test('orologio di partita: due cronometri, scorre solo per chi deve muovere, a zero si perde', async ({ page }) => {
  await setup(4000)({ page });
  await page.getByTestId('play').click();
  await page.getByTestId('play-training').click();
  await page.getByTestId('opp-4').click(); // due persone sullo stesso telefono
  await page.getByTestId('height-4').click();
  for (const t of [0, 6, 12, 25, 45]) await expect(page.getByTestId(`time-${t}`)).toBeVisible();
  await page.getByTestId('time-12').click();
  await expect(page.getByTestId('time-total')).toBeVisible();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('clock-0')).toBeVisible();
  await expect(page.getByTestId('clock-1')).toBeVisible();
  const first = Number(await page.getByTestId('incastro').getAttribute('data-current'));
  const other = first === 0 ? 1 : 0;
  await expect(page.getByTestId(`clock-${first}`)).toHaveAttribute('data-running', 'true');
  await expect(page.getByTestId(`clock-${other}`)).toHaveAttribute('data-running', 'false');
  await expect(page.getByTestId(`clock-${other}`)).toHaveAttribute('data-ms', '4000');
  // nessuno muove: scade il tempo di chi deve muovere e perde la partita
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-over', 'true', { timeout: 15_000 });
  await expect(page.getByTestId(`clock-${first}`)).toHaveAttribute('data-ms', '0');
  await expect(page.getByTestId(`clock-${other}`)).toHaveAttribute('data-ms', '4000');
  await expect(page.getByTestId('winner')).toBeVisible();
  await expect(page.getByTestId('series-score')).toContainText('ha finito il tempo');
});

test('orologio libero: nessun cronometro', async ({ page }) => {
  await setup()({ page });
  await page.getByTestId('play').click();
  await page.getByTestId('play-training').click();
  await page.getByTestId('opp-0').click();
  await page.getByTestId('height-3').click();
  await expect(page.getByTestId('time-0')).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('chess-clock')).toHaveCount(0);
});
