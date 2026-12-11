/**
 * Copia dei dati del giocatore: un file con tutto quello che il gioco salva nel browser (progressi, profilo, statistiche, Makoka del
 * giorno, impostazioni e le credenziali dell'account). Serve a non perdere nulla se si cancellano i dati del sito o si cambia telefono.
 * Il file contiene il segreto dell'account: va trattato come una password.
 */
export const BACKUP_APP = 'makoka';
export const BACKUP_VERSION = 1;
/** Oltre questa dimensione il file non è una copia del gioco. */
export const BACKUP_MAX_BYTES = 2_000_000;

/** Chiavi del gioco (prefissi) e quelle che non vanno copiate: cache e stato temporaneo di una partita in corso. */
const PREFIXES = ['makoka.', 'totem.'];
const SKIP = new Set(['totem.puzzleCache.v1', 'totem.currentMatch.v1', 'totem.dev']);
const SKIP_PREFIX = ['makoka.lab.', 'totem.secret'];

export const inBackupScope = (key: string): boolean => PREFIXES.some((p) => key.startsWith(p)) && !SKIP.has(key) && !SKIP_PREFIX.some((p) => key.startsWith(p));

export interface Backup {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: string;
  data: Record<string, string>;
}

type Store = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>;

export function buildBackup(store: Store, now: Date = new Date()): Backup {
  const data: Record<string, string> = {};
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (k && inBackupScope(k)) {
      const v = store.getItem(k);
      if (v !== null) data[k] = v;
    }
  }
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), data };
}

export type ParseResult = { ok: true; backup: Backup } | { ok: false; error: string };

export function parseBackup(text: string): ParseResult {
  if (text.length > BACKUP_MAX_BYTES) return { ok: false, error: 'Il file è troppo grande per essere una copia di Makoka.' };
  let j: unknown;
  try {
    j = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Il file non è una copia di Makoka.' };
  }
  const b = j as Partial<Backup> | null;
  if (!b || b.app !== BACKUP_APP || typeof b.data !== 'object' || b.data === null || Array.isArray(b.data)) return { ok: false, error: 'Il file non è una copia di Makoka.' };
  if (typeof b.version !== 'number' || b.version > BACKUP_VERSION) return { ok: false, error: 'La copia viene da una versione più nuova del gioco: aggiorna l’app e riprova.' };
  const data: Record<string, string> = {};
  for (const [k, v] of Object.entries(b.data)) {
    if (typeof v !== 'string') return { ok: false, error: 'La copia è danneggiata.' };
    if (inBackupScope(k)) data[k] = v; // le chiavi che non sono del gioco si ignorano
  }
  if (!Object.keys(data).length) return { ok: false, error: 'La copia è vuota.' };
  return { ok: true, backup: { app: BACKUP_APP, version: b.version, exportedAt: typeof b.exportedAt === 'string' ? b.exportedAt : '', data } };
}

/** Sostituisce i dati del gioco con quelli della copia. Se una scrittura fallisce rimette com'era. */
export function applyBackup(store: Store, backup: Backup): { ok: true } | { ok: false; error: string } {
  const before = buildBackup(store).data;
  try {
    for (const k of Object.keys(before)) if (!(k in backup.data)) store.removeItem(k);
    for (const [k, v] of Object.entries(backup.data)) store.setItem(k, v);
    return { ok: true };
  } catch {
    try {
      for (const k of Object.keys(buildBackup(store).data)) store.removeItem(k);
      for (const [k, v] of Object.entries(before)) store.setItem(k, v);
    } catch {
      /* niente più da fare */
    }
    return { ok: false, error: 'Non c’è abbastanza spazio sul telefono per ripristinare i dati.' };
  }
}

export const backupFileName = (now: Date = new Date()): string => `makoka-${now.toISOString().slice(0, 10)}.json`;

/** Un riassunto da mostrare prima di sostituire i dati: chi sei e quanto hai giocato. */
export function summarize(b: Backup): { nick: string | null; points: number; date: string } {
  const read = <T,>(k: string): T | null => {
    try {
      return b.data[k] ? (JSON.parse(b.data[k]) as T) : null;
    } catch {
      return null;
    }
  };
  const prof = read<{ nick?: string }>('totem.profile.v1');
  const pr = read<{ total?: number }>('makoka.progress.v1');
  return { nick: typeof prof?.nick === 'string' ? prof.nick : null, points: typeof pr?.total === 'number' ? pr.total : 0, date: b.exportedAt.slice(0, 10) };
}
