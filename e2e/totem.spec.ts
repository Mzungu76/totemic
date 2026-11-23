import { expect, test } from '@playwright/test';
import { BOT1, HUMAN, HUMAN2, prepare } from './helpers';

test.describe('navigazione e setup', () => {
  test('apre la home con le voci principali', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await expect(page.getByTestId('home')).toBeVisible();
    await expect(page.getByRole('img', { name: 'TOTEM' })).toBeVisible();
    for (const name of ['Nuova partita', 'Regole', 'Statistiche', 'Impostazioni']) {
      await expect(page.getByRole('button', { name })).toBeVisible();
    }
  });

  test('setup a 2 giocatori e avvio di una partita contro un bot', async ({ page }) => {
    await prepare(page, { tutorial: true });
    await page.goto('/');
    await page.getByTestId('new-game').click();
    await expect(page.getByTestId('setup')).toBeVisible();
    await page.getByTestId('count-2').click();
    await expect(page.getByTestId('seat-2')).toBeVisible();
    await expect(page.getByTestId('seat-3')).toHaveCount(0);
    await page.getByTestId('seat-2-bot').click();
    await page.getByTestId('seat-2-level-1').click();
    await page.getByTestId('start-game').click();
    await expect(page.getByTestId('game-screen')).toBeVisible();
    // Tutorial iniziale saltabile.
    await expect(page.getByTestId('tutorial')).toBeVisible();
    await page.getByTestId('tutorial-skip').click();
    await expect(page.getByTestId('tutorial')).toHaveCount(0);
    for (let i = 1; i <= 6; i++) await expect(page.getByTestId(`block-${i}`)).toBeVisible();
  });

  test('le regole sono consultabili dalla home e durante la partita', async ({ page }) => {
    await prepare(page, { orientations: [3, 1, 4, 0, 2, 5] });
    await page.goto('/');
    await page.getByTestId('open-rules').click();
    await expect(page.getByTestId('rules')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Gruppi rigidi/ })).toBeVisible();
    await page.goto('/#/game');
    await page.getByRole('button', { name: 'Regole' }).click();
    await expect(page.getByTestId('rules')).toBeVisible();
    await page.getByRole('button', { name: 'Indietro' }).click();
    await expect(page.getByTestId('game-screen')).toBeVisible();
  });
});

test.describe('partita', () => {
  test('toccare un blocco seleziona tutto il suo gruppo rigido', async ({ page }) => {
    // Gruppi: [1,2] [3,4,5] [6]
    await prepare(page, { orientations: [2, 2, 5, 5, 5, 1], players: [HUMAN, BOT1] });
    await page.goto('/#/game');
    await page.getByTestId('block-4').click();
    for (const i of [3, 4, 5]) await expect(page.getByTestId(`block-${i}`)).toHaveAttribute('data-selected', 'true');
    for (const i of [1, 2, 6]) await expect(page.getByTestId(`block-${i}`)).toHaveAttribute('data-selected', 'false');
    await expect(page.getByTestId('selection-badge')).toContainText('Blocco 4');
    await expect(page.getByTestId('selection-badge')).toContainText('si muovono 3 blocchi');
    // L'alone evidenzia esattamente i blocchi che si muoveranno.
    await expect(page.locator('.block-halo')).toHaveCount(3);
    // Selezione di un altro gruppo.
    await page.getByTestId('block-1').click();
    await expect(page.getByTestId('block-2')).toHaveAttribute('data-selected', 'true');
    await expect(page.getByTestId('block-3')).toHaveAttribute('data-selected', 'false');
  });

  test('scelta degli scatti, mossa rifiutata prima di applicarla, poi mossa valida e passaggio del turno', async ({ page }) => {
    // d = [3,4,3,2,2,3]: il lupo (blocco 2) si aggancia all'aquila al 2° scatto.
    await prepare(page, { orientations: [3, 1, 4, 0, 2, 5], players: [HUMAN, BOT1], variant: 'single' });
    await page.goto('/#/game');
    await expect(page.getByTestId('turn-status')).toHaveText('Tocca a te');
    await page.getByTestId('block-2').click();
    await expect(page.getByTestId('steps-value')).toHaveText('1');
    await page.getByTestId('rotate-button').click();
    await expect(page.getByTestId('move-message')).toContainText('nessun nuovo collegamento');
    await expect(page.getByTestId('link-progress')).toHaveAttribute('data-locked', '0');
    await page.getByRole('button', { name: 'Uno scatto in più' }).click();
    await expect(page.getByTestId('steps-value')).toHaveText('2');
    await expect(page.getByText('= 120°')).toBeVisible();
    await page.getByTestId('rotate-button').click();
    // Dopo l'animazione: un collegamento in più e turno al bot.
    await expect(page.getByTestId('last-move')).toContainText('Anna: gruppo 2, 2 scatti');
    await expect(page.getByTestId('link-progress')).not.toHaveAttribute('data-locked', '0');
    await expect(page.getByTestId('turn-status')).not.toHaveText('Tocca a te');
    // Il bot gioca e il turno torna all'umano (o la partita finisce).
    await expect(page.getByTestId('last-move').or(page.getByTestId('victory-panel'))).toContainText(/Cucciolo|Vince/, { timeout: 15_000 });
  });

  test('vittoria, schermata finale e rivincita', async ({ page }) => {
    // Un solo gruppo non ancorato: 5 scatti completano il Totem.
    await prepare(page, { orientations: [1, 1, 1, 1, 1, 1], players: [HUMAN, BOT1] });
    await page.goto('/#/game');
    await page.getByTestId('block-6').click();
    for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Uno scatto in più' }).click();
    await expect(page.getByTestId('steps-value')).toHaveText('5');
    await page.getByTestId('rotate-button').click();
    await expect(page.getByTestId('victory-panel')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('winner-name')).toHaveText('Vince Anna!');
    await expect(page.getByTestId('link-progress')).toHaveAttribute('data-locked', '6');
    // Il totem completato resta visibile.
    for (let i = 1; i <= 6; i++) await expect(page.getByTestId(`block-${i}`)).toBeVisible();
    // Statistiche aggiornate.
    const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('totem.stats.v1') ?? '{}'));
    expect(stats.games?.[0]?.winnerName).toBe('Anna');
    await page.getByTestId('rematch').click();
    await expect(page.getByTestId('victory-panel')).toHaveCount(0);
    await expect(page.getByTestId('link-progress')).toBeVisible();
  });

  test('pass-and-play tra due umani', async ({ page }) => {
    await prepare(page, { orientations: [3, 1, 4, 0, 2, 5], players: [HUMAN, HUMAN2], variant: 'single' });
    await page.goto('/#/game');
    await page.getByTestId('block-2').click();
    await page.getByRole('button', { name: 'Uno scatto in più' }).click();
    await page.getByTestId('rotate-button').click();
    await expect(page.getByTestId('handoff')).toContainText('Bruno');
    await page.getByRole('button', { name: 'Inizia il turno' }).click();
    await expect(page.getByTestId('turn-status')).toHaveText('Tocca a te');
    await expect(page.locator('.turn-bar')).toContainText('Bruno');
  });

  test('partita solo bot fino alla vittoria', async ({ page }) => {
    await prepare(page);
    await page.goto('/#/setup');
    await page.getByTestId('count-3').click();
    for (const seat of [1, 2, 3]) {
      if (seat === 1) await page.getByTestId('seat-1').getByRole('button', { name: 'Bot' }).click();
      await page.getByTestId(`seat-${seat}-level-${seat + 2}`).click();
    }
    await page.getByTestId('variant-single').click();
    await page.getByTestId('start-game').click();
    await expect(page.getByTestId('victory-panel')).toBeVisible({ timeout: 40_000 });
    await expect(page.getByTestId('winner-name')).toContainText('Vince');
  });

  test('il cambio vista non cambia lo stato e mostra sempre sei blocchi', async ({ page }) => {
    await prepare(page, { orientations: [2, 2, 5, 5, 5, 1], players: [HUMAN, BOT1] });
    await page.goto('/#/game');
    await page.getByTestId('block-3').click();
    for (const v of ['back', 'left', 'right', 'top', 'iso', 'front']) {
      await page.getByTestId(`view-${v}`).click();
      await expect(page.locator('svg.totem-svg')).toHaveAttribute('data-view', v);
      for (let i = 1; i <= 6; i++) await expect(page.getByTestId(`block-${i}`)).toBeVisible();
      // La selezione (stato) sopravvive al cambio di vista.
      await expect(page.getByTestId('block-4')).toHaveAttribute('data-selected', 'true');
    }
  });

  test('tastiera: 1-6 selezionano, + aumenta gli scatti', async ({ page }) => {
    await prepare(page, { orientations: [2, 2, 5, 5, 5, 1], players: [HUMAN, BOT1] });
    await page.goto('/#/game');
    await expect(page.getByTestId('block-6')).toBeVisible();
    await page.keyboard.press('6');
    await expect(page.getByTestId('block-6')).toHaveAttribute('data-selected', 'true');
    await page.keyboard.press('+');
    await expect(page.getByTestId('steps-value')).toHaveText('2');
  });

  test('il gruppo ancorato al Fuoco Sacro non si seleziona', async ({ page }) => {
    await prepare(page, { orientations: [0, 0, 3, 3, 1, 2], players: [HUMAN, BOT1] });
    await page.goto('/#/game');
    await page.getByTestId('block-1').click();
    await expect(page.getByTestId('move-message')).toContainText('Fuoco Sacro');
    await expect(page.getByTestId('block-1')).toHaveAttribute('data-selected', 'false');
    await expect(page.locator('.lock-badge')).toHaveCount(2);
  });
});
