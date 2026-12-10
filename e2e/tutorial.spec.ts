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

test('i livelli: il primo è aperto, gli altri si sbloccano dopo', async ({ page }) => {
  await prepare(page);
  await openLearn(page);
  await expect(page.getByTestId('level-1')).toHaveAttribute('data-state', 'Da fare');
  for (const n of [2, 3, 4]) await expect(page.getByTestId(`level-${n}`)).toBeDisabled();
  await expect(page.getByTestId('learn-continue')).toContainText('COMINCIA DAL LIVELLO 1');
});

/** Entra nel livello e chiude la carta d'inizio («Via!»). */
async function playLevel(page: Page, n: number) {
  await page.getByTestId(`level-${n}`).click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 15_000 });
  await page.getByTestId('lesson-splash-go').click();
  await expect(page.getByTestId('lesson-splash')).toHaveCount(0);
}

test('la carta d\'inizio livello dice la novità e si chiude con «Via!»; la partita aspetta', async ({ page }) => {
  await prepare(page, { tutorialSeen: true, learnDone: [1], learnOpen: 2 });
  await openLearn(page);
  await page.getByTestId('level-2').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 15_000 });
  const card = page.getByTestId('lesson-splash');
  await expect(card).toContainText('Il Volo');
  await expect(card).toContainText('Aquila e il Gufo');
  await page.waitForTimeout(6000); // la carta non si chiude da sola
  await expect(card).toBeVisible();
  await page.getByTestId('lesson-splash-go').click();
  await expect(card).toHaveCount(0);
  await expect(page.getByTestId('coach')).toBeVisible();
});

test('i livelli già fatti si possono rifare; «Regolamento completo» apre il regolamento', async ({ page }) => {
  await prepare(page, { tutorialSeen: true, learnDone: [1, 2], learnOpen: 3 });
  await openLearn(page);
  await expect(page.getByTestId('level-1')).toHaveAttribute('data-state', 'Fatto');
  await expect(page.getByTestId('level-3')).toHaveAttribute('data-state', 'Da fare');
  await expect(page.getByTestId('level-4')).toBeDisabled();
  await expect(page.getByTestId('learn-continue')).toContainText('CONTINUA DAL LIVELLO 3');
  await playLevel(page, 2);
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
  await playLevel(page, 1);
  await expect(page.locator('[data-testid^="hit-"]')).toHaveCount(4);
  const coach = page.getByTestId('coach');
  await expect(coach).toHaveAttribute('data-step', 'open1');
  await expect(coach).toContainText('Siamo in APERTURA');
  await expect(coach).toContainText('6 direzioni');
  await expect(page.getByTestId('coach-sub')).toContainText('Tocca la testa che pulsa');
  // mossa obbligata: una testa diversa da quella che pulsa non si muove
  const b = (await page.locator('.coach__pulse').boundingBox())!;
  const hits = page.locator('[data-testid^="hit-"]');
  for (let i = 0; i < (await hits.count()); i++) {
    const hb = (await hits.nth(i).boundingBox())!;
    if (Math.abs(hb.y + hb.height / 2 - (b.y + b.height / 2)) > 80) {
      await hits.nth(i).click({ force: true });
      break;
    }
  }
  await expect(page.getByTestId('coach-sub')).toContainText('Tocca la testa che pulsa');
  await expect(page.getByTestId('stone-1')).toHaveCount(0);
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  // il primo scatto è già scelto: resta solo da confermare
  await expect(page.getByTestId('coach-sub')).toContainText('Premi RUOTA');
  await page.getByTestId('confirm-move').click();
  // il passo successivo è un'altra frase, non la stessa ripetuta
  await expect(coach).not.toHaveAttribute('data-step', 'open1', { timeout: 15_000 });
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
  await playLevel(page, 1);
  await page.getByTestId('coach-skip').click();
  await page.getByTestId('hit-4').click();
  await page.getByTestId('stone-1').click({ force: true });
  const end = page.getByTestId('lesson-end');
  await expect(end).toBeVisible({ timeout: 20_000 });
  await expect(end).toHaveAttribute('data-won', 'true');
  await expect(end).toContainText('Livello 1 completato');
  await expect(page.getByTestId('lesson-next')).toContainText('PASSA AL LIVELLO 2');
  await expect(page.getByTestId('lesson-again')).toBeVisible();
  await page.getByTestId('lesson-next').click();
  // «Passa al livello 2» entra subito nella partita: carta d'inizio livello
  await expect(page.getByTestId('lesson-splash')).toContainText('Il Volo', { timeout: 15_000 });
  await page.getByTestId('lesson-splash-go').click();
  await page.getByTestId('match-menu-btn').click();
  await page.getByTestId('leave').click();
  await expect(page.getByTestId('level-1')).toHaveAttribute('data-state', 'Fatto');
  await expect(page.getByTestId('level-2')).toHaveAttribute('data-state', 'Da fare');
});

test('«Rigioca il livello»: dopo una vittoria riparte la stessa partita da capo', async ({ page }) => {
  await prepare(page, { tutorialSeen: true }, { 'totem.secretStart': '0,0,0,5' });
  await openLearn(page);
  await playLevel(page, 1);
  await page.getByTestId('coach-skip').click();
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

test('la prima volta che due teste si allineano compare il fumetto «Allineate!» con le scintille', async ({ page }) => {
  // la testa 3 a un scatto dal gruppo sotto: ruotarla la allinea con le due teste ferme
  await prepare(page, { tutorialSeen: true }, { 'totem.secretStart': '0,0,5,3' });
  await openLearn(page);
  await playLevel(page, 1);
  await page.getByTestId('hit-3').click();
  await page.getByTestId('stone-1').click({ force: true });
  const wow = page.getByTestId('coach-wow');
  await expect(wow).toContainText('Allineate!');
  await expect(page.locator('.lburst')).toHaveCount(1);
});

test('Luna Grigia chiude e riapre il fumetto, così non copre il totem; col passo dopo il fumetto torna aperto', async ({ page }) => {
  await prepare(page, { tutorialSeen: true }, { 'totem.secretSeed': '4' });
  await openLearn(page);
  await playLevel(page, 1);
  const coach = page.getByTestId('coach');
  await expect(coach).toHaveAttribute('data-folded', 'false');
  await expect(coach.locator('p').first()).toBeVisible();
  await page.getByTestId('coach-fold').click();
  await expect(coach).toHaveAttribute('data-folded', 'true');
  await expect(coach.locator('p')).toHaveCount(0);
  await page.getByTestId('coach-fold').click();
  await expect(coach).toHaveAttribute('data-folded', 'false');
  // richiuso: il passo successivo (toccare la testa) riapre il fumetto
  await page.getByTestId('coach-fold').click();
  const b = (await page.locator('.coach__pulse').boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await expect(page.getByTestId('coach-sub')).toContainText('Premi RUOTA');
  await expect(coach).toHaveAttribute('data-folded', 'false');
});

test('dal livello 2 il totem parte già dopo l\'apertura, sempre uguale; Luna Grigia manda subito alla novità', async ({ page }) => {
  await prepare(page, { tutorialSeen: true, learnDone: [1], learnOpen: 2 });
  await openLearn(page);
  await playLevel(page, 2);
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-o', '2,4,1,3,5');
  const coach = page.getByTestId('coach');
  await expect(coach).toHaveAttribute('data-step', 'volo');
  await expect(coach).toContainText('Partita'); // non siamo in apertura
  await expect(coach).not.toContainText('APERTURA');
  // ogni volta lo stesso totem
  await page.getByTestId('match-menu-btn').click();
  await page.getByTestId('leave').click();
  await playLevel(page, 2);
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-o', '2,4,1,3,5');
});

test('livello 2: il Volo è guidato passo per passo, con gli elementi evidenziati; poi si gioca libero', async ({ page }) => {
  await prepare(page, { tutorialSeen: true, learnDone: [1], learnOpen: 2 });
  await openLearn(page);
  await playLevel(page, 2);
  const coach = page.getByTestId('coach');
  await expect(coach).toHaveAttribute('data-step', 'volo');
  await expect(page.getByTestId('coach-sub')).toContainText('pulsa');
  const b = (await page.locator('.coach__pulse').boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await expect(page.getByTestId('coach-sub')).toContainText('icona del Volo');
  // il cerchio non si può usare: la mossa è il Volo
  await page.getByTestId('stone-1').click({ force: true });
  await expect(page.getByTestId('coach-sub')).toContainText('icona del Volo');
  await page.locator('.volo-mark').click({ force: true });
  await expect(page.getByTestId('coach-sub')).toContainText('più in basso');
  const d = (await page.locator('.coach__pulse').boundingBox())!;
  await page.mouse.click(d.x + d.width / 2, d.y + d.height / 2);
  await expect(page.getByTestId('coach-sub')).toContainText('Conferma il volo');
  await page.getByTestId('volo-confirm').click({ force: true });
  // volo fatto: ora il fumetto dice la regola dell'obiettivo (una volta) e poi la partita è libera
  await expect(page.getByTestId('coach-wow')).toContainText('Hai volato', { timeout: 15_000 });
});

test('livello 3: il Sonno è guidato (medaglione, testa, conferma); la Rabbia non si può usare prima', async ({ page }) => {
  await prepare(page, { tutorialSeen: true, learnDone: [1, 2], learnOpen: 3 });
  await openLearn(page);
  await playLevel(page, 3);
  const coach = page.getByTestId('coach');
  await expect(coach).toHaveAttribute('data-step', 'sleep');
  await expect(page.getByTestId('coach-sub')).toContainText('Trascina il medaglione del Sonno');
  await page.getByTestId('medal-rage').click({ force: true }); // fuori guida: non succede niente
  await expect(page.getByTestId('coach-sub')).toContainText('Trascina il medaglione del Sonno');
  await page.getByTestId('medal-sleep').click({ force: true });
  await expect(page.getByTestId('coach-sub')).toContainText('tocca la testa che pulsa', { ignoreCase: true });
  const b = (await page.locator('.coach__pulse').boundingBox())!;
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await expect(page.getByTestId('coach-sub')).toContainText('Conferma il Sonno');
  await page.getByTestId('confirm-move').click();
  await expect(page.getByTestId('coach-wow')).toContainText('Zzz', { timeout: 15_000 });
});
