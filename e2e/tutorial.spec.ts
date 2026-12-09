import { expect, test, type Page } from '@playwright/test';

async function prepare(page: Page, settings: Record<string, unknown> = { tutorialSeen: true }, extra: Record<string, string> = {}) {
  await page.addInitScript(
    ([s, e]) => {
      localStorage.setItem('totem.secretBotDelay', '40');
      localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', ...(s as object) }));
      for (const [k, v] of Object.entries(e as Record<string, string>)) localStorage.setItem(k, v);
    },
    [settings, extra] as const,
  );
}

async function openLearn(page: Page) {
  await page.goto('/');
  await page.getByTestId('home-profile').click();
  await page.getByTestId('profile-help').click();
  await expect(page.getByTestId('learn')).toBeVisible();
}

test('nuovo giocatore: la prima apertura porta ai livelli, una volta sola; poi la home invita a scegliere nome e volto', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant' })));
  await page.goto('/');
  await expect(page.getByTestId('learn')).toHaveAttribute('data-view', 'path');
  await page.getByTestId('learn-back').click();
  await expect(page.getByTestId('profile-coach')).toBeVisible();
  await page.getByTestId('profile-coach').click();
  await page.getByTestId('profile-nick').fill('Dario');
  await page.getByTestId('profile-save').click();
  await expect(page.getByTestId('profile-coach')).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('home')).toBeVisible();
  await expect(page.getByTestId('learn')).toHaveCount(0); // già mostrato
});

test('i livelli: il primo è aperto, gli altri si sbloccano dopo; ognuno parte da una breve spiegazione', async ({ page }) => {
  await prepare(page);
  await openLearn(page);
  await expect(page.getByTestId('level-1')).toHaveAttribute('data-state', 'Da fare');
  for (const n of [2, 3, 4]) await expect(page.getByTestId(`level-${n}`)).toBeDisabled();
  await expect(page.getByTestId('learn-continue')).toContainText('COMINCIA DAL LIVELLO 1');
  await page.getByTestId('level-1').click();
  const ex = page.getByTestId('learn-explain');
  await expect(ex).toHaveAttribute('data-page', '0');
  await expect(ex).toContainText('Il totem e le sue direzioni');
  await page.getByTestId('explain-next').click();
  await expect(ex).toHaveAttribute('data-page', '1');
  await expect(ex).toContainText('si chiama MAKOKA');
  await page.getByTestId('explain-back').click();
  await expect(ex).toHaveAttribute('data-page', '0');
  await page.getByTestId('explain-back').click();
  await expect(page.getByTestId('learn-levels')).toBeVisible();
});

test('i livelli già fatti si possono rifare; «Regolamento completo» apre il regolamento', async ({ page }) => {
  await prepare(page, { tutorialSeen: true, learnDone: [1, 2], learnOpen: 3 });
  await openLearn(page);
  await expect(page.getByTestId('level-1')).toHaveAttribute('data-state', 'Fatto');
  await expect(page.getByTestId('level-3')).toHaveAttribute('data-state', 'Da fare');
  await expect(page.getByTestId('level-4')).toBeDisabled();
  await expect(page.getByTestId('learn-continue')).toContainText('CONTINUA DAL LIVELLO 3');
  await page.getByTestId('level-2').click();
  await expect(page.getByTestId('learn-explain')).toContainText('Nuovo: il Volo');
  await page.getByTestId('explain-play').click();
  await expect(page.getByTestId('incastro')).toBeVisible();
  await expect(page.locator('[data-testid^="hit-"]')).toHaveCount(5); // livello 2: cinque teste
  await expect(page.getByTestId('coach')).toContainText('livello 2');
  await page.getByTestId('match-menu-btn').click();
  await page.getByTestId('leave').click();
  await expect(page.getByTestId('learn-levels')).toBeVisible();
  await page.getByTestId('learn-rules').click();
  await expect(page.getByTestId('rulebook')).toBeVisible();
  await page.getByTestId('rulebook-close').click();
  await expect(page.getByTestId('rulebook')).toHaveCount(0);
});

test('livello 1: 4 teste, Luna Grigia guida l\'apertura; i suggerimenti seguono le mosse', async ({ page }) => {
  await prepare(page, { tutorialSeen: true }, { 'totem.secretSeed': '4' });
  await openLearn(page);
  await page.getByTestId('level-1').click();
  await page.getByTestId('explain-next').click();
  await page.getByTestId('explain-play').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 15_000 });
  await expect(page.locator('[data-testid^="hit-"]')).toHaveCount(4);
  const coach = page.getByTestId('coach');
  await expect(coach).toHaveAttribute('data-step', 'tap');
  await expect(coach).toContainText('Apertura');
  const b = (await page.locator('.coach__pulse').boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await expect(coach).toHaveAttribute('data-step', 'turn');
  await page.getByTestId('stone-1').click({ force: true });
  await expect(coach).toHaveAttribute('data-step', 'open', { timeout: 15_000 });
  await expect(coach).toContainText('chiude l’apertura');
  await page.getByTestId('coach-skip').click();
  await expect(coach).toHaveCount(0);
  // niente Volo, niente Magie: né l'icona né i medaglioni
  await expect(page.locator('[data-testid^="volo-"]')).toHaveCount(0);
  await expect(page.getByTestId('medal-sleep')).toHaveCount(0);
});

test('vincere il livello 1: si apre il 2 e si passa alla sua spiegazione; il livello risulta fatto', async ({ page }) => {
  // totem già oltre l'apertura, a un solo scatto dal MAKOKA
  await prepare(page, { tutorialSeen: true }, { 'totem.secretStart': '0,0,0,5' });
  await openLearn(page);
  await page.getByTestId('level-1').click();
  await page.getByTestId('explain-next').click();
  await page.getByTestId('explain-play').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 15_000 });
  await page.getByTestId('hit-4').click();
  await page.getByTestId('stone-1').click({ force: true });
  const end = page.getByTestId('lesson-end');
  await expect(end).toBeVisible({ timeout: 20_000 });
  await expect(end).toHaveAttribute('data-won', 'true');
  await expect(end).toContainText('Livello 1 completato');
  await expect(page.getByTestId('lesson-next')).toContainText('PASSA AL LIVELLO 2');
  await expect(page.getByTestId('lesson-again')).toBeVisible();
  await page.getByTestId('lesson-next').click();
  await expect(page.getByTestId('learn-explain')).toContainText('Nuovo: il Volo');
  await page.getByTestId('explain-back').click();
  await expect(page.getByTestId('level-1')).toHaveAttribute('data-state', 'Fatto');
  await expect(page.getByTestId('level-2')).toHaveAttribute('data-state', 'Da fare');
});

test('«Rigioca il livello»: dopo una vittoria riparte la stessa partita da capo', async ({ page }) => {
  await prepare(page, { tutorialSeen: true }, { 'totem.secretStart': '0,0,0,5' });
  await openLearn(page);
  await page.getByTestId('level-1').click();
  await page.getByTestId('explain-next').click();
  await page.getByTestId('explain-play').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 15_000 });
  await page.getByTestId('hit-4').click();
  await page.getByTestId('stone-1').click({ force: true });
  await page.getByTestId('lesson-again').click({ timeout: 20_000 });
  await expect(page.getByTestId('lesson-end')).toHaveCount(0);
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-over', 'false');
});

test('«Come si gioca» dentro una partita apre il regolamento completo', async ({ page }) => {
  await prepare(page, { tutorialSeen: true }, { 'totem.secretSeed': '5' });
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('play-training').click();
  await page.getByTestId('incastro-help').click();
  await expect(page.getByTestId('rulebook')).toBeVisible();
  await expect(page.frameLocator('.rulebook__frame').locator('h1')).toContainText('MAKOKA');
  await page.getByTestId('rulebook-close').click();
  await expect(page.getByTestId('rulebook')).toHaveCount(0);
});
