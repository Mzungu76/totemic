/**
 * Punti, traguardi e cornici del giocatore, salvati nel browser. Ogni assegnazione ha una chiave: la stessa serie non conta due volte.
 */
import { useSyncExternalStore } from 'react';
import { BOT_DAILY_CAP, dailyPoints, MILESTONES, ONLINE_DAILY_CAP, seasonOf, seriesPoints, type Milestone, type SeriesKind } from '../../domain/progress/rules';
import { applyScore, BOT_RATING, START_RATING, totalScore, type Bravura } from '../../domain/progress/score';
import { readJSON, writeJSON } from '../../services/localStorage';

export interface Progress {
  total: number;
  /** Punti per stagione («AAAA-MM»). */
  seasons: Record<string, number>;
  /** Punti già presi oggi da partite contro i bot e online (per i tetti giornalieri). */
  day: { date: string; bot: number; online: number };
  awarded: string[];
  /** Serie più lunga raggiunta (decide le cornici). */
  best: number;
  /** Traguardi già riscossi (il bonus si prende una volta sola). */
  claimed: number[];
  /** Bravura **ufficiale** (stile Elo): cambia solo con le serie al meglio di tre contro altri giocatori (online). Resta tra una stagione e l'altra. */
  rating: Bravura;
  /** Bravura **di allenamento** (simulata): cambia con le serie contro i bot e con il Makoka del giorno. Serve a capire a che punto si è, non conta in classifica. */
  training: Bravura;
  /** Giorni in cui si è giocato, per stagione (la costanza si azzera a ogni stagione). */
  active: Record<string, string[]>;
}

const KEY = 'makoka.progress.v1';
const EMPTY: Progress = { total: 0, seasons: {}, day: { date: '', bot: 0, online: 0 }, awarded: [], best: 0, claimed: [], rating: { rating: START_RATING, games: 0 }, training: { rating: START_RATING, games: 0 }, active: {} };

const bravuraOf = (b: Partial<Bravura> | null | undefined): Bravura | null => (b && Number.isFinite(b.rating) ? { rating: b.rating as number, games: Number.isFinite(b.games) ? (b.games as number) : 0 } : null);

const clean = (p: Partial<Progress> | null): Progress => ({
  total: Number.isFinite(p?.total) ? Math.max(0, p!.total as number) : 0,
  seasons: p?.seasons && typeof p.seasons === 'object' ? p.seasons : {},
  day: p?.day && typeof p.day.date === 'string' ? { date: p.day.date, bot: p.day.bot || 0, online: p.day.online || 0 } : { ...EMPTY.day },
  awarded: Array.isArray(p?.awarded) ? p!.awarded!.slice(-60) : [],
  best: Number.isFinite(p?.best) ? (p!.best as number) : 0,
  claimed: Array.isArray(p?.claimed) ? p!.claimed! : [],
  // dati salvati prima della separazione: la vecchia bravura veniva da bot e Makoka del giorno, quindi diventa quella di allenamento e quella ufficiale riparte da 1000
  rating: p?.training && p.rating && Number.isFinite(p.rating.rating) ? { rating: p.rating.rating, games: Number.isFinite(p.rating.games) ? p.rating.games : 0 } : { rating: START_RATING, games: 0 },
  training: bravuraOf(p?.training) ?? (p?.rating && !p.training ? bravuraOf(p.rating) : null) ?? { rating: START_RATING, games: 0 },
  active: p?.active && typeof p.active === 'object' ? p.active : {},
});

let cache: Progress | null = null;
const listeners = new Set<() => void>();
export const getProgress = (): Progress => (cache ??= clean(readJSON<Partial<Progress> | null>(KEY, null)));
function save(p: Progress): void {
  cache = p;
  writeJSON(KEY, p);
  listeners.forEach((l) => l());
}
/** Solo per i test: riparte da zero. */
export function resetProgress(): void {
  cache = null;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* niente */
  }
  listeners.forEach((l) => l());
}
export function useProgress(): Progress {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    getProgress,
    () => EMPTY,
  );
}

function add(p: Progress, points: number, dateKey: string): Progress {
  const season = seasonOf(dateKey);
  return { ...p, total: p.total + points, seasons: { ...p.seasons, [season]: (p.seasons[season] ?? 0) + points } };
}

/** Registra un risultato: aggiorna la bravura ufficiale (`official`: solo partite tra giocatori) o quella di allenamento, e, solo per le partite ufficiali, il giorno di gioco (la costanza). */
function rate(p: Progress, official: boolean, opp: number, score: number, dateKey: string, remote = false): { p: Progress; delta: number } {
  const { next: n, delta } = applyScore(official ? p.rating : p.training, opp, score);
  // con l'account la bravura ufficiale la decide il server: qui si calcola solo la variazione da mostrare
  const next = official && remote ? p.rating : n;
  // la costanza conta solo i giorni delle partite che valgono per la classifica (come sul server): non quelli contro gli spiriti
  const season = seasonOf(dateKey);
  const days = p.active[season] ?? [];
  const active = official ? { ...p.active, [season]: days.includes(dateKey) ? days : [...days, dateKey] } : p.active;
  return { p: { ...p, ...(official ? { rating: next } : { training: next }), active }, delta };
}

export interface SeriesAward {
  /** Punti esperienza (per i gradi). */
  points: number;
  /** Variazione della bravura. */
  delta: number;
}

/**
 * Serie finita (contro un bot o online): **solo il meglio di tre conta**, la partita singola non dà punti né Elo. Aggiorna la bravura (senza tetti: ci pensa l'Elo) e i punti esperienza (con i tetti giornalieri).
 * `oppRating` è il livello dell'avversario online; contro i bot si usa il loro livello fisso. Una serie conta una volta sola.
 */
export function awardSeries(key: string, s: SeriesKind, won: boolean, bo3: boolean, dateKey: string, oppRating = START_RATING, remote = false): SeriesAward {
  const unranked = s.kind === 'online' && s.ranked === false; // partita online che non vale per l'Elo: dà solo esperienza
  if (!bo3 && !unranked) return { points: 0, delta: 0 }; // punti ed Elo solo con le serie al meglio di tre: la partita singola contro gli spiriti è allenamento
  let p = getProgress();
  if (p.awarded.includes(key)) return { points: 0, delta: 0 };
  const day = p.day.date === dateKey ? p.day : { date: dateKey, bot: 0, online: 0 };
  const cap = s.kind === 'bot' ? BOT_DAILY_CAP : ONLINE_DAILY_CAP;
  const used = s.kind === 'bot' ? day.bot : day.online;
  const pts = Math.max(0, Math.min(seriesPoints(s, won, bo3), cap - used));
  p = add({ ...p, awarded: [...p.awarded, key], day: { ...day, [s.kind]: used + pts } }, pts, dateKey);
  if (unranked) {
    save(p); // niente bravura e niente giorno di costanza
    return { points: pts, delta: 0 };
  }
  const r = rate(p, s.kind === 'online', s.kind === 'bot' ? BOT_RATING[Math.max(0, Math.min(3, s.level))] : oppRating, won ? 1 : 0, dateKey, remote);
  save(r.p);
  return { points: pts, delta: r.delta };
}

export interface DailyAward {
  points: number;
  milestone: Milestone | null;
  delta: number;
}
/** Tentativo ufficiale del Makoka del giorno concluso: punti, serie più lunga e traguardo eventuale. */
export function awardDaily(dateKey: string, solved: boolean, stars: number, streak: number, level = 1): DailyAward {
  let p = getProgress();
  const key = `daily-${dateKey}`;
  if (p.awarded.includes(key)) return { points: 0, milestone: null, delta: 0 };
  let points = dailyPoints(solved, stars);
  let milestone: Milestone | null = null;
  if (solved) {
    milestone = MILESTONES.filter((m) => streak >= m.days && !p.claimed.includes(m.days)).pop() ?? null;
    const newly = MILESTONES.filter((m) => streak >= m.days && !p.claimed.includes(m.days));
    points += newly.reduce((a, m) => a + m.bonus, 0);
    p = { ...p, claimed: [...p.claimed, ...newly.map((m) => m.days)] };
  }
  p = add({ ...p, awarded: [...p.awarded, key], best: Math.max(p.best, streak) }, points, dateKey);
  // il Makoka del giorno è un allenamento: non cambia la bravura (né quella ufficiale né quella di allenamento); conta solo come giorno attivo
  void level;
  const season = seasonOf(dateKey);
  const days = p.active[season] ?? [];
  save({ ...p, active: { ...p.active, [season]: days.includes(dateKey) ? days : [...days, dateKey] } });
  return { points, milestone, delta: 0 };
}

/** La bravura ufficiale arrivata dal server (con l'account è lui a deciderla). */
export function setOfficialRating(b: Bravura): void {
  const p = getProgress();
  if (p.rating.rating === b.rating && p.rating.games === b.games) return;
  save({ ...p, rating: { rating: b.rating, games: b.games } });
}

/** Cornice del profilo: il traguardo più alto raggiunto. */
export const frameOf = (best: number): Milestone | null => MILESTONES.filter((m) => best >= m.days).pop() ?? null;

/** Punteggio di classifica del giocatore nella stagione: bravura più costanza. */
export const myScore = (p: Progress, season: string): number => totalScore(p.rating, (p.active[season] ?? []).length);

/** Testo del messaggio dopo una serie: variazione della bravura e punti esperienza. */
export function awardMessage(points: number, delta: number, training = false): string {
  const b = `${training ? 'Allenamento' : 'Bravura'} ${delta >= 0 ? '+' : ''}${delta}`;
  return points > 0 ? `${b} · +${points} esperienza` : b;
}
