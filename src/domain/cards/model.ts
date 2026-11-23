/**
 * Variante «carte e dado» (simulazione di design, non ancora nell'app).
 *
 * Il Totem è quello di sempre (blocchi appoggiati, stop all'allineamento, collegamenti
 * permanenti), ma le mosse si pagano con carte-testa:
 *  - mazzo di `copies` carte per ognuna delle 6 teste; ogni giocatore ha una mano;
 *  - nel proprio turno si PESCA (fino a `handSize`) oppure si GIOCA, mai entrambe;
 *  - muovere: la prima carta è la testa del blocco da ruotare, ogni altra carta è uno
 *    scatto (di qualsiasi testa); possibili più mosse nello stesso turno;
 *  - spostamento verticale: un tris (`swapSetSize` carte uguali) scambia quel blocco con
 *    il vicino sopra o sotto, solo tra blocchi non ancora collegati;
 *  - dado: esce una testa; muovere quel blocco costa una carta in più, per tutti.
 *
 * Il motore è puro (nessun DOM) e riusa il kernel delle regole di rotazione.
 */
import { createRng, shuffle } from '../model/rng';
import { locksFromOrientations } from '../rules/kernel';

export const NUM_HEADS = 6;

export interface CardRules {
  /** Carte per testa nel mazzo. */
  copies: number;
  /** Dimensione della mano. */
  handSize: number;
  /** Carte uguali richieste per lo spostamento verticale (0 = disabilitato). */
  swapSetSize: number;
  /** Dado: 'off' oppure 'tax' (muovere la testa uscita costa carte in più). */
  die: 'off' | 'tax';
  /**
   * 'turn': il dado si tira a ogni turno; 'round': una volta per giro completo
   * (vale per tutti i giocatori fino al giro successivo).
   */
  dieScope: 'turn' | 'round';
  /** 'any': la carta in più è una carta qualsiasi; 'same': deve essere della stessa testa. */
  taxKind: 'any' | 'same';
  taxCards: number;
  /** Limite di sicurezza sui turni: oltre, la partita è dichiarata patta. */
  maxTurns: number;
}

export const DEFAULT_CARD_RULES: CardRules = {
  copies: 6,
  handSize: 5,
  swapSetSize: 3,
  die: 'tax',
  dieScope: 'round',
  taxKind: 'any',
  taxCards: 1,
  maxTurns: 400,
};

export interface CardStats {
  moves: number;
  swaps: number;
  draws: number;
  mulligans: number;
  ends: number;
  stepsMoved: number;
  taxPaid: number;
  locksCreated: number;
  reshuffles: number;
}

export interface CState {
  rules: CardRules;
  /** order[pos] = testa (0..5) del blocco in posizione pos (0 = in basso). */
  order: number[];
  /** o[pos] = orientamento 0..5 del blocco in posizione pos. */
  o: number[];
  players: number;
  /** hands[p][testa] = numero di carte. */
  hands: number[][];
  /** Mazzo: si pesca dalla fine. */
  deck: number[];
  /** Scarti pubblici: conteggio per testa. */
  discard: number[];
  rng: number;
  current: number;
  /** Turni iniziati (0-based). */
  turn: number;
  /** Testa uscita sul dado (null se dado spento). */
  die: number | null;
  /** Nel turno corrente è già stata giocata un'azione di gioco. */
  acted: boolean;
  over: null | 'won' | 'draw';
  winner: number | null;
  stats: CardStats;
}

export type Action =
  | { kind: 'draw' }
  | { kind: 'move'; head: number; steps: number; spend?: number[] }
  | { kind: 'swap'; head: number; dir: 1 | -1; spend?: number[] }
  | { kind: 'end' }
  | { kind: 'mulligan' };

export function nextRand(s: { rng: number }): number {
  s.rng = (s.rng + 0x6d2b79f5) >>> 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randInt(s: { rng: number }, n: number): number {
  return Math.floor(nextRand(s) * n);
}

export function shuffleInPlace<T>(arr: T[], s: { rng: number }): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randInt(s, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

export function cloneState(s: CState): CState {
  return {
    ...s,
    order: s.order.slice(),
    o: s.o.slice(),
    hands: s.hands.map((h) => h.slice()),
    deck: s.deck.slice(),
    discard: s.discard.slice(),
    stats: { ...s.stats },
  };
}

export function handTotal(h: readonly number[]): number {
  let t = 0;
  for (let i = 0; i < NUM_HEADS; i++) t += h[i];
  return t;
}

export function emptyStats(): CardStats {
  return { moves: 0, swaps: 0, draws: 0, mulligans: 0, ends: 0, stepsMoved: 0, taxPaid: 0, locksCreated: 0, reshuffles: 0 };
}

/**
 * Nuova partita: ordine dei blocchi e orientamenti casuali (mai già completo), mazzo
 * mescolato, mano iniziale per tutti. Tutto deriva dal seed.
 */
export function createCardGame(players: number, seed: number, rules: CardRules = DEFAULT_CARD_RULES): CState {
  if (players < 2 || players > 6) throw new Error('Giocatori: 2-6');
  const rng = createRng(seed);
  const order = shuffle([0, 1, 2, 3, 4, 5], rng);
  let o: number[];
  do {
    o = Array.from({ length: NUM_HEADS }, () => rng.int(6));
  } while (locksFromOrientations(o).every(Boolean));
  const deck: number[] = [];
  for (let h = 0; h < NUM_HEADS; h++) for (let c = 0; c < rules.copies; c++) deck.push(h);
  const s: CState = {
    rules,
    order,
    o,
    players,
    hands: Array.from({ length: players }, () => new Array<number>(NUM_HEADS).fill(0)),
    deck,
    discard: new Array<number>(NUM_HEADS).fill(0),
    rng: (rng.int(2 ** 31) ^ 0x9e3779b9) >>> 0,
    current: 0,
    turn: 0,
    die: null,
    acted: false,
    over: null,
    winner: null,
    stats: emptyStats(),
  };
  shuffleInPlace(s.deck, s);
  for (let p = 0; p < players; p++) drawUpTo(s, p, rules.handSize);
  s.die = rules.die === 'off' ? null : randInt(s, NUM_HEADS);
  return s;
}

/** Pesca fino a `target` carte; se il mazzo finisce rimescola gli scarti. */
export function drawUpTo(s: CState, p: number, target: number): number {
  let drawn = 0;
  const hand = s.hands[p];
  while (handTotal(hand) < target) {
    if (s.deck.length === 0) {
      let any = false;
      for (let h = 0; h < NUM_HEADS; h++) {
        for (let c = 0; c < s.discard[h]; c++) s.deck.push(h);
        if (s.discard[h]) any = true;
        s.discard[h] = 0;
      }
      if (!any) break;
      shuffleInPlace(s.deck, s);
      s.stats.reshuffles++;
    }
    hand[s.deck.pop()!]++;
    drawn++;
  }
  return drawn;
}
