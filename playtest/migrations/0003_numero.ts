import type { Migration } from './index';

/**
 * Numero del tester: casuale da 1 a 999, assegnato all'iscrizione e mai riusato (anche i tester cancellati tengono il loro).
 * Il codice visibile è `T-` + numero (`T-427`). I tester iscritti prima ricevono un numero da `ensureSchema` (worker/db.ts).
 */
export const m0003: Migration = {
  id: '0003_numero',
  statements: [`ALTER TABLE testers ADD COLUMN num INTEGER`, `CREATE UNIQUE INDEX idx_testers_num ON testers(num)`],
};
