/**
 * Logica pura di una partita online (senza Cloudflare né rete): due posti, la partita Tre giri (Tre Lune o Scintilla, con le Magie e il
 * Volo), mosse, orologio, abbandoni («Abbandona», assenza troppo lunga, partite annullate), rivincita. La stanza (Durable Object) la tiene in memoria e la salva ad ogni cambiamento; i test la provano da sola.
 * Tutto lo stato è dati JSON semplici, così `snapshot()` / `MatchCore.restore()` bastano a persisterla.
 */
import { createGameFrom, isPassMove, type IState } from '../domain/interlock/model';
import { TOKENS, applySleepMove, withRounds } from '../domain/interlock/sleep';
import { checkNickname } from '../domain/rating/nickname';
import { ABANDON_MS, FORFEIT_MS, FRIEND_CODE_RE, LAP_GRACE_MS, MOVE_GRACE_MS, NICK_MAX, START_GRACE_MS, VOID_MOVES, WAITING_MS, clockOf, type EndInfo, type ErrorCode, type MatchConfig, type MatchView, type MoveRec, type Phase, type Profile } from './protocol';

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
  game: {
    starter: 0 | 1;
    blocks: number;
    target: number;
    moves: MoveRec[];
    /** Chi ha fatto ogni mossa (per le partite annullate: chi se ne va prima di `VOID_MOVES` mosse). */
    by?: (0 | 1)[];
    /** Regole: 'balzo' = Magie, Volo e Balzo (protocollo 12); 'volo' = Magie e Volo (11, chiuso); 'gettoni' = Tre giri con 3 Magie e +1 allo spareggio (9); 'classico' (8); 'spezza' (7). Solo 'balzo' è in uso. */
    rules?: 'balzo' | 'volo' | 'gettoni' | 'classico' | 'spezza';
    /** Orologio (vedi `ClockView`): tempo rimasto a testa al momento `since`, chi è di turno (−1 = fermo). */
    clock?: { bank: [number, number]; turn: -1 | 0 | 1; since: number };
    /** Regole diverse dalle ufficiali (sessioni del playtest): Magie a testa e Volo. Assenti = 3 Magie e Volo. */
    magie?: number;
    volo?: boolean;
    /** «Variante libera» (solo senza Magie): Volo e Balzo anche da allineati. */
    libera?: boolean;
    /** Ora del server di ogni mossa (ms), per i tempi di riflessione dell'archivio del playtest; `startedAt` = inizio della partita. */
    at?: number[];
    startedAt?: number;
  } | null;
  /** Come è finita l'ultima partita. */
  end?: EndInfo | null;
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

/** La configurazione ufficiale: altezza 4–6 (6 se non valida), modalità Tre Lune salvo Scintilla esplicita; nessuna regola diversa. */
export function officialConfig(c: Partial<MatchConfig> | null | undefined): MatchConfig {
  const height = Number.isInteger(c?.height) && (c?.height as number) >= 4 && (c?.height as number) <= 6 ? (c?.height as number) : 6;
  return { height, mode: c?.mode === 'scintilla' ? 'scintilla' : 'lune' };
}

const intIn = (v: unknown, lo: number, hi: number): number | undefined => (typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi ? v : undefined);

/**
 * La configurazione pulita, con le regole diverse dalle ufficiali se valide (Magie 0–3, Volo, orologio 0 o 30–3600 s, incremento 0–60 s).
 * La usa la stanza: le regole arrivano solo dal server del playtest. Il server pubblico passa sempre da `officialConfig`.
 */
export function cleanConfig(c: Partial<MatchConfig> | null | undefined): MatchConfig {
  const out: MatchConfig = officialConfig(c);
  const magie = intIn(c?.magie, 0, TOKENS);
  if (magie !== undefined && magie !== TOKENS) out.magie = magie;
  if (c?.volo === false) out.volo = false;
  if (c?.libera === true && out.magie === 0) out.libera = true;
  const clockS = intIn(c?.clockS, 0, 3600);
  if (clockS !== undefined && (clockS === 0 || clockS >= 30)) out.clockS = clockS;
  const incS = intIn(c?.incS, 0, 60);
  if (incS !== undefined) out.incS = incS;
  if (c?.queued === true) out.queued = true; // lo mette solo il lobby sul server: `officialConfig` lo toglie da ogni richiesta dei client
  return out;
}

/** La partita Tre giri all'inizio (identità del giocatore = numero del posto). */
export const startState = (game: Pick<NonNullable<MatchData['game']>, 'starter' | 'blocks' | 'target' | 'magie' | 'volo' | 'libera'>): IState =>
  // senza Magie: apertura «dal Fuoco»; «variante libera»: Volo e Balzo anche da allineati
  withRounds(createGameFrom(new Array(game.blocks).fill(1), game.starter), game.target, game.magie ?? TOKENS, game.volo ?? true, game.volo ?? true, game.magie === 0, game.magie === 0 && game.libera === true);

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
    if (!data.config.mode || (data.game && (typeof data.game.target !== 'number' || data.game.rules !== 'balzo'))) {
      c.data = { ...data, config: cleanConfig(data.config), phase: 'closed', game: null, ready: [false, false] };
    }
    return c;
  }

  snapshot(): MatchData {
    return this.data;
  }

  /** Siede un giocatore (il primo che arriva ha il posto 0) o lo riporta al suo posto se ha già un gettone. */
  join(token: string | null, profile: Partial<Profile>, now: number, newToken: () => string, rand: () => number): Result<{ seat: number; token: string }> {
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
    if (d.seats[0] && d.seats[1] && d.phase === 'waiting') this.startGame(rand, now);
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
  private startGame(rand: () => number, now: number): void {
    const d = this.data;
    d.ready = [false, false];
    const starter: 0 | 1 = d.series.loser === null ? (rand() < 0.5 ? 0 : 1) : d.series.loser;
    d.gameId++;
    const { base } = clockOf(d.config);
    d.game = {
      starter,
      blocks: d.config.height,
      target: d.config.mode === 'scintilla' ? 1 : 2,
      moves: [],
      by: [],
      at: [],
      startedAt: now,
      rules: 'balzo',
      ...(d.config.magie !== undefined ? { magie: d.config.magie } : {}),
      ...(d.config.volo === false ? { volo: false } : {}),
      ...(d.config.libera === true ? { libera: true } : {}),
      // senza orologio (`clockS` 0) la partita non ha tempo: niente `clock`
      ...(base > 0 ? { clock: { bank: [base, base] as [number, number], turn: starter, since: now + START_GRACE_MS } } : {}),
    };
    d.end = null;
    d.series.done = false;
    d.phase = 'playing';
  }

  /** Mosse fatte da `seat` nella partita in corso. */
  private movesBy(seat: 0 | 1): number {
    return (this.data.game?.by ?? []).filter((b) => b === seat).length;
  }

  /**
   * Fine della partita senza Makoka: tempo scaduto, «Abbandona» o assenza. Vince l'altro, salvo che chi se ne va non abbia ancora fatto
   * `VOID_MOVES` mosse: allora la partita è annullata (nessun vincitore, la bravura non cambia). Il tempo scaduto dopo qualche mossa è una
   * sconfitta normale, non un abbandono.
   */
  private quit(seat: 0 | 1, reason: 'timeout' | 'resign' | 'forfeit'): void {
    const d = this.data;
    const other: 0 | 1 = seat === 0 ? 1 : 0;
    const isVoid = this.movesBy(seat) < VOID_MOVES;
    d.phase = 'over';
    d.series.done = true;
    d.ready = [false, false];
    d.forfeit = reason !== 'timeout';
    d.end = { reason, quitter: seat, ...(isVoid ? { void: true } : {}) };
    if (d.game?.clock) d.game.clock = { ...d.game.clock, turn: -1 };
    if (isVoid) {
      d.seriesWinner = -1;
      d.series.loser = null;
      return;
    }
    d.series.wins[other]++;
    d.series.loser = seat;
    d.seriesWinner = other;
  }

  /** «Abbandona»: solo durante la partita. */
  resign(seat: number): Result {
    const d = this.data;
    if (d.phase !== 'playing' || !d.game) return fail('stale', 'Non si sta giocando una partita.');
    this.quit(seat as 0 | 1, 'resign');
    return { ok: true };
  }

  /** Il tempo è finito per chi è di turno? (Allora la partita è finita.) */
  private expired(now: number): boolean {
    const c = this.data.game?.clock;
    if (!c || c.turn < 0 || this.data.phase !== 'playing') return false;
    const turn = c.turn as 0 | 1;
    if (now - c.since < c.bank[turn]) return false;
    c.bank[turn] = 0;
    this.quit(turn, 'timeout');
    return true;
  }

  move(seat: number, seq: number, pos: number, steps: number, to?: number, now = Date.now()): Result {
    const d = this.data;
    if (d.phase !== 'playing' || !d.game) return fail('stale', 'Non si sta giocando una partita.');
    if (this.expired(now)) return fail('stale', 'Tempo scaduto.');
    if (!Number.isInteger(pos) || !Number.isInteger(steps) || (to !== undefined && !Number.isInteger(to))) return fail('illegal', 'Mossa non valida.');
    // il «passo» (tempo scaduto del turno) esiste solo nel gioco locale: online c'è l'orologio della partita, e il client non può saltare il turno da sé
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
    (d.game.by ??= []).push(seat as 0 | 1);
    (d.game.at ??= []).push(now);
    const c = d.game.clock;
    if (c && c.turn === seat) {
      // il tempo speso (mai negativo: durante le pause non scorre) più l'incremento
      c.bank[seat] = c.bank[seat] - Math.max(0, now - c.since) + clockOf(d.config).inc;
      const lapEnded = (next.sleep?.rounds?.lap ?? 1) !== (state.sleep?.rounds?.lap ?? 1);
      c.turn = next.over ? -1 : next.current;
      c.since = now + (lapEnded ? LAP_GRACE_MS : MOVE_GRACE_MS);
    }
    if (next.over) {
      const w = next.winner as 0 | 1;
      d.series.wins[w]++;
      d.series.loser = w === 0 ? 1 : 0;
      d.series.done = true;
      d.seriesWinner = w;
      d.end = { reason: 'makoka' };
      d.phase = 'over';
    }
    return { ok: true };
  }

  /** «Sono pronto»: quando lo sono entrambi parte la prossima partita (o una nuova serie dopo la fine). */
  ready(seat: number, rand: () => number, now = Date.now()): Result {
    const d = this.data;
    if (d.phase !== 'over') return fail('stale', 'Non è il momento.');
    d.ready[seat] = true;
    if (d.ready[0] && d.ready[1]) {
      // rivincita: si conta la nuova partita (le vittorie nella stanza restano), la inizia chi ha perso
      d.series.game++;
      d.seriesWinner = -1;
      d.forfeit = false;
      this.startGame(rand, now);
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
        this.quit(seat, 'forfeit');
        changed = true;
      }
    }
    // tempo scaduto (anche per chi è scollegato: l'orologio continua a scorrere)
    if (this.expired(now)) changed = true;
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
    const c = d.game?.clock;
    if (d.phase === 'playing' && c && c.turn >= 0) {
      const e = c.since + c.bank[c.turn as 0 | 1] + 1;
      t = t === null ? e : Math.min(t, e);
    }
    if (t !== null) return Math.max(t, now + 250);
    return null;
  }

  view(now = Date.now()): MatchView {
    const d = this.data;
    const c = d.game?.clock;
    return {
      room: d.room,
      config: d.config,
      seats: d.seats.map((s) => (s ? { profile: s.profile, connected: s.connected } : null)),
      phase: d.phase,
      series: { wins: [d.series.wins[0], d.series.wins[1]], game: d.series.game, done: d.series.done },
      seriesWinner: d.seriesWinner,
      forfeit: d.forfeit,
      end: d.end ?? null,
      clock: c ? { bank: [c.bank[0], c.bank[1]], turn: c.turn, since: c.since, now } : null,
      game: d.game
        ? {
            id: d.gameId,
            starter: d.game.starter,
            blocks: d.game.blocks,
            target: d.game.target,
            moves: d.game.moves.map((m) => ({ ...m })),
            ...(d.game.magie !== undefined ? { magie: d.game.magie } : {}),
            ...(d.game.volo === false ? { volo: false } : {}),
            ...(d.game.libera === true ? { libera: true } : {}),
          }
        : null,
      ready: [d.ready[0], d.ready[1]],
    };
  }
}
