import { expect, test } from '@playwright/test';
import { BOT1, HUMAN, HUMAN2, prepare } from './helpers';

test.describe('navigazione e setup', () => {
  test('apre la home con le voci principali', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await expect(page.getByTestId('home')).toBeVisible();
    await expect(page.getByRole('img', { name: 'TOTEM', exact: true })).toBeVisible();
    for (const name of ['Nuova partita', 'Regole', 'Storia', 'Opzioni']) {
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
    await expect(page.getByRole('heading', { name: /La tua testa è un segreto/ })).toBeVisible();
    await page.getByTestId('open-classic-rules').click();
    await expect(page.getByRole('heading', { name: /Blocchi solidali/ })).toBeVisible();
    await page.goto('/#/game');
    await page.getByRole('button', { name: 'Regole' }).click();
    await expect(page.getByTestId('rules')).toBeVisible();
    await page.getByRole('button', { name: 'Indietro' }).click();
    await expect(page.getByTestId('game-screen')).toBeVisible();
  });
});

test.describe('partita', () => {
  test('toccare un blocco seleziona il suo gruppo e tutti i blocchi appoggiati sopra', async ({ page }) => {
    // Gruppi: [1,2] [3,4,5] [6]
    await prepare(page, { orientations: [2, 2, 5, 5, 5, 1], players: [HUMAN, BOT1] });
    await page.goto('/#/game');
    await page.getByTestId('block-4').click();
    for (const i of [3, 4, 5, 6]) await expect(page.getByTestId(`block-${i}`)).toHaveAttribute('data-selected', 'true');
    for (const i of [1, 2]) await expect(page.getByTestId(`block-${i}`)).toHaveAttribute('data-selected', 'false');
    await expect(page.getByTestId('selection-badge')).toContainText('Blocco 4');
    await expect(page.getByTestId('selection-badge')).toContainText('si muovono 4 blocchi (3–6)');
    await expect(page.getByTestId('selection-badge')).toContainText('si allinea dopo 3 scatti');
    await expect(page.locator('.block-halo')).toHaveCount(4);
    // Toccando il blocco 1 ruota tutto il Totem.
    await page.getByTestId('block-1').click();
    for (let i = 1; i <= 6; i++) await expect(page.getByTestId(`block-${i}`)).toHaveAttribute('data-selected', 'true');
  });

  test('gli scatti si fermano all’allineamento; mossa senza allineamento e passaggio del turno', async ({ page }) => {
    // d[1] = 4: il lupo (blocco 2) si allinea all'aquila dopo 2 scatti.
    await prepare(page, { orientations: [3, 1, 4, 0, 2, 5], players: [HUMAN, BOT1] });
    await page.goto('/#/game');
    await expect(page.getByTestId('turn-status')).toHaveText('Tocca a te');
    await page.getByTestId('block-2').click();
    const plus = page.getByRole('button', { name: 'Uno scatto in più' });
    await plus.click();
    await expect(page.getByTestId('steps-value')).toHaveText('2');
    await expect(page.getByText('= 120°')).toBeVisible();
    await expect(plus).toBeDisabled();
    // Ci si può fermare prima dell'allineamento: 1 scatto, nessun collegamento.
    await page.getByRole('button', { name: 'Uno scatto in meno' }).click();
    await page.getByTestId('rotate-button').click();
    await expect(page.getByTestId('last-move')).toContainText('Anna: gruppo 2–6, 1 scatto · +0 collegamenti');
    await expect(page.getByTestId('link-progress')).toHaveAttribute('data-locked', '0');
    await expect(page.getByTestId('turn-status')).not.toHaveText('Tocca a te');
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
    await prepare(page, { orientations: [3, 1, 4, 0, 2, 5], players: [HUMAN, HUMAN2] });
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

test.describe('scelta di chi inizia', () => {
  test('il secondo giocatore (umano) sceglie chi inizia prima di ogni mossa', async ({ page }) => {
    await prepare(page);
    await page.goto('/#/setup');
    await page.getByTestId('seat-2').getByRole('button', { name: 'Umano' }).click();
    await page.getByTestId('start-game').click();
    await expect(page.getByTestId('start-choice')).toBeVisible();
    await expect(page.getByTestId('turn-status')).toHaveText('Si sceglie chi inizia');
    // Nessuna mossa possibile: i comandi di rotazione non ci sono e il Totem si può osservare.
    await expect(page.getByTestId('rotate-button')).toHaveCount(0);
    await page.getByTestId('view-back').click();
    await page.getByTestId('start-1').click();
    await expect(page.getByTestId('start-choice')).toHaveCount(0);
    await expect(page.getByTestId('handoff')).toBeVisible();
    await page.getByRole('button', { name: 'Inizia il turno' }).click();
    await expect(page.getByTestId('turn-status')).toHaveText('Tocca a te');
    await expect(page.locator('.turn-bar')).toContainText('Tu');
  });

  test('se il secondo giocatore è un bot sceglie da solo e la partita parte', async ({ page }) => {
    await prepare(page);
    await page.goto('/#/setup');
    await page.getByTestId('seat-2-bot').click();
    await page.getByTestId('seat-2-level-5').click();
    await page.getByTestId('start-game').click();
    await expect(page.getByTestId('start-choice')).toBeVisible();
    await expect(page.getByTestId('start-choice')).toHaveCount(0, { timeout: 8_000 });
    await expect(page.getByTestId('turn-status')).not.toHaveText('Si sceglie chi inizia');
  });
});

test.describe('navigazione 3D del Totem', () => {
  test('trascinando il Totem la camera gira e inclina; il tocco seleziona ancora i blocchi', async ({ page }) => {
    await prepare(page, { orientations: [2, 2, 5, 5, 5, 1], players: [HUMAN, BOT1] });
    await page.goto('/#/game');
    const stage = page.getByTestId('totem-stage');
    await expect(page.getByTestId('block-4')).toBeVisible();
    const yaw0 = Number(await stage.getAttribute('data-yaw'));
    const box = (await stage.boundingBox())!;
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    // Il trascinamento (che parte sopra un blocco) gira il piatto e non seleziona.
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 120, cy + 40, { steps: 8 });
    await page.mouse.up();
    const yaw1 = Number(await stage.getAttribute('data-yaw'));
    const pitch1 = Number(await stage.getAttribute('data-pitch'));
    expect(Math.abs(yaw1 - yaw0)).toBeGreaterThan(40);
    expect(pitch1).toBeGreaterThan(14);
    await expect(page.locator('svg.totem-svg')).toHaveAttribute('data-view', 'free');
    for (let i = 1; i <= 6; i++) await expect(page.getByTestId(`block-${i}`)).toHaveAttribute('data-selected', 'false');
    // Il tocco senza trascinamento seleziona (sulla parte bassa, sempre visibile: dall'alto
    // il blocco sopra ne copre il centro).
    await page.getByTestId('block-4').click({ position: { x: (await page.getByTestId('block-4').boundingBox())!.width / 2, y: (await page.getByTestId('block-4').boundingBox())!.height - 8 } });
    await expect(page.getByTestId('block-4')).toHaveAttribute('data-selected', 'true');
    // Tutti i blocchi restano nell'area del Totem dopo la rotazione.
    for (let i = 1; i <= 6; i++) await expect(page.getByTestId(`block-${i}`)).toBeVisible();
  });

  test('pulsanti a scatti di 60°, rotazione automatica, tastiera e ritorno ai preset', async ({ page }) => {
    await prepare(page, { orientations: [2, 2, 5, 5, 5, 1], players: [HUMAN, BOT1] });
    await page.goto('/#/game');
    const stage = page.getByTestId('totem-stage');
    await expect(page.getByTestId('block-1')).toBeVisible();
    await page.getByTestId('orbit-left').click();
    await expect.poll(async () => Number(await stage.getAttribute('data-yaw'))).toBeCloseTo(60, 0);
    await page.getByTestId('orbit-right').click();
    await page.getByTestId('orbit-right').click();
    await expect.poll(async () => Number(await stage.getAttribute('data-yaw'))).toBeCloseTo(-60, 0);
    await page.keyboard.press('ArrowLeft');
    await expect.poll(async () => Number(await stage.getAttribute('data-yaw'))).toBeCloseTo(-30, 0);
    const before = Number(await stage.getAttribute('data-yaw'));
    await page.getByTestId('orbit-spin').click();
    await expect(stage).toHaveAttribute('data-spinning', 'true');
    await expect.poll(async () => Math.abs(Number(await stage.getAttribute('data-yaw')) - before)).toBeGreaterThan(3);
    await page.getByTestId('orbit-spin').click();
    await expect(stage).toHaveAttribute('data-spinning', 'false');
    await page.getByTestId('view-front').click();
    await expect.poll(async () => Number(await stage.getAttribute('data-yaw'))).toBeCloseTo(0, 0);
    await expect(page.locator('svg.totem-svg')).toHaveAttribute('data-view', 'front');
    // La camera non cambia lo stato di gioco.
    await expect(page.getByTestId('link-progress')).toHaveAttribute('data-locked', '3');
  });
});

test.describe('scatti rimasti opzionali', () => {
  test('nascosti: il selettore va a 5 e la rotazione si ferma comunque all’allineamento', async ({ page }) => {
    await prepare(page, { orientations: [3, 1, 4, 0, 2, 5], players: [HUMAN, BOT1], showStepsLeft: false });
    await page.goto('/#/game');
    await page.getByTestId('block-2').click();
    await expect(page.getByTestId('selection-badge')).not.toContainText('si allinea dopo');
    const plus = page.getByRole('button', { name: 'Uno scatto in più' });
    for (let i = 0; i < 4; i++) await plus.click();
    await expect(page.getByTestId('steps-value')).toHaveText('5');
    await page.getByTestId('rotate-button').click();
    await expect(page.getByTestId('last-move')).toContainText("2 scatti (stop all'allineamento, ne volevi 5)");
  });

  test('visibili (predefinito): il pannello indica l’allineamento e si attiva/disattiva dal gioco', async ({ page }) => {
    await prepare(page, { orientations: [3, 1, 4, 0, 2, 5], players: [HUMAN, BOT1] });
    await page.goto('/#/game');
    await page.getByTestId('block-2').click();
    await expect(page.getByTestId('selection-badge')).toContainText('si allinea dopo 2 scatti');
    await page.getByTestId('steps-toggle').click();
    await expect(page.getByTestId('selection-badge')).not.toContainText('si allinea dopo');
    await page.getByTestId('steps-toggle').click();
    await expect(page.getByTestId('selection-badge')).toContainText('si allinea dopo 2 scatti');
  });
});

