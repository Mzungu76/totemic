/**
 * Build della versione playtest dell'app (la stessa app, con VITE_PLAYTEST=1) in dist-playtest/gioca/.
 * Niente PWA e niente service worker: ogni richiesta passa dal controllo dell'accesso del Worker.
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

export default defineConfig({
  root: new URL('..', import.meta.url).pathname,
  base: '/gioca/',
  define: {
    __APP_VERSION__: JSON.stringify(`${pkg.version}-playtest`),
    __BUILD_ID__: JSON.stringify(buildId()),
    'import.meta.env.VITE_PLAYTEST': JSON.stringify('1'),
  },
  resolve: {
    // niente service worker: il modulo del registro della PWA è sostituito da uno finto
    alias: { 'virtual:pwa-register': new URL('../scripts/preview/pwa-stub.ts', import.meta.url).pathname },
  },
  worker: { format: 'es' },
  build: {
    outDir: new URL('../dist-playtest/gioca', import.meta.url).pathname,
    emptyOutDir: false,
  },
  plugins: [react(), testerHtml()],
});
