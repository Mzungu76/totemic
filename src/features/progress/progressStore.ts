/**
 * Punti, traguardi e cornici del giocatore, salvati nel browser. Ogni assegnazione ha una chiave: la stessa serie non conta due volte.
 */
import { useSyncExternalStore } from 'react';
import { BOT_DAILY_CAP, dailyPoints, MILESTONES, ONLINE_DAILY_CAP, seasonOf, seriesPoints, type Milestone, type SeriesKind } from '../../domain/progress/rules';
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
}

const KEY = 'makoka.progress.v1';
const EMPTY: Progress = { total: 0, seasons: {}, day: { date: '', bot: 0, online: 0 }, awarded: [], best: 0, claimed: [] };

const clean = (p: Partial<Progress> | null): Progress => ({
  total: Number.isFinite(p?.total) ? Math.max(0, p!.total as number) : 0,
  seasons: p?.seasons && typeof p.seasons === 'object' ? p.seasons : {},
  day: p?.day && typeof p.day.date === 'string' ? { date: p.day.date, bot: p.day.bot || 0, online: p.day.online || 0 } : { ...EMPTY.day },
  awarded: Array.isArray(p?.awarded) ? p!.awarded!.slice(-60) : [],
  best: Number.isFinite(p?.best) ? (p!.best as number) : 0,
  claimed: Array.isArray(p?.claimed) ? p!.claimed! : [],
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

/** Punti di una serie finita (contro un bot o online). Restituisce i punti davvero assegnati (0 se già contata o oltre il tetto). */
export function awardSeries(key: string, s: SeriesKind, won: boolean, bo3: boolean, dateKey: string): number {
  let p = getProgress();
  if (p.awarded.includes(key)) return 0;
  const day = p.day.date === dateKey ? p.day : { date: dateKey, bot: 0, online: 0 };
  const cap = s.kind === 'bot' ? BOT_DAILY_CAP : ONLINE_DAILY_CAP;
  const used = s.kind === 'bot' ? day.bot : day.online;
  const pts = Math.max(0, Math.min(seriesPoints(s, won, bo3), cap - used));
  p = add({ ...p, awarded: [...p.awarded, key], day: { ...day, [s.kind]: used + pts } }, pts, dateKey);
  save(p);
  return pts;
}

export interface DailyAward {
  points: number;
  milestone: Milestone | null;
}
/** Tentativo ufficiale del Makoka del giorno concluso: punti, serie più lunga e traguardo eventuale. */
export function awardDaily(dateKey: string, solved: boolean, stars: number, streak: number): DailyAward {
  let p = getProgress();
  const key = `daily-${dateKey}`;
  if (p.awarded.includes(key)) return { points: 0, milestone: null };
  let points = dailyPoints(solved, stars);
  let milestone: Milestone | null = null;
  if (solved) {
    milestone = MILESTONES.filter((m) => streak >= m.days && !p.claimed.includes(m.days)).pop() ?? null;
    const newly = MILESTONES.filter((m) => streak >= m.days && !p.claimed.includes(m.days));
    points += newly.reduce((a, m) => a + m.bonus, 0);
    p = { ...p, claimed: [...p.claimed, ...newly.map((m) => m.days)] };
  }
  p = add({ ...p, awarded: [...p.awarded, key], best: Math.max(p.best, streak) }, points, dateKey);
  save(p);
  return { points, milestone };
}

/** Cornice del profilo: il traguardo più alto raggiunto. */
export const frameOf = (best: number): Milestone | null => MILESTONES.filter((m) => best >= m.days).pop() ?? null;
