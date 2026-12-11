/**
 * Il giocatore sul server: id e segreto (salvati qui), codice amico, bravura ufficiale, amici e inviti.
 * Alla prima apertura si registra da solo; poi, finché l'app è aperta e visibile, si fa sentire ogni tanto (così risulta «in linea»
 * agli amici e riceve le sfide). Senza rete tutto continua a funzionare in locale.
 */
import { useSyncExternalStore } from 'react';
import { ONLINE_AVAILABLE } from '../app/routes';
import { dateKeyOf } from '../domain/interlock/puzzle';
import { seasonOf } from '../domain/progress/rules';
import type { Auth, BoardResponse, FriendInfo, InviteInfo, MatchConfig, MeRequest, MeResponse } from '../online/protocol';
import { getProfile } from '../features/profile/profile';
import { getProgress, setOfficialRating } from '../features/progress/progressStore';
import { readJSON, removeKey, writeJSON } from './localStorage';

const KEY = 'makoka.account.v1';
const POLL_MS = 20_000;

interface Saved extends Auth {
  code: string;
}

export interface AccountState {
  /** null finché il server non ha risposto (o se non è raggiungibile). */
  me: MeResponse | null;
  /** Vero se l'ultimo tentativo è fallito (niente rete o server). */
  offline: boolean;
}

let state: AccountState = { me: null, offline: false };
const listeners = new Set<() => void>();
const set = (s: Partial<AccountState>) => {
  state = { ...state, ...s };
  listeners.forEach((l) => l());
};

const saved = (): Saved | null => {
  const s = readJSON<Partial<Saved> | null>(KEY, null);
  return s && typeof s.id === 'string' && typeof s.secret === 'string' ? { id: s.id, secret: s.secret, code: s.code ?? '' } : null;
};
/** Credenziali per la stanza online (la bravura la aggiorna il server a fine partita). */
export const accountAuth = (): Auth | null => {
  const s = saved();
  return s ? { id: s.id, secret: s.secret } : null;
};
export const myFriendCode = (): string | null => saved()?.code || state.me?.code || null;

async function post<T>(path: string, body: unknown): Promise<{ ok: true; data: T } | { ok: false; status: number; error: string }> {
  try {
    const res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (res.status === 204) return { ok: true, data: undefined as T };
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) return { ok: false, status: res.status, error: data.error ?? 'Errore del server.' };
    return { ok: true, data };
  } catch {
    return { ok: false, status: 0, error: 'Serve la connessione.' };
  }
}

let inflight: Promise<MeResponse | null> | null = null;

/** Registra o aggiorna il giocatore e porta qui bravura, amici e inviti. */
export function syncAccount(): Promise<MeResponse | null> {
  if (!ONLINE_AVAILABLE) return Promise.resolve(null);
  inflight ??= (async () => {
    const prof = getProfile();
    const pr = getProgress();
    const s = saved();
    const days = pr.active[seasonOf(dateKeyOf())] ?? [];
    const body: MeRequest = s ? { id: s.id, secret: s.secret, nick: prof.nick, face: prof.face, days } : { nick: prof.nick, face: prof.face, rating: pr.rating.rating, games: pr.rating.games, days };
    let r = await post<MeResponse>('/api/me', body);
    if (!r.ok && r.status === 401) {
      // il server non ci conosce più (dati azzerati): ci si registra di nuovo
      removeKey(KEY);
      r = await post<MeResponse>('/api/me', { nick: prof.nick, face: prof.face, rating: pr.rating.rating, games: pr.rating.games, days } satisfies MeRequest);
    }
    if (!r.ok) {
      set({ offline: true });
      return null;
    }
    const me = r.data;
    if (me.secret) writeJSON(KEY, { id: me.id, secret: me.secret, code: me.code } satisfies Saved);
    else if (s && s.code !== me.code) writeJSON(KEY, { ...s, code: me.code } satisfies Saved);
    setOfficialRating({ rating: me.rating, games: me.games });
    set({ me: { ...me, secret: undefined }, offline: false });
    return me;
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

let started = false;
/** Avvio (una volta): sincronizza subito, poi ogni POLL_MS finché la pagina è visibile, e quando torna visibile. */
export function startAccountSync(): void {
  if (started || !ONLINE_AVAILABLE || typeof window === 'undefined') return;
  started = true;
  void syncAccount();
  window.setInterval(() => {
    if (document.visibilityState === 'visible') void syncAccount();
  }, POLL_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void syncAccount();
  });
}

export function useAccount(): AccountState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );
}

async function authed<T>(path: string, extra: object): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  let a = accountAuth();
  if (!a) {
    await syncAccount();
    a = accountAuth();
  }
  if (!a) return { ok: false, error: 'Serve la connessione.' };
  const r = await post<T>(path, { ...a, ...extra });
  return r.ok ? r : { ok: false, error: r.error };
}

/** Iscritto (premium)? Per ora l'iscrizione è gratuita: abilita la coda contro sconosciuti, la bravura e la posizione ufficiali. */
export const usePremium = (): boolean => !!useAccount().me?.premium;

/** Iscrizione: la bravura ufficiale riparte da 1000 (quella dichiarata dal browser non conta). */
export async function subscribePremium(): Promise<{ ok: true } | { ok: false; error: string }> {
  const r = await authed<MeResponse>('/api/premium', {});
  if (!r.ok) return r;
  setOfficialRating({ rating: r.data.rating, games: r.data.games });
  set({ me: { ...r.data, secret: undefined }, offline: false });
  return { ok: true };
}

/** Aggiunge un amico con il suo codice (l'amicizia è reciproca). */
export async function addFriend(code: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const r = await authed<{ friends: FriendInfo[] }>('/api/friends', { add: code.trim().toUpperCase() });
  if (!r.ok) return r;
  if (state.me) set({ me: { ...state.me, friends: r.data.friends } });
  return { ok: true };
}

export async function removeFriend(code: string): Promise<void> {
  const r = await authed<{ friends: FriendInfo[] }>('/api/friends', { remove: code });
  if (r.ok && state.me) set({ me: { ...state.me, friends: r.data.friends } });
}

/** Sfida un amico nella stanza `room` (già creata). */
export async function inviteFriend(code: string, room: string, config: MatchConfig): Promise<{ ok: true } | { ok: false; error: string }> {
  const r = await authed<void>('/api/invite', { to: code, room, config });
  return r.ok ? { ok: true } : r;
}

/** Toglie l'invito ricevuto da quell'amico (accettato o rifiutato). */
export async function dropInvite(inv: InviteInfo): Promise<void> {
  if (state.me) set({ me: { ...state.me, invites: state.me.invites.filter((i) => i.room !== inv.room) } });
  await authed<void>('/api/invite', { drop: inv.from.code });
}

/** I migliori della stagione sul server (null senza rete). */
export async function fetchBoard(): Promise<BoardResponse | null> {
  if (!ONLINE_AVAILABLE) return null;
  try {
    const res = await fetch('/api/board', { cache: 'no-store' });
    return res.ok ? ((await res.json()) as BoardResponse) : null;
  } catch {
    return null;
  }
}
