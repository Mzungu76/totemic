/**
 * Build del portale dei tester e dell'area admin (due pagine) in dist-playtest/.
 * Uso: npm run build:playtest (che poi aggiunge la versione playtest dell'app in dist-playtest/gioca/).
 */
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: new URL('./portal', import.meta.url).pathname,
  base: '/',
  plugins: [react()],
  build: {
    outDir: new URL('../dist-playtest', import.meta.url).pathname,
    emptyOutDir: true,
    rollupOptions: {
      input: {
        portal: new URL('./portal/index.html', import.meta.url).pathname,
        admin: new URL('./portal/admin/index.html', import.meta.url).pathname,
      },
    },
  },
});
