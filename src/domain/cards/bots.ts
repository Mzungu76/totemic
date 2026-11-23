/**
 * Bot per la variante a carte: informazione nascosta (le mani degli altri non si vedono).
 *  L1 casuale · L2 euristica tattica · L3/L4 Monte Carlo con determinizzazione: campionano
 *  mani e mazzo compatibili con ciò che il bot vede e giocano partite fino alla fine.
 * Nessun bot legge le mani altrui né l'ordine del mazzo.
 */
import { allLocked, locksFromOrientations, runRotation } from '../rules/kernel';
import { NUM_HEADS, cloneState, handTotal, nextRand, randInt, shuffleInPlace, type Action, type CState } from './model';
import { applyAction, legalActions, openLinks, remainingSteps, taxFor } from './rules';

export interface Rand {
  rng: number;
}

export type Bot = (s: CState, r: Rand) => Action;

/** Stima del rischio di lasciare all'avversario un Totem quasi chiuso. */
function threat(o: readonly number[]): number {
  const open = openLinks(o);
  const R = remainingSteps(o);
  if (open === 1) return R <= 4 ? 12 : R <= 6 ? 6 : 1;
  if (open === 2) return R <= 5 ? 8 : R <= 8 ? 3 : 0.5;
  return 0;
}

interface Scored {
  a: Action;
  score: number;
}

/** Punteggio tattico di ogni azione legale (senza guardare le mani altrui). */
export function scoreActions(s: CState, actions: readonly Action[]): Scored[] {
  const locked = locksFromOrientations(s.o);
  const lockedCount = locked.filter(Boolean).length;
  const R0 = remainingSteps(s.o);
  const total = handTotal(s.hands[s.current]);
  return actions.map((a) => {
    switch (a.kind) {
      case 'move': {
        const pos = s.order.indexOf(a.head);
        const tax = taxFor(s, a.head);
        const r = runRotation(s.o, locked, pos, a.steps);
        if (allLocked(r.locked)) return { a, score: 1000 };
        return { a, score: 1.2 * a.steps + 5 * r.newLinks.length - 0.5 * (1 + a.steps + tax) - threat(r.orientations) };
      }
      case 'swap': {
        const pos = s.order.indexOf(a.head);
        const q = pos + a.dir;
        const o2 = s.o.slice();
        [o2[pos], o2[q]] = [o2[q], o2[pos]];
        const l2 = locksFromOrientations(o2);
        if (allLocked(l2)) return { a, score: 1000 };
        const gained = l2.filter(Boolean).length - lockedCount;
        return { a, score: 5 * gained + 0.8 * (R0 - remainingSteps(o2)) - 1.5 - 0.5 * taxFor(s, a.head) - threat(o2) };
      }
      case 'draw':
        return { a, score: (s.rules.handSize - total) * 1.0 - 1.2 };
      case 'end':
        return { a, score: 0.3 };
      default:
        return { a, score: 0 };
    }
  });
}

export function heuristicBot(noise = 0.3): Bot {
  return (s, r) => {
    const sc = scoreActions(s, legalActions(s));
    let best = sc[0];
    let bestV = -Infinity;
    for (const x of sc) {
      const v = x.score + nextRand(r) * noise;
      if (v > bestV) {
        bestV = v;
        best = x;
      }
    }
    return best.a;
  };
}

/** Cucciolo: azione casuale con carte-scatto casuali. */
export const randomBot: Bot = (s, r) => {
  const acts = legalActions(s);
  const a = acts[randInt(r, acts.length)];
  if (a.kind !== 'move' && a.kind !== 'swap') return a;
  const hand = s.hands[s.current].slice();
  hand[a.head] -= a.kind === 'move' ? 1 : s.rules.swapSetSize;
  const tax = taxFor(s, a.head);
  const need = (a.kind === 'move' ? a.steps : 0) + tax;
  const spend = new Array<number>(NUM_HEADS).fill(0);
  let left = need;
  if (left > 0 && tax > 0 && s.rules.taxKind === 'same') {
    hand[a.head]--;
    spend[a.head]++;
    left--;
  }
  const pool: number[] = [];
  for (let h = 0; h < NUM_HEADS; h++) for (let c = 0; c < hand[h]; c++) pool.push(h);
  shuffleInPlace(pool, r);
  for (let i = 0; i < left; i++) spend[pool[i]]++;
  return { ...a, spend };
};

/** Mani e mazzo compatibili con ciò che `me` vede: ricampiona le carte nascoste. */
export function determinize(s: CState, me: number, r: Rand): CState {
  const t = cloneState(s);
  // Il pool delle carte nascoste (mazzo + mani altrui) è costruito per CONTEGGI in ordine di testa:
  // il risultato non dipende da come le carte sono distribuite tra mazzo e mani avversarie né
  // dall'ordine del mazzo, quindi il bot non può trarne informazione.
  const counts = new Array<number>(NUM_HEADS).fill(0);
  for (const h of t.deck) counts[h]++;
  for (let p = 0; p < t.players; p++) {
    if (p === me) continue;
    for (let h = 0; h < NUM_HEADS; h++) counts[h] += t.hands[p][h];
  }
  const pool: number[] = [];
  for (let h = 0; h < NUM_HEADS; h++) for (let c = 0; c < counts[h]; c++) pool.push(h);
  shuffleInPlace(pool, r);
  for (let p = 0; p < t.players; p++) {
    if (p === me) continue;
    const size = handTotal(t.hands[p]);
    t.hands[p].fill(0);
    for (let i = 0; i < size; i++) t.hands[p][pool.pop()!]++;
  }
  t.deck = pool;
  t.rng = Math.floor(nextRand(r) * 4294967296) >>> 0;
  return t;
}

function rollout(start: CState, r: Rand, noise: number, maxDecisions = 600): CState {
  const policy = heuristicBot(noise);
  let s = start;
  let n = 0;
  while (!s.over && n++ < maxDecisions) s = applyAction(s, policy(s, r));
  return s;
}

export interface McOptions {
  /** Mondi campionati (determinizzazioni) per ogni scelta. */
  worlds: number;
  /** Azioni candidate esaminate: le migliori per euristica, più pesca e fine turno. */
  topK: number;
  rolloutNoise?: number;
}

export function monteCarloBot(opt: McOptions): Bot {
  return (s, r) => {
    const legal = legalActions(s);
    if (legal.length === 1) return legal[0];
    const sc = scoreActions(s, legal).sort((a, b) => b.score - a.score);
    if (sc[0].score >= 1000) return sc[0].a; // vittoria immediata
    const cand: Action[] = sc.slice(0, opt.topK).map((x) => x.a);
    for (const x of sc) if ((x.a.kind === 'draw' || x.a.kind === 'end') && !cand.includes(x.a)) cand.push(x.a);
    const me = s.current;
    const wins = new Array<number>(cand.length).fill(0);
    for (let w = 0; w < opt.worlds; w++) {
      const world = determinize(s, me, r);
      for (let i = 0; i < cand.length; i++) {
        const end = rollout(applyAction(world, cand[i]), r, opt.rolloutNoise ?? 0.5);
        if (end.winner === me) wins[i]++;
      }
    }
    let best = 0;
    let bestV = -1;
    for (let i = 0; i < cand.length; i++) {
      const v = wins[i] + nextRand(r) * 0.01;
      if (v > bestV) {
        bestV = v;
        best = i;
      }
    }
    return cand[best];
  };
}

export const CARD_BOTS: Record<number, { name: string; make: () => Bot }> = {
  1: { name: 'Cucciolo', make: () => randomBot },
  2: { name: 'Esploratore', make: () => heuristicBot(0.3) },
  3: { name: 'Stratega', make: () => monteCarloBot({ worlds: 6, topK: 4 }) },
  4: { name: 'Sciamano', make: () => monteCarloBot({ worlds: 20, topK: 6 }) },
  5: { name: 'Maestro', make: () => monteCarloBot({ worlds: 60, topK: 8, rolloutNoise: 0.35 }) },
};
