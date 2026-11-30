/**
 * Logica pura di una partita online (senza Cloudflare né rete): due posti, serie, regola della torta, mosse, abbandoni.
 * La stanza (Durable Object) la tiene in memoria e la salva ad ogni cambiamento; i test la provano da sola.
 * Tutto lo stato è dati JSON semplici, così `snapshot()` / `MatchCore.restore()` bastano a persisterla.
 */
import { applyMove, balancedStart, createGameFrom, isValidStart, type IState } from '../domain/interlock/model';
import { applySleepMove, withSleep } from '../domain/interlock/sleep';
import { ABANDON_MS, FORFEIT_MS, NICK_MAX, WAITING_MS, type ErrorCode, type MatchConfig, type MatchView, type MoveRec, type Phase, type Profile } from './protocol';

interface SeatData {
  token: string;
  profile: Profile;
  connected: boolean;
  /** Da quando manca (ms), se non è collegato. */
  absentSince: number | null;
}

export interface MatchData {
  room: string;
  config: MatchConfig;
  seats: [SeatData | null, SeatData | null];
  phase: Phase;
  series: { wins: [number, number]; game: number; loser: 0 | 1 | null; done: boolean; /** Chi prepara il totem della prima partita (torta): poi si alterna. */ firstPrep: 0 | 1 };
  seriesWinner: -1 | 0 | 1;
  forfeit: boolean;
  gameId: number;
  /** `sleep`: partita con il Sonno (le stanze salvate prima non lo avevano: restano classiche). */
  game: { o: number[]; starter: 0 | 1; blocks: number; moves: MoveRec[]; sleep?: boolean; full?: boolean } | null;
  pending: { o: number[]; preparer: 0 | 1 } | null;
  ready: [boolean, boolean];
  createdAt: number;
}

export type Result<T = object> = ({ ok: true } & T) | { ok: false; code: ErrorCode; message: string };
const fail = (code: ErrorCode, message: string): { ok: false; code: ErrorCode; message: string } => ({ ok: false, code, message });

export function cleanProfile(p: Partial<Profile> | null | undefined): Profile {
  const nick = (typeof p?.nick === 'string' ? p.nick.replace(/\s+/g, ' ').trim().slice(0, NICK_MAX) : '') || 'Giocatore';
  const face = Number.isInteger(p?.face) && (p?.face as number) >= 0 && (p?.face as number) < 40 ? (p?.face as number) : 0;
  const rating = typeof p?.rating === 'number' && Number.isFinite(p.rating) ? Math.max(400, Math.min(3000, Math.round(p.rating))) : undefined;
  return rating === undefined ? { nick, face } : { nick, face, rating };
}

/** Lo stato del motore per una partita (identità del giocatore = numero del posto). */
export function replay(game: NonNullable<MatchData['game']>): IState {
  if (game.sleep) {
    let s = game.full ? withSleep(createGameFrom(game.o, game.starter), false, true, false, false, true) : withSleep(createGameFrom(game.o, game.starter));
    for (const m of game.moves) s = applySleepMove(s, m);
    return s;
  }
  let s = createGameFrom(game.o, game.starter);
  for (const m of game.moves) s = applyMove(s, m);
  return s;
}

const LIVE: Phase[] = ['playing', 'between', 'preparing', 'choosing'];

export class MatchCore {
  data: MatchData;

  constructor(room: string, config: Partial<MatchConfig>, now: number) {
    const height = Number.isInteger(config.height) && (config.height as number) >= 3 && (config.height as number) <= 6 ? (config.height as number) : 6;
    this.data = {
      room,
      config: { height, fmt: config.fmt === 'single' ? 'single' : 'bo3', pie: config.pie === true },
      seats: [null, null],
      phase: 'waiting',
      series: { wins: [0, 0], game: 1, loser: null, done: false, firstPrep: 0 },
      seriesWinner: -1,
      forfeit: false,
      gameId: 0,
      game: null,
      pending: null,
      ready: [false, false],
      createdAt: now,
    };
  }

  static restore(data: MatchData): MatchCore {
    const c = new MatchCore(data.room, data.config, data.createdAt);
    // stanze salvate da versioni precedenti: si completano i campi nuovi
    data.config.pie ??= false;
    data.pending ??= null;
    data.series.firstPrep ??= 0;
    const g = data.game as (MatchData['game'] & { seed?: number }) | null;
    if (g && !g.o) g.o = balancedStart(g.seed ?? 0, g.blocks);
    c.data = data;
    return c;
  }

  snapshot(): MatchData {
    return this.data;
  }

  /** Siede un giocatore (il primo che arriva ha il posto 0) o lo riporta al suo posto se ha già un gettone. */
  join(token: string | null, profile: Partial<Profile>, _now: number, newToken: () => string, rand: () => number): Result<{ seat: number; token: string }> {
    const d = this.data;
    if (d.phase === 'closed') return fail('closed', 'La stanza è chiusa.');
    const clean = cleanProfile(profile);
    if (token) {
      const seat = d.seats.findIndex((s) => s?.token === token);
      if (seat >= 0) {
        const s = d.seats[seat]!;
        s.connected = true;
        s.absentSince = null;
        s.profile = clean;
        return { ok: true, seat, token };
      }
    }
    const free = d.seats.findIndex((s) => s === null);
    if (free < 0) return fail('full', 'La stanza è già al completo.');
    const t = newToken();
    d.seats[free] = { token: t, profile: clean, connected: true, absentSince: null };
    if (d.seats[0] && d.seats[1] && d.phase === 'waiting') this.startGame(rand);
    return { ok: true, seat: free, token: t };
  }

  disconnect(seat: number, now: number): void {
    const s = this.data.seats[seat];
    if (s && s.connected) {
      s.connected = false;
      s.absentSince = now;
    }
  }

  /** Nuova partita: o parte subito (a sorte) o si passa alla preparazione del totem (regola della torta). */
  private startGame(rand: () => number): void {
    const d = this.data;
    d.ready = [false, false];
    const blocks = d.config.height;
    const o = balancedStart(Math.floor(rand() * 2 ** 32) >>> 0, blocks, blocks > 3); // partenze equilibrate per le regole con gli effetti (da 4 teste; a 3 si gioca senza effetti)
    if (d.series.game === 1) d.series.firstPrep = rand() < 0.5 ? 0 : 1;
    if (d.config.pie) {
      d.game = null;
      d.pending = { o, preparer: ((d.series.firstPrep + d.series.game - 1) % 2) as 0 | 1 };
      d.phase = 'preparing';
      return;
    }
    const starter: 0 | 1 = d.series.game === 1 || d.series.loser === null ? (rand() < 0.5 ? 0 : 1) : d.series.loser;
    d.gameId++;
    d.game = { o, starter, blocks, moves: [], ...(blocks > 3 ? { sleep: true, full: true } : {}) };
    d.pending = null;
    d.phase = 'playing';
  }

  /** Chi prepara consegna il totem: da ora l'altro sceglie. */
  setup(seat: number, o: unknown): Result {
    const d = this.data;
    if (d.phase !== 'preparing' || !d.pending) return fail('stale', 'Non è il momento di preparare il totem.');
    if (seat !== d.pending.preparer) return fail('not-your-turn', 'Il totem lo prepara l\'altro giocatore.');
    if (!Array.isArray(o) || o.length !== d.config.height || !o.every((x) => Number.isInteger(x) && x >= 0 && x < 6)) return fail('illegal', 'Totem non valido.');
    if (!isValidStart(o as number[])) return fail('illegal', 'Totem non valido: la base non può guardare il Fuoco e non ci possono essere troppe teste già allineate.');
    d.pending = { o: [...(o as number[])], preparer: d.pending.preparer };
    d.phase = 'choosing';
    return { ok: true };
  }

  /** Chi sceglie decide se iniziare lui (`first`) o lasciare iniziare chi ha preparato. */
  choose(seat: number, first: unknown): Result {
    const d = this.data;
    if (d.phase !== 'choosing' || !d.pending) return fail('stale', 'Non è il momento di scegliere.');
    if (seat === d.pending.preparer) return fail('not-your-turn', 'Sceglie l\'altro giocatore.');
    if (typeof first !== 'boolean') return fail('bad-message', 'Scelta non valida.');
    const starter: 0 | 1 = first ? (seat as 0 | 1) : d.pending.preparer;
    d.gameId++;
    d.game = { o: d.pending.o, starter, blocks: d.config.height, moves: [], ...(d.config.height > 3 ? { sleep: true, full: true } : {}) };
    d.pending = null;
    d.phase = 'playing';
    return { ok: true };
  }

  move(seat: number, seq: number, pos: number, steps: number, to?: number, r?: [number, number]): Result {
    const d = this.data;
    if (d.phase !== 'playing' || !d.game) return fail('stale', 'Non si sta giocando una partita.');
    if (!Number.isInteger(pos) || !Number.isInteger(steps) || (to !== undefined && !Number.isInteger(to)) || (r !== undefined && !(Array.isArray(r) && r.length === 2 && r.every((x) => Number.isInteger(x))))) return fail('illegal', 'Mossa non valida.');
    if (seq !== d.game.moves.length) return fail('stale', 'La mossa arriva fuori tempo.');
    const state = replay(d.game);
    if (state.over) return fail('stale', 'La partita è finita.');
    if (state.current !== seat) return fail('not-your-turn', 'Non tocca a te.');
    let next: IState;
    try {
      next = d.game.sleep ? applySleepMove(state, { pos, steps, ...(to !== undefined ? { to } : {}), ...(r !== undefined ? { r } : {}) }) : applyMove(state, { pos, steps });
    } catch {
      return fail('illegal', 'Mossa illegale.');
    }
    d.game.moves.push({ pos, steps, ...(to !== undefined ? { to } : {}), ...(r !== undefined ? { r } : {}) });
    if (next.over) {
      const w = next.winner as 0 | 1;
      d.series.wins[w]++;
      d.series.loser = w === 0 ? 1 : 0;
      d.series.done = d.config.fmt === 'single' || d.series.wins[w] >= 2;
      if (d.series.done) d.seriesWinner = w;
      d.phase = d.series.done ? 'over' : 'between';
    }
    return { ok: true };
  }

  /** «Sono pronto»: quando lo sono entrambi parte la prossima partita (o una nuova serie dopo la fine). */
  ready(seat: number, rand: () => number): Result {
    const d = this.data;
    if (d.phase !== 'between' && d.phase !== 'over') return fail('stale', 'Non è il momento.');
    d.ready[seat] = true;
    if (d.ready[0] && d.ready[1]) {
      if (d.phase === 'over') d.series = { wins: [0, 0], game: 1, loser: null, done: false, firstPrep: d.series.firstPrep };
      else d.series.game++;
      d.seriesWinner = -1;
      d.forfeit = false;
      this.startGame(rand);
    }
    return { ok: true };
  }

  /** Abbandoni e chiusure; restituisce vero se qualcosa è cambiato. */
  tick(now: number): boolean {
    const d = this.data;
    let changed = false;
    if (d.phase === 'waiting') {
      if (now - d.createdAt > WAITING_MS) {
        d.phase = 'closed';
        changed = true;
      }
      return changed;
    }
    if (d.phase === 'closed') return false;
    const gone = d.seats.map((s) => (s && !s.connected && s.absentSince !== null ? now - s.absentSince : -1));
    if (gone[0] > ABANDON_MS && gone[1] > ABANDON_MS) {
      d.phase = 'closed';
      return true;
    }
    for (const seat of [0, 1] as const) {
      const other = (1 - seat) as 0 | 1;
      if (LIVE.includes(d.phase) && gone[seat] > FORFEIT_MS && d.seats[other]?.connected) {
        d.phase = 'over';
        d.series.done = true;
        d.seriesWinner = other;
        d.forfeit = true;
        d.pending = null;
        d.ready = [false, false];
        changed = true;
      }
    }
    return changed;
  }

  /** Quando va richiamato `tick` (ms), o null se non serve. */
  nextCheck(now: number): number | null {
    const d = this.data;
    if (d.phase === 'closed') return null;
    if (d.phase === 'waiting') return d.createdAt + WAITING_MS;
    let t: number | null = null;
    for (const s of d.seats) {
      if (s && !s.connected && s.absentSince !== null) {
        const c = s.absentSince + (d.phase === 'over' ? ABANDON_MS : FORFEIT_MS) + 1;
        t = t === null ? c : Math.min(t, c);
      }
    }
    if (t !== null) return Math.max(t, now + 1000);
    return null;
  }

  view(): MatchView {
    const d = this.data;
    return {
      room: d.room,
      config: d.config,
      seats: d.seats.map((s) => (s ? { profile: s.profile, connected: s.connected } : null)),
      phase: d.phase,
      series: { wins: [d.series.wins[0], d.series.wins[1]], game: d.series.game, done: d.series.done },
      seriesWinner: d.seriesWinner,
      forfeit: d.forfeit,
      game: d.game ? { id: d.gameId, o: [...d.game.o], starter: d.game.starter, blocks: d.game.blocks, moves: d.game.moves.map((m) => ({ ...m })), sleep: d.game.sleep === true, full: d.game.full === true } : null,
      pending: d.pending ? { o: [...d.pending.o], preparer: d.pending.preparer } : null,
      ready: [d.ready[0], d.ready[1]],
    };
  }
}
