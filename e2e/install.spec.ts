import { expect, test } from '@playwright/test';

const SETTINGS = JSON.stringify({ animationSpeed: 'instant', tutorialSeen: true });

test('Android/Chrome: «Installa l\'app» compare quando il browser lo permette e apre la finestra di installazione', async ({ page }) => {
  await page.addInitScript((s) => localStorage.setItem('totem.settings.v1', s), SETTINGS);
  await page.goto('/#/profile'); // «Installa l'app» sta nel Profilo
  await expect(page.getByTestId('install-app')).toHaveCount(0); // finché il browser non dice che si può
  await page.evaluate(() => {
    const w = window as unknown as { __prompted?: number };
    w.__prompted = 0;
    const ev = new Event('beforeinstallprompt', { cancelable: true }) as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
    ev.prompt = async () => {
      w.__prompted = (w.__prompted ?? 0) + 1;
    };
    ev.userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(ev);
  });
  await expect(page.getByTestId('install-app')).toBeVisible();
  await page.getByTestId('install-app').click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __prompted?: number }).__prompted)).toBe(1);
  await expect(page.getByTestId('install-app')).toHaveCount(0); // dopo l'installazione sparisce
});

test('iPhone: il pulsante spiega il gesto Condividi → Aggiungi alla schermata Home', async ({ browser }) => {
  const ctx = await browser.newContext({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1', viewport: { width: 390, height: 780 } });
  const page = await ctx.newPage();
  await page.addInitScript((s) => localStorage.setItem('totem.settings.v1', s), SETTINGS);
  await page.goto('/#/profile'); // «Installa l'app» sta nel Profilo
  await expect(page.getByTestId('install-app')).toBeVisible();
  await page.getByTestId('install-app').click();
  await expect(page.getByTestId('install-ios')).toContainText('Aggiungi alla schermata Home');
  await ctx.close();
});

test('app già aperta come app installata: nessun pulsante', async ({ browser }) => {
  const ctx = await browser.newContext({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1', viewport: { width: 390, height: 780 } });
  const page = await ctx.newPage();
  await page.addInitScript((s) => {
    localStorage.setItem('totem.settings.v1', s);
    Object.defineProperty(window.navigator, 'standalone', { value: true });
  }, SETTINGS);
  await page.goto('/#/profile'); // «Installa l'app» sta nel Profilo
  await expect(page.getByTestId('play')).toBeVisible();
  await expect(page.getByTestId('install-app')).toHaveCount(0);
  await ctx.close();
});
