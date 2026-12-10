import { expect, test, type Page } from '@playwright/test';
import { isFinished, legalMoves, solve, turnGroup } from '../src/domain/interlock/model';
import { puzzleFor } from '../src/domain/interlock/puzzle';

/** I test girano in un giorno fisso con l'enigma classico (lunedì 7 dicembre 2026); gli enigmi con gli effetti hanno il loro test. */
const DAY = '2026-12-07';

async function open(page: Page, day = DAY) {
  await page.clock.setFixedTime(new Date(`${day}T10:00:00Z`));
  await page.addInitScript(() => {
    localStorage.setItem('totem.secretBotDelay', '40');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
  });
  await page.goto('/');
  await page.getByTestId('home-puzzle').click();
  await expect(page.getByTestId('puzzle-goal')).toBeVisible({ timeout: 15_000 });
}

const orientations = async (page: Page) => (await page.getByTestId('incastro').getAttribute('data-o'))!.split(',').map(Number);

async function playMove(page: Page, pos: number, steps: number) {
  await page.getByTestId(`hit-${pos + 1}`).click({ force: true });
  await page.getByTestId(`stone-${steps}`).click({ force: true });
  if (await page.getByTestId('ring').count()) await page.getByTestId(`stone-${steps}`).click({ force: true }); // seconda pressione: gira
}

async function myTurn(page: Page) {
  await expect.poll(async () => (await page.getByTestId('turn-label').textContent())?.includes('tocca a te') || (await page.getByTestId('incastro-end').count()) > 0, { timeout: 20_000 }).toBe(true);
}

test('Makoka del giorno: si mostra l\'obiettivo, si risolve con le mosse giuste e compaiono le stelle', async ({ page }) => {
  await open(page);
  const p = puzzleFor(DAY);
  await expect(page.getByTestId('puzzle-goal')).toContainText(String(p.moves));
  await page.getByTestId('puzzle-start').click();
  await expect(page.getByTestId('incastro')).toBeVisible();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false');
  for (let i = 0; i < 40 && !(await page.getByTestId('incastro-end').count()); i++) {
    await myTurn(page);
    if (await page.getByTestId('incastro-end').count()) break;
    const o = await orientations(page);
    const moves = legalMoves(o).filter((m) => isFinished(turnGroup(o, m)) || !solve(turnGroup(o, m)).win);
    const best = moves.sort((a, b) => (isFinished(turnGroup(o, a)) ? 0 : solve(turnGroup(o, a)).plies) - (isFinished(turnGroup(o, b)) ? 0 : solve(turnGroup(o, b)).plies))[0];
    await playMove(page, best.pos, best.steps);
    await page.waitForTimeout(150);
  }
  await expect(page.getByTestId('incastro-end')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('winner')).toContainText('Risolto');
  await expect(page.getByTestId('makoka')).toBeVisible();
  await expect(page.getByTestId('puzzle-share')).toBeVisible();
  // dopo il ritorno la schermata ricorda il risultato e la serie
  await page.getByTestId('end-home').click();
  await page.getByTestId('home-puzzle').click();
  await expect(page.getByTestId('puzzle-solved')).toBeVisible();
  await expect(page.getByTestId('puzzle-streak')).toContainText('1');
});

test('Makoka del giorno: una mossa sbagliata si paga, e si può riprovare', async ({ page }) => {
  await open(page);
  await page.getByTestId('puzzle-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false');
  for (let i = 0; i < 40 && !(await page.getByTestId('incastro-end').count()); i++) {
    await myTurn(page);
    if (await page.getByTestId('incastro-end').count()) break;
    const o = await orientations(page);
    // sempre una mossa che NON vince, se ce n'è una
    const wrong = legalMoves(o).find((m) => !isFinished(turnGroup(o, m)) && solve(turnGroup(o, m)).win);
    const any = wrong ?? legalMoves(o)[0];
    await playMove(page, any.pos, any.steps);
    await page.waitForTimeout(150);
  }
  await expect(page.getByTestId('incastro-end')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('winner')).toContainText('Non ci sei riuscito');
  await expect(page.getByTestId('makoka')).toHaveCount(0);
  await page.getByTestId('puzzle-retry').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false');
  await expect(page.getByTestId('incastro-end')).toHaveCount(0);
});

/** Gioca fino alla fine: sempre la mossa vincente più rapida («right») oppure sempre una che non vince («wrong»). */
async function playToEnd(page: Page, how: 'right' | 'wrong') {
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false');
  for (let i = 0; i < 40 && !(await page.getByTestId('incastro-end').count()); i++) {
    await myTurn(page);
    if (await page.getByTestId('incastro-end').count()) break;
    const o = await orientations(page);
    const val = (m: { pos: number; steps: number }) => (isFinished(turnGroup(o, m)) ? 0 : solve(turnGroup(o, m)).plies);
    let m;
    if (how === 'right') m = legalMoves(o).filter((x) => isFinished(turnGroup(o, x)) || !solve(turnGroup(o, x)).win).sort((a, b) => val(a) - val(b))[0];
    else m = legalMoves(o).find((x) => !isFinished(turnGroup(o, x)) && solve(turnGroup(o, x)).win) ?? legalMoves(o)[0];
    await playMove(page, m.pos, m.steps);
    await page.waitForTimeout(150);
  }
  await expect(page.getByTestId('incastro-end')).toBeVisible({ timeout: 20_000 });
}

test('Makoka del giorno: conta solo il primo tentativo; poi allenamento non salvato e soluzione visibile', async ({ page }) => {
  test.setTimeout(120_000); // due tentativi interi contro il Maestro: sotto carico (suite completa) 60 s non sempre bastano
  await open(page);
  await expect(page.getByTestId('puzzle-once')).toContainText(/un solo tentativo ufficiale/i);
  await expect(page.getByTestId('puzzle-solution-btn')).toHaveCount(0); // la soluzione si sblocca dopo il tentativo ufficiale
  await page.getByTestId('puzzle-start').click();
  await playToEnd(page, 'wrong'); // tentativo ufficiale fallito
  await expect(page.getByTestId('series-score')).toContainText('tentativo ufficiale');
  // la soluzione si può vedere
  await page.getByTestId('puzzle-solution').click();
  await expect(page.getByTestId('replay')).toBeVisible();
  await page.getByTestId('replay-close').click();
  // allenamento: si risolve, ma non si salva
  await page.getByTestId('puzzle-retry').click();
  await expect(page.getByTestId('round-pill')).toContainText('Allenamento');
  await playToEnd(page, 'right');
  await expect(page.getByTestId('winner')).toHaveText('Risolto!');
  await expect(page.getByTestId('series-score')).toContainText('non viene salvato');
  await expect(page.getByTestId('puzzle-retry')).toBeVisible(); // niente «Condividi» in allenamento
  await page.getByTestId('end-home').click();
  await page.getByTestId('home-puzzle').click();
  await expect(page.getByTestId('puzzle-failed')).toBeVisible();
  await expect(page.getByTestId('puzzle-solved')).toHaveCount(0);
  // telefono stretto: i due pulsanti restano dentro la carta
  await page.setViewportSize({ width: 360, height: 740 });
  const r = await page.evaluate(() => ['puzzle-start', 'puzzle-solution-btn'].map((id) => document.querySelector(`[data-testid="${id}"]`)!.getBoundingClientRect().right <= document.querySelector('.n-day')!.getBoundingClientRect().right));
  expect(r).toEqual([true, true]);
  await expect(page.getByTestId('puzzle-streak')).toContainText('0');
  await page.getByTestId('puzzle-solution-btn').click();
  await expect(page.getByTestId('replay')).toBeVisible();
  // dopo un ricaricamento il tentativo ufficiale resta fallito
  await page.reload(); // l'indirizzo resta quello del Makoka del giorno
  await expect(page.getByTestId('puzzle-failed')).toBeVisible({ timeout: 15_000 });
});

test('Makoka del giorno: uscire a metà del tentativo ufficiale vale come fallito', async ({ page }) => {
  await open(page);
  await page.getByTestId('puzzle-start').click();
  await expect(page.getByTestId('incastro')).toBeVisible();
  await page.reload(); // l'indirizzo resta quello del Makoka del giorno
  await expect(page.getByTestId('puzzle-failed')).toBeVisible({ timeout: 15_000 });
});

test('Makoka del giorno con gli effetti: si dice quali effetti hai e, finite le mosse senza vincere, l\'enigma non è risolto', async ({ page }) => {
  const day = '2026-12-03'; // giovedì: la Rabbia (la Paura non è più negli enigmi)
  const p = puzzleFor(day);
  expect(p.fx).toEqual({ rage: true });
  await open(page, day);
  await expect(page.getByTestId('puzzle-fx')).toContainText('la Rabbia');
  await expect(page.getByTestId('puzzle-goal')).toContainText(String(p.moves));
  await page.getByTestId('puzzle-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false');
  await expect(page.getByTestId('rg-ready-0')).toBeVisible(); // la Rabbia è tua
  // si gioca senza effetti: una rotazione qualsiasi a ogni turno, finché finiscono le mosse
  for (let i = 0; i < p.moves + 2 && !(await page.getByTestId('incastro-end').count()); i++) {
    await myTurn(page);
    if (await page.getByTestId('incastro-end').count()) break;
    const o = await orientations(page);
    const m = legalMoves(o)[0];
    await playMove(page, m.pos, m.steps);
  }
  await expect(page.getByTestId('incastro-end')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('winner')).toContainText('Non ci se');
});

test('Rabbia nell\'enigma: scegliendola si vede se la testa si stacca di uno scatto o resta ferma', async ({ page }) => {
  const day = '2026-12-03'; // giovedì: la Rabbia; si parte da 4,3,3,3
  await open(page, day);
  await page.getByTestId('puzzle-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false');
  const start = await orientations(page);
  expect(start).toEqual([4, 3, 3, 3]);
  // la base non è allineata: resta ferma
  await page.getByTestId('hit-1').click({ force: true });
  await page.getByTestId('stone-rage').click({ force: true });
  await expect(page.getByTestId('dock-choice')).toContainText('Resta ferma: la testa non è allineata');
  await page.getByTestId('stone-0').first().click({ force: true });
  // la terza testa è allineata: si stacca di uno scatto, e lo fa davvero quando si conferma
  await page.getByTestId('hit-3').click({ force: true });
  await page.getByTestId('stone-rage').click({ force: true });
  await expect(page.getByTestId('dock-choice')).toContainText('Si sblocca di 1 scatto');
  await page.getByTestId('confirm-move').click();
  await expect.poll(() => orientations(page)).toEqual([4, 3, 4, 3]);
});
