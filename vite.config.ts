import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { cloudflare } from '@cloudflare/vite-plugin';
import { VitePWA } from 'vite-plugin-pwa';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

/** Identificativo della versione pubblicata (commit): serve a capire quale versione sta girando su un telefono. */
function buildId(): string {
  const fromCi = process.env.WORKERS_CI_COMMIT_SHA ?? process.env.GITHUB_SHA;
  if (fromCi) return fromCi.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || 'locale';
  } catch {
    return 'locale';
  }
}

// https://vite.dev/config/
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_ID__: JSON.stringify(buildId()),
    // la versione per i tester è un'altra build (playtest/vite.app.config.ts): qui il suo codice non entra mai
    'import.meta.env.VITE_PLAYTEST': 'undefined',
  },
  worker: {
    format: 'es',
  },
  plugins: [
    react(),
    cloudflare(),
    VitePWA({
      // "prompt": l'aggiornamento è applicato solo quando l'utente accetta,
      // così una partita in corso non viene interrotta.
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'MAKOKA',
        short_name: 'MAKOKA',
        description: 'Gira i blocchi del totem, incastra le teste e fai Makoka. Contro quattro avversari, in due su un telefono o online.',
        lang: 'it',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#123a42',
        theme_color: '#1f5f6b',
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,woff,webmanifest}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        // il bot del Volo (con le tabelle esatte) supera i 2 MB del limite predefinito: senza, offline non si gioca contro il bot
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // la copia del bot del Volo per i browser senza worker (sleepBotClient) è uguale al worker: non scaricarla due volte all'installazione
        globIgnores: ['**/assets/voloBot-*.js'],
      },
    }),
  ],
});
