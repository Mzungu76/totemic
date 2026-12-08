/**
 * Migrazioni del D1 «makoka-playtest». Sono moduli TypeScript (non file .sql) così il Worker le applica da solo alla prima richiesta
 * (`ensureSchema`, vedi worker/db.ts): il primo deploy non richiede il comando `wrangler d1 migrations apply`, e i test girano sullo stesso codice.
 * Regola: una migrazione già pubblicata non si modifica; per cambiare lo schema se ne aggiunge una nuova in fondo.
 */
import { m0001 } from './0001_iscrizioni';
import { m0002 } from './0002_sessioni';
import { m0003 } from './0003_numero';
import { m0004 } from './0004_fase3';
import { m0005 } from './0005_citazione';
import { m0006 } from './0006_note';

export interface Migration {
  id: string;
  /** Un'istruzione SQL per voce (D1 le esegue in un unico `batch`). */
  statements: string[];
}

export const MIGRATIONS: Migration[] = [m0001, m0002, m0003, m0004, m0005, m0006];
