/**
 * Sostituisce `virtual:pwa-register` nella build dei tester: registra un service worker che NON mette nulla in cache (vedi `sw.js` nel plugin di
 * vite.app.config.ts). Serve solo perché il telefono permetta di installare l'app; ogni richiesta resta alla rete, quindi al controllo dell'accesso.
 */
export function registerSW(): (reload?: boolean) => Promise<void> {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    void navigator.serviceWorker.register('/gioca/sw.js', { scope: '/gioca/', updateViaCache: 'none' }).catch(() => undefined);
  }
  return () => Promise.resolve();
}
