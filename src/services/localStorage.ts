/**
 * Accesso sicuro a localStorage: in modalità privata o con storage bloccato le
 * chiamate possono lanciare eccezioni. Il gioco deve funzionare comunque.
 */
export type StorageResult<T> = { ok: true; value: T } | { ok: false; error: string };

let lastError: string | null = null;

export function storageAvailable(): boolean {
  try {
    const k = '__totem_probe__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeRaw(key: string, value: string): StorageResult<void> {
  try {
    window.localStorage.setItem(key, value);
    lastError = null;
    return { ok: true, value: undefined };
  } catch (e) {
    lastError = 'Impossibile salvare sul dispositivo: lo spazio di archiviazione non è disponibile.';
    return { ok: false, error: lastError + (e instanceof Error ? ` (${e.name})` : '') };
  }
}

export function writeJSON(key: string, value: unknown): StorageResult<void> {
  return writeRaw(key, JSON.stringify(value));
}

export function removeKey(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignorato: niente da rimuovere se lo storage non è disponibile */
  }
}

export function getLastStorageError(): string | null {
  return lastError;
}
