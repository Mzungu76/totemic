import { readJSON, writeJSON } from './localStorage';

export type AnimationSpeed = 'normal' | 'fast' | 'instant';

export interface Settings {
  animationSpeed: AnimationSpeed;
  /** null = segui la preferenza di sistema prefers-reduced-motion. */
  reducedMotion: boolean | null;
  /** «Come si gioca» è già stato mostrato (la prima apertura porta ai livelli una volta sola). */
  tutorialSeen: boolean;
  /** Livelli di «Come si gioca» vinti (1..4). */
  learnDone: number[];
  /** Il livello più avanti che si può giocare (1..4): si apre il successivo dopo una vittoria o con «Passa lo stesso». */
  learnOpen: number;
  /** Mostra quanti scatti mancano all'allineamento del blocco scelto. */
  showStepsLeft: boolean;
  /** Breve vibrazione quando due teste si allineano e a fine partita. */
  vibration: boolean;
  lastPlayerName: string;
  /** Effetti sonori (tempo che scade, turno). */
  sound: boolean;
  /** Musica di sottofondo (home e partita). */
  music: boolean;
}

const KEY = 'totem.settings.v1';

export const DEFAULT_SETTINGS: Settings = {
  animationSpeed: 'normal',
  reducedMotion: null,
  tutorialSeen: false,
  learnDone: [],
  learnOpen: 1,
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
