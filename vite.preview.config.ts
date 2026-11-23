/**
 * Build di anteprima (pagina unica incorporabile, es. anteprima su claude.ai):
 * niente plugin Cloudflare né PWA, percorsi relativi, routing in memoria.
 * Uso: npm run build:preview
 */
import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(`${pkg.version}-anteprima`),
    'import.meta.env.VITE_MEMORY_ROUTER': JSON.stringify('1'),
  },
  resolve: {
    alias: { 'virtual:pwa-register': new URL('./scripts/preview/pwa-stub.ts', import.meta.url).pathname },
  },
  worker: { format: 'es' },
  build: { outDir: 'dist-preview', emptyOutDir: true, assetsInlineLimit: 100000, modulePreload: false },
  plugins: [react()],
});
