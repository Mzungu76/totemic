import { expect, test, type Page } from '@playwright/test';
import { DEFAULT_CARDS_CONFIG, createCardsMatch, type CardsConfig } from '../src/features/cards/cardsConfig';
import { legalActions } from '../src/domain/cards/rules';
import { NUM_HEADS } from '../src/domain/cards/model';

const CFG: CardsConfig = { ...DEFAULT_CARDS_CONFIG, opponents: 1, level: 1, die: 'off', swap: true, layout: 'd1' };

/** Seme in cui la persona inizia e ha una rotazione da 2 scatti. */
function findSeed(cfg: CardsConfig) {
  for (let seed = 1; seed < 500; seed++) {
    const s = createCardsMatch(cfg, seed);
    if (s.current !== 0) continue;
    const mv = legalActions(s).find((a) => a.kind === 'move' && a.steps === 2);
    if (mv && mv.kind === 'move') {
      const list: number[] = [];
      for (let h = 0; h < NUM_HEADS; h++) for (let c = 0; c < s.hands[0][h]; c++) list.push(h);
      const first = list.indexOf(mv.head);
      const others = list.map((_, i) => i).filter((i) => i !== first).slice(0, 2);
      return { seed, first, others, total: list.length };
    }
  }
  throw new Error('nessun seme adatto');
}

async function open(page: Page, cfg: CardsConfig, seed: number) {
  await page.addInitScript(
    ([c, sd]) => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      localStorage.setItem('totem.settings.v1', JSON.stringify({ tutorialSeen: true, animationSpeed: 'fast' }));
      localStorage.setItem('totem.cardsConfig.v1', c as string);
      localStorage.setItem('totem.cardsSeed', String(sd));
    },
    [JSON.stringify(cfg), seed],
  );
  await page.goto('/#/cards');
}


test.describe('scena: torre protagonista, accampamento e comandi contestuali', () => {
  for (const layout of ['d1', 'd2', 'd3'] as const) {
    test(`${layout}: mano a ventaglio, fuoco sacro animato fuori dalla torre, nessun controllo superfluo`, async ({ page }) => {
      const { seed, total } = findSeed({ ...CFG, layout });
      await open(page, { ...CFG, layout }, seed);
      await expect(page.getByTestId('fan').locator('button')).toHaveCount(total);
      await expect(page.getByTestId('sacred-fire')).toBeVisible();
      for (let i = 1; i <= 6; i++) await expect(page.getByTestId(`block-${i}`)).toBeVisible();
      // Niente pulsanti fissi del piatto rotante né righe di viste: solo casa, menù e le carte.
      await expect(page.getByTestId('orbit-left')).toBeHidden();
      await expect(page.getByTestId('orbit-spin')).toBeHidden();
      await expect(page.getByTestId('view-front')).toHaveCount(0);
      // Il fuoco è un oggetto della scena, non una faccia della torre.
      await expect(page.getByTestId('ctx-play')).toHaveCount(0);
      // La torre occupa gran parte dello schermo.
      const vp = page.viewportSize()!;
      const top = (await page.getByTestId('block-6').boundingBox())!;
      const bottom = (await page.getByTestId('block-1').boundingBox())!;
      expect(bottom.y + bottom.height - top.y).toBeGreaterThan(vp.height * 0.45);
    });
  }

  test('ogni carta del ventaglio ha una striscia visibile e toccabile di almeno 30 px', async ({ page }) => {
    for (const layout of ['d1', 'd2', 'd3'] as const) {
      const { seed } = findSeed({ ...CFG, layout });
      await page.goto('about:blank');
      await open(page, { ...CFG, layout }, seed);
      await expect(page.getByTestId('fan').locator('button').first()).toBeVisible();
      const widths = await page.evaluate(() => {
        const cards = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-testid=fan] button'));
        return cards.map((el) => {
          const r = el.getBoundingClientRect();
          let best = 0;
          for (let y = r.top + 6; y < Math.min(r.top + 60, window.innerHeight - 2); y += 4) {
            let run = 0;
            for (let x = r.left; x <= r.right; x += 2) {
              const hit = document.elementFromPoint(x, y);
              if (hit && el.contains(hit)) run += 2;
              else {
                best = Math.max(best, run);
                run = 0;
              }
            }
            best = Math.max(best, run);
          }
          return best;
        });
      });
      for (const w of widths) expect(w).toBeGreaterThanOrEqual(30);
    }
  });

  test('scegliendo le carte compaiono vicino alla torre freccia e comando; il tocco ruota', async ({ page }) => {
    const { seed, first, others } = findSeed(CFG);
    await open(page, CFG, seed);
    const hand = page.getByTestId('fan').locator('button');
    await hand.nth(first).dispatchEvent('click');
    await expect(page.getByTestId('ctx-play')).toBeVisible();
    await expect(page.locator('.ctx-arc')).toHaveCount(1);
    await hand.nth(others[0]).dispatchEvent('click');
    await hand.nth(others[1]).dispatchEvent('click');
    await expect(page.getByTestId('ctx-play')).toContainText('120°');
    await page.getByTestId('ctx-play').click();
    await expect(page.getByTestId('cards-log')).toContainText('ruota');
    await expect(page.getByTestId('fan').locator('button')).toHaveCount(2);
    // Con carte rimaste si può finire il turno: il pulsante compare solo ora.
    await page.getByTestId('cards-end').click();
    await expect(page.getByTestId('cards-status')).toContainText('Tocca a te', { timeout: 20_000 });
    await expect(page.getByTestId('cards-draw')).toBeEnabled();
  });

  test('toccando un blocco si sceglie la carta con la sua testa e compare la freccia', async ({ page }) => {
    const { seed } = findSeed(CFG);
    const s = createCardsMatch(CFG, seed);
    await open(page, CFG, seed);
    const inHand = new Set<number>();
    s.hands[0].forEach((c, h) => c && inHand.add(h));
    const present = s.order.findIndex((h) => inHand.has(h));
    await expect(page.getByTestId('block-1')).toBeVisible();
    await page.getByTestId(`block-${present + 1}`).dispatchEvent('click');
    await expect(page.getByTestId('fan').locator('.fcard--sel')).toHaveCount(1);
  });

  test('il pulsante Fronte compare solo quando la camera è lontana dalla vista frontale', async ({ page }) => {
    const { seed } = findSeed(CFG);
    await open(page, CFG, seed);
    await expect(page.getByTestId('block-1')).toBeVisible();
    await expect(page.getByTestId('reset-view')).toHaveCount(0);
    const box = (await page.getByTestId('totem-stage').boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 130, box.y + box.height / 3 + 10, { steps: 8 });
    await page.mouse.up();
    await expect(page.getByTestId('reset-view')).toBeVisible();
    await page.getByTestId('reset-view').click();
    await expect(page.getByTestId('reset-view')).toHaveCount(0);
  });

  test('il menù contiene viste, regole e impostazioni; il mazzo pesca solo a mano non piena', async ({ page }) => {
    const { seed } = findSeed(CFG);
    await open(page, CFG, seed);
    await expect(page.getByTestId('cards-draw')).toBeDisabled();
    await page.getByTestId('scene-menu').click();
    await expect(page.getByRole('menuitem', { name: 'Regole' })).toBeVisible();
    await page.getByRole('menuitem', { name: 'Sx' }).click();
    await expect(page.locator('svg.totem-svg')).toHaveAttribute('data-view', 'left');
  });
});
