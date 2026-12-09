import { expect, test, type Page } from '@playwright/test';

async function prepare(page: Page, seed = 4) {
  await page.addInitScript(
    ([s]) => {
      localStorage.setItem('totem.secretSeed', String(s));
      localStorage.setItem('totem.secretBotDelay', '40');
      localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
      localStorage.setItem('totem.secretClassic', '1'); // gioco classico (gli effetti si provano qui)
    },
    [seed],
  );
}

async function begin(page: Page, opp: number, height = 4) {
  await page.goto('/');
  await page.getByTestId('play').click();
  await page.getByTestId('play-training').click();
  await page.getByTestId(`opp-${opp}`).click();
  await page.getByTestId(`height-${height}`).click();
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
      if ((await page.getByTestId('ring').getAttribute('data-max')) === '0') {
        await page.getByTestId('stone-0').click({ force: true }); // testa ferma: il cerchio offre solo gli effetti
        continue;
      }
      await hold(page);
      return true;
    }
    if (await page.getByRole('button', { name: 'Ok' }).count()) await page.getByRole('button', { name: 'Ok' }).click();
  }
  return false;
}

test.describe('Variante Sonno', () => {
  test('il Sonno fa parte del gioco base: nessuna opzione, una spiegazione alla creazione, badge in partita', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('play-training').click();
    await expect(page.getByTestId('sleep-on')).toHaveCount(0); // niente più variante da scegliere
    await page.getByTestId('incastro-start').click();
    await expect(page.getByTestId('incastro')).toBeVisible();
    await expect(page.getByTestId('zz-ready-0')).toBeVisible();
    await expect(page.getByTestId('zz-ready-1')).toBeVisible();
  });

  test('si addormenta un animale: stato, badge, risveglio; uno a testa e mai alla prima mossa', async ({ page }) => {
    await prepare(page, 4); // seme pari: inizia il giocatore 0
    await begin(page, 4);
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
    await expect(page.getByTestId('match-magic')).toHaveAttribute('data-kind', 'sleep'); // lo stesso effetto scenico della home
    await expect(page.getByTestId('zz-used-1')).toBeVisible();
    await expect(page.getByTestId('zz-ready-0')).toBeVisible();
    await expect(page.getByTestId('sleep-status')).toContainText('dorme: non ruota');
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
    await begin(page, 4);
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
    await begin(page, 4);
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

  test('le regole in «Come si gioca» spiegano il Sonno', async ({ page }) => {
    await prepare(page, 4);
    await begin(page, 4);
    await page.getByTestId('match-menu-btn').click();
    await page.getByTestId('incastro-help').click();
    const tut = page.getByTestId('tutorial');
    await tut.locator('[data-go="Scheda6-Magie"]').click();
    await tut.locator('[data-go="Scheda6-Regole"]').click();
    // le regole delle Magie: quattro domande sì/no, poi «Avanti» porta al Sonno
    for (const a of ['si', 'no', 'no', 'no']) {
      await tut.locator(`[data-choice="${a}"]`).click();
      await tut.locator('[data-choice="continua"]').click();
    }
    await tut.locator('[data-go="Scheda6-Magie-Sonno"]').click();
    await tut.locator('[data-spot="medal-sleep"]').click();
    await tut.locator('[data-spot="puma"]').click();
    await expect(tut).toContainText('la testa che dorme non ruota e non vale per gli allineamenti');
    await tut.locator('[data-go="__close"]').click();
    await expect(tut).toHaveCount(0);
  });

  test('partita completa contro il bot con il sonno: finisce (la partita singola non dà punti)', async ({ page }) => {
    await prepare(page, 5);
    await begin(page, 2, 4);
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
    expect(progress?.rating?.games ?? 0).toBe(0); // partita singola: allenamento, nessun Elo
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
