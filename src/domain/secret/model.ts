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
  /**
   * 'identity': ogni giocatore riceve in segreto una testa (variante base).
   * 'bet': nessuna carta; i giocatori puntano in segreto su una testa durante la partita (vedi docs/regole-scommessa.md).
   */
  mode: 'identity' | 'bet';
  /** Solo 'bet': primo round (0 = il primo) in cui si può accusare una testa. */
  accuseFrom: number;
}

export const VALUES_LINEAR = [6, 5, 4, 3, 2, 1] as const;
export const VALUES_FLAT = [6, 3, 2, 2, 1, 1] as const;
/** Round della fase libera consigliati per numero di giocatori (partita né troppo breve né troppo lunga). */
export function roundsFor(players: number): number {
  return ({ 2: 8, 3: 7, 4: 6, 5: 5, 6: 4 } as Record<number, number>)[players] ?? 4;
}

export const DEFAULT_SECRET_RULES: SecretRules = { values: VALUES_LINEAR, closeBonus: 3, freeRounds: 0, accuseMinPoints: 0, scoring: 'stop', maxAccusations: 99, limitAtAlignment: false, mode: 'identity', accuseFrom: 1 };
export const BET_RULES: SecretRules = { ...DEFAULT_SECRET_RULES, mode: 'bet', accuseFrom: 1 };

export type SAction =
  | { kind: 'rotate'; pos: number; steps: number }
  | { kind: 'swap'; pos: number }
  | { kind: 'accuse'; target: number; head: number }
  /** Solo 'bet': puntare su una testa (gratis, una volta sola, non consuma il turno). Nel registro pubblico `head` è −1. */
  | { kind: 'bet'; head: number }
  /** Solo 'bet': accusare una testa (se qualcuno vi ha puntato esce la testa e escono i votanti; altrimenti esce chi accusa). */
  | { kind: 'accuseHead'; head: number }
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
  accusation?: { correct: boolean; eliminated: number; /** 'bet': tutti gli eliminati */ eliminatedAll?: number[]; /** 'bet': testa tolta dal totem */ removedHead?: number };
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
  /** 'bet' SEGRETO: bets[giocatore] = testa su cui ha puntato, oppure −1. */
  bets: number[];
  /** 'bet': round in cui ha puntato (−1 = non ha puntato). Pubblico. */
  betRound: number[];
  /** 'bet': ordine delle puntate (0 = la prima), −1 = non ha puntato. Pubblico. */
  betSeq: number[];
  alive: boolean[];
  /** points[testa]. */
  points: number[];
  phase: 'free' | 'final';
  locked: boolean[];
  current: number;
  /** Chi ha aperto la partita: un round finisce quando si torna a lui. */
  start: number;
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
  const first = rules.mode === 'bet' ? rng.int(players) : 0;
  return {
    rules,
    players,
    order,
    o,
    owner: rules.mode === 'bet' ? new Array<number>(NUM).fill(-1) : owner,
    bets: new Array<number>(players).fill(-1),
    betRound: new Array<number>(players).fill(-1),
    betSeq: new Array<number>(players).fill(-1),
    alive: new Array<boolean>(players).fill(true),
    points: new Array<number>(NUM).fill(0),
    phase: 'free',
    locked: new Array<boolean>(NUM).fill(false),
    // in scommessa chi apre è a sorte (il primo ha un piccolo vantaggio): in identità resta il posto 0
    current: first,
    start: first,
    turn: 0,
    round: 0,
    starter: -1,
    timeUp: false,
    over: false,
    winner: -1,
    log: [],
  };
}

/** Testa di un giocatore: quella ricevuta (identità) o quella su cui ha puntato (scommessa); −1 se non ne ha. */
export const headOf = (s: SState, player: number): number => (s.rules.mode === 'bet' ? s.bets[player] : s.owner.indexOf(player));

/** Puntata (punti) che vale un giocatore: più presto ha puntato più vale. 0 se non ha puntato. */
export const stakeOf = (s: Pick<SState, 'betRound' | 'rules'>, player: number): number => (s.betRound[player] < 0 ? 0 : Math.max(1, s.rules.freeRounds - s.betRound[player]));

/** Come un'azione appare agli altri: la testa di una puntata resta segreta. */
export const publicAction = (a: SAction): SAction => (a.kind === 'bet' ? { kind: 'bet', head: -1 } : a);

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
  /** 'bet': chi ha già puntato (non su cosa) e quando. */
  hasBet: boolean[];
  betRound: number[];
  betSeq: number[];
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
    hasBet: s.bets.map((b) => b >= 0),
    betRound: s.betRound,
    betSeq: s.betSeq,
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
    const n = v.order.length;
    for (let pos = 0; pos < n; pos++) {
      const d = mod6(v.o[pos] - (pos === 0 ? 0 : v.o[pos - 1]));
      const max = v.rules.limitAtAlignment && d !== 0 ? 6 - d : 5;
      for (let steps = 1; steps <= max; steps++) out.push({ kind: 'rotate', pos, steps });
    }
    for (let pos = 0; pos < n - 1; pos++) if (v.o[pos] === v.o[pos + 1]) out.push({ kind: 'swap', pos });
    if (v.rules.mode === 'bet') {
      if (!v.hasBet[v.me]) for (const h of v.order) out.push({ kind: 'bet', head: h });
      if (v.round >= v.rules.accuseFrom) for (const h of v.order) if (h !== v.myHead) out.push({ kind: 'accuseHead', head: h });
      return out;
    }
    const used = v.log.filter((e) => e.player === v.me && e.action.kind === 'accuse').length;
    for (let t = 0; t < v.players; t++) {
      if (t === v.me || !v.alive[t] || used >= v.rules.maxAccusations) continue;
      for (let h = 0; h < NUM; h++) if (h !== v.myHead && v.points[h] >= v.rules.accuseMinPoints) out.push({ kind: 'accuse', target: t, head: h });
    }
    return out;
  }
  const seen = new Set<number>();
  for (let pos = 0; pos < v.order.length; pos++) {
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
  const n = v.order.length;
  for (let k = pos; k < n; k++) {
    const hit = v.rules.scoring === 'stop' ? mod6(v.o[k] + steps) === 0 : ((6 - v.o[k]) % 6 || 6) <= steps;
    // con meno teste sul totem i valori sono quelli più bassi (5-4-3-2-1 con cinque teste)
    if (hit) g[v.order[k]] = valueAt(v.rules.values, n, k);
  }
  return g;
}

/** Valore della posizione `k` (0 = base) quando sul totem restano `n` teste. */
export const valueAt = (values: readonly number[], n: number, k: number): number => values[k + values.length - n];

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
  if (s.rules.mode === 'bet') {
    s.winner = betWinner(s, alive);
    return;
  }
  const score = (p: number) => s.points[headOf(s, p)];
  const best = Math.max(...alive.map(score));
  const tied = alive.filter((p) => score(p) === best);
  s.winner = tied.includes(finisher) ? finisher : tied[0];
}

/**
 * Scommessa: vince chi vivo ha puntato sulla testa vincente (la più alta di punti tra quelle sul totem);
 * se più giocatori hanno puntato su quella testa, la puntata maggiore (cioè la più precoce). Se nessuno vivo ha puntato
 * sulla testa prima in classifica, si scende alla successiva. Senza alcun puntatore vivo vince il primo giocatore vivo.
 */
export function betWinner(s: SState, alive: number[]): number {
  const levels = [...new Set(s.order.map((h) => s.points[h]))].sort((a, b) => b - a);
  for (const pts of levels) {
    const heads = s.order.filter((h) => s.points[h] === pts);
    const bettors = alive.filter((p) => heads.includes(s.bets[p]));
    if (bettors.length) return bettors.sort((x, y) => stakeOf(s, y) - stakeOf(s, x) || s.betSeq[x] - s.betSeq[y])[0];
  }
  return alive[0];
}

export function applyAction(state: SState, a: SAction): SState {
  if (state.over) throw new Error('Partita finita');
  const legal = legalActions(state);
  const ok = legal.some((x) => JSON.stringify(x) === JSON.stringify(a));
  if (!ok) throw new Error(`Azione illegale: ${JSON.stringify(a)}`);
  const s: SState = { ...state, order: [...state.order], o: [...state.o], points: [...state.points], alive: [...state.alive], locked: [...state.locked], bets: [...state.bets], betRound: [...state.betRound], betSeq: [...state.betSeq], log: [...state.log] };
  const ev: PublicEvent = { turn: s.turn, player: s.current, action: publicAction(a), scored: [] };
  const me = s.current;

  if (a.kind === 'bet') {
    // la puntata è gratis: non consuma il turno (chi punta poi agisce)
    s.bets[me] = a.head;
    s.betRound[me] = s.round;
    s.betSeq[me] = s.bets.filter((b) => b >= 0).length - 1;
    s.log.push(ev);
    return s;
  }

  if (a.kind === 'rotate' && s.phase === 'free') {
    const gains = rotationGains(s, a.pos, a.steps);
    for (let k = a.pos; k < s.order.length; k++) s.o[k] = mod6(s.o[k] + a.steps);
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
      if (headOf(s, me) >= 0) s.points[headOf(s, me)] += s.rules.closeBonus;
      ev.finished = true;
    }
  } else if (a.kind === 'swap') {
    [s.order[a.pos], s.order[a.pos + 1]] = [s.order[a.pos + 1], s.order[a.pos]];
  } else if (a.kind === 'accuseHead') {
    const voters = s.alive.map((al, p) => (al && s.bets[p] === a.head ? p : -1)).filter((p) => p >= 0);
    if (voters.length) {
      const idx = s.order.indexOf(a.head);
      s.order.splice(idx, 1);
      s.o.splice(idx, 1);
      s.locked.splice(idx, 1);
      s.points[a.head] = 0;
      voters.forEach((p) => (s.alive[p] = false));
      ev.accusation = { correct: true, eliminated: voters[0], eliminatedAll: voters, removedHead: a.head };
    } else {
      s.alive[me] = false;
      ev.accusation = { correct: false, eliminated: me, eliminatedAll: [me] };
    }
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
    const rel = (p: number) => (p - s.start + s.players) % s.players;
    if (s.phase === 'free' && rel(s.current) <= rel(me)) {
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
