/** Sfida a un amico: si crea una stanza con le scelte online salvate, si manda l'invito e si entra ad aspettarlo. */
import { officialConfig } from '../../online/match';
import type { CreateRoomResponse, MatchConfig } from '../../online/protocol';
import { inviteFriend } from '../../services/account';
import { readJSON } from '../../services/localStorage';

/** Le ultime scelte fatte nell'atrio online (Tre Lune, 6 teste se mai scelte). */
export const lastOnlineConfig = (): MatchConfig => officialConfig({ height: readJSON<number>('totem.incastro.height.v1', 6), mode: readJSON<string>('totem.online.mode.v1', 'lune') === 'scintilla' ? 'scintilla' : 'lune' });

export async function challenge(code: string): Promise<{ ok: true; room: string } | { ok: false; error: string }> {
  const config = lastOnlineConfig();
  let room: string;
  try {
    const res = await fetch('/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ config }) });
    if (!res.ok) throw new Error(String(res.status));
    room = ((await res.json()) as CreateRoomResponse).room;
  } catch {
    return { ok: false, error: 'Non riesco a creare la stanza. Controlla la connessione e riprova.' };
  }
  const r = await inviteFriend(code, room, config);
  return r.ok ? { ok: true, room } : r;
}

export const goRoom = (room: string) => {
  window.location.hash = `#/online/${room}`;
};

export const configText = (c: MatchConfig) => `${c.mode === 'lune' ? 'Tre Lune' : 'Scintilla'} · ${c.height} teste`;

/** «in linea», «visto 5 min fa», «visto 3 h fa», «visto 2 giorni fa». */
export function seenText(online: boolean, seen: number, now = Date.now()): string {
  if (online) return 'in linea';
  const m = Math.max(1, Math.round((now - seen) / 60_000));
  if (m < 60) return `visto ${m} min fa`;
  const h = Math.round(m / 60);
  if (h < 24) return `visto ${h} h fa`;
  const d = Math.round(h / 24);
  return d === 1 ? 'visto ieri' : `visto ${d} giorni fa`;
}
