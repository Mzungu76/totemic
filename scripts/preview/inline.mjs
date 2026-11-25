// Unisce la build di anteprima in un'unica pagina: CSS e font (woff2 in data URI)
// e JS inline. Il worker dei bot resta un file separato (con ripiego sul thread principale).
import { readFileSync, writeFileSync, readdirSync, mkdirSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'dist-preview';
const outDir = process.argv[2] ?? 'dist-preview/single';
mkdirSync(outDir, { recursive: true });
const assets = readdirSync(join(dir, 'assets'));
let css = assets.filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(dir, 'assets', f), 'utf8')).join('\n');
// Solo woff2, incorporati come data URI.
css = css.replace(/src:url\(([^)]+?\.woff2)\)\s*format\("woff2"\)\s*,\s*url\([^)]+?\.woff\)\s*format\("woff"\)/g, (_, p) => {
  const file = p.replace(/^\.?\/?(assets\/)?/, '');
  const b64 = readFileSync(join(dir, 'assets', file)).toString('base64');
  return `src:url(data:font/woff2;base64,${b64}) format("woff2")`;
});
const main = assets.find((f) => /^index-.*\.js$/.test(f));
let js = readFileSync(join(dir, 'assets', main), 'utf8');
const worker = assets.find((f) => f.startsWith('bot.worker') && f.endsWith('.js'));
// Il worker viene pubblicato accanto alla pagina.
if (worker) {
  js = js.replace(/new URL\(["'`][^"'`]*bot\.worker[^"'`]*["'`],\s*import\.meta\.url\)/g, `new URL("${worker}", document.baseURI)`);
  copyFileSync(join(dir, 'assets', worker), join(outDir, worker));
}
// Le immagini restano file separati accanto alla pagina (non incorporate): il browser le decodifica una volta sola e le tiene in cache.
const images = assets.filter((f) => f.endsWith('.webp') || f.endsWith('.png') || (f.endsWith('.js') && f !== main && f !== worker));
for (const f of images) copyFileSync(join(dir, 'assets', f), join(outDir, f));
const page = `<title>Makoka</title>
<meta name="theme-color" content="#1f5f6b">
<style>
html,body{background:#123a42;color:#1d130d;color-scheme:light}
${css}
</style>
<div id="root"></div>
<noscript>MAKOKA richiede JavaScript.</noscript>
<script type="module">
${js.replace(/<\/script/g, '<\\/script')}
</script>
`;
writeFileSync(join(outDir, 'totem.html'), page);
console.log(`Pagina: ${outDir}/totem.html (${(page.length / 1024).toFixed(0)} KB), worker: ${worker ?? 'nessuno'}, immagini: ${images.length}`);
