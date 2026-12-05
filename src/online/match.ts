/**
 * Logica pura di una partita online (senza Cloudflare né rete): due posti, la partita Tre giri (Tre Lune o Scintilla), mosse, abbandoni,
 * rivincita. La stanza (Durable Object) la tiene in memoria e la salva ad ogni cambiamento; i test la provano da sola.
 * Tutto lo stato è dati JSON semplici, così `snapshot()` / `MatchCore.restore()` bastano a persisterla.
 */
import { createGameFrom, isPassMove, type IState } from '../domain/interlock/model';
import { applySleepMove, withRounds } from '../domain/interlock/sleep';
import { checkNickname } from '../domain/rating/nickname';
import { ABANDON_MS, FORFEIT_MS, FRIEND_CODE_RE, NICK_MAX, WAITING_MS, type ErrorCode, type MatchConfig, type MatchView, type MoveRec, type Phase, type Profile } from './protocol';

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
  /** Partite vinte nella stanza; `loser` = chi ha perso l'ultima (inizia la rivincita). */
  series: { wins: [number, number]; game: number; loser: 0 | 1 | null; done: boolean };
  seriesWinner: -1 | 0 | 1;
  forfeit: boolean;
  gameId: number;
  /** La partita: totem allineato, `target` giri da vincere (2 = Tre Lune, 1 = Scintilla). */
  game: { starter: 0 | 1; blocks: number; target: number; moves: MoveRec[]; /** Regole della partita: 'gettoni' = Tre giri con 3 effetti (Sonno o Rabbia) per la partita e +1 allo spareggio (protocollo 9); 'classico' = gioco base senza effetti (protocollo 8); 'spezza' = con Spezza e Sigilla (protocollo 7). Solo 'gettoni' è in uso. */ rules?: 'gettoni' | 'classico' | 'spezza' } | null;
  ready: [boolean, boolean];
  createdAt: number;
}

export type Result<T = object> = ({ ok: true } & T) | { ok: false; code: ErrorCode; message: string };
const fail = (code: ErrorCode, message: string): { ok: false; code: ErrorCode; message: string } => ({ ok: false, code, message });

/** Il soprannome da mostrare agli altri: uno offensivo diventa «Giocatore». */
export function publicNick(nick: string): string {
  const r = checkNickname(nick);
  return !r.ok && r.reason === 'banned' ? 'Giocatore' : nick;
}

export function cleanProfile(p: Partial<Profile> | null | undefined): Profile {
  const nick = publicNick((typeof p?.nick === 'string' ? p.nick.replace(/\s+/g, ' ').trim().slice(0, NICK_MAX) : '') || 'Giocatore');
  const face = Number.isInteger(p?.face) && (p?.face as number) >= 0 && (p?.face as number) < 40 ? (p?.face as number) : 0;
  const rating = typeof p?.rating === 'number' && Number.isFinite(p.rating) ? Math.max(400, Math.min(3000, Math.round(p.rating))) : undefined;
  const code = typeof p?.code === 'string' && FRIEND_CODE_RE.test(p.code) ? p.code : undefined;
  return { nick, face, ...(rating === undefined ? {} : { rating }), ...(code ? { code } : {}) };
}

/** La configurazione pulita: altezza 4–6 (6 se non valida), modalità Tre Lune salvo Scintilla esplicita. */
export function cleanConfig(c: Partial<MatchConfig> | null | undefined): MatchConfig {
  const height = Number.isInteger(c?.height) && (c?.height as number) >= 4 && (c?.height as number) <= 6 ? (c?.height as number) : 6;
  return { height, mode: c?.mode === 'scintilla' ? 'scintilla' : 'lune' };
}

/** La partita Tre giri all'inizio (identità del giocatore = numero del posto). */
export const startState = (game: Pick<NonNullable<MatchData['game']>, 'starter' | 'blocks' | 'target'>): IState => withRounds(createGameFrom(new Array(game.blocks).fill(1), game.starter), game.target);

/** Lo stato del motore per una partita, rigiocando le mosse. */
export function replay(game: NonNullable<MatchData['game']>): IState {
  let s = startState(game);
  for (const m of game.moves) s = applySleepMove(s, m);
  return s;
}

const LIVE: Phase[] = ['playing'];

export class MatchCore {
  data: MatchData;

  constructor(room: string, config: Partial<MatchConfig>, now: number) {
    this.data = {
      room,
      config: cleanConfig(config),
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
    // stanze salvate da versioni precedenti (gioco classico, regola della torta, Tre giri con gli effetti di prima, con Spezza e Sigilla o senza effetti): si chiudono
    if (!data.config.mode || (data.game && (typeof data.game.target !== 'number' || data.game.rules !== 'gettoni'))) {
      c.data = { ...data, config: cleanConfig(data.config), phase: 'closed', game: null, ready: [false, false] };
    }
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

  /** Nuova partita: totem allineato; la prima la inizia la sorte, la rivincita chi ha perso. */
  private startGame(rand: () => number): void {
    const d = this.data;
    d.ready = [false, false];
    const starter: 0 | 1 = d.series.loser === null ? (rand() < 0.5 ? 0 : 1) : d.series.loser;
    d.gameId++;
    d.game = { starter, blocks: d.config.height, target: d.config.mode === 'scintilla' ? 1 : 2, moves: [], rules: 'gettoni' };
    d.series.done = false;
    d.phase = 'playing';
  }

  move(seat: number, seq: number, pos: number, steps: number, to?: number): Result {
    const d = this.data;
    if (d.phase !== 'playing' || !d.game) return fail('stale', 'Non si sta giocando una partita.');
    if (!Number.isInteger(pos) || !Number.isInteger(steps) || (to !== undefined && !Number.isInteger(to))) return fail('illegal', 'Mossa non valida.');
    // il «passo» (tempo scaduto) esiste solo nel gioco locale: online non c'è un timer del turno, e il client non può saltare il turno da sé
    if (isPassMove({ pos, steps })) return fail('illegal', 'Mossa non valida.');
    if (seq !== d.game.moves.length) return fail('stale', 'La mossa arriva fuori tempo.');
    const state = replay(d.game);
    if (state.over) return fail('stale', 'La partita è finita.');
    if (state.current !== seat) return fail('not-your-turn', 'Non tocca a te.');
    let next: IState;
    try {
      next = applySleepMove(state, { pos, steps, ...(to !== undefined ? { to } : {}) });
    } catch {
      return fail('illegal', 'Mossa illegale.');
    }
    d.game.moves.push({ pos, steps, ...(to !== undefined ? { to } : {}) });
    if (next.over) {
      const w = next.winner as 0 | 1;
      d.series.wins[w]++;
      d.series.loser = w === 0 ? 1 : 0;
      d.series.done = true;
      d.seriesWinner = w;
      d.phase = 'over';
    }
    return { ok: true };
  }

  /** «Sono pronto»: quando lo sono entrambi parte la prossima partita (o una nuova serie dopo la fine). */
  ready(seat: number, rand: () => number): Result {
    const d = this.data;
    if (d.phase !== 'over') return fail('stale', 'Non è il momento.');
    d.ready[seat] = true;
    if (d.ready[0] && d.ready[1]) {
      // rivincita: si conta la nuova partita (le vittorie nella stanza restano), la inizia chi ha perso
      d.series.game++;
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
      game: d.game ? { id: d.gameId, starter: d.game.starter, blocks: d.game.blocks, target: d.game.target, moves: d.game.moves.map((m) => ({ ...m })) } : null,
      ready: [d.ready[0], d.ready[1]],
    };
  }
}
