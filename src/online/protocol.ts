/**
 * Protocollo di Makoka online. Il gioco ha informazioni pubbliche (niente segreti): la stanza tiene solo il seme del totem,
 * chi inizia e l'elenco delle mosse; ogni client rigioca le mosse con il motore e ottiene lo stesso stato. Solo tipi e costanti.
 */
export const PROTOCOL_VERSION = 15; // 15: «variante libera» (Volo e Balzo anche da allineati, solo playtest senza Magie); 14: apertura «dal Fuoco» senza collegamenti fra teste girate; 13: apertura «dal Fuoco» nelle partite senza Magie (solo playtest); 12: Balzo nel gioco ufficiale (steps −6 con `to`); 11: regole della partita nella configurazione (Magie, Volo, orologio: solo il playtest le cambia); 10: Volo nel gioco ufficiale (steps −4 con `to`), orologio del server, «Abbandona» e partite annullate; 9: 9: Tre giri con i gettoni (3 effetti per la partita, Sonno o Rabbia: steps 0 sonno, −1 rabbia; +1 allo spareggio); 8: Tre giri con il gioco base, senza effetti e senza Spezza (solo rotazioni); 7: Tre giri con Spezza e Sigilla, senza effetti (steps −3 = Spezza, `to` = scatti); 6: Tre giri (Tre Lune o Scintilla) con Sonno, Rabbia e Paura (steps 0 sonno, −1 rabbia, −2 paura con `to`); 5: classico con Sonno, Rabbia, Inseguimento

/** Modalità: Tre Lune (al meglio di tre giri, la normale: l'unica che vale per la classifica) o Scintilla (un giro solo). */
export type Mode = 'lune' | 'scintilla';

export interface MatchConfig {
  /** Altezza del totem (4–6). */
  height: number;
  mode: Mode;
  /**
   * Regole diverse da quelle ufficiali (solo le sessioni del playtest; il server pubblico le toglie sempre, vedi `officialConfig`).
   * `magie`: Magie a testa (0–3, ufficiale 3). `volo`: Aquila e Gufo possono volare (ufficiale sì). `clockS`: tempo a testa in secondi
   * (0 = senza orologio; ufficiale 3/4/5 minuti secondo le teste, metà nella Scintilla). `incS`: secondi in più a ogni mossa (ufficiale 3).
   */
  magie?: number;
  volo?: boolean;
  /** «Variante libera» (solo con `magie` 0): Volo e Balzo anche per un animale allineato (`SleepState.libera`). */
  libera?: boolean;
  clockS?: number;
  incS?: number;
  /**
   * La stanza è nata dalla coda «Contro una persona» (la mette solo il server; `officialConfig` la toglie sempre). Solo le partite della coda
   * contano per la bravura: nelle stanze con un amico si gioca per esperienza, così non si possono costruire partite finte.
   */
  queued?: boolean;
}

/** Altezza del totem delle partite che valgono per la bravura (Elo) e per la classifica. */
export const RANKED_HEIGHT = 6;

/**
 * La partita vale per la bravura ufficiale e la classifica? Solo Tre Lune a 6 teste trovate dalla coda «Contro una persona» (tra premium).
 * Le stanze con un amico e tutte le altre partite online danno solo esperienza.
 */
export const isRanked = (c: Pick<MatchConfig, 'height' | 'mode' | 'queued'>): boolean => c.queued === true && c.mode === 'lune' && c.height === RANKED_HEIGHT;

export interface Profile {
  nick: string;
  face: number;
  /** Bravura dichiarata dal giocatore (da convalidare con il server quando ci saranno gli account). */
  rating?: number;
  /** Codice amico (pubblico): serve per aggiungersi agli amici a fine partita. */
  code?: string;
}

/** Credenziali del giocatore (id e segreto, dati dal server alla prima registrazione). Non si mostrano mai agli altri. */
export interface Auth {
  id: string;
  secret: string;
}

export type Phase = 'waiting' | 'playing' | 'over' | 'closed';

export interface MoveRec {
  pos: number;
  /** ≥ 1 = rotazione; −3 = Spezza dalla testa `pos` (di `to` scatti). Fino al protocollo 6: 0 = Sonno, −1 = Rabbia, −2 = Paura. */
  steps: number;
  /** Volo (steps −4): il posto dove scende l'uccello. Spezza (steps −3): gli scatti. Paura (steps −2, protocollo 6): il posto dove va la testa. */
  to?: number;
}

export interface MatchView {
  room: string;
  config: MatchConfig;
  /** Due posti: null finché nessuno si siede. */
  seats: ({ profile: Profile; connected: boolean } | null)[];
  phase: Phase;
  /** Partite vinte nella stanza (si conta anche la rivincita); `game` = numero della partita, `done` = partita finita. */
  series: { wins: [number, number]; game: number; done: boolean };
  /** Chi ha vinto la partita (−1 se non ancora). */
  seriesWinner: -1 | 0 | 1;
  /** Vero se la partita è finita perché uno ha abbandonato («Abbandona» o assente troppo a lungo), non per il tempo o il Makoka. */
  forfeit: boolean;
  /** Come è finita l'ultima partita (null mentre si gioca o prima della prima). */
  end: EndInfo | null;
  /** Orologio della partita in corso (null fuori dalla partita). */
  clock: ClockView | null;
  /** Partita in corso o appena finita. `id` cambia a ogni nuova partita. */
  /** `target` = giri da vincere (2 = Tre Lune, 1 = Scintilla): il totem parte allineato, lo stato si ottiene rigiocando le mosse.
   *  `magie` e `volo` ci sono solo se diversi dalle regole ufficiali (3 Magie, Volo). */
  game: { id: number; starter: 0 | 1; blocks: number; target: number; moves: MoveRec[]; magie?: number; volo?: boolean; libera?: boolean } | null;
  /** Chi ha già premuto «pronto» per la rivincita. */
  ready: [boolean, boolean];
}

/**
 * Come finisce una partita: Makoka (anche quello che vale per chi ha addormentato o fatto arrabbiare), tempo scaduto, «Abbandona»,
 * assenza troppo lunga. `quitter` = chi ha abbandonato (o finito il tempo); `void` = partita annullata, senza vincitore e senza bravura,
 * perché chi se n'è andato aveva fatto meno di `VOID_MOVES` mosse.
 */
export interface EndInfo {
  reason: 'makoka' | 'timeout' | 'resign' | 'forfeit';
  quitter?: 0 | 1;
  void?: boolean;
}

/**
 * Orologio come agli scacchi, tenuto dal server: `bank` = tempo rimasto a testa (ms) al momento `since` (ora del server); scorre solo per
 * chi è di turno (`turn`, −1 = fermo); `now` = ora del server quando è partito il messaggio (per allineare l'orologio del telefono).
 * `since` può stare nel futuro: è la pausa concessa all'inizio della partita, tra una Luna e l'altra e dopo ogni mossa (animazioni).
 */
export interface ClockView {
  bank: [number, number];
  turn: -1 | 0 | 1;
  since: number;
  now: number;
}

/** Orologio delle partite online: a testa per tutta la partita, più un incremento a ogni mossa (decisione dell'autore, 07/12/2026). */
export const CLOCK_INC_MS = 3000;
const CLOCK_BASE_S: Record<number, number> = { 4: 180, 5: 240, 6: 300 };
/** Tempo a testa: 3/4/5 minuti con 4/5/6 teste nella Tre Lune, la metà nella Scintilla. */
export const clockBaseMs = (height: number, mode: Mode): number => (CLOCK_BASE_S[height] ?? 300) * (mode === 'scintilla' ? 500 : 1000);
/** Tempo a testa e incremento di una configurazione (ms); `base` 0 = partita senza orologio. */
export const clockOf = (c: MatchConfig): { base: number; inc: number } => ({
  base: c.clockS === undefined ? clockBaseMs(c.height, c.mode) : c.clockS * 1000,
  inc: c.incS === undefined ? CLOCK_INC_MS : c.incS * 1000,
});
/** Pause in cui l'orologio non scorre: all'inizio della partita (presentazione e caduta del totem), tra le Lune e dopo ogni mossa. */
export const START_GRACE_MS = 6000;
export const LAP_GRACE_MS = 4000;
export const MOVE_GRACE_MS = 800;
/** Chi se ne va (o finisce il tempo) prima di aver fatto queste mosse non perde: la partita è annullata. */
export const VOID_MOVES = 2;

export type ClientMsg =
  | { t: 'hello'; v: number; token: string | null; profile: Profile; auth?: Auth }
  | { t: 'move'; seq: number; pos: number; steps: number; to?: number }
  /** «Abbandona»: la partita finisce subito, persa (o annullata se non si erano fatte almeno `VOID_MOVES` mosse). */
  | { t: 'resign' }
  | { t: 'ready' }
  /** Messaggio rapido: l'indice in QUICK_MESSAGES. */
  | { t: 'say'; i: number }
  | { t: 'ping' };

export type ErrorCode = 'bad-version' | 'full' | 'closed' | 'not-joined' | 'not-your-turn' | 'illegal' | 'stale' | 'bad-message';

export type ServerMsg =
  | { t: 'welcome'; v: number; seat: number; token: string; view: MatchView }
  | { t: 'state'; view: MatchView }
  | { t: 'error'; code: ErrorCode; message: string }
  /** Un messaggio rapido di chi siede in `seat`. */
  | { t: 'said'; seat: number; i: number }
  | { t: 'pong' };

/** Messaggi della coda per «Trova avversario». */
export type QueueClientMsg = { t: 'join'; v: number; config: MatchConfig; profile: Profile; auth?: Auth } | { t: 'cancel' } | { t: 'ping' };
/** `delayMs`: chi ha abbandonato molte partite di recente aspetta un po' prima di essere accoppiato. */
export type QueueServerMsg = { t: 'waiting'; delayMs?: number } | { t: 'matched'; room: string } | { t: 'error'; message: string; code?: 'premium' } | { t: 'pong' };

/** I messaggi rapidi della partita (gli stessi per tutti: viaggia solo l'indice). */
export const QUICK_MESSAGES = ['Ciao!', 'Bella mossa!', 'Ben fatto', 'Uff…', 'Ci penso', 'Grazie!', 'Rivincita?'] as const;
/** Pausa minima tra due messaggi rapidi dello stesso giocatore. */
export const SAY_GAP_MS = 1200;

/** GET /api/stats */
export interface StatsResponse {
  /** Giocatori collegati: in coda o seduti a un tavolo. */
  online: number;
}

/**
 * Fascia di bravura in cui la coda cerca un avversario, dopo `ms` di attesa: parte stretta e si allarga piano.
 * Due giocatori si accoppiano se la differenza sta nella fascia più larga dei due.
 */
export const searchWindow = (ms: number): number => Math.min(900, 60 + Math.floor(Math.max(0, ms) / 1000) * 12);

export interface CreateRoomRequest {
  config: MatchConfig;
  /** Solo playtest: la sessione di cui usare le regole (il server pubblico lo ignora). */
  session?: number;
}
export interface CreateRoomResponse {
  room: string;
}

/** Tempo dopo il quale chi resta solo, con l'avversario assente, vince a tavolino. */
export const FORFEIT_MS = 90_000;
/** Una stanza in cui nessuno entra si chiude dopo questo tempo. */
export const WAITING_MS = 30 * 60_000;
/** Una stanza abbandonata da entrambi si chiude dopo questo tempo. */
export const ABANDON_MS = 15 * 60_000;

export const ROOM_CODE_RE = /^[A-Z2-9]{5}$/;
/** Codice amico: sei caratteri, senza 0/O/1/I. */
export const FRIEND_CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;

// ───────────── giocatori, amici e classifica (Durable Object «players») ─────────────

/** POST /api/me: registra (senza id) o aggiorna il giocatore; a ogni chiamata il server lo segna «in linea». */
export interface MeRequest {
  id?: string;
  secret?: string;
  nick: string;
  face: number;
  /** Solo alla registrazione: la bravura già guadagnata in questo browser (il server la limita). */
  rating?: number;
  games?: number;
  /** Giorni della stagione in cui si è giocato: il server tiene solo quelli vicini a oggi. */
  days?: string[];
}
export interface FriendInfo {
  code: string;
  nick: string;
  face: number;
  rating: number;
  /** Punteggio di classifica (la bravura; la costanza è a parte). */
  score: number;
  /** In linea adesso (l'app è aperta). */
  online: boolean;
  /** Ultima volta visto (ms). */
  seen: number;
}
export interface InviteInfo {
  from: { code: string; nick: string; face: number };
  room: string;
  config: MatchConfig;
  at: number;
}
export interface MeResponse {
  id: string;
  /** Solo alla registrazione. */
  secret?: string;
  code: string;
  rating: number;
  games: number;
  /** Giorni della stagione corrente che il server conosce. */
  days: number;
  friends: FriendInfo[];
  invites: InviteInfo[];
  /** Iscritto (premium): può giocare in coda contro sconosciuti, ha bravura e posizione ufficiali. */
  premium: boolean;
}
/** POST /api/friends: `add` (codice) o `remove` (codice); risponde con gli amici. */
export interface FriendsRequest extends Auth {
  add?: string;
  remove?: string;
}
/** POST /api/invite: sfida un amico in una stanza già creata, oppure (`drop`) cancella l'invito ricevuto da quel codice. */
export interface InviteRequest extends Auth {
  to?: string;
  room?: string;
  config?: MatchConfig;
  drop?: string;
}
export interface BoardRow {
  code: string;
  nick: string;
  face: number;
  score: number;
}
/** GET /api/board: i migliori della stagione (giocatori veri che hanno giocato nel mese). */
export interface BoardResponse {
  season: string;
  top: BoardRow[];
}
/** Un giocatore è «in linea» se l'app si è fatta sentire da poco. */
export const ONLINE_MS = 75_000;
/** Un invito vale per questo tempo. */
export const INVITE_MS = 10 * 60_000;
/** Bravura massima accettata alla registrazione (quella guadagnata prima degli account). */
export const SIGNUP_RATING_MAX = 1600;
export const NICK_MAX = 14;
