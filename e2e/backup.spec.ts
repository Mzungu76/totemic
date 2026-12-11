import { expect, test } from '@playwright/test';

test('copia dei dati: salva su file, cancella tutto e ripristina', async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    localStorage.setItem('totem.profile.v1', JSON.stringify({ nick: 'Anna', face: 3 }));
    localStorage.setItem('makoka.progress.v1', JSON.stringify({ total: 800, seasons: {}, day: { date: '', bot: 0, online: 0 }, awarded: [], best: 4, claimed: [], rating: { rating: 1000, games: 0 }, training: { rating: 1100, games: 12 }, active: {} }));
    localStorage.setItem('makoka.account.v1', JSON.stringify({ id: 'acc', secret: 'seg', code: 'ABCDEF' }));
    localStorage.setItem('totem.puzzleCache.v1', 'cache');
  });
  await page.goto('/#/profile');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByTestId('backup-export').click()]);
  expect(dl.suggestedFilename()).toMatch(/^makoka-\d{4}-\d{2}-\d{2}\.json$/);
  const path = await dl.path();
  const saved = JSON.parse(await (await import('node:fs/promises')).readFile(path, 'utf8')) as { data: Record<string, string> };
  expect(JSON.parse(saved.data['makoka.account.v1'])).toHaveProperty('secret'); // l'accesso al server viaggia nel file
  expect(saved.data['totem.puzzleCache.v1']).toBeUndefined();

  // «Cancella dati del sito»
  await page.evaluate(() => {
    for (const k of Object.keys(localStorage)) if (k !== 'totem.settings.v1') localStorage.removeItem(k);
  });
  await page.reload();
  await page.getByTestId('backup-file').setInputFiles(path);
  await expect(page.getByTestId('backup-summary')).toContainText('Anna');
  await expect(page.getByTestId('backup-summary')).toContainText('800 punti');
  await page.getByTestId('backup-confirm').click();
  await page.waitForLoadState('load');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('makoka.progress.v1') ?? '{}').total)).toBe(800);
  await expect(page.getByTestId('profile-name')).toHaveText('Anna');
});

test('copia dei dati: un file sbagliato non cambia niente', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true })));
  await page.goto('/#/profile');
  await page.getByTestId('backup-file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"ciao":1}') });
  await expect(page.getByTestId('backup-summary')).toHaveCount(0);
  await expect(page.getByText('non è una copia di Makoka')).toBeVisible();
});
