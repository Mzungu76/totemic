import { expect, test } from '@playwright/test';

// Modalità «Volo» (in prova, solo in Allenamento): l'aquila e il gufo, se non allineati, scendono dove vogliono.
test('Volo: si sceglie nelle regole, l’aquila scende alla base e le altre salgono', async ({ page }) => {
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
  await page.getByTestId('volo-on').click();
  await expect(page.getByTestId('volo-hint')).toContainText('scendono dove vogliono');
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/volo-setup.png', fullPage: true });
  await page.getByTestId('incastro-start').click();
  const game = page.getByTestId('incastro');
  await expect(game).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'me', { timeout: 20_000 });
  // dove sta l'aquila (animale 3) adesso? (il bot può aver già volato)
  const o = (await game.getAttribute('data-o'))!.split(',').map(Number);
  const perm = (await game.getAttribute('data-perm'))!.split(',').map(Number);
  const eagle = perm.indexOf(3);
  const aligned = (i: number) => (i === 0 ? o[0] === 0 : o[i] === o[i - 1]) || (i < o.length - 1 && o[i + 1] === o[i]);
  test.skip(eagle === 0 || aligned(eagle), 'l’aquila non può volare in questa posizione');
  // un lupo/puma non vola: la pietra non compare
  const ground = perm.findIndex((a) => a < 2);
  await page.getByTestId(`hit-${ground + 1}`).click({ force: true });
  await expect(page.getByTestId('stone-fear')).toHaveCount(0);
  // l'aquila: compare «Vola», poi si sceglie la base e si conferma
  await page.getByTestId(`hit-${eagle + 1}`).click({ force: true });
  const stone = page.getByTestId('stone-fear');
  await expect(stone).toHaveAttribute('data-volo', 'true');
  await expect(stone).toContainText('Vola');
  await stone.click({ force: true });
  await expect(page.getByTestId('fear-status')).toContainText('Volo');
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/volo-dest.png' });
  await page.getByTestId('hit-1').click({ force: true });
  await expect(page.getByTestId('fear-status')).toHaveAttribute('data-phase', 'ready');
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/volo-ready.png' });
  await page.getByTestId('stone-fear').click({ force: true });
  const ids = [eagle, ...o.map((_, k) => k).filter((k) => k !== eagle)];
  await expect(game).toHaveAttribute('data-perm', new RegExp(`^${ids.map((k) => perm[k]).join(',')}`));
  await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'opp');
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/volo.png' });
});
