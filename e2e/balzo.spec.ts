import { expect, test } from '@playwright/test';

// Balzo (gioco ufficiale dal 12/12/2026): un animale di terra non allineato si scambia con la testa sopra o sotto,
// una volta per Luna; poi resta fermo, con il segno del Balzo sul lato sinistro della sua testa.
test('Balzo: il lupo o il puma si scambia con il vicino e riceve la doppia freccia barrata a sinistra', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretBotDelay', '40');
    localStorage.setItem('totem.secretStart', '1,2,3,4');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('play-training').click();
  await page.getByTestId('opp-0').click();
  await page.getByTestId('height-4').click();
  await page.getByTestId('incastro-start').click();
  const game = page.getByTestId('incastro');
  await expect(game).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'me', { timeout: 20_000 });
  const o = (await game.getAttribute('data-o'))!.split(',').map(Number);
  const perm = (await game.getAttribute('data-perm'))!.split(',').map(Number);
  const aligned = (i: number) => (i === 0 ? o[0] === 0 : o[i] === o[i - 1]) || (i < o.length - 1 && o[i + 1] === o[i]);
  // un animale di terra (0 o 1 a quattro teste) che non è allineato
  const land = perm.map((a, i) => (a < 2 && !aligned(i) ? i : -1)).filter((i) => i >= 0);
  test.skip(land.length === 0, 'nessun animale di terra può balzare in questa posizione');
  const i = land[0];
  const to = i + 1 < o.length ? i + 1 : i - 1;
  // gli uccelli non hanno il segno del Balzo
  const bird = perm.findIndex((a) => a >= 2);
  await page.getByTestId(`hit-${bird + 1}`).click({ force: true });
  await expect(page.locator('.balzo-mark')).toHaveCount(0);
  await page.getByTestId(`hit-${i + 1}`).click({ force: true });
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/balzo-anello.png' });
  await page.getByTestId(`balzo-start-${i + 1}`).click({ force: true });
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/balzo-frecce.png' });
  // si illuminano solo le teste verso cui può balzare; le altre, tranne la sua, sono grigie
  await expect(game).toHaveAttribute('data-lit', String(to));
  await expect(page.getByTestId('fear-status')).toContainText('Balzo');
  // compaiono le frecce su e giù (solo dove il Balzo è possibile); la freccia fa subito lo scambio
  await expect(page.getByTestId(to > i ? 'balzo-up' : 'balzo-down')).toBeVisible();
  if (i === 0) await expect(page.getByTestId('balzo-down')).toHaveCount(0);
  await page.getByTestId(to > i ? 'balzo-up' : 'balzo-down').click({ force: true });
  const swapped = [...perm];
  [swapped[i], swapped[to]] = [swapped[to], swapped[i]];
  await expect(game).toHaveAttribute('data-perm', swapped.join(','));
  // il segno compare sulla testa che ha balzato, nella sua nuova posizione, sul lato sinistro
  const badge = page.getByTestId(`balzo-${to + 1}`);
  await expect(badge).toBeVisible();
  const bb = (await badge.boundingBox())!;
  const hb = (await page.getByTestId(`block-${to + 1}`).boundingBox())!;
  expect(bb.x + bb.width / 2).toBeLessThan(hb.x + hb.width / 2);
  expect(bb.width).toBeLessThan(hb.width * 0.3);
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/balzo.png' });
});

// Con le animazioni accese l'animale salta davvero sopra il vicino: compare l'effetto del Balzo e, finito il salto, i posti sono scambiati.
test('Balzo: con le animazioni il salto parte e si conclude con lo scambio dei posti', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretBotDelay', '40');
    localStorage.setItem('totem.secretStart', '1,2,3,4');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ tutorialSeen: true }));
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('play-training').click();
  await page.getByTestId('opp-0').click();
  await page.getByTestId('height-4').click();
  await page.getByTestId('incastro-start').click();
  const game = page.getByTestId('incastro');
  await expect(game).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'me', { timeout: 20_000 });
  const o = (await game.getAttribute('data-o'))!.split(',').map(Number);
  const perm = (await game.getAttribute('data-perm'))!.split(',').map(Number);
  const aligned = (i: number) => (i === 0 ? o[0] === 0 : o[i] === o[i - 1]) || (i < o.length - 1 && o[i + 1] === o[i]);
  const land = perm.map((a, i) => (a < 2 && !aligned(i) ? i : -1)).filter((i) => i >= 0);
  test.skip(land.length === 0, 'nessun animale di terra può balzare in questa posizione');
  const i = land[0];
  const to = i + 1 < o.length ? i + 1 : i - 1;
  await page.getByTestId(`hit-${i + 1}`).click({ force: true });
  await page.getByTestId(`balzo-start-${i + 1}`).click({ force: true });
  await page.getByTestId(to > i ? 'balzo-up' : 'balzo-down').click({ force: true });
  await expect(page.getByTestId('fx-balzo')).toHaveCount(1);
  const swapped = [...perm];
  [swapped[i], swapped[to]] = [swapped[to], swapped[i]];
  await expect(game).toHaveAttribute('data-perm', swapped.join(','));
  // a salto finito l'effetto sparisce e il segno del Balzo è sulla testa che ha saltato
  await expect(page.getByTestId('fx-balzo')).toHaveCount(0, { timeout: 4000 });
  await expect(page.getByTestId(`balzo-${to + 1}`)).toBeVisible();
});
