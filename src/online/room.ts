/**
 * La stanza: unica autorità sulla partita «identità segrete». Contiene lo stato completo (comprese le identità),
 * i bot, e produce per ogni posto una vista che non rivela mai ciò che quel posto non può sapere.
 * Puro TypeScript: gira nel browser (partita locale) e in un Durable Object (online).
 */
import { applyAction, createSecretGame, DEFAULT_SECRET_RULES, headOf, publicAction, viewOf, type SAction, type SecretRules, type SState } from '../domain/secret/model';
import { makeSecretBot, type SecretBot } from '../domain/secret/bots';
import type { ErrorCode, RoomView, SeatConfig, SeatInfo } from './protocol';

export interface RoomConfig {
  seats: SeatConfig[];
  seed: number;
  rules?: Partial<SecretRules>;
}

export type ActResult = { ok: true; seq: number } | { ok: false; error: ErrorCode };

/** Tutto ciò che serve per riprendere la partita (es. dopo il riavvio di un Durable Object). Contiene i segreti: solo lato stanza. */
export interface RoomSnapshot {
  config: RoomConfig;
  state: SState;
  seq: number;
}

export class Room {
  readonly config: RoomConfig;
  private s: SState;
  private bots: (SecretBot | null)[];
  private n = 0;
  /** Mossa del bot già decisa ma non ancora compiuta (si annuncia, poi si esegue). */
  private pending: { seat: number; action: SAction } | null = null;

  constructor(config: RoomConfig, snapshot?: RoomSnapshot) {
    this.config = config;
    const players = config.seats.length;
    this.s = snapshot ? snapshot.state : createSecretGame(players, config.seed, { ...DEFAULT_SECRET_RULES, ...config.rules });
    this.n = snapshot ? snapshot.seq : 0;
    this.bots = config.seats.map((seat, p) => (seat.kind === 'bot' ? makeSecretBot(seat.level ?? 3, p, config.seed) : null));
  }

  get seq(): number {
    return this.n;
  }

  get over(): boolean {
    return this.s.over;
  }

  get current(): number {
    return this.s.current;
  }

  snapshot(): RoomSnapshot {
    return { config: this.config, state: this.s, seq: this.n };
  }

  view(seat: number): RoomView {
    if (seat < 0 || seat >= this.config.seats.length) throw new Error('Posto inesistente');
    const seats: SeatInfo[] = this.config.seats.map((c, p) => ({ ...c, alive: this.s.alive[p] }));
    return {
      seq: this.n,
      seat,
      seats,
      game: viewOf(this.s, seat),
      over: this.s.over,
      winner: this.s.winner,
      reveal: this.s.over ? this.config.seats.map((_, p) => headOf(this.s, p)) : null,
      // la testa di una puntata resta segreta anche mentre un bot la sta per compiere
      intent: this.pending ? { seat: this.pending.seat, action: publicAction(this.pending.action) } : null,
    };
  }

  /** Un giocatore (non un bot) compie un'azione. `seq` opzionale: se diverso dall'attuale, il client era rimasto indietro. */
  act(seat: number, action: SAction, seq?: number): ActResult {
    if (this.s.over) return { ok: false, error: 'game-over' };
    if (this.config.seats[seat]?.kind !== 'human') return { ok: false, error: 'not-your-turn' };
    if (seq !== undefined && seq !== this.n) return { ok: false, error: 'stale' };
    return this.apply(seat, action);
  }

  /** Posto del bot che deve muovere, se c'è. */
  nextBot(): number | null {
    if (this.s.over) return null;
    return this.bots[this.s.current] ? this.s.current : null;
  }

  /** Mossa annunciata e non ancora compiuta. */
  get hasPending(): boolean {
    return this.pending !== null;
  }

  /** Il bot di turno decide e ANNUNCIA la mossa: lo stato non cambia finché non viene compiuta (commitBot). */
  planBot(): ActResult {
    const seat = this.nextBot();
    if (seat === null) return { ok: false, error: 'not-your-turn' };
    if (this.pending) return { ok: true, seq: this.n };
    this.pending = { seat, action: this.bots[seat]!.act(viewOf(this.s, seat)) };
    return { ok: true, seq: this.n };
  }

  /** Compie la mossa annunciata. */
  commitBot(): ActResult {
    const p = this.pending;
    if (!p) return { ok: false, error: 'illegal' };
    this.pending = null;
    return this.apply(p.seat, p.action);
  }

  /** Annuncio e mossa in un colpo solo (per i test e per le simulazioni). */
  stepBot(): ActResult {
    const planned = this.planBot();
    return planned.ok ? this.commitBot() : planned;
  }

  private apply(seat: number, action: SAction): ActResult {
    if (seat !== this.s.current) return { ok: false, error: 'not-your-turn' };
    const pre = this.s;
    try {
      this.s = applyAction(this.s, action);
    } catch {
      return { ok: false, error: 'illegal' };
    }
    this.n++;
    // i bot osservano l'azione dal proprio punto di vista (mai quello della stanza)
    this.bots.forEach((b, p) => {
      if (b && p !== seat) b.observe(viewOf(pre, p), seat, publicAction(action));
    });
    return { ok: true, seq: this.n };
  }
}
