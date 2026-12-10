/**
 * Build della versione playtest dell'app (la stessa app, con VITE_PLAYTEST=1) in dist-playtest/gioca/.
 * Installabile sul telefono (manifest + service worker senza cache): ogni richiesta passa comunque dal controllo dell'accesso del Worker.
 * Uso: npm run build:playtest (dopo il portale, che svuota dist-playtest/).
 */
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string };

function buildId(): string {
  const fromCi = process.env.WORKERS_CI_COMMIT_SHA ?? process.env.GITHUB_SHA;
  if (fromCi) return fromCi.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || 'locale';
  } catch {
    return 'locale';
  }
}

/** La pagina dei tester non si indicizza e non ha descrizione pubblica. */
function testerHtml(): Plugin {
  return {
    name: 'makoka-tester-html',
    transformIndexHtml(html) {
      return html
        .replace(/<meta name="description"[^>]*>\s*/, '')
        .replace(/<title>[^<]*<\/title>/, '<title>Makoka · Playtest</title>')
        .replace('</head>', '    <meta name="robots" content="noindex, nofollow" />\n  </head>');
    },
  };
}

/** Manifest e service worker senza cache: l'app dei tester si può installare sul telefono, ma ogni richiesta passa ancora dal controllo dell'accesso. */
const MANIFEST = {
  id: '/gioca/',
  name: 'Makoka Playtest',
  short_name: 'Playtest',
  description: 'Versione di prova di Makoka, riservata ai tester.',
  lang: 'it',
  start_url: '/gioca/',
  scope: '/gioca/',
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#123a42',
  theme_color: '#1f5f6b',
  icons: [
    { src: '/gioca/pwa-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/gioca/pwa-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/gioca/pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
const SW = `// Playtest: nessuna cache. Esiste solo perché il browser permetta di installare l'app; ogni richiesta va alla rete (e al controllo dell'accesso).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
`;
function installable(): Plugin {
  return {
    name: 'makoka-tester-install',
    transformIndexHtml: () => [
      { tag: 'link', attrs: { rel: 'manifest', href: '/gioca/manifest.webmanifest' }, injectTo: 'head' },
      { tag: 'meta', attrs: { name: 'apple-mobile-web-app-title', content: 'Playtest' }, injectTo: 'head' },
    ],
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'manifest.webmanifest', source: JSON.stringify(MANIFEST, null, 2) });
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: SW });
    },
  };
}

export default defineConfig({
  root: new URL('..', import.meta.url).pathname,
  base: '/gioca/',
  define: {
    __APP_VERSION__: JSON.stringify(`${pkg.version}-playtest`),
    __BUILD_ID__: JSON.stringify(buildId()),
    'import.meta.env.VITE_PLAYTEST': JSON.stringify('1'),
  },
  resolve: {
    // il registro della PWA è sostituito da uno che registra il service worker senza cache (pwa-register.ts)
    alias: { 'virtual:pwa-register': new URL('./pwa-register.ts', import.meta.url).pathname },
  },
  worker: { format: 'es' },
  build: {
    outDir: new URL('../dist-playtest/gioca', import.meta.url).pathname,
    emptyOutDir: false,
  },
  plugins: [react(), testerHtml(), installable()],
});
