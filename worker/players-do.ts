/**
 * Il Durable Object dei giocatori («players», uno solo): identità, bravura ufficiale, giorni di gioco, amici, inviti e classifica.
 * Dati in SQLite. Ogni giocatore ha un id e un segreto (solo l'hash è salvato) e un codice amico pubblico di sei caratteri.
 * La bravura cambia solo qui, con i risultati che le stanze (MatchDO) mandano a fine partita Tre Lune: il browser non la decide.
 */
import { DurableObject } from 'cloudflare:workers';
import { cleanProfile, officialConfig, publicNick } from '../src/online/match';
import { acceptDays, newFriendCode, QUIT_WINDOW, queueDelayMs, rateMatch, seasonRange, seasonScore, signupBravura } from '../src/online/players';
import { FRIEND_CODE_RE, INVITE_MS, ONLINE_MS, ROOM_CODE_RE, type Auth, type BoardResponse, type BoardRow, type FriendInfo, type FriendsRequest, type InviteInfo, type InviteRequest, type MeRequest, type MeResponse } from '../src/online/protocol';
import { START_RATING, type Bravura } from '../src/domain/progress/score';
import { randomToken, randomUnit } from './util';

/**
 * Risultato di una partita online, mandato da una stanza: `winner` 0/1 per una Tre Lune che conta per la bravura, −1 se non conta
 * (Scintilla o partita annullata); `quitter` = chi ha abbandonato («Abbandona», assenza, o tempo finito prima di fare le prime mosse).
 */
export interface MatchResult {
  key: string;
  winner: -1 | 0 | 1;
  seats: ({ auth: Auth | null; rating?: number } | null)[];
  quitter?: 0 | 1;
}

interface PlayerRow {
  id: string;
  hash: string;
  code: string;
  nick: string;
  face: number;
  rating: number;
  games: number;
  seen: number;
  premium: number;
  [k: string]: SqlStorageValue;
}

const today = () => new Date().toISOString().slice(0, 10);
const MAX_FRIENDS = 100;
const BOARD_TOP = 100;

async function sha(s: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d), (x) => x.toString(16).padStart(2, '0')).join('');
}

const fail = (status: number, message: string) => Response.json({ error: message }, { status });

export class PlayersDO extends DurableObject<Env> {
  private sql: SqlStorage;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, hash TEXT NOT NULL, code TEXT NOT NULL UNIQUE, nick TEXT NOT NULL, face INTEGER NOT NULL, rating INTEGER NOT NULL, games INTEGER NOT NULL, seen INTEGER NOT NULL, created INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS days (id TEXT NOT NULL, day TEXT NOT NULL, PRIMARY KEY (id, day));
      CREATE TABLE IF NOT EXISTS friends (a TEXT NOT NULL, b TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (a, b));
      CREATE TABLE IF NOT EXISTS invites (to_id TEXT NOT NULL, from_id TEXT NOT NULL, room TEXT NOT NULL, config TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (to_id, from_id));
      CREATE TABLE IF NOT EXISTS results (key TEXT PRIMARY KEY, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS played (id TEXT NOT NULL, at INTEGER NOT NULL, quit INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS played_id ON played (id, at);
    `);
    // premium (dal 2026-12): chi aveva già giocato prima resta in classifica; gli altri si iscrivono con /api/premium
    if (!this.sql.exec<{ name: string }>('PRAGMA table_info(players)').toArray().some((c) => c.name === 'premium')) {
      this.sql.exec('ALTER TABLE players ADD COLUMN premium INTEGER NOT NULL DEFAULT 0');
      this.sql.exec('UPDATE players SET premium = 1 WHERE games > 0');
    }
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/(api\/)?/, '');
    try {
      if (path === 'board' && request.method === 'GET') return Response.json(this.board(), { headers: { 'cache-control': 'no-store' } });
      if (request.method !== 'POST') return fail(405, 'Metodo non valido');
      const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
      if (!body) return fail(400, 'Richiesta non valida');
      if (path === 'me') return await this.me(body as unknown as MeRequest);
      if (path === 'friends') return await this.friends(body as unknown as FriendsRequest);
      if (path === 'invite') return await this.invite(body as unknown as InviteRequest);
      if (path === 'result') return Response.json(await this.result(body as unknown as MatchResult));
      if (path === 'premium') return await this.subscribe(body as unknown as Auth);
      if (path === 'status') return Response.json({ premium: (await this.verify(body as unknown as Auth))?.premium === 1 });
      if (path === 'penalty') return Response.json({ delayMs: await this.penalty(body as { auth?: Auth }) });
      return fail(404, 'Not found');
    } catch (e) {
      return fail(500, e instanceof Error ? e.message : 'Errore');
    }
  }

  private row(id: string): PlayerRow | null {
    return this.sql.exec<PlayerRow>('SELECT * FROM players WHERE id = ?', id).toArray()[0] ?? null;
  }

  private byCode(code: string): PlayerRow | null {
    return this.sql.exec<PlayerRow>('SELECT * FROM players WHERE code = ?', code).toArray()[0] ?? null;
  }

  private async verify(auth: Partial<Auth> | null | undefined): Promise<PlayerRow | null> {
    if (!auth || typeof auth.id !== 'string' || typeof auth.secret !== 'string' || auth.id.length > 64) return null;
    const p = this.row(auth.id);
    return p && p.hash === (await sha(auth.secret)) ? p : null;
  }

  private seasonDays(id: string): number {
    const { from, to } = seasonRange(today());
    return this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM days WHERE id = ? AND day >= ? AND day < ?', id, from, to).one().n;
  }

  private friendList(id: string): FriendInfo[] {
    const { from, to } = seasonRange(today());
    const now = Date.now();
    const rows = this.sql
      .exec<PlayerRow & { n: number }>(
        `SELECT p.*, (SELECT COUNT(*) FROM days d WHERE d.id = p.id AND d.day >= ? AND d.day < ?) AS n
         FROM friends f JOIN players p ON p.id = f.b WHERE f.a = ? ORDER BY f.at`,
        from,
        to,
        id,
      )
      .toArray();
    return rows
      .map((p) => ({ code: p.code, nick: publicNick(p.nick), face: p.face, rating: p.rating, score: seasonScore(p.rating), online: now - p.seen < ONLINE_MS, seen: p.seen }))
      .sort((a, b) => b.score - a.score);
  }

  private inviteList(id: string): InviteInfo[] {
    const since = Date.now() - INVITE_MS;
    this.sql.exec('DELETE FROM invites WHERE at < ?', since);
    return this.sql
      .exec<{ room: string; config: string; at: number; code: string; nick: string; face: number }>(
        'SELECT i.room, i.config, i.at, p.code, p.nick, p.face FROM invites i JOIN players p ON p.id = i.from_id WHERE i.to_id = ? ORDER BY i.at DESC',
        id,
      )
      .toArray()
      .map((r) => ({ from: { code: r.code, nick: publicNick(r.nick), face: r.face }, room: r.room, config: officialConfig(JSON.parse(r.config)), at: r.at }));
  }

  private meResponse(p: PlayerRow, secret?: string): MeResponse {
    return { id: p.id, ...(secret ? { secret } : {}), code: p.code, rating: p.rating, games: p.games, days: this.seasonDays(p.id), friends: this.friendList(p.id), invites: this.inviteList(p.id), premium: p.premium === 1 };
  }

  private async me(req: MeRequest): Promise<Response> {
    const prof = cleanProfile({ nick: req.nick, face: req.face });
    const now = Date.now();
    let id: string;
    let secret: string | undefined;
    if (req.id || req.secret) {
      const p = await this.verify(req as Auth);
      if (!p) return fail(401, 'Giocatore sconosciuto');
      id = p.id;
      this.sql.exec('UPDATE players SET nick = ?, face = ?, seen = ? WHERE id = ?', prof.nick, prof.face, now, id);
    } else {
      const b = signupBravura(req.rating, req.games);
      id = randomToken();
      secret = randomToken();
      let code = newFriendCode(randomUnit);
      for (let i = 0; i < 8 && this.byCode(code); i++) code = newFriendCode(randomUnit);
      this.sql.exec('INSERT INTO players (id, hash, code, nick, face, rating, games, seen, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', id, await sha(secret), code, prof.nick, prof.face, b.rating, b.games, now, now);
    }
    for (const d of acceptDays(req.days, today())) this.sql.exec('INSERT OR IGNORE INTO days (id, day) VALUES (?, ?)', id, d);
    return Response.json(this.meResponse(this.row(id)!, secret));
  }

  /**
   * Iscrizione (per ora gratuita): abilita la coda, la bravura e la classifica ufficiale. La bravura ufficiale parte sempre da 1000: quella
   * dichiarata dal browser non conta, così non si «gonfia» giocando contro i bot.
   */
  private async subscribe(auth: Auth): Promise<Response> {
    const p = await this.verify(auth);
    if (!p) return fail(401, 'Giocatore sconosciuto');
    if (p.premium !== 1) {
      this.sql.exec('UPDATE players SET premium = 1, rating = ?, games = 0 WHERE id = ?', START_RATING, p.id);
    }
    return Response.json(this.meResponse(this.row(p.id)!));
  }

  private async friends(req: FriendsRequest): Promise<Response> {
    const me = await this.verify(req);
    if (!me) return fail(401, 'Giocatore sconosciuto');
    if (typeof req.add === 'string') {
      const code = req.add.trim().toUpperCase();
      const other = FRIEND_CODE_RE.test(code) ? this.byCode(code) : null;
      if (!other) return fail(404, 'Nessun giocatore con questo codice.');
      if (other.id === me.id) return fail(400, 'Questo è il tuo codice.');
      const n = this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM friends WHERE a = ?', me.id).one().n;
      if (n >= MAX_FRIENDS) return fail(400, `Puoi avere al massimo ${MAX_FRIENDS} amici.`);
      // l'amicizia è reciproca: chi ti aggiunge compare anche nella tua lista
      const now = Date.now();
      this.sql.exec('INSERT OR IGNORE INTO friends (a, b, at) VALUES (?, ?, ?)', me.id, other.id, now);
      this.sql.exec('INSERT OR IGNORE INTO friends (a, b, at) VALUES (?, ?, ?)', other.id, me.id, now);
    }
    if (typeof req.remove === 'string') {
      const other = this.byCode(req.remove.trim().toUpperCase());
      if (other) {
        this.sql.exec('DELETE FROM friends WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)', me.id, other.id, other.id, me.id);
        this.sql.exec('DELETE FROM invites WHERE (to_id = ? AND from_id = ?) OR (to_id = ? AND from_id = ?)', me.id, other.id, other.id, me.id);
      }
    }
    return Response.json({ friends: this.friendList(me.id) });
  }

  private async invite(req: InviteRequest): Promise<Response> {
    const me = await this.verify(req);
    if (!me) return fail(401, 'Giocatore sconosciuto');
    if (typeof req.drop === 'string') {
      const other = this.byCode(req.drop.trim().toUpperCase());
      if (other) this.sql.exec('DELETE FROM invites WHERE to_id = ? AND from_id = ?', me.id, other.id);
      return new Response(null, { status: 204 });
    }
    const to = typeof req.to === 'string' ? this.byCode(req.to.trim().toUpperCase()) : null;
    if (!to) return fail(404, 'Nessun giocatore con questo codice.');
    const friend = this.sql.exec('SELECT 1 FROM friends WHERE a = ? AND b = ?', me.id, to.id).toArray().length > 0;
    if (!friend) return fail(403, 'Puoi sfidare solo i tuoi amici.');
    if (typeof req.room !== 'string' || !ROOM_CODE_RE.test(req.room)) return fail(400, 'Stanza non valida.');
    this.sql.exec('INSERT OR REPLACE INTO invites (to_id, from_id, room, config, at) VALUES (?, ?, ?, ?, ?)', to.id, me.id, req.room, JSON.stringify(officialConfig(req.config)), Date.now());
    return new Response(null, { status: 204 });
  }

  /**
   * Fine di una partita online: per una Tre Lune che conta aggiorna la bravura dei posti con un account verificato; in ogni caso
   * annota la partita (e chi ha abbandonato) per l'attesa in coda. Una volta sola per partita.
   */
  private async result(r: MatchResult): Promise<{ ok: boolean }> {
    if (typeof r.key !== 'string' || (r.winner !== -1 && r.winner !== 0 && r.winner !== 1) || !Array.isArray(r.seats)) return { ok: false };
    if (this.sql.exec('SELECT 1 FROM results WHERE key = ?', r.key).toArray().length) return { ok: true };
    const now = Date.now();
    this.sql.exec('INSERT INTO results (key, at) VALUES (?, ?)', r.key, now);
    const players = await Promise.all([0, 1].map((i) => this.verify(r.seats[i]?.auth)));
    if (players[0] && players[1] && players[0].id === players[1].id) return { ok: false }; // contro sé stessi non vale
    players.forEach((p, i) => p && this.sql.exec('INSERT INTO played (id, at, quit) VALUES (?, ?, ?)', p.id, now, r.quitter === i ? 1 : 0));
    if (r.winner === -1) return { ok: true }; // Scintilla o partita annullata: la bravura non cambia
    const known: (Bravura | null)[] = players.map((p) => (p && p.premium === 1 ? { rating: p.rating, games: p.games } : null));
    const next = rateMatch(known, [0, 1].map((i) => r.seats[i]?.rating), r.winner);
    const d = today();
    players.forEach((p, i) => {
      const n = next[i];
      if (!p || p.premium !== 1 || !n) return;
      this.sql.exec('UPDATE players SET rating = ?, games = ? WHERE id = ?', n.rating, n.games, p.id);
      this.sql.exec('INSERT OR IGNORE INTO days (id, day) VALUES (?, ?)', p.id, d);
    });
    return { ok: true };
  }

  /** Attesa in più in coda per chi abbandona spesso (src/online/players.ts); senza account non si sa, quindi nessuna. */
  private async penalty(req: { auth?: Auth }): Promise<number> {
    const p = await this.verify(req?.auth);
    if (!p) return 0;
    const rows = this.sql.exec<{ quit: number }>('SELECT quit FROM played WHERE id = ? ORDER BY at DESC LIMIT ?', p.id, QUIT_WINDOW).toArray();
    return queueDelayMs(rows.reduce((n, x) => n + x.quit, 0));
  }

  private board(): BoardResponse {
    const { season, from, to } = seasonRange(today());
    const top = this.sql
      .exec<{ code: string; nick: string; face: number; rating: number; n: number }>(
        `SELECT p.code, p.nick, p.face, p.rating, COUNT(d.day) AS n FROM players p JOIN days d ON d.id = p.id AND d.day >= ? AND d.day < ?
         WHERE p.premium = 1 GROUP BY p.id ORDER BY p.rating DESC LIMIT ?`,
        from,
        to,
        BOARD_TOP,
      )
      .toArray()
      .map((p): BoardRow => ({ code: p.code, nick: publicNick(p.nick), face: p.face, score: seasonScore(p.rating) }));
    return { season, top };
  }
}
