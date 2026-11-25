// Disegna le icone dell'app (testa d'aquila di fronte con il titolo MAKOKA) e le salva in public/.
// Uso: node scripts/icons/make.mjs   (serve Chromium di Playwright; output versionato)
import { chromium } from '@playwright/test';

const page = await (await chromium.launch()).newPage({ viewport: { width: 512, height: 512 } });
const html = new URL('./icon.html', import.meta.url).href;

async function shot(query, file, size) {
  await page.setViewportSize({ width: size, height: size });
  await page.goto(html + query);
  await page.evaluate((s) => {
    document.body.style.zoom = String(s / 512);
  }, size);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: new URL(`../../public/${file}`, import.meta.url).pathname, clip: { x: 0, y: 0, width: size, height: size } });
}

await shot('', 'pwa-512.png', 512);
await shot('', 'pwa-192.png', 192);
await shot('', 'apple-touch-icon.png', 180);
await shot('?mask=1', 'pwa-maskable-512.png', 512);
await page.context().browser().close();
