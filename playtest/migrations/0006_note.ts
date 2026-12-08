import type { Migration } from './index';

/**
 * Note dei tester: un canale libero e volontario, che si apre dopo un certo numero di partite completate. Non è un questionario: niente scale,
 * niente obbligo. `kind`: osservazione | proposta | domanda. Sono evidenza soggettiva da leggere, non richieste da implementare.
 */
export const m0006: Migration = {
  id: '0006_note',
  statements: [
    `CREATE TABLE pt_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tester_id INTEGER NOT NULL REFERENCES testers(id),
      kind TEXT NOT NULL,
      text TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE INDEX pt_notes_tester ON pt_notes (tester_id, created_at)`,
  ],
};
