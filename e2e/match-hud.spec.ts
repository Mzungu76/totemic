import { expect, test, type Page } from '@playwright/test';

// La partita in stile notte: barre dei giocatori, «RUOTA DI N», Magie trascinate, messaggi rapidi, scheda «Prima volta».
async function prepare(page: Page, extra: Record<string, string> = {}) {
  await page.addInitScript((ex) => {
    localStorage.setItem('totem.secretSeed', '4');
    localStorage.setItem('totem.secretBotDelay', '40');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    for (const [k, v] of Object.entries(ex)) localStorage.setItem(k, v);
  }, extra);
}

async function start(page: Page) {
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('play-training').click();
  await page.getByTestId('opp-1').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
}

/** Aspetta il proprio turno. */
async function mine(page: Page) {
  await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'me', { timeout: 15_000 });
}

test('le barre: l’avversario in alto, tu in basso con le Magie; «RUOTA DI N» conferma la rotazione', async ({ page }) => {
  await prepare(page);
  await start(page);
  await mine(page);
  const bars = page.locator('.n-mbar');
  await expect(bars).toHaveCount(2);
  const top = await bars.nth(0).boundingBox();
  const bottom = await bars.nth(1).boundingBox();
  expect(top!.y).toBeLessThan(bottom!.y);
  await expect(bars.nth(0)).toContainText('Fiume Calmo');
  await expect(page.getByTestId('round-pill')).toHaveText('Luna 1 di 3');
  await expect(page.getByTestId('moons-0')).toHaveAttribute('data-won', '0');
  await expect(page.getByTestId('tok-0')).toHaveAttribute('data-left', '3');
  // in apertura i medaglioni ci sono ma sono spenti
  await expect(page.getByTestId('medal-sleep')).toHaveClass(/off/);
  for (const h of [1, 2, 3, 4, 5, 6]) {
    await page.getByTestId(`hit-${h}`).click({ force: true });
    if (await page.getByTestId('confirm-move').count()) break;
  }
  await expect(page.getByTestId('confirm-move')).toContainText('RUOTA DI 1');
  await expect(page.getByTestId('step-line')).toBeVisible();
  await page.getByTestId('confirm-move').click();
  await expect(page.getByTestId('ring')).toHaveCount(0);
  await expect(page.getByTestId('turn-banner')).toHaveAttribute('data-who', 'opp');
});

test('una Magia trascinata su una testa si usa subito', async ({ page }) => {
  await prepare(page, { 'totem.secretStart': '1,1,3,3,5,0' });
  await start(page);
  await mine(page);
  const medal = await page.getByTestId('medal-sleep').boundingBox();
  const head = await page.getByTestId('hit-3').boundingBox();
  await page.mouse.move(medal!.x + medal!.width / 2, medal!.y + medal!.height / 2);
  await page.mouse.down();
  await page.mouse.move(medal!.x, medal!.y - 60, { steps: 4 });
  await page.mouse.move(head!.x + head!.width / 2, head!.y + head!.height * 0.6, { steps: 8 });
  await expect(page.getByTestId('magic-preview')).toContainText('Sonno');
  await page.mouse.up();
  await expect(page.getByTestId('sleep-status')).toBeVisible();
  await expect(page.getByTestId('tok-0')).toHaveAttribute('data-left', '2');
});

test('messaggi rapidi: il fumetto compare accanto alla tua barra', async ({ page }) => {
  await prepare(page);
  await start(page);
  await page.getByTestId('quick-btn').click();
  await expect(page.getByTestId('quick-menu')).toBeVisible();
  await page.getByTestId('quick-1').click();
  await expect(page.getByTestId('quick-menu')).toHaveCount(0);
  await expect(page.getByTestId('bubble-me')).toHaveText('Bella mossa!');
});

test('la prima Magia dell’avversario si spiega una volta sola', async ({ page }) => {
  await prepare(page, { 'totem.secretFirstTime': 'rage' });
  await start(page);
  await expect(page.getByTestId('first-time')).toHaveAttribute('data-kind', 'rage');
  await expect(page.getByTestId('first-time')).toContainText('nessuna rotazione può allinearlo');
  await page.getByTestId('first-time-ok').click();
  await expect(page.getByTestId('first-time')).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('makoka.firstMagic.v1') ?? '{}').rage)).toBe(true);
});
