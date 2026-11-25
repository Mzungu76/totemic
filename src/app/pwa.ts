/**
 * Registrazione del service worker (vite-plugin-pwa, modalità "prompt"):
 * l'aggiornamento non viene mai applicato da solo, così una partita in corso
 * non si interrompe. La partita è comunque salvata dopo ogni mossa.
 */
type Listener = (apply: () => void) => void;
let listener: Listener | null = null;
let pendingApply: (() => void) | null = null;

export function onUpdateAvailable(l: Listener) {
  listener = l;
  if (pendingApply) l(pendingApply);
}

export async function registerServiceWorker() {
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) return;
  try {
    const { registerSW } = await import('virtual:pwa-register');
    const update = registerSW({
      onNeedRefresh() {
        pendingApply = () => update(true);
        listener?.(pendingApply);
      },
    });
  } catch {
    /* PWA non disponibile: l'app funziona comunque online */
  }
}
