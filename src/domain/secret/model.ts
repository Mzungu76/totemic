/**
 * Variante «identità segrete» (regole in docs/regole-identita-segrete.md).
 *
 * Ogni giocatore (2–4) riceve in segreto una testa diversa del totem. Il totem ha due fasi:
 *  - LIBERA: si ruotano i blocchi (con quelli sopra) di 1–5 scatti, senza collegamenti. Ogni testa mossa che si
 *    FERMA davanti al fuoco segna i punti della sua posizione (6 alla base … 1 in cima). I punti sono delle teste,
 *    pubblici, e non dei giocatori. Si può anche scambiare due blocchi adiacenti allineati, accusare un giocatore
 *    o piazzare il segnalino di chiusura.
 *  - FINALE (dopo il segnalino): le coppie allineate si bloccano subito e si gioca il Nim di sempre. Niente più
 *    punti per il fuoco né accuse; chi crea l'ultimo collegamento prende `closeBonus` punti sulla propria testa.
 * Vince il giocatore (vivo) la cui testa ha più punti a fine partita, o l'ultimo sopravvissuto.
 *
 * Il motore è puro: dopo il setup non c'è più alcuna casualità.
 */
import { createRng, shuffle } from '../model/rng';
import { mod6 } from '../model/orientation';
import { allLocked, groupBounds, isAnchoredBounds, locksFromOrientations, runRotation, stepsToAlignment } from '../rules/kernel';

export const NUM = 6;

export interface SecretRules {
  /** Punti per posizione (0 = base). */
  values: readonly number[];
  /** Punti a chi crea l'ultimo collegamento. */
  closeBonus: number;
  /**
   * Round della fase libera (un round = ogni giocatore ancora in gioco ha agito una volta).
   * Finiti i round, il segnalino scatta da solo e inizia il finale. Dipende dal numero di giocatori (vedi roundsFor).
   */
  freeRounds: number;
  /** Si può accusare solo chi ha una testa con almeno questi punti visibili (0 = sempre). */
  accuseMinPoints: number;
  /** 'stop': segna chi si ferma davanti al fuoco; 'cross': segna anche chi lo attraversa durante la mossa. */
  scoring: 'stop' | 'cross';
  /** Accuse permesse per giocatore (Infinity = senza limite). */
  maxAccusations: number;
  /**
   * Nella fase libera una rotazione si ferma comunque all'allineamento con il blocco sotto (come nel Nim, ma senza
   * collegamento permanente): scatti da 1 a min(5, scatti che mancano all'allineamento). Per la base il riferimento è il Fuoco.
   */
  limitAtAlignment: boolean;
}

export const VALUES_LINEAR = [6, 5, 4, 3, 2, 1] as const;
export const VALUES_FLAT = [6, 3, 2, 2, 1, 1] as const;
/** Round della fase libera consigliati per numero di giocatori (partita né troppo breve né troppo lunga). */
export function roundsFor(players: number): number {
  return ({ 2: 8, 3: 7, 4: 6, 5: 5, 6: 4 } as Record<number, number>)[players] ?? 4;
}

export const DEFAULT_SECRET_RULES: SecretRules = { values: VALUES_LINEAR, closeBonus: 3, freeRounds: 0, accuseMinPoints: 0, scoring: 'stop', maxAccusations: 99, limitAtAlignment: false };

export type SAction =
  | { kind: 'rotate'; pos: number; steps: number }
  | { kind: 'swap'; pos: number }
  | { kind: 'accuse'; target: number; head: number }
  /** Solo come evento di registro: il finale scatta da solo dopo l'ultimo round, nessuno può chiederlo. */
  | { kind: 'close' };

/** Fatto pubblico accaduto in una mossa. */
export interface PublicEvent {
  turn: number;
  player: number;
  action: SAction;
  /** Punti segnati: teste che si sono fermate davanti al fuoco. */
  scored: { head: number; points: number }[];
  /** Esito di un'accusa. */
  accusation?: { correct: boolean; eliminated: number };
  /** Il totem è stato completato da questa mossa. */
  finished?: boolean;
}

export interface SState {
  rules: SecretRules;
  players: number;
  /** order[pos] = testa (0..5) del blocco in posizione pos (0 = base). */
  order: number[];
  /** o[pos] = orientamento 0..5 (0 = rivolto al fuoco). */
  o: number[];
  /** owner[testa] = giocatore, oppure −1 se la testa non è di nessuno. SEGRETO. */
  owner: number[];
  alive: boolean[];
  /** points[testa]. */
  points: number[];
  phase: 'free' | 'final';
  locked: boolean[];
  current: number;
  turn: number;
  /** Round completati nella fase libera. */
  round: number;
  /** Chi ha piazzato il segnalino (−1 se è scattato da solo a fine round). */
  starter: number;
  /** Il segnalino è scattato per fine round. */
  timeUp: boolean;
  over: boolean;
  winner: number;
  log: PublicEvent[];
}

export function createSecretGame(players: number, seed: number, rules: SecretRules = DEFAULT_SECRET_RULES): SState {
  if (players < 2 || players > 6) throw new Error('2–6 giocatori');
  const rng = createRng(seed);
  rules = { ...rules, freeRounds: rules.freeRounds || roundsFor(players) };
  const order = shuffle([0, 1, 2, 3, 4, 5], rng);
  const o = Array.from({ length: NUM }, () => rng.int(6));
  const heads = shuffle([0, 1, 2, 3, 4, 5], rng).slice(0, players);
  const owner = new Array<number>(NUM).fill(-1);
  heads.forEach((h, p) => (owner[h] = p));
  return {
    rules,
    players,
    order,
    o,
    owner,
    alive: new Array<boolean>(players).fill(true),
    points: new Array<number>(NUM).fill(0),
    phase: 'free',
    locked: new Array<boolean>(NUM).fill(false),
    current: 0,
    turn: 0,
    round: 0,
    starter: -1,
    timeUp: false,
    over: false,
    winner: -1,
    log: [],
  };
}

export const headOf = (s: SState, player: number): number => s.owner.indexOf(player);

/** Ciò che un giocatore può sapere: tutto tranne le identità degli altri (finché non eliminati). */
export interface SView {
  rules: SecretRules;
  players: number;
  me: number;
  myHead: number;
  order: number[];
  o: number[];
  points: number[];
  alive: boolean[];
  /** Teste rivelate (giocatori eliminati): reveal[player] = testa oppure −1. */
  revealed: number[];
  phase: 'free' | 'final';
  locked: boolean[];
  current: number;
  turn: number;
  round: number;
  starter: number;
  log: PublicEvent[];
}

export function viewOf(s: SState, me: number): SView {
  return {
    rules: s.rules,
    players: s.players,
    me,
    myHead: headOf(s, me),
    order: s.order,
    o: s.o,
    points: s.points,
    alive: s.alive,
    revealed: s.alive.map((a, p) => (a ? -1 : headOf(s, p))),
    phase: s.phase,
    locked: s.locked,
    current: s.current,
    turn: s.turn,
    round: s.round,
    starter: s.starter,
    log: s.log,
  };
}

/** Azioni legali di chi muove, usando solo informazioni pubbliche e la propria testa. */
export function legalFromView(v: SView): SAction[] {
  const out: SAction[] = [];
  if (v.phase === 'free') {
    for (let pos = 0; pos < NUM; pos++) {
      const d = mod6(v.o[pos] - (pos === 0 ? 0 : v.o[pos - 1]));
      const max = v.rules.limitAtAlignment && d !== 0 ? 6 - d : 5;
      for (let steps = 1; steps <= max; steps++) out.push({ kind: 'rotate', pos, steps });
    }
    for (let pos = 0; pos < NUM - 1; pos++) if (v.o[pos] === v.o[pos + 1]) out.push({ kind: 'swap', pos });
    const used = v.log.filter((e) => e.player === v.me && e.action.kind === 'accuse').length;
    for (let t = 0; t < v.players; t++) {
      if (t === v.me || !v.alive[t] || used >= v.rules.maxAccusations) continue;
      for (let h = 0; h < NUM; h++) if (h !== v.myHead && v.points[h] >= v.rules.accuseMinPoints) out.push({ kind: 'accuse', target: t, head: h });
    }
    return out;
  }
  const seen = new Set<number>();
  for (let pos = 0; pos < NUM; pos++) {
    const [lo] = groupBounds(v.locked, pos);
    if (isAnchoredBounds(v.locked, lo) || seen.has(lo)) continue;
    seen.add(lo);
    const h = stepsToAlignment(v.o, v.locked, lo);
    for (let steps = 1; steps <= h; steps++) out.push({ kind: 'rotate', pos: lo, steps });
  }
  return out;
}

export function legalActions(s: SState): SAction[] {
  return s.over ? [] : legalFromView(viewOf(s, s.current));
}

/** Punti che ogni testa segnerebbe con una rotazione libera (indicizzati per testa). */
export function rotationGains(v: Pick<SView, 'order' | 'o' | 'rules'>, pos: number, steps: number): number[] {
  const g = new Array<number>(NUM).fill(0);
  for (let k = pos; k < NUM; k++) {
    const hit = v.rules.scoring === 'stop' ? mod6(v.o[k] + steps) === 0 : ((6 - v.o[k]) % 6 || 6) <= steps;
    if (hit) g[v.order[k]] = v.rules.values[k];
  }
  return g;
}

function nextAlive(s: SState, from: number): number {
  for (let i = 1; i <= s.players; i++) {
    const p = (from + i) % s.players;
    if (s.alive[p]) return p;
  }
  return from;
}

function finish(s: SState, finisher: number): void {
  s.over = true;
  const alive = s.alive.map((a, p) => (a ? p : -1)).filter((p) => p >= 0);
  const score = (p: number) => s.points[headOf(s, p)];
  const best = Math.max(...alive.map(score));
  const tied = alive.filter((p) => score(p) === best);
  s.winner = tied.includes(finisher) ? finisher : tied[0];
}

export function applyAction(state: SState, a: SAction): SState {
  if (state.over) throw new Error('Partita finita');
  const legal = legalActions(state);
  const ok = legal.some((x) => JSON.stringify(x) === JSON.stringify(a));
  if (!ok) throw new Error(`Azione illegale: ${JSON.stringify(a)}`);
  const s: SState = { ...state, order: [...state.order], o: [...state.o], points: [...state.points], alive: [...state.alive], locked: [...state.locked], log: [...state.log] };
  const ev: PublicEvent = { turn: s.turn, player: s.current, action: a, scored: [] };
  const me = s.current;

  if (a.kind === 'rotate' && s.phase === 'free') {
    const gains = rotationGains(s, a.pos, a.steps);
    for (let k = a.pos; k < NUM; k++) s.o[k] = mod6(s.o[k] + a.steps);
    gains.forEach((pts, head) => {
      if (pts > 0) {
        s.points[head] += pts;
        ev.scored.push({ head, points: pts });
      }
    });
  } else if (a.kind === 'rotate') {
    const r = runRotation(s.o, s.locked, a.pos, a.steps);
    s.o = r.orientations;
    s.locked = r.locked;
    if (allLocked(s.locked)) {
      s.points[headOf(s, me)] += s.rules.closeBonus;
      ev.finished = true;
    }
  } else if (a.kind === 'swap') {
    [s.order[a.pos], s.order[a.pos + 1]] = [s.order[a.pos + 1], s.order[a.pos]];
  } else if (a.kind === 'accuse') {
    const correct = s.owner[a.head] === a.target;
    const dead = correct ? a.target : me;
    s.alive[dead] = false;
    s.points[headOf(s, dead)] = 0;
    ev.accusation = { correct, eliminated: dead };
  } else {
    // 'close' è solo l'evento automatico di fine round (player −1): nessun giocatore può compierlo
    throw new Error('Azione non valida');
  }
  s.log.push(ev);

  const alive = s.alive.filter(Boolean).length;
  if (alive === 1) {
    s.over = true;
    s.winner = s.alive.indexOf(true);
  } else if (ev.finished) {
    finish(s, me);
  }
  s.turn++;
  if (!s.over) {
    s.current = nextAlive(s, me);
    // un round finisce quando si torna a un giocatore con indice minore o uguale (giro completo)
    if (s.phase === 'free' && s.current <= me) {
      s.round++;
      if (s.round >= s.rules.freeRounds) {
        s.phase = 'final';
        s.timeUp = true;
        s.locked = locksFromOrientations(s.o);
        s.log.push({ turn: s.turn, player: -1, action: { kind: 'close' }, scored: [], finished: allLocked(s.locked) });
        if (allLocked(s.locked)) finish(s, -1);
      }
    }
  }
  return s;
}
