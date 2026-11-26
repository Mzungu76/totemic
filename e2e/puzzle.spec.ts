import { expect, test, type Page } from '@playwright/test';
import { isFinished, legalMoves, solve, turnGroup } from '../src/domain/interlock/model';
import { dateKeyOf, puzzleFor } from '../src/domain/interlock/puzzle';

async function open(page: Page) {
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

test('puzzle del giorno: si mostra l\'obiettivo, si risolve con le mosse giuste e compaiono le stelle', async ({ page }) => {
  await open(page);
  const p = puzzleFor(dateKeyOf());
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

test('puzzle del giorno: una mossa sbagliata si paga, e si può riprovare', async ({ page }) => {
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
