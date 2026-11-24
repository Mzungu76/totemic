/**
 * Host della stanza: tiene i collegamenti (peer), controlla i gettoni dei posti, applica le azioni e manda a ognuno
 * la SUA vista. È indipendente dal trasporto: il Durable Object e la partita locale lo usano allo stesso modo.
 */
import { PROTOCOL_VERSION, type ClientMsg, type ServerMsg } from './protocol';
import { Room, type RoomSnapshot } from './room';

export type PeerId = string;
export type Emit = (peer: PeerId, msg: ServerMsg) => void;

export interface HostSnapshot {
  room: RoomSnapshot;
  /** tokens[posto] = gettone del posto umano, null per i bot. */
  tokens: (string | null)[];
}

export class RoomHost {
  readonly room: Room;
  private tokens: (string | null)[];
  private emit: Emit;
  private code: string;
  private peers = new Map<PeerId, number>();

  constructor(room: Room, tokens: (string | null)[], emit: Emit, code = 'local') {
    this.room = room;
    this.tokens = tokens;
    this.emit = emit;
    this.code = code;
  }

  static restore(snap: HostSnapshot, emit: Emit, code?: string): RoomHost {
    return new RoomHost(new Room(snap.room.config, snap.room), snap.tokens, emit, code);
  }

  snapshot(): HostSnapshot {
    return { room: this.room.snapshot(), tokens: this.tokens };
  }

  /** Rimette un collegamento al suo posto (dopo il risveglio del Durable Object). */
  attach(peer: PeerId, seat: number): void {
    this.peers.set(peer, seat);
  }

  /** Posto occupato da un peer, se si è presentato. */
  seatOf(peer: PeerId): number | undefined {
    return this.peers.get(peer);
  }

  message(peer: PeerId, msg: ClientMsg): void {
    if (msg.t === 'ping') return this.emit(peer, { t: 'pong' });
    if (msg.t === 'hello') {
      if (msg.v !== PROTOCOL_VERSION) return this.emit(peer, { t: 'error', code: 'bad-version', message: 'Versione del protocollo non supportata.' });
      if (msg.room !== this.code) return this.emit(peer, { t: 'error', code: 'bad-token', message: 'Stanza sconosciuta.' });
      const seat = this.tokens.findIndex((t) => t !== null && t === msg.token);
      if (seat < 0) return this.emit(peer, { t: 'error', code: 'bad-token', message: 'Gettone non valido.' });
      this.peers.set(peer, seat);
      return this.emit(peer, { t: 'welcome', v: PROTOCOL_VERSION, seat, view: this.room.view(seat) });
    }
    if (msg.t === 'act') {
      const seat = this.peers.get(peer);
      if (seat === undefined) return this.emit(peer, { t: 'error', code: 'not-joined', message: 'Presentati prima di giocare.' });
      const r = this.room.act(seat, msg.action, msg.seq);
      if (!r.ok) {
        // dopo un errore il client riceve lo stato aggiornato per riallinearsi
        this.emit(peer, { t: 'error', code: r.error, message: ERR[r.error] });
        return this.emit(peer, { t: 'state', view: this.room.view(seat) });
      }
      return this.broadcast();
    }
    this.emit(peer, { t: 'error', code: 'bad-message', message: 'Messaggio non valido.' });
  }

  disconnect(peer: PeerId): void {
    this.peers.delete(peer);
  }

  /**
   * Fa avanzare il bot di turno di un passo: prima ANNUNCIA la mossa, poi la COMPIE (due chiamate).
   * Restituisce cosa ha fatto, o null se non tocca a un bot.
   */
  advanceBot(): 'planned' | 'committed' | null {
    if (this.room.hasPending) {
      const r = this.room.commitBot();
      this.broadcast();
      return r.ok ? 'committed' : null;
    }
    const r = this.room.planBot();
    if (!r.ok) return null;
    this.broadcast();
    return 'planned';
  }

  /** Annuncio e mossa insieme. */
  stepBot(): boolean {
    const r = this.room.stepBot();
    if (r.ok) this.broadcast();
    return r.ok;
  }

  broadcast(): void {
    for (const [peer, seat] of this.peers) this.emit(peer, { t: 'state', view: this.room.view(seat) });
  }
}

const ERR: Record<string, string> = {
  'not-your-turn': 'Non è il tuo turno.',
  illegal: 'Azione non permessa.',
  stale: 'La partita è andata avanti: stato aggiornato.',
  'game-over': 'La partita è finita.',
  'bad-version': 'Versione non supportata.',
  'bad-token': 'Gettone non valido.',
  'not-joined': 'Presentati prima di giocare.',
  'bad-message': 'Messaggio non valido.',
};
