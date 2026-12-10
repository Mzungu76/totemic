/**
 * Regole del server dei giocatori, senza dipendenze dal Worker (così si provano con vitest):
 * bravura dopo una partita Tre Lune, giorni di costanza accettati, codici amico, bravura iniziale, attesa in coda di chi abbandona.
 */
import { applyScore, clampRating, START_RATING, type Bravura } from '../domain/progress/score';
import { SIGNUP_RATING_MAX } from './protocol';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Codice amico di sei caratteri (`rand` in [0,1)). */
export function newFriendCode(rand: () => number): string {
  let s = '';
  for (let i = 0; i < 6; i++) s += ALPHABET[Math.floor(rand() * ALPHABET.length) % ALPHABET.length];
  return s;
}

/** Bravura con cui parte un giocatore che si registra: quella del browser, ma non oltre SIGNUP_RATING_MAX. */
export function signupBravura(rating: unknown, games: unknown): Bravura {
  const r = typeof rating === 'number' && Number.isFinite(rating) ? Math.round(rating) : START_RATING;
  const g = typeof games === 'number' && Number.isFinite(games) ? Math.max(0, Math.min(1000, Math.round(games))) : 0;
  return { rating: Math.max(400, Math.min(SIGNUP_RATING_MAX, r)), games: g };
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const dayMs = (d: string) => Date.parse(`${d}T00:00:00Z`);

/** Dei giorni dichiarati dal browser si tengono solo quelli a un giorno da oggi (fusi orari): la costanza non si inventa. */
export function acceptDays(days: unknown, today: string): string[] {
  if (!Array.isArray(days)) return [];
  const t = dayMs(today);
  const out = new Set<string>();
  for (const d of days) if (typeof d === 'string' && DAY_RE.test(d) && Math.abs(dayMs(d) - t) <= 86_400_000) out.add(d);
  return [...out];
}

/** «AAAA-MM» del giorno e il primo giorno del mese dopo (per contare i giorni della stagione). */
export function seasonRange(today: string): { season: string; from: string; to: string } {
  const [y, m] = today.split('-').map(Number);
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  return { season: today.slice(0, 7), from: `${today.slice(0, 7)}-01`, to: `${ny}-${String(nm).padStart(2, '0')}-01` };
}

/** Punteggio di classifica della stagione: la sola bravura (la costanza è un parametro a parte). */
export const seasonScore = (rating: number): number => rating;

/**
 * Nuova bravura dei due posti dopo una partita Tre Lune vinta da `winner`.
 * `known` = bravura sul server (null se il posto non ha un account verificato: quel posto non cambia);
 * contro un avversario senza account si usa la bravura che ha dichiarato.
 */
export function rateMatch(known: (Bravura | null)[], declared: (number | undefined)[], winner: 0 | 1): (Bravura | null)[] {
  return [0, 1].map((i) => {
    const me = known[i];
    if (!me) return null;
    const o = 1 - i;
    const opp = known[o]?.rating ?? declared[o] ?? START_RATING;
    return applyScore(me, clampRating(opp), winner === i ? 1 : 0).next;
  });
}

/** Su quante delle ultime partite online si guarda chi abbandona. */
export const QUIT_WINDOW = 10;

/**
 * Attesa in più in «Trova avversario» per chi ha abbandonato `quits` delle ultime QUIT_WINDOW partite:
 * un abbandono capita (nessuna attesa), due fanno aspettare 30 secondi, tre o più un minuto.
 */
export function queueDelayMs(quits: number): number {
  if (quits >= 3) return 60_000;
  if (quits === 2) return 30_000;
  return 0;
}
