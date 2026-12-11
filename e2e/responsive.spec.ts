import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { width: 360, height: 640 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 414, height: 896 },
  { width: 430, height: 932 },
  { width: 1280, height: 800 },
];

for (const vp of VIEWPORTS) {
  test(`partita ${vp.width}×${vp.height}: niente scroll, totem intero e fascia dei messaggi libera`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.addInitScript(() => {
      localStorage.setItem('totem.secretSeed', '4');
      localStorage.setItem('totem.secretBotDelay', '40');
      localStorage.setItem('totem.settings.v1', JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true }));
      localStorage.setItem('totem.secretClassic', '1'); // gioco classico (gli effetti si provano qui)
    });
    await page.goto('/');
    await page.getByTestId('play').click();
    await page.getByTestId('play-training').click();
    await page.getByTestId('opp-4').click();
    await page.getByTestId('incastro-start').click();
    await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false', { timeout: 8000 });
    const noScroll = await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1 && document.documentElement.scrollWidth <= window.innerWidth + 1);
    expect(noScroll).toBe(true);
    // il totem non finisce sotto i messaggi: la testa in cima è sotto la fascia
    const bar = (await page.locator('.minfo').boundingBox())!;
    const first = page.locator('.minfo__msg').first();
    const msgBottom = (await first.count()) ? (await first.boundingBox())!.y + (await first.boundingBox())!.height : bar.y + bar.height;
    const n = await page.locator('[data-testid^="block-"]').count();
    const top = (await page.getByTestId(`block-${n}`).boundingBox())!;
    expect(top.y + top.height * 0.25).toBeGreaterThanOrEqual(msgBottom - 8);
    for (let i = 1; i <= n; i++) {
      const b = (await page.getByTestId(`block-${i}`).boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(-1);
      expect(b.x + b.width).toBeLessThanOrEqual(vp.width + 1);
    }
  });
}

// ───────── R8: altri formati, «riduci animazioni», tocchi ─────────

/** Impostazioni iniziali (lo script gira nella pagina: niente variabili esterne, il valore passa come argomento). */
const setup = (page: import('@playwright/test').Page, reducedMotion = false) =>
  page.addInitScript((rm: boolean) => {
    localStorage.setItem('makoka.intro.v1', 'true');
    localStorage.setItem('totem.settings.v1', JSON.stringify({ tutorialSeen: true, animationSpeed: 'instant', ...(rm ? { reducedMotion: true } : {}) }));
  }, reducedMotion);

const SCREENS = ['#/', '#/online', '#/incastro', '#/puzzle', '#/album', '#/board', '#/punteggio', '#/friends', '#/profile', '#/learn'];
const FORMATS = [
  { name: 'telefono piccolo', width: 360, height: 640 },
  { name: 'telefono orizzontale', width: 915, height: 412 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'tablet orizzontale', width: 1180, height: 820 },
];
for (const f of FORMATS) {
  test(`${f.name} ${f.width}×${f.height}: nessuna schermata scorre di lato e nessun pulsante esce dallo schermo`, async ({ page }) => {
    await page.setViewportSize({ width: f.width, height: f.height });
    await setup(page);
    for (const h of SCREENS) {
      await page.goto('/' + h);
      await page.waitForTimeout(300);
      const bad = await page.evaluate(() => {
        const W = innerWidth;
        const out: string[] = [];
        if (document.documentElement.scrollWidth > W + 1) out.push(`scroll ${document.documentElement.scrollWidth}`);
        for (const el of document.querySelectorAll<HTMLElement>('button, a, input')) {
          const r = el.getBoundingClientRect();
          if (r.width && (r.right > W + 2 || r.left < -2)) out.push(el.dataset.testid ?? el.textContent ?? '?');
        }
        return out;
      });
      expect(bad, h).toEqual([]);
    }
  });
}

test('i collegamenti di testo si toccano bene (almeno 40 px di altezza)', async ({ page }) => {
  await setup(page);
  await page.goto('/#/board');
  for (const id of ['board-how', 'board-album']) expect((await page.getByTestId(id).boundingBox())!.height).toBeGreaterThanOrEqual(40);
});

test('«riduci animazioni»: niente si muove da solo in home, nella ricerca e in partita', async ({ page }) => {
  await setup(page, true);
  const still = async () => {
    await page.waitForTimeout(800);
    // solo le animazioni CSS (quelle che girano da sole): le transizioni durano 1 ms e non contano
    return page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && 'animationName' in a).map((a) => `${(a as CSSAnimation).animationName} ${(a.effect as KeyframeEffect).target?.className}`));
  };
  await page.goto('/');
  expect(await still()).toEqual([]);
  await expect(page.getByTestId('home-magic')).toHaveAttribute('data-kind', ''); // niente Magie della vetrina
  await page.goto('/#/online');
  await page.getByTestId('queue-subscribe').click();
  await page.getByTestId('queue-start').click();
  expect(await still()).toEqual([]);
  // niente «annulla»: due prove in parallelo possono accoppiarsi tra loro; uscendo dalla pagina si esce dalla coda
  await page.goto('/#/incastro');
  await page.getByTestId('incastro-start').click();
  await expect(page.getByTestId('incastro')).toHaveAttribute('data-intro', 'false');
  expect(await still()).toEqual([]);
});
