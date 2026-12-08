/**
 * Playtest (solo nella build dei tester): le partite giocate nell'app — contro gli spiriti o in due sullo stesso telefono — vanno
 * nell'archivio del playtest (`POST /api/pt/games`, playtest/worker/games.ts, che le rigioca e decide chi ha vinto).
 * Prima finiscono in una coda nel telefono, così una partita giocata senza rete parte appena la rete torna (all'avvio e all'evento
 * `online`). Ogni partita ha un `clientId`: se arriva due volte il server la scrive una volta sola.
 * Si importa solo dietro `TESTER_BUILD`: la build pubblica non la contiene.
 */
import type { IState } from '../domain/interlock/model';
import type { MatchConfig } from '../online/protocol';
import { useEffect, useState } from 'react';
import type { LocalGame, PtSession } from './localGame';
import { readJSON, writeJSON } from '../services/localStorage';

export type { LocalGame };

export const QUEUE_KEY = 'makoka.pt.games.v1';
/** Oltre questo numero le più vecchie si perdono (un telefono senza rete per settimane). */
const MAX_QUEUE = 200;

export const appVersion = (): string => (typeof __APP_VERSION__ === 'string' ? `${__APP_VERSION__}+${typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : ''}` : 'dev');

export const newClientId = (): string => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);

export const pendingGames = (): LocalGame[] => {
  const q = readJSON<LocalGame[]>(QUEUE_KEY, []);
  return Array.isArray(q) ? q : [];
};

export function queueGame(g: LocalGame): void {
  const q = pendingGames().filter((x) => x.clientId !== g.clientId);
  q.push(g);
  writeJSON(QUEUE_KEY, q.slice(-MAX_QUEUE));
}

const drop = (id: string) => writeJSON(QUEUE_KEY, pendingGames().filter((x) => x.clientId !== id));

let running: Promise<void> | null = null;

/** Manda le partite in coda, una alla volta. Errore di rete o del server: restano e si riprova dopo. 400: il server non la vuole, si scarta. */
export function flushGames(f: typeof fetch = fetch): Promise<void> {
  if (running) return running;
  running = (async () => {
    await Promise.resolve(); // `finally` deve girare dopo l'assegnazione di `running`, anche con la coda vuota
    try {
      for (const g of pendingGames()) {
        let status: number;
        try {
          status = (await f('/api/pt/games', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(g) })).status;
        } catch {
          return; // senza rete: si riprova al prossimo avvio o quando torna
        }
        if (status === 200 || status === 400 || status === 413) drop(g.clientId);
        else if (status === 401 || status === 403 || status >= 500) return; // accesso scaduto o server giù: si riprova più tardi
        else drop(g.clientId);
      }
    } finally {
      running = null;
    }
  })();
  return running;
}

/** All'avvio dell'app dei tester: manda quello che è rimasto e riprova quando torna la rete. */
export function startGamesSync(): void {
  void flushGames();
  window.addEventListener('online', () => void flushGames());
}

/** La partita dal registro del motore (le mosse del registro sono proprio quelle giocate, anche nelle Tre Lune). */
export function gameFromLog(
  s: IState,
  o: { clientId: string; opponent: LocalGame['opponent']; bot?: LocalGame['bot']; botLabel?: string; botParams?: Record<string, number>; session: number | null; config: MatchConfig; starter?: 0 | 1; startedAt: number; at: number[]; now: number; flagged?: 0 | 1 },
): LocalGame {
  return {
    clientId: o.clientId,
    opponent: o.opponent,
    ...(o.bot !== undefined ? { bot: o.bot } : {}),
    ...(o.botLabel ? { botLabel: o.botLabel } : {}),
    ...(o.botParams ? { botParams: o.botParams } : {}),
    appVersion: appVersion(),
    session: o.session,
    config: o.config,
    starter: o.starter ?? s.log[0]?.player ?? s.current,
    moves: s.log.map((e) => ({ pos: e.move.pos, steps: e.move.steps, ...(e.move.to !== undefined ? { to: e.move.to } : {}) })),
    at: s.log.map((_, i) => o.at[i] ?? o.now),
    startedAt: o.startedAt,
    endedAt: o.now,
    abandoned: !s.over && o.flagged === undefined,
    ...(o.flagged !== undefined ? { flagged: o.flagged } : {}),
  };
}

/** Le sessioni aperte (per allenarsi con le loro regole); vuoto finché non arrivano o senza rete. */
export function usePtSessions(): PtSession[] {
  const [list, setList] = useState<PtSession[]>([]);
  useEffect(() => {
    let alive = true;
    fetch('/api/pt/play', { cache: 'no-store' })
      .then((r) => (r.ok ? (r.json() as Promise<{ sessions: PtSession[] }>) : null))
      .then((d) => alive && d && setList(d.sessions))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return list;
}
