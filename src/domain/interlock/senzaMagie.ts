/**
 * Variante «senza Magie» (in prova dal 12/12/2026): Volo e Balzo come nel gioco ufficiale, niente Sonno né Rabbia. Le Lune non dipendono
 * l'una dall'altra (non ci sono Magie da tenere per dopo), quindi basta giocare bene ogni Luna.
 *
 * Gioco esatto: ricerca completa con memoria che si ferma alla prima mossa vincente, sul motore del laboratorio. A 4 teste una Luna intera
 * (apertura compresa) tocca circa 174 000 posizioni (5 s la prima volta); a 5 teste 8,6 milioni (6,5 minuti), troppe per il telefono: lì
 * il bot ragiona con la ricerca a tempo. La memoria resta tra una mossa e l'altra, quindi dopo la prima mossa il calcolo è quasi immediato.
 * Valutazione del 12/12/2026: con gioco perfetto vince sempre chi inizia la Luna (4 teste, come nel motore della valutazione).
 */
import { labApply, labMoves, type LabMove, type LabRules, type LabState } from '../../lab/engine';

/** Teste fino a cui si gioca esatto (a 5 il calcolo non sta nel tempo di una mossa). */
export const EXACT_MAX_HEADS = 4;
/** Posizioni oltre cui la memoria si svuota (174 000 bastano per una Luna a 4 teste). */
const MEMO_MAX = 1_500_000;

const memo = new Map<string, number>();
const keyOf = (s: LabState): string => `${s.perm.join('')}${s.o.join('')}${s.opening ? 'a' : 'g'}${s.cur}.${s.bz ?? 0}`;

type Limit = { until: number; nodes: number };
const TIMEOUT = new Error('tempo scaduto');

/** Valore esatto per chi muove: 1 vince, −1 perde, 0 patta (non dovrebbe capitare: la Luna finisce sempre). */
function value(rules: LabRules, s: LabState, lim: Limit, path: Set<string>): number {
  if (s.winner !== -1) return s.winner === s.cur ? 1 : -1;
  if (s.draw) return 0;
  const k = keyOf(s);
  const hit = memo.get(k);
  if (hit !== undefined) return hit;
  if (path.has(k)) return 0;
  if ((++lim.nodes & 1023) === 0 && performance.now() > lim.until) throw TIMEOUT;
  path.add(k);
  let best = -1;
  try {
    for (const m of labMoves(rules, s)) {
      const t = labApply(rules, s, m);
      const v = t.winner !== -1 ? (t.winner === s.cur ? 1 : -1) : t.cur === s.cur ? value(rules, t, lim, path) : -value(rules, t, lim, path);
      if (v > best) best = v;
      if (best === 1) break;
    }
  } finally {
    path.delete(k);
  }
  memo.set(k, best);
  return best;
}

/**
 * La mossa esatta, se il calcolo finisce entro `ms`: una mossa vincente (`win` true) oppure null se la posizione è persa o il tempo non
 * basta (allora il bot ragiona come sempre e resiste il più a lungo possibile). Fuori dal tempo i valori già trovati restano in memoria.
 */
export function senzaMagieExact(rules: LabRules, s: LabState, ms: number, rand: () => number): { move: LabMove; win: boolean } | null {
  if (s.o.length > EXACT_MAX_HEADS) return null;
  if (memo.size > MEMO_MAX) memo.clear();
  const lim: Limit = { until: performance.now() + ms, nodes: 0 };
  const ms_ = labMoves(rules, s);
  const wins: LabMove[] = [];
  try {
    for (const m of ms_) {
      const t = labApply(rules, s, m);
      const v = t.winner !== -1 ? (t.winner === s.cur ? 1 : -1) : t.cur === s.cur ? value(rules, t, lim, new Set()) : -value(rules, t, lim, new Set());
      if (v === 1) wins.push(m);
    }
  } catch (e) {
    if (e !== TIMEOUT) throw e;
    if (wins.length === 0) return null;
  }
  if (wins.length === 0) return null;
  return { move: wins[Math.floor(rand() * wins.length)], win: true };
}

/** Solo per i test: svuota la memoria. */
export const clearSenzaMagie = (): void => memo.clear();
