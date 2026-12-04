/**
 * «Chi c'è»: quanti giocatori sono collegati (in coda o a un tavolo), dal server ogni 30 secondi; e il bilancio
 * tra te e ogni avversario incontrato online (per ora sul telefono, per soprannome: gli account arriveranno dopo).
 */
import { useEffect, useState } from 'react';
import type { StatsResponse } from '../../online/protocol';
import { readJSON, writeJSON } from '../../services/localStorage';

/** Giocatori collegati, o null finché non si sa (o senza rete). Cambiando `refresh` si chiede subito di nuovo. */
export function useOnlineCount(enabled = true, refresh: unknown = null): number | null {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const load = () =>
      fetch('/api/stats', { cache: 'no-store' })
        .then((r) => (r.ok ? (r.json() as Promise<StatsResponse>) : null))
        .then((j) => alive && j && Number.isFinite(j.online) && setN(j.online))
        .catch(() => undefined);
    void load();
    const again = setTimeout(load, 1500); // appena entrati in coda ci contiamo anche noi
    const t = setInterval(load, 30_000);
    return () => {
      alive = false;
      clearTimeout(again);
      clearInterval(t);
    };
  }, [enabled, refresh]);
  return n;
}

const H2H_KEY = 'makoka.h2h.v1';
type H2H = Record<string, [number, number]>;
const keyOf = (nick: string, face: number) => `${nick.trim().toLowerCase()}#${face}`;

/** Partite vinte [tue, sue] contro questo avversario. */
export function headToHead(nick: string, face: number): [number, number] {
  return readJSON<H2H>(H2H_KEY, {})[keyOf(nick, face)] ?? [0, 0];
}

/** Segna una partita (serie) finita contro questo avversario; `id` evita di contarla due volte. */
export function recordHeadToHead(nick: string, face: number, won: boolean, id: string): void {
  const seen = readJSON<string[]>(`${H2H_KEY}.seen`, []);
  if (seen.includes(id)) return;
  writeJSON(`${H2H_KEY}.seen`, [...seen.slice(-49), id]);
  const all = readJSON<H2H>(H2H_KEY, {});
  const k = keyOf(nick, face);
  const [a, b] = all[k] ?? [0, 0];
  all[k] = won ? [a + 1, b] : [a, b + 1];
  writeJSON(H2H_KEY, all);
}

/** «Prima sfida tra voi», «Tra voi: 2–1 per te», «Tra voi: 1–2 per Kiara», «Tra voi: 1–1». */
export function headToHeadText(nick: string, [a, b]: [number, number]): string {
  if (a + b === 0) return 'Prima sfida tra voi';
  if (a === b) return `Tra voi: ${a}–${b}`;
  return a > b ? `Tra voi: ${a}–${b} per te` : `Tra voi: ${b}–${a} per ${nick}`;
}
