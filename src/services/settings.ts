import { readJSON, writeJSON } from './localStorage';

export type AnimationSpeed = 'normal' | 'fast' | 'instant';

export interface Settings {
  animationSpeed: AnimationSpeed;
  /** null = segui la preferenza di sistema prefers-reduced-motion. */
  reducedMotion: boolean | null;
  tutorialSeen: boolean;
  /** Mostra quanti scatti mancano all'allineamento del blocco scelto. */
  showStepsLeft: boolean;
  /** Breve vibrazione quando due teste si allineano e a fine partita. */
  vibration: boolean;
  lastPlayerName: string;
  /** Effetti sonori (annuncio di Caos e Ordine, tempo che scade). */
  sound: boolean;
  /** Musica di sottofondo (home e partita). */
  music: boolean;
}

const KEY = 'totem.settings.v1';

export const DEFAULT_SETTINGS: Settings = {
  animationSpeed: 'normal',
  reducedMotion: null,
  tutorialSeen: false,
  showStepsLeft: true,
  vibration: true,
  lastPlayerName: 'Tu',
  sound: true,
  music: true,
};

export function loadSettings(): Settings {
  return { ...DEFAULT_SETTINGS, ...readJSON<Partial<Settings>>(KEY, {}) };
}

export function saveSettings(s: Settings) {
  return writeJSON(KEY, s);
}

export function systemPrefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Durata di uno scatto di 60° in ms. */
export function stepDuration(s: Settings): number {
  const reduced = s.reducedMotion ?? systemPrefersReducedMotion();
  if (reduced || s.animationSpeed === 'instant') return 0;
  return s.animationSpeed === 'fast' ? 110 : 240;
}
