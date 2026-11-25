/**
 * Logica pura di una partita online (senza Cloudflare né rete): due posti, serie, mosse, abbandoni.
 * La stanza (Durable Object) la tiene in memoria e la salva ad ogni cambiamento; i test la provano da sola.
 * Tutto lo stato è dati JSON semplici, così `snapshot()` / `MatchCore.restore()` bastano a persisterla.
 */
import { applyMove, createGame, type IState } from '../domain/interlock/model';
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
  series: { wins: [number, number]; game: number; loser: 0 | 1 | null; done: boolean };
  seriesWinner: -1 | 0 | 1;
  forfeit: boolean;
  gameId: number;
  game: { seed: number; starter: 0 | 1; blocks: number; moves: MoveRec[] } | null;
  ready: [boolean, boolean];
  createdAt: number;
}

export type Result<T = object> = ({ ok: true } & T) | { ok: false; code: ErrorCode; message: string };
const fail = (code: ErrorCode, message: string): { ok: false; code: ErrorCode; message: string } => ({ ok: false, code, message });

export function cleanProfile(p: Partial<Profile> | null | undefined): Profile {
  const nick = (typeof p?.nick === 'string' ? p.nick.replace(/\s+/g, ' ').trim().slice(0, NICK_MAX) : '') || 'Giocatore';
  const face = Number.isInteger(p?.face) && (p?.face as number) >= 0 && (p?.face as number) < 20 ? (p?.face as number) : 0;
  return { nick, face };
}

/** Lo stato del motore per una partita (identità del giocatore = numero del posto). */
export function replay(game: NonNullable<MatchData['game']>): IState {
  let s = createGame(game.seed, game.starter, game.blocks);
  for (const m of game.moves) s = applyMove(s, m);
  return s;
}

export class MatchCore {
  data: MatchData;

  constructor(room: string, config: MatchConfig, now: number) {
    const height = Number.isInteger(config.height) && config.height >= 3 && config.height <= 6 ? config.height : 6;
    this.data = {
      room,
      config: { height, fmt: config.fmt === 'single' ? 'single' : 'bo3' },
      seats: [null, null],
      phase: 'waiting',
      series: { wins: [0, 0], game: 1, loser: null, done: false },
      seriesWinner: -1,
      forfeit: false,
      gameId: 0,
      game: null,
      ready: [false, false],
      createdAt: now,
    };
  }

  static restore(data: MatchData): MatchCore {
    const c = new MatchCore(data.room, data.config, data.createdAt);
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

  private startGame(rand: () => number): void {
    const d = this.data;
    const starter: 0 | 1 = d.series.game === 1 || d.series.loser === null ? (rand() < 0.5 ? 0 : 1) : d.series.loser;
    d.gameId++;
    d.game = { seed: Math.floor(rand() * 2 ** 32) >>> 0, starter, blocks: d.config.height, moves: [] };
    d.phase = 'playing';
    d.ready = [false, false];
  }

  move(seat: number, seq: number, pos: number, steps: number): Result {
    const d = this.data;
    if (d.phase !== 'playing' || !d.game) return fail('stale', 'Non si sta giocando una partita.');
    if (!Number.isInteger(pos) || !Number.isInteger(steps)) return fail('illegal', 'Mossa non valida.');
    if (seq !== d.game.moves.length) return fail('stale', 'La mossa arriva fuori tempo.');
    const state = replay(d.game);
    if (state.over) return fail('stale', 'La partita è finita.');
    if (state.current !== seat) return fail('not-your-turn', 'Non tocca a te.');
    let next: IState;
    try {
      next = applyMove(state, { pos, steps });
    } catch {
      return fail('illegal', 'Mossa illegale.');
    }
    d.game.moves.push({ pos, steps });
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
      if (d.phase === 'over') d.series = { wins: [0, 0], game: 1, loser: null, done: false };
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
      if ((d.phase === 'playing' || d.phase === 'between') && gone[seat] > FORFEIT_MS && d.seats[other]?.connected) {
        d.phase = 'over';
        d.series.done = true;
        d.seriesWinner = other;
        d.forfeit = true;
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
      game: d.game ? { id: d.gameId, seed: d.game.seed, starter: d.game.starter, blocks: d.game.blocks, moves: d.game.moves.map((m) => ({ ...m })) } : null,
      ready: [d.ready[0], d.ready[1]],
    };
  }
}
