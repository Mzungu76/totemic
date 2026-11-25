import { allLocked, groupBounds, isAnchoredBounds, locksFromOrientations, runRotation, stepsToAlignment } from '../rules/kernel';
import { NUM_HEADS, cloneState, drawUpTo, handTotal, randInt, type Action, type CState } from './model';

/** Costo in carte di una mossa o di uno scambio, oltre al «nucleo» (prima testa / tris). */
export function taxFor(s: CState, head: number): number {
  return s.rules.die === 'tax' && s.die === head ? s.rules.taxCards : 0;
}

/** Blocco «singolo»: nessuno dei due collegamenti adiacenti è permanente. */
export function isSingle(locked: readonly boolean[], pos: number): boolean {
  return !locked[pos] && (pos === NUM_HEADS - 1 || !locked[pos + 1]);
}

/** Tutte le azioni legali del giocatore di turno. Le carte-scatto si scelgono in applyAction. */
export function legalActions(s: CState): Action[] {
  if (s.over) return [];
  const p = s.current;
  const hand = s.hands[p];
  const total = handTotal(hand);
  const locked = locksFromOrientations(s.o);
  const out: Action[] = [];

  for (let pos = 0; pos < NUM_HEADS; pos++) {
    const head = s.order[pos];
    const [lo] = groupBounds(locked, pos);
    if (isAnchoredBounds(locked, lo) || hand[head] < 1) continue;
    const hmax = stepsToAlignment(s.o, locked, pos);
    const tax = taxFor(s, head);
    if (tax > 0 && s.rules.taxKind === 'same' && hand[head] < 1 + tax) continue;
    for (let k = 1; k <= hmax; k++) {
      if (1 + k + tax > total) break;
      out.push({ kind: 'move', head, steps: k });
    }
  }

  const set = s.rules.swapSetSize;
  if (set > 0) {
    for (let pos = 0; pos < NUM_HEADS; pos++) {
      const head = s.order[pos];
      if (hand[head] < set || !isSingle(locked, pos)) continue;
      const tax = taxFor(s, head);
      if (set + tax > total) continue;
      if (tax > 0 && s.rules.taxKind === 'same' && hand[head] < set + tax) continue;
      for (const dir of [1, -1] as const) {
        const q = pos + dir;
        if (q < 0 || q >= NUM_HEADS || !isSingle(locked, q)) continue;
        out.push({ kind: 'swap', head, dir });
      }
    }
  }

  if (s.acted) out.push({ kind: 'end' });
  else if (total < s.rules.handSize) out.push({ kind: 'draw' });
  else if (out.length === 0) out.push({ kind: 'mulligan' });
  return out;
}

/**
 * Valore di una carta per decidere cosa spendere come scatto: si tengono le teste di blocchi
 * ancora mobili e le coppie/tris (servono per i tris di spostamento).
 */
function keepValue(s: CState, hand: readonly number[], head: number, movable: readonly boolean[]): number {
  let v = movable[head] ? 2 : 0;
  if (s.rules.swapSetSize > 0 && hand[head] >= 2) v += 1.5;
  return v - hand[head] * 0.01;
}

/** Sceglie `need` carte da spendere come scatti (o tassa), tenendo le più utili. */
export function autoSpend(s: CState, p: number, hand: number[], need: number, forced?: number): number[] {
  const locked = locksFromOrientations(s.o);
  const movable = new Array<boolean>(NUM_HEADS).fill(false);
  for (let pos = 0; pos < NUM_HEADS; pos++) {
    const [lo] = groupBounds(locked, pos);
    movable[s.order[pos]] = !isAnchoredBounds(locked, lo);
  }
  const spend = new Array<number>(NUM_HEADS).fill(0);
  void p;
  let left = need;
  if (forced !== undefined && left > 0) {
    // Tassa «stessa testa»: la prima carta spesa è della testa del dado.
    hand[forced]--;
    spend[forced]++;
    left--;
  }
  while (left > 0) {
    let best = -1;
    let bestV = Infinity;
    for (let h = 0; h < NUM_HEADS; h++) {
      if (hand[h] <= 0) continue;
      const v = keepValue(s, hand, h, movable);
      if (v < bestV) {
        bestV = v;
        best = h;
      }
    }
    if (best < 0) break;
    hand[best]--;
    spend[best]++;
    left--;
  }
  return spend;
}

function discardCards(s: CState, counts: readonly number[]): void {
  for (let h = 0; h < NUM_HEADS; h++) s.discard[h] += counts[h];
}

function nextTurn(s: CState): void {
  s.current = (s.current + 1) % s.players;
  s.turn++;
  s.acted = false;
  if (s.turn >= s.rules.maxTurns) {
    s.over = 'draw';
    return;
  }
  if (s.rules.die === 'tax' && (s.rules.dieScope === 'turn' || s.turn % s.players === 0)) s.die = randInt(s, NUM_HEADS);
}

/** Applica un'azione e restituisce un NUOVO stato. Lancia se l'azione non è legale. */
export function applyAction(prev: CState, a: Action): CState {
  const s = cloneState(prev);
  const p = s.current;
  const hand = s.hands[p];
  const set = s.rules.swapSetSize;

  if (a.kind === 'draw') {
    if (s.acted || handTotal(hand) >= s.rules.handSize) throw new Error('Pesca non consentita');
    drawUpTo(s, p, s.rules.handSize);
    s.stats.draws++;
    nextTurn(s);
    return s;
  }
  if (a.kind === 'end') {
    if (!s.acted) throw new Error('Non si può finire il turno senza aver giocato');
    s.stats.ends++;
    nextTurn(s);
    return s;
  }
  if (a.kind === 'mulligan') {
    const all = hand.slice();
    discardCards(s, all);
    hand.fill(0);
    drawUpTo(s, p, s.rules.handSize);
    s.stats.mulligans++;
    nextTurn(s);
    return s;
  }

  const pos = s.order.indexOf(a.head);
  const tax = taxFor(s, a.head);
  const sameTax = tax > 0 && s.rules.taxKind === 'same';
  const locked = locksFromOrientations(s.o);

  if (a.kind === 'move') {
    const [lo] = groupBounds(locked, pos);
    if (isAnchoredBounds(locked, lo)) throw new Error('Gruppo ancorato');
    if (a.steps < 1 || a.steps > stepsToAlignment(s.o, locked, pos)) throw new Error('Scatti oltre l\'allineamento');
    if (hand[a.head] < 1 || 1 + a.steps + tax > handTotal(hand)) throw new Error('Carte insufficienti');
    hand[a.head]--;
    const core = new Array<number>(NUM_HEADS).fill(0);
    core[a.head] = 1;
    const spend = a.spend ?? autoSpend(s, p, hand, a.steps + tax, sameTax ? a.head : undefined);
    if (a.spend) for (let h = 0; h < NUM_HEADS; h++) hand[h] -= a.spend[h];
    for (let h = 0; h < NUM_HEADS; h++) core[h] += spend[h];
    discardCards(s, core);
    const r = runRotation(s.o, locked, pos, a.steps);
    s.o = r.orientations;
    s.stats.moves++;
    s.stats.stepsMoved += a.steps;
    s.stats.locksCreated += r.newLinks.length;
    if (tax > 0) s.stats.taxPaid++;
  } else {
    const q = pos + a.dir;
    if (set <= 0 || hand[a.head] < set || !isSingle(locked, pos) || q < 0 || q >= NUM_HEADS || !isSingle(locked, q)) {
      throw new Error('Spostamento non consentito');
    }
    if (set + tax > handTotal(hand)) throw new Error('Carte insufficienti');
    hand[a.head] -= set;
    const core = new Array<number>(NUM_HEADS).fill(0);
    core[a.head] = set;
    const spend = a.spend ?? autoSpend(s, p, hand, tax, sameTax ? a.head : undefined);
    if (a.spend) for (let h = 0; h < NUM_HEADS; h++) hand[h] -= a.spend[h];
    for (let h = 0; h < NUM_HEADS; h++) core[h] += spend[h];
    discardCards(s, core);
    const before = locked.filter(Boolean).length;
    [s.order[pos], s.order[q]] = [s.order[q], s.order[pos]];
    [s.o[pos], s.o[q]] = [s.o[q], s.o[pos]];
    s.stats.swaps++;
    s.stats.locksCreated += Math.max(0, locksFromOrientations(s.o).filter(Boolean).length - before);
    if (tax > 0) s.stats.taxPaid++;
  }

  s.acted = true;
  if (allLocked(locksFromOrientations(s.o))) {
    s.over = 'won';
    s.winner = p;
  }
  return s;
}

/** Scatti che mancano in totale per completare il Totem. */
export function remainingSteps(o: readonly number[]): number {
  const locked = locksFromOrientations(o);
  let r = 0;
  for (let i = 0; i < NUM_HEADS; i++) {
    if (locked[i]) continue;
    const d = i === 0 ? o[0] : (o[i] - o[i - 1] + 6) % 6;
    r += 6 - d;
  }
  return r;
}

export function openLinks(o: readonly number[]): number {
  return locksFromOrientations(o).filter((l) => !l).length;
}
