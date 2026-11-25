/**
 * Installazione dell'app (PWA). Su Android/Chrome il browser manda `beforeinstallprompt`: lo teniamo da parte e lo
 * mostriamo quando l'utente tocca «Installa l'app». Su iPhone/iPad non esiste un pulsante vero: si spiega il gesto
 * (Condividi → Aggiungi alla schermata Home). Se l'app è già installata o aperta come app, il pulsante non compare.
 */
import { useSyncExternalStore } from 'react';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const isStandalone = (): boolean => {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia?.('(display-mode: standalone)').matches === true || nav.standalone === true;
};

const isIos = (): boolean => typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent) && !(window as unknown as { MSStream?: unknown }).MSStream;

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    deferred = null;
    emit();
  });
}

/** 'prompt' = si può installare con un tocco; 'ios' = serve il gesto da Safari; null = non serve o non si può. */
export type InstallKind = 'prompt' | 'ios' | null;

const snapshot = (): InstallKind => {
  if (installed || isStandalone()) return null;
  if (deferred) return 'prompt';
  if (isIos()) return 'ios';
  return null;
};

export function useInstallKind(): InstallKind {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    snapshot,
    () => null,
  );
}

/** Mostra la finestra di installazione del browser; vero se l'utente accetta. */
export async function promptInstall(): Promise<boolean> {
  const ev = deferred;
  if (!ev) return false;
  await ev.prompt();
  const choice = await ev.userChoice.catch(() => ({ outcome: 'dismissed' as const }));
  deferred = null;
  emit();
  return choice.outcome === 'accepted';
}
