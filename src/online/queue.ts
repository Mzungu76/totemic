/**
 * La scelta dell'avversario nella coda: stesse scelte (altezza e modalità) e bravura vicina. La fascia accettata si allarga
 * con l'attesa (`searchWindow`); tra più candidati vince il più vicino, a parità chi aspetta da più tempo.
 */
import { searchWindow } from './protocol';

export interface QueueEntry {
  key: string;
  rating: number;
  /** Da quando cerca (ms): di solito l'ingresso in coda; nel futuro per chi deve aspettare perché ha abbandonato molte partite. */
  at: number;
}

/** Possono giocare insieme adesso? (Chi deve ancora aspettare non si accoppia.) */
export const compatible = (a: QueueEntry, b: QueueEntry, now: number): boolean =>
  a.key === b.key && now >= a.at && now >= b.at && Math.abs(a.rating - b.rating) <= Math.max(searchWindow(now - a.at), searchWindow(now - b.at));

/** Il miglior avversario per `me` tra chi aspetta (indice in `others`), o −1. */
export function pickOpponent(me: QueueEntry, others: readonly QueueEntry[], now: number): number {
  let best = -1;
  for (let i = 0; i < others.length; i++) {
    const o = others[i];
    if (!compatible(me, o, now)) continue;
    if (best < 0) {
      best = i;
      continue;
    }
    const b = others[best];
    const d = Math.abs(o.rating - me.rating) - Math.abs(b.rating - me.rating);
    if (d < 0 || (d === 0 && o.at < b.at)) best = i;
  }
  return best;
}

/** Le coppie da formare tra chi aspetta (indici), cominciando da chi aspetta da più tempo. */
export function pairAll(list: readonly QueueEntry[], now: number): [number, number][] {
  const order = list.map((_, i) => i).sort((a, b) => list[a].at - list[b].at);
  const used = new Set<number>();
  const out: [number, number][] = [];
  for (const i of order) {
    if (used.has(i)) continue;
    const rest = order.filter((j) => j !== i && !used.has(j));
    const k = pickOpponent(list[i], rest.map((j) => list[j]), now);
    if (k < 0) continue;
    const j = rest[k];
    used.add(i).add(j);
    out.push([i, j]);
  }
  return out;
}
