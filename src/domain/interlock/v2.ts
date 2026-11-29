/**
 * «Versione torneo 2»: bot dell'Ordine. Le regole (Rabbia con un vicino, Paura con la testa bloccata) vivono solo in `sleep.ts`:
 * il bot cerca con il motore stesso (`sleepMoves` / `applySleepMove`), a profondità limitata e con un tetto ai nodi, quindi non può
 * mai giocare una mossa che il motore non accetta. Il Caos è gestito da `opening.ts`.
 */
import type { IMove, IState } from './model';
import { applySleepMove, sleepMoves } from './sleep';

/** Mezzi turni di ricerca per livello: Facile gioca a caso. */
const DEPTH = [0, 2, 3, 5] as const;
/** Nodi massimi per decisione: tengono breve il pensiero anche con molte mosse. */
const NODE_CAP = [0, 4_000, 20_000, 90_000] as const;

const keyOf = (st: IState): string => `${st.o.join('')}|${st.current}|${JSON.stringify(st.sleep)}`;

/** Valore per chi deve muovere: 1 = vince di sicuro entro `d` mezzi turni, −1 = perde di sicuro, 0 = non si sa. */
function makeSearch(cap: number) {
  let nodes = 0;
  const memo = new Map<string, number>();
  const val = (st: IState, d: number): number => {
    const k = `${keyOf(st)}#${d}`;
    const hit = memo.get(k);
    if (hit !== undefined) return hit;
    if (nodes > cap) return 0;
    nodes++;
    const mv = sleepMoves(st);
    if (!mv.length) return 0;
    let allLose = true;
    let r: number | null = null;
    for (const m of mv) {
      const next = applySleepMove(st, m);
      const v = next.over ? (next.winner === st.current ? 1 : -1) : d <= 1 ? 0 : -val(next, d - 1);
      if (v === 1) {
        r = 1;
        break;
      }
      if (v !== -1) allLose = false;
    }
    const out = r ?? (allLose ? -1 : 0);
    if (nodes <= cap) memo.set(k, out);
    return out;
  };
  return { val, reached: () => nodes > cap };
}

/** Mossa del bot nell'Ordine della versione torneo 2 (livelli 0–3). */
export function botV2Move(state: IState, level: number, rand: () => number): IMove {
  const all = sleepMoves(state);
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const rots = all.filter((m) => m.steps > 0);
  const lv = Math.min(Math.max(level, 0), DEPTH.length - 1);
  if (lv === 0) {
    const effects = all.filter((m) => m.steps <= 0);
    return effects.length && rots.length && rand() < 0.12 ? pick(effects) : pick(rots.length ? rots : all);
  }
  const S = makeSearch(NODE_CAP[lv]);
  const scored = all.map((m) => {
    const next = applySleepMove(state, m);
    const v = next.over ? (next.winner === state.current ? 1 : -1) : -S.val(next, DEPTH[lv] - 1);
    return { m, v };
  });
  const best = Math.max(...scored.map((x) => x.v));
  const top = scored.filter((x) => x.v === best).map((x) => x.m);
  // a parità si preferisce girare: gli effetti si tengono per quando servono
  const topRots = top.filter((m) => m.steps > 0);
  return pick(topRots.length ? topRots : top);
}
