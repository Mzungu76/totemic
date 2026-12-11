/**
 * Stanze e coda del playtest: i Durable Object dell'app (worker/match-do.ts, worker/lobby-do.ts) con i ganci per le sessioni.
 *  - PtMatchDO: sa quale tester siede a ogni posto (dal Worker, non dal client) e a fine partita la scrive nel D1 (play.ts, `recordGame`).
 *  - PtLobbyDO: la coda è per sessione, con le regole della sessione; l'attesa per chi abbandona spesso usa le partite del playtest ed è
 *    spenta se la sessione lo dice.
 * Le regole di gioco, gli abbandoni e l'orologio sono quelli di `MatchCore`, come nell'app.
 */
import { cleanConfig, officialConfig } from '../../src/online/match';
import type { MatchConfig, QueueClientMsg } from '../../src/online/protocol';
import { LobbyDO, type Waiter } from '../../worker/lobby-do';
import { MatchDO, type Attachment } from '../../worker/match-do';
import type { PtEnv } from './env';
import { H_CONFIG, H_PENALTY, H_SESSION, H_TESTER, queueKey, quitDelayMs, recordGame } from './play';

interface RoomInfo {
  session: number | null;
  origin: 'queue' | 'room';
}

export class PtMatchDO extends MatchDO {
  private get db(): D1Database {
    return (this.env as unknown as PtEnv).DB;
  }

  protected async created(body: Record<string, unknown>): Promise<void> {
    const s = Number(body.session);
    await this.ctx.storage.put('pt', { session: Number.isInteger(s) && s > 0 ? s : null, origin: body.origin === 'queue' ? 'queue' : 'room' } satisfies RoomInfo);
  }

  protected attachFor(request: Request): Attachment {
    const who = request.headers.get(H_TESTER);
    return who && /^\d{1,9}$/.test(who) ? { who } : {};
  }

  protected async seated(seat: number, who: string | undefined): Promise<void> {
    const t = (await this.ctx.storage.get<(number | null)[]>('testers')) ?? [null, null];
    t[seat] = who ? Number(who) : null;
    await this.ctx.storage.put('testers', t);
  }

  /** Al posto della bravura dell'app: la partita finita va nell'archivio del D1, una volta sola. */
  protected async rate(): Promise<void> {
    const d = this.core?.data;
    if (!d || !d.series.done || !d.end || !d.game) return;
    const key = `${d.room}-${d.series.game}`;
    if ((await this.ctx.storage.get<string>('rated')) === key) return;
    const info = (await this.ctx.storage.get<RoomInfo>('pt')) ?? { session: null, origin: 'room' };
    const t = (await this.ctx.storage.get<(number | null)[]>('testers')) ?? [null, null];
    const g = d.game;
    try {
      await recordGame(this.db, {
        key,
        session: info.session,
        room: d.room,
        game: d.series.game,
        origin: info.origin,
        testers: [t[0] ?? null, t[1] ?? null],
        config: d.config,
        starter: g.starter,
        moves: g.moves,
        by: g.by ?? [],
        at: g.at ?? [],
        startedAt: g.startedAt ?? 0,
        endedAt: Date.now(),
        end: d.end,
        winner: d.seriesWinner,
      });
      await this.ctx.storage.put('rated', key);
    } catch (e) {
      console.error('archivio', e instanceof Error ? e.message : e); // si riprova al prossimo messaggio o allarme
    }
  }
}

interface QueueAtt {
  who: string;
  /** 0 = nessuna sessione: regole ufficiali scelte dal client. */
  session: number;
  ptConfig: MatchConfig;
  penalty: boolean;
}

export class PtLobbyDO extends LobbyDO {
  protected attachFor(request: Request): QueueAtt | null {
    const who = request.headers.get(H_TESTER);
    const session = Number(request.headers.get(H_SESSION) ?? 0);
    if (!who || !Number.isInteger(session) || session < 0) return null;
    let ptConfig: MatchConfig;
    try {
      ptConfig = cleanConfig(JSON.parse(request.headers.get(H_CONFIG) ?? 'null') as Partial<MatchConfig>);
    } catch {
      ptConfig = cleanConfig(null);
    }
    return { who, session, ptConfig, penalty: request.headers.get(H_PENALTY) === '1' };
  }

  protected configFor(msg: Extract<QueueClientMsg, { t: 'join' }>, att: unknown): MatchConfig {
    const a = att as QueueAtt | null;
    return a && a.session > 0 ? cleanConfig(a.ptConfig) : officialConfig(msg.config);
  }

  protected keyFor(config: MatchConfig, att: unknown): string {
    return queueKey((att as QueueAtt | null)?.session ?? 0, config);
  }

  /** Il playtest ha i suoi accessi: ogni tester può cercare un avversario, senza iscrizione premium. */
  protected async admits(): Promise<boolean> {
    return true;
  }

  protected roomExtra(w: Waiter): Record<string, unknown> {
    const s = (w as Waiter & Partial<QueueAtt>).session;
    return { session: s && s > 0 ? s : null, origin: 'queue' };
  }

  protected async delayFor(_msg: Extract<QueueClientMsg, { t: 'join' }>, att: unknown): Promise<number> {
    const a = att as QueueAtt | null;
    if (!a?.penalty) return 0;
    try {
      return await quitDelayMs((this.env as unknown as PtEnv).DB, Number(a.who));
    } catch {
      return 0;
    }
  }
}
