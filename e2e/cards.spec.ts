import { expect, test } from '@playwright/test';
import { DEFAULT_CARDS_CONFIG, createCardsMatch, type CardsConfig } from '../src/features/cards/cardsConfig';
import { legalActions } from '../src/domain/cards/rules';
import { NUM_HEADS } from '../src/domain/cards/model';

// Questi test riguardano la disposizione «A» (con la mano in basso e i pulsanti fissi).
const CFG: CardsConfig = { ...DEFAULT_CARDS_CONFIG, opponents: 1, level: 1, die: 'off', swap: true, layout: 'a' };

/** Cerca un seme in cui la persona inizia e ha una mossa di rotazione di 2 scatti. */
function findSeed(cfg: CardsConfig) {
  for (let seed = 1; seed < 500; seed++) {
    const s = createCardsMatch(cfg, seed);
    if (s.current !== 0) continue;
    const mv = legalActions(s).find((a) => a.kind === 'move' && a.steps === 2);
    if (mv && mv.kind === 'move') {
      // La mano è mostrata ordinata per testa: indici delle carte.
      const list: number[] = [];
      for (let h = 0; h < NUM_HEADS; h++) for (let c = 0; c < s.hands[0][h]; c++) list.push(h);
      const first = list.indexOf(mv.head);
      const others = list.map((_, i) => i).filter((i) => i !== first).slice(0, 2);
      return { seed, first, others, head: mv.head, total: list.length };
    }
  }
  throw new Error('nessun seme adatto');
}

async function open(page: import('@playwright/test').Page, cfg: CardsConfig, seed?: number) {
  await page.addInitScript(
    ([c, sd]) => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      localStorage.setItem('totem.settings.v1', JSON.stringify({ tutorialSeen: true, animationSpeed: 'fast' }));
      localStorage.setItem('totem.cardsConfig.v1', c as string);
      if (sd) localStorage.setItem('totem.cardsSeed', String(sd));
    },
    [JSON.stringify(cfg), seed ?? 0],
  );
  await page.goto('/#/cards');
}

test.describe('prototipo carte e dado', () => {
  test('dalla home si apre l’impostazione e si avvia la partita', async ({ page }) => {
    await page.addInitScript(() => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      localStorage.setItem('totem.settings.v1', JSON.stringify({ tutorialSeen: true, animationSpeed: 'fast' }));
    });
    await page.goto('/');
    await page.getByTestId('open-cards').click();
    await expect(page.getByTestId('cards-setup')).toBeVisible();
    await page.getByTestId('opp-2').click();
    await page.getByTestId('lvl-1').click();
    await page.getByTestId('die-turn').click();
    await page.getByTestId('layout-a').click();
    await page.getByTestId('cards-start').click();
    await expect(page.getByTestId('cards-screen')).toBeVisible();
    await expect(page.getByTestId('player-2')).toBeVisible(); // te + 2 avversari
    await expect(page.getByTestId('die')).toBeVisible();
    for (let i = 1; i <= 6; i++) await expect(page.getByTestId(`block-${i}`)).toBeVisible();
  });

  test('mano da 5 carte; non si pesca a mano piena; si può passare alla modalità «Sposta»', async ({ page }) => {
    const { seed } = findSeed(CFG);
    await open(page, CFG, seed);
    await expect(page.getByTestId('cards-hand').locator('button')).toHaveCount(5);
    await expect(page.getByTestId('cards-status')).toContainText('Tocca a te');
    await expect(page.getByTestId('cards-draw')).toBeDisabled();
    await expect(page.getByTestId('cards-play')).toBeDisabled();
    await page.getByTestId('mode-swap').click();
    await expect(page.getByTestId('swap-up')).toBeDisabled();
    await expect(page.getByTestId('swap-down')).toBeDisabled();
  });

  test('ruotare: prima carta = blocco, altre = scatti; poi si pesca fino a 5', async ({ page }) => {
    const { seed, first, others, head, total } = findSeed(CFG);
    await open(page, CFG, seed);
    const hand = page.getByTestId('cards-hand').locator('button');
    await expect(hand).toHaveCount(total);
    await hand.nth(first).click();
    await expect(page.getByTestId('cards-summary')).toContainText('Aggiungi almeno una carta');
    await hand.nth(others[0]).click();
    await expect(page.getByTestId('cards-summary')).toContainText('1 scatto');
    await hand.nth(others[1]).click();
    await expect(page.getByTestId('cards-summary')).toContainText('2 scatti (120°)');
    await expect(page.getByTestId('cards-play')).toBeEnabled();
    await page.getByTestId('cards-play').click();
    // Spese 3 carte (testa + 2 scatti): restano 2 carte, si può giocare ancora o finire il turno.
    await expect(page.getByTestId('cards-log')).toContainText('ruota');
    expect(head).toBeGreaterThanOrEqual(0);
    await expect(hand).toHaveCount(2);
    await expect(page.getByTestId('cards-draw')).toHaveCount(0); // dopo aver giocato non si pesca
    await page.getByTestId('cards-end').click();
    await expect(page.getByTestId('cards-status')).toContainText('Tocca a te', { timeout: 20_000 });
    await expect(hand).toHaveCount(2);
    await expect(page.getByTestId('cards-draw')).toBeEnabled();
    await page.getByTestId('cards-draw').click();
    await expect(page.getByTestId('cards-status')).toContainText('Tocca a te', { timeout: 20_000 });
    await expect(hand).toHaveCount(5);
  });

  test('toccando un blocco si sceglie la carta con la sua testa; senza quella testa c’è un avviso', async ({ page }) => {
    const { seed } = findSeed(CFG);
    const s = createCardsMatch(CFG, seed);
    await open(page, CFG, seed);
    const inHand = new Set<number>();
    s.hands[0].forEach((c, h) => c && inHand.add(h));
    const missing = s.order.findIndex((h) => !inHand.has(h));
    const present = s.order.findIndex((h) => inHand.has(h));
    await expect(page.getByTestId('block-1')).toBeVisible();
    if (missing >= 0) {
      await page.getByTestId(`block-${missing + 1}`).click();
      await expect(page.getByTestId('cards-message')).toContainText('Non hai la testa');
    }
    await page.getByTestId(`block-${present + 1}`).click();
    await expect(page.getByTestId('cards-summary')).toBeVisible();
    await expect(page.getByTestId('cards-hand').locator('.hcard--sel')).toHaveCount(1);
  });

  test('dopo la tua mossa giocano i bot e il turno torna a te', async ({ page }) => {
    const { seed, first, others } = findSeed(CFG);
    await open(page, CFG, seed);
    const hand = page.getByTestId('cards-hand').locator('button');
    await hand.nth(first).click();
    await hand.nth(others[0]).click();
    const play = page.getByTestId('cards-play');
    if (await play.isEnabled()) await play.click();
    else {
      await hand.nth(others[1]).click();
      await play.click();
    }
    await page.getByTestId('cards-end').click();
    await expect(page.getByTestId('cards-status')).toContainText('sta giocando', { timeout: 15_000 });
    await expect(page.getByTestId('cards-status')).toContainText('Tocca a te', { timeout: 20_000 });
  });
});
