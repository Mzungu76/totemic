/**
 * Bot delle partite senza Magie (regole attuali e «variante libera»), ricalibrato il 12/12/2026.
 *
 * Valore esatto delle posizioni dove c'è (`senzaTables.ts`: tutta la Luna a 4 e 5 teste; a 6 teste i finali, se caricati), altrimenti
 * ricerca a profondità crescente fino al tempo del livello che si ferma sulle posizioni già note. Con una posizione persa il bot gioca la
 * mossa che lascia all'avversario la frazione più piccola di risposte vincenti: la più difficile da punire.
 *
 * Difficoltà: un solo numero per livello, la probabilità di sbagliare una mossa (`SENZA_ERR`): con quella probabilità il bot gioca una
 * mossa a caso tra quelle legali, altrimenti la migliore che trova. Il livello conta anche nel tempo di ricerca (6 teste).
 */
import { labApply, labMoves, type LabMove, type LabRules, type LabState } from '../../lab/engine';
import { senzaTable, senzaWins } from './senzaTables';
import { endgameWins } from './senzaEndgame';

/** Probabilità di una mossa a caso, per livello (Lepre, Fiume, Falco, Luna Grigia). */
export const SENZA_ERR = [0.25, 0.12, 0.05, 0] as const;

const pick = <T,>(xs: readonly T[], rand: () => number): T => xs[Math.floor(rand() * xs.length)];

/** Valore esatto per chi muove in `s` (true vince), se noto. */
export function knownWins(s: LabState, libera: boolean): boolean | null {
  const n = s.o.length;
  const t = senzaTable(n, libera);
  if (t) return senzaWins(t, s);
  return endgameWins(s, libera);
}

/** Valore di `t` (il risultato di una mossa di chi muoveva in `s`) per chi ha mosso: 1 vince, −1 perde, null non noto. */
function childValue(s: LabState, t: LabState, libera: boolean): number | null {
  if (t.winner !== -1) return t.winner === s.cur ? 1 : -1;
  const k = knownWins(t, libera);
  if (k === null) return null;
  return (t.cur === s.cur) === k ? 1 : -1;
}

type Limit = { until: number; nodes: number };
const TIMEOUT = new Error('tempo scaduto');
const keyOf = (s: LabState): string => `${s.perm.join('')}${s.o.join('')}${s.cur}.${s.bz ?? 0}`;

/** Negamax a profondità `d` per chi muove in `s`: 1 / −1 esatti, valori intermedi = stima (0 = non so). */
function negamax(rules: LabRules, s: LabState, d: number, libera: boolean, memo: Map<string, number>, lim: Limit): number {
  if (s.winner !== -1) return s.winner === s.cur ? 1 : -1;
  const k = knownWins(s, libera);
  if (k !== null) return k ? 1 : -1;
  if (d <= 0) return 0;
  const mk = `${keyOf(s)}:${d}`;
  const hit = memo.get(mk);
  if (hit !== undefined) return hit;
  if ((++lim.nodes & 255) === 0 && performance.now() > lim.until) throw TIMEOUT;
  let best = -1;
  let sum = 0;
  let cnt = 0;
  for (const m of labMoves(rules, s)) {
    const t = labApply(rules, s, m);
    const v = t.winner !== -1 ? (t.winner === s.cur ? 1 : -1) : t.cur === s.cur ? negamax(rules, t, d - 1, libera, memo, lim) : -negamax(rules, t, d - 1, libera, memo, lim);
    if (v === 1) {
      best = 1;
      break;
    }
    sum += v;
    cnt++;
    if (v > best) best = v;
  }
  // nessuna vittoria sicura: tra le mosse incerte conta anche quante risposte restano perdenti per l'avversario (media)
  const out = best === 1 ? 1 : best === -1 ? -1 : Math.max(-0.99, Math.min(0.99, 0.7 * best + 0.3 * (cnt ? sum / cnt : 0)));
  memo.set(mk, out);
  return out;
}

/** Frazione di risposte vincenti dell'avversario dopo `t` (1 se non si sa): più è piccola, più è facile che sbagli. */
function trap(rules: LabRules, t: LabState, libera: boolean): number {
  if (t.winner !== -1) return 1;
  const rs = labMoves(rules, t);
  if (!rs.length) return 1;
  let w = 0;
  for (const r of rs) {
    const v = childValue(t, labApply(rules, t, r), libera);
    if (v === null || v === 1) w++;
  }
  return w / rs.length;
}

/**
 * La mossa del bot. `ms`: tempo massimo di ricerca (conta solo dove le tabelle non bastano). `libera`: variante libera (tabelle diverse;
 * le regole del laboratorio in `rules` devono essere quelle della stessa variante).
 */
export function senzaBotMove(rules: LabRules, s: LabState, level: number, rand: () => number, ms: number, libera: boolean): LabMove {
  const moves = labMoves(rules, s);
  if (moves.length === 0) throw new Error('Nessuna mossa');
  if (moves.length === 1) return moves[0];
  const L = Math.max(0, Math.min(3, level));
  if (rand() < SENZA_ERR[L]) return pick(moves, rand);
  const lim: Limit = { until: performance.now() + ms, nodes: 0 };
  const memo = new Map<string, number>();
  const children = moves.map((m) => labApply(rules, s, m));
  // valore di ogni mossa: prima quello esatto (tabelle), poi la ricerca a profondità crescente
  let vals = children.map((t) => childValue(s, t, libera));
  if (vals.some((v) => v === null)) {
    let last: number[] = vals.map((v) => v ?? 0);
    for (let d = 1; d <= 40; d++) {
      try {
        const cur = children.map((t, i) => (vals[i] !== null ? vals[i]! : t.cur === s.cur ? negamax(rules, t, d - 1, libera, memo, lim) : -negamax(rules, t, d - 1, libera, memo, lim)));
        last = cur;
        if (cur.some((v) => v === 1) || cur.every((v) => v === -1 || v === 1)) break;
      } catch (e) {
        if (e !== TIMEOUT) throw e;
        break;
      }
      if (performance.now() > lim.until) break;
    }
    vals = last;
  }
  const v = vals as number[];
  const top = Math.max(...v);
  if (top === 1) {
    // vincere subito se si può; altrimenti una qualunque delle mosse vincenti
    const now = moves.filter((_, i) => children[i].winner === s.cur);
    return now.length ? pick(now, rand) : pick(moves.filter((_, i) => v[i] === 1), rand);
  }
  if (top === -1) {
    // posizione persa: la mossa più difficile da punire
    const tr = children.map((t) => trap(rules, t, libera));
    const lo = Math.min(...tr);
    return pick(moves.filter((_, i) => tr[i] === lo), rand);
  }
  return pick(moves.filter((_, i) => v[i] === top), rand);
}
