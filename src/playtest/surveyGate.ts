/**
 * Playtest (solo build dei tester): il questionario dovuto e il «cancello» prima di ogni nuova partita.
 * Un solo stato per tutta l'app: il foglio del questionario (Survey.tsx, montato da shell.tsx) si apre con `openSurvey()`.
 * `surveyGate()` si chiama prima di iniziare una partita (allenamento, coda, stanza, rivincita): se c'è un questionario dovuto apre il
 * foglio e risponde `false`; senza rete risponde `true` (l'app non sa se è dovuto: il server lo controlla per coda e stanze).
 */
import { useSyncExternalStore } from 'react';
import type { Answer, Item, SurveyId } from './surveys';

export interface Due {
  survey: SurveyId;
  version: number;
  title: string;
  intro: string;
  context: string;
  played: number;
  afterGame: number;
  items: Item[];
  draft: Record<string, Answer>;
}

interface GateState {
  due: Due | null;
  open: boolean;
  /** Una partita appena finita ha fatto scattare il questionario: la scheda di fine lo propone con un invito, senza aprirlo di scatto. */
  invite: boolean;
}

let state: GateState = { due: null, open: false, invite: false };
const listeners = new Set<() => void>();
const set = (next: Partial<GateState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

/** Chiede al server se c'è un questionario dovuto (null anche senza rete). */
export async function refreshSurvey(f: typeof fetch = fetch): Promise<Due | null> {
  try {
    const r = await f('/api/pt/survey', { cache: 'no-store' });
    if (!r.ok) return state.due;
    const { due } = (await r.json()) as { due: Due | null };
    set({ due, open: due ? state.open : false, invite: due ? state.invite : false });
    return due;
  } catch {
    return state.due;
  }
}

export const openSurvey = () => set({ open: true });
export const closeSurvey = () => set({ open: false });

/** Prima di una nuova partita: con un questionario dovuto apre il foglio e risponde `false`. */
export async function surveyGate(f: typeof fetch = fetch): Promise<boolean> {
  const due = await refreshSurvey(f);
  if (due) set({ open: true });
  return !due;
}

/**
 * A fine partita: se è scattato un questionario NON si apre da solo (comparirebbe di scatto sopra la partita appena finita): si segna che c'è
 * da proporlo e la scheda di fine partita mostra un invito («Compila ora»). Il foglio si apre quando il giocatore lo chiede, oppure quando
 * prova a iniziare un'altra partita (`surveyGate`). La partita online la scrive la stanza: si riprova un paio di volte.
 */
export async function surveyAfterGame(tries = 3, waitMs = 1200): Promise<void> {
  for (let i = 0; i < tries; i++) {
    if (await refreshSurvey()) return set({ invite: true });
    await new Promise((r) => setTimeout(r, waitMs));
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useSurveyGate(): { due: Due | null; open: boolean; invite: boolean; show: () => void } {
  const s = useSyncExternalStore(subscribe, () => state);
  return { due: s.due, open: s.open, invite: s.invite, show: openSurvey };
}
