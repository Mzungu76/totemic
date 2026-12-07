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
  // il cerchio degli spiriti su una testa di terra: nessuna icona del volo
  const ground = perm.findIndex((a) => a < 2);
  await page.getByTestId(`hit-${ground + 1}`).click({ force: true });
  await expect(page.getByTestId('ring')).toBeVisible();
  await expect(page.locator('.volo-mark')).toHaveCount(0);
  // il cerchio sull'aquila: sopra la sua testa compare la sua icona, e solo lì
  await page.getByTestId(`hit-${eagle + 1}`).click({ force: true });
  await expect(page.locator('.volo-mark')).toHaveCount(1);
  const mark = page.getByTestId(`volo-${eagle + 1}`);
  await expect(mark).toHaveAttribute('data-animal', 'eagle');
  // non copre tutta la testa: è piccola come i segni delle Magie
  const mb = (await mark.boundingBox())!;
  const hb = (await page.getByTestId(`block-${eagle + 1}`).boundingBox())!;
  expect(mb.width).toBeLessThan(hb.width * 0.3);
  expect(mb.x + mb.width / 2).toBeGreaterThan(hb.x);
  expect(mb.x + mb.width / 2).toBeLessThan(hb.x + hb.width);
  if (process.env.SHOTS) await page.screenshot({ path: 'test-results/volo-mark.png' });
  await mark.click({ force: true });
  await expect(page.getByTestId('fear-status')).toContainText('Volo');
  await expect(page.getByTestId('fear-status')).toHaveAttribute('data-phase', 'dest');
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

test('Volo a Tre Lune: il volo c’è anche nella seconda Luna, dall’icona sopra l’aquila', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretStart', '0,0,0,5');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('play-training').click();
  await page.getByTestId('mode-lune').click();
  await page.getByTestId('opp-4').click();
  await page.getByTestId('height-4').click();
  await page.getByTestId('volo-on').click();
  await page.getByTestId('incastro-start').click();
  const board = page.getByTestId('incastro');
  await expect(board).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
  // Luna 1: la cima torna al Fuoco, totem completo
  await page.getByTestId('hit-4').click();
  await page.getByTestId('stone-1').dispatchEvent('click');
  await page.getByTestId('lap-ok').click({ timeout: 6000 });
  await expect(page.getByTestId('round-pill')).toHaveAttribute('aria-label', /Luna 2 di 3/);
  // Luna 2: in apertura l'aquila non vola, il suo cerchio non ha l'icona
  await page.getByTestId('hit-4').click({ force: true });
  await expect(page.getByTestId('ring')).toBeVisible();
  await expect(page.locator('.volo-mark')).toHaveCount(0);
  await page.getByTestId('hit-4').click({ force: true });
  for (const [h, k] of [[1, 1], [2, 2], [3, 3], [4, 4]]) {
    const turn = await board.getAttribute('data-turn');
    await page.getByTestId(`hit-${h}`).click({ force: true });
    await page.getByTestId(`stone-${k}`).dispatchEvent('click');
    if (await page.getByTestId('confirm-move').count()) await page.getByTestId('confirm-move').click();
    await expect(board).not.toHaveAttribute('data-turn', turn!);
  }
  await expect(board).toHaveAttribute('data-o', '1,2,3,4');
  await expect(board).toHaveAttribute('data-perm', '0,1,2,3');
  // dopo l'apertura il cerchio dell'aquila ha l'icona: la tocchi, scegli la base, confermi
  await page.getByTestId('hit-4').click({ force: true });
  await page.getByTestId('volo-4').click({ force: true });
  await expect(page.getByTestId('fear-status')).toContainText('Volo');
  await expect(page.getByTestId('fear-status')).toHaveAttribute('data-phase', 'dest');
  await page.getByTestId('hit-1').click({ force: true });
  await page.getByTestId('stone-fear').click({ force: true });
  await expect(board).toHaveAttribute('data-perm', '3,0,1,2');
  await expect(board).toHaveAttribute('data-o', '4,1,2,3');
});
