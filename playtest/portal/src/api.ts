export type Result<T> = { ok: true; data: T } | { ok: false; status: number; error: string; message: string };

/** Chiamata all'API del playtest (stessa origine, cookie incluso). Non lancia mai: restituisce l'errore. */
export async function api<T = unknown>(path: string, body?: unknown, method?: string): Promise<Result<T>> {
  try {
    const res = await fetch(path, {
      method: method ?? (body === undefined ? 'GET' : 'POST'),
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string; message?: string };
    if (!res.ok) return { ok: false, status: res.status, error: data.error ?? 'errore', message: data.message ?? 'Qualcosa non ha funzionato.' };
    return { ok: true, data };
  } catch {
    return { ok: false, status: 0, error: 'rete', message: 'Serve la connessione.' };
  }
}

export interface Me {
  code: string;
  name: string;
  nick: string | null;
  face: number | null;
  status: 'pending' | 'approved' | 'rejected' | 'blocked';
  kind: 'request' | 'full';
  termsVersion: number;
  acceptedVersion: number;
  needsTerms: boolean;
  noticeAck: boolean;
  credit: { mode: 'no' | 'name' | 'nick'; text: string; games: number; min: number; surveyDone: boolean };
}

export const fmtDate = (ms: number | null | undefined): string => (ms ? new Date(ms).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' }) : '—');
