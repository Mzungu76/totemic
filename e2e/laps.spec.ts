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

test.describe('Variante «Due giri»', () => {
  test('si sceglie nelle regole: totem allineato, niente effetti né regola della torta', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('rules-laps').click();
    await expect(page.getByTestId('laps-hint')).toContainText('due giri');
    await expect(page.getByTestId('pie-on')).toHaveCount(0);
    await expect(page.getByTestId('sleep-hint')).toHaveCount(0);
    await page.getByTestId('opp-4').click();
    await page.getByTestId('fmt-single').click();
    await page.getByTestId('height-4').click();
    await page.getByTestId('incastro-start').click();
    const board = page.getByTestId('incastro');
    await expect(board).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
    await expect(board).toHaveAttribute('data-o', '0,0,0,0');
    await expect(board).toHaveAttribute('data-laps', '0,0,0,0');
    await expect(page.getByTestId('zz-ready-0')).toHaveCount(0);
  });

  test('in apertura una mossa gira una sola testa, senza superare il Fuoco', async ({ page }) => {
    await prepare(page, 4);
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('rules-laps').click();
    await page.getByTestId('opp-4').click();
    await page.getByTestId('fmt-single').click();
    await page.getByTestId('height-4').click();
    await page.getByTestId('incastro-start').click();
    const board = page.getByTestId('incastro');
    await expect(board).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
    // due persone: si muove la testa in cima, poi quella in basso
    for (const pos of [4, 1]) {
      const turn = Number(await board.getAttribute('data-turn'));
      await page.getByTestId(`hit-${pos}`).click();
      await expect(page.getByTestId('ring')).toBeVisible();
      await expect(page.getByTestId('ring')).toHaveAttribute('data-max', '5');
      await hold(page);
      await expect(board).toHaveAttribute('data-turn', String(turn + 1));
    }
    const o = ((await board.getAttribute('data-o')) ?? '').split(',').map(Number);
    expect(o.filter((x) => x !== 0)).toHaveLength(2); // solo le due teste mosse hanno lasciato il Fuoco
    expect(o[1]).toBe(0);
    expect(o[2]).toBe(0);
    await expect(board).toHaveAttribute('data-laps', '0,0,0,0'); // ancora tutte al primo giro
  });

  test('in apertura una testa già a un passo dal Fuoco resta ferma: il messaggio dice perché e cosa fare', async ({ page }) => {
    await prepare(page, 4);
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('rules-laps').click();
    await page.getByTestId('opp-4').click();
    await page.getByTestId('fmt-single').click();
    await page.getByTestId('height-4').click();
    await page.getByTestId('incastro-start').click();
    const board = page.getByTestId('incastro');
    await expect(board).toHaveAttribute('data-intro', 'false', { timeout: 10_000 });
    // il primo giocatore porta la testa in cima a 5 (un passo dal Fuoco)
    await page.getByTestId('hit-4').click();
    await page.getByTestId('stone-5').dispatchEvent('click');
    await hold(page);
    await expect(board).toHaveAttribute('data-turn', '1');
    // il secondo prova a muoverla: non si può
    await page.getByTestId('hit-4').click();
    await expect(page.getByText('Muovi un’altra testa.')).toBeVisible();
    await expect(page.getByText(/In apertura nessuna testa può raggiungere il Fuoco: .* è già a un passo e potrà ripartire quando tutte le teste avranno lasciato il Fuoco/)).toBeVisible();
  });

  test('la scelta delle regole resta per la partita successiva', async ({ page }) => {
    await prepare(page);
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('rules-laps').click();
    await page.getByTestId('incastro-start').click();
    await expect(page.getByTestId('incastro')).toHaveAttribute('data-laps', /0/, { timeout: 10_000 });
    await page.goto('/');
    await page.getByTestId('play').click();
    await expect(page.getByTestId('rules-laps')).toHaveAttribute('aria-checked', 'true');
  });
});
