import { expect, test, type Page } from '@playwright/test';

async function prepare(page: Page, seed = 4) {
  await page.addInitScript(
    ([s]) => {
      localStorage.setItem('totem.secretSeed', String(s));
      localStorage.setItem('totem.secretBotDelay', '40');
      localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
    },
    [seed],
  );
}

async function begin(page: Page, opp: number, sleepOn: boolean, height = 4) {
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId(`opp-${opp}`).click();
  await page.getByTestId('fmt-single').click();
  await page.getByTestId(`height-${height}`).click();
  await page.getByTestId(sleepOn ? 'sleep-on' : 'sleep-off').click();
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toBeVisible();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
}

const turnText = async (page: Page) => (await page.getByTestId('turn-label').textContent()) ?? '';

async function hold(page: Page) {
  const pt = await page.getByTestId('ring-hold').evaluate((el) => {
    const r = el.getBoundingClientRect();
    for (let f = 0.9; f > 0.05; f -= 0.05) {
      for (const dx of [0, -0.25, 0.25]) {
        const x = r.left + r.width * (0.5 + dx);
        const y = r.top + r.height * f;
        const free = [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]].every(([ox, oy]) => document.elementFromPoint(x + ox, y + oy) === el);
        if (free) return { x, y };
      }
    }
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  await page.mouse.move(pt.x, pt.y);
  await page.mouse.down();
  await expect(page.getByTestId('ring')).toHaveCount(0, { timeout: 4000 });
  await page.mouse.up();
}

async function turnSomething(page: Page): Promise<boolean> {
  const blocks = await page.locator('[data-testid^="hit-"]').count();
  for (let pos = 1; pos <= blocks; pos++) {
    await page.getByTestId(`hit-${pos}`).click();
    if (await page.getByTestId('ring').count()) {
      await hold(page);
      return true;
    }
    if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
  }
  return false;
}

test.describe('Variante Sonno', () => {
  test('creazione: la variante si sceglie, ha una spiegazione e si ricorda', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByTestId('play').click();
    await expect(page.getByTestId('sleep-off')).toHaveAttribute('aria-checked', 'true'); // Classica di default
    await expect(page.getByTestId('sleep-hint')).toHaveCount(0);
    await page.getByTestId('sleep-on').click();
    await expect(page.getByTestId('sleep-hint')).toContainText('addormentare');
    await page.getByTestId('incastro-start').click();
    await expect(page.getByTestId('incastro')).toBeVisible();
    // la scelta resta alla prossima apertura
    await page.goto('/');
    await page.getByTestId('play').click();
    await expect(page.getByTestId('sleep-on')).toHaveAttribute('aria-checked', 'true');
  });

  test('si addormenta un animale: stato, badge, risveglio; uno a testa e mai alla prima mossa', async ({ page }) => {
    await prepare(page, 4); // seme pari: inizia il giocatore 0
    await begin(page, 4, true);
    // alla prima mossa della partita il sonno non c'è
    await expect(page.getByTestId('stone-zz')).toHaveCount(0);
    await expect(page.getByTestId('zz-ready-0')).toBeVisible();
    await expect(page.getByTestId('zz-ready-1')).toBeVisible();
    const first = await turnText(page);
    expect(await turnSomething(page)).toBe(true);
    await expect.poll(() => turnText(page)).not.toBe(first);
    // ora tocca all'altro giocatore: toccando una testa, nel cerchio compare la pietra «Zz» (non un pulsante a parte)
    await page.getByTestId('hit-2').click();
    await expect(page.getByTestId('ring')).toHaveAttribute('data-sleep', 'offered');
    await expect(page.getByTestId('stone-zz')).toBeVisible();
    await page.getByTestId('stone-zz').click({ force: true }); // la pietra pulsa: mai ferma per Playwright
    await expect(page.getByTestId('ring')).toHaveAttribute('data-sleep', 'armed');
    await expect(page.getByTestId('stone-zz')).toContainText('Conferma');
    await page.getByTestId('stone-zz').click({ force: true }); // seconda pressione: conferma
    await expect(page.getByTestId('ring')).toHaveCount(0);
    await expect(page.getByTestId('sleep-status')).toContainText('dorme');
    await expect(page.getByTestId('zz-2')).toBeVisible(); // il «Zz» sull'animale
    await expect(page.getByTestId('zz-used-1')).toBeVisible();
    await expect(page.getByTestId('zz-ready-0')).toBeVisible();
    await expect(page.getByTestId('sleep-status')).toContainText('dorme: non gira');
    // finché dorme nessuno può addormentarne un altro, e l'animale non si può girare
    await page.getByTestId('hit-2').click();
    await expect(page.getByRole('dialog')).toContainText('dorme');
    await page.getByRole('button', { name: 'Ok' }).click();
    await page.getByTestId('hit-3').click();
    if (await page.getByTestId('ring').count()) {
      await expect(page.getByTestId('ring')).not.toHaveAttribute('data-sleep', /.*/);
      await page.getByTestId('stone-0').click({ force: true });
    } else await page.getByRole('button', { name: 'Ok' }).click();
    // il giocatore 0 muove (l'animale che dorme non conta): al suo risveglio la fascia sparisce
    expect(await turnSomething(page)).toBe(true);
    await expect(page.getByTestId('sleep-status')).toHaveCount(0);
    await expect(page.getByTestId('zz-2')).toHaveCount(0);
    // il giocatore 1 ha usato il suo sonno (il giocatore 0 ha ancora il suo): nel cerchio del giocatore 1 non c'è più la pietra «Zz»
    await expect(page.getByTestId('zz-used-1')).toBeVisible();
    await expect(page.getByTestId('zz-ready-0')).toBeVisible();
    await page.getByTestId('hit-3').click();
    if (await page.getByTestId('ring').count()) {
      await expect(page.getByTestId('stone-zz')).toHaveCount(0);
      await page.getByTestId('stone-0').click({ force: true });
    } else await page.getByRole('button', { name: 'Ok' }).click();
  });

  test('annullare l\'addormentamento non cambia nulla; la pietra Zz non compare alla prima mossa né dopo averla usata', async ({ page }) => {
    await prepare(page, 4);
    await begin(page, 4, true);
    // prima mossa: nessuna pietra Zz
    await page.getByTestId('hit-3').click();
    if (await page.getByTestId('ring').count()) {
      await expect(page.getByTestId('stone-zz')).toHaveCount(0);
      await page.getByTestId('stone-0').click({ force: true });
    } else await page.getByRole('button', { name: 'Ok' }).click();
    expect(await turnSomething(page)).toBe(true);
    const o = await page.getByTestId('incastro').getAttribute('data-o');
    await page.getByTestId('hit-3').click();
    await page.getByTestId('stone-zz').click({ force: true });
    await expect(page.getByTestId('ring')).toHaveAttribute('data-sleep', 'armed');
    await page.getByTestId('stone-0').click({ force: true }); // annulla
    await expect(page.getByTestId('ring')).toHaveCount(0);
    expect(await page.getByTestId('incastro').getAttribute('data-o')).toBe(o);
    await expect(page.getByTestId('zz-ready-1')).toBeVisible();
    // scegliere degli scatti dopo aver armato il sonno lo disarma
    await page.getByTestId('hit-3').click();
    await page.getByTestId('stone-zz').click({ force: true });
    await page.getByTestId('stone-1').click({ force: true });
    await expect(page.getByTestId('ring')).toHaveAttribute('data-sleep', 'offered');
    await expect(page.getByTestId('ring')).toHaveAttribute('data-steps', '1');
  });

  test('un animale si addormenta una sola volta per partita: l\'altro giocatore non può sceglierlo di nuovo', async ({ page }) => {
    await prepare(page, 4);
    await begin(page, 4, true);
    expect(await turnSomething(page)).toBe(true); // giocatore 0
    // giocatore 1 addormenta il blocco 2
    await page.getByTestId('hit-2').click();
    await page.getByTestId('stone-zz').click({ force: true });
    await page.getByTestId('stone-zz').click({ force: true });
    await expect(page.getByTestId('sleep-status')).toBeVisible();
    expect(await turnSomething(page)).toBe(true); // giocatore 0: l'animale si sveglia
    await expect(page.getByTestId('sleep-status')).toHaveCount(0);
    expect(await turnSomething(page)).toBe(true); // giocatore 1 (ha già usato il suo)
    // giocatore 0 ha ancora il suo sonno, ma non può riaddormentare il blocco 2; gli altri sì
    await expect(page.getByTestId('zz-ready-0')).toBeVisible();
    await page.getByTestId('hit-2').click();
    if (await page.getByTestId('ring').count()) {
      await expect(page.getByTestId('stone-zz')).toHaveCount(0);
      await page.getByTestId('stone-0').click({ force: true });
    } else await page.getByRole('button', { name: 'Ok' }).click();
    await page.getByTestId('hit-1').click();
    await expect(page.getByTestId('stone-zz')).toHaveCount(1);
    await page.getByTestId('stone-0').click({ force: true });
  });

  test('senza la variante non compare nulla del sonno', async ({ page }) => {
    await prepare(page, 4);
    await begin(page, 4, false);
    expect(await turnSomething(page)).toBe(true);
    await expect(page.getByTestId('stone-zz')).toHaveCount(0);
    await expect(page.locator('[data-testid^="zz-"]')).toHaveCount(0);
  });

  test('le regole in «Come si gioca» spiegano il sonno solo se la variante è attiva', async ({ page }) => {
    await prepare(page, 4);
    await begin(page, 4, true);
    await page.getByTestId('incastro-help').click();
    await expect(page.getByTestId('incastro-sleep-rules')).toContainText('addormentare');
    await page.getByTestId('incastro-help-close').click();
  });

  test('partita completa contro il bot con il sonno: finisce, senza punti in classifica', async ({ page }) => {
    await prepare(page, 5);
    await begin(page, 2, true, 4);
    for (let i = 0; i < 80; i++) {
      await expect.poll(async () => (await page.getByTestId('incastro-end').count()) > 0 || (await turnText(page)).includes('tocca a te'), { timeout: 30_000 }).toBe(true);
      if (await page.getByTestId('incastro-end').count()) break;
      // al proprio turno si prova ad addormentare, poi si gira: copre entrambi i percorsi
      if (i === 1) {
        await page.getByTestId('hit-1').click();
        if (await page.getByTestId('stone-zz').count()) {
          await page.getByTestId('stone-zz').click({ force: true });
          await page.getByTestId('stone-zz').click({ force: true });
          continue;
        }
        if (await page.getByTestId('ring').count()) await page.getByTestId('stone-0').click({ force: true });
        else if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
      }
      if (!(await turnSomething(page))) break;
    }
    await expect(page.getByTestId('incastro-end')).toBeVisible({ timeout: 30_000 });
    const progress = await page.evaluate(() => JSON.parse(localStorage.getItem('makoka.progress.v1') ?? 'null'));
    expect(progress?.rating?.games ?? 0).toBe(0); // variante in prova: nessun punto
    // si può rivedere la partita, sonno compreso
    await page.getByTestId('replay-open').click();
    await expect(page.getByTestId('replay')).toBeVisible();
    const total = await page.locator('[data-testid^="rtick-"]').count();
    expect(total).toBeGreaterThan(2);
    await page.getByTestId('replay-analysis').click();
    for (let k = 1; k <= total; k++) await page.getByTestId(`rtick-${k}`).click();
    await expect(page.getByTestId('replay-caption')).toBeVisible();
  });
});
