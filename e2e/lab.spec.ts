import { expect, test } from '@playwright/test';

test.describe('Laboratorio delle regole', () => {
  test('pagina nascosta: serve il codice, poi si gioca «Sposta in su» in due e si misura una versione', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true, reducedMotion: true })));
    await page.goto('/#/lab');
    await expect(page.getByTestId('lab-gate')).toBeVisible();
    await page.getByTestId('lab-code').fill('sbagliato');
    await page.getByTestId('lab-unlock').click();
    await expect(page.getByRole('alert')).toContainText('Codice sbagliato');
    await page.getByTestId('lab-code').fill('fuocosacro');
    await page.getByTestId('lab-unlock').click();
    await expect(page.getByTestId('lab')).toBeVisible();

    // partita in due con 4 teste: apertura (ogni testa lascia il Fuoco), poi compare «Sposta»
    await page.getByTestId('lab-n-4').click();
    await page.getByTestId('lab-select').selectOption('sposta-su');
    await page.getByTestId('lab-tab-play').click();
    await page.getByTestId('lab-play').click();
    await page.getByTestId('lab-opp--1').click();
    await page.getByTestId('lab-start').click();
    const game = page.getByTestId('lab-game');
    // apertura: 1 scatto alla base, 2 alla seconda, 3 alla terza, 4 alla cima → orientamenti 1,2,3,4 (nessun allineamento)
    for (const [pos, k] of [[1, 1], [2, 2], [3, 3], [4, 4]]) {
      await page.getByTestId(`block-${pos}`).click({ force: true });
      await page.getByTestId(`lab-turn-${k}`).click();
    }
    await expect(game).toHaveAttribute('data-o', '1,2,3,4');
    // la seconda testa (non allineata) può salire in cima
    await page.getByTestId('block-2').click({ force: true });
    await expect(page.getByTestId('lab-shift-3')).toBeVisible();
    await expect(page.getByTestId('lab-shift-0')).toHaveCount(0);
    await page.getByTestId('lab-shift-3').click();
    await expect(game).toHaveAttribute('data-o', '1,3,4,2');
    // l'analisi colora le mosse
    await page.getByTestId('lab-analysis').check();
    await page.getByTestId('block-1').click({ force: true });
    await expect(page.locator('.lab-mv.win, .lab-mv.lose, .lab-mv.draw').first()).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: 'Torna al laboratorio' }).click();

    // misura e confronto
    await page.getByTestId('lab-tab-measure').click();
    await page.getByTestId('lab-games-20').click();
    await page.getByTestId('lab-measure').click();
    await expect(page.getByTestId('lab-measure-view')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId('lab-m-start')).toContainText('patta');
    await expect(page.getByTestId('lab-m-elo')).toBeVisible();
    await expect(page.getByTestId('lab-m-flips')).toBeVisible();
    await page.getByTestId('lab-tab-compare').click();
    await expect(page.getByTestId('lab-compare')).toContainText('Sposta in su');
    await expect(page.getByTestId('lab-other-games')).toContainText('Scacchi');

    // una versione nuova: duplica e cambia il limite
    await page.getByTestId('lab-tab-rules').click();
    await page.getByTestId('lab-dup-sposta-su').click();
    await page.getByTestId('lab-name').fill('Su, al massimo 1');
    await page.getByTestId('lab-limit-1').click();
    await page.getByTestId('lab-save').click();
    await expect(page.locator('.lab-rule b', { hasText: 'Su, al massimo 1' })).toBeVisible();
    await page.reload();
    await expect(page.getByTestId('lab')).toBeVisible();
    await expect(page.locator('.lab-rule b', { hasText: 'Su, al massimo 1' })).toBeVisible();
  });

  test('«Magie insieme»: in due, una Magia anche mentre agisce quella dell’avversario', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true, reducedMotion: true }));
      localStorage.setItem('makoka.lab.unlocked', 'true');
    });
    await page.goto('/#/lab');
    await page.getByTestId('lab-n-4').click();
    await page.getByTestId('lab-select').selectOption('magie-risposta');
    await page.getByTestId('lab-tab-play').click();
    await page.getByTestId('lab-play').click();
    await page.getByTestId('lab-opp--1').click();
    await page.getByTestId('lab-start').click();
    for (const [pos, k] of [[1, 1], [2, 2], [3, 3], [4, 4]]) {
      await page.getByTestId(`block-${pos}`).click({ force: true });
      await page.getByTestId(`lab-turn-${k}`).click();
    }
    await expect(page.getByTestId('lab-tokens')).toContainText('3 / 3');
    // il Giocatore 1 fa arrabbiare la cima
    await page.getByTestId('block-4').click({ force: true });
    await page.getByTestId('lab-rage').click();
    await expect(page.getByTestId('lab-status')).toContainText('arrabbiato');
    // il Giocatore 2 risponde con un Sonno sulla base, mentre la Rabbia agisce
    await page.getByTestId('block-1').click({ force: true });
    await page.getByTestId('lab-sleep').click();
    await expect(page.getByTestId('lab-status')).toContainText('dorme');
    await expect(page.getByTestId('lab-tokens')).toContainText('2 / 2');
    // la cima ha già ricevuto una Magia in questa Luna: niente Magie su di lei
    await page.getByTestId('block-4').click({ force: true });
    await expect(page.getByTestId('lab-moves')).toBeVisible();
    await expect(page.getByTestId('lab-rage')).toHaveCount(0);
    await expect(page.getByTestId('lab-sleep')).toHaveCount(0);
  });

  test('il resto dell’app non porta al laboratorio', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('a[href*="lab"], [data-testid^="lab"]')).toHaveCount(0);
  });
});
