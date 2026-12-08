import type { Migration } from './index';

/**
 * Fase 3: tutte le partite nell'archivio (anche contro gli spiriti e in due sullo stesso telefono), questionari e segnalazioni.
 *  - `pt_games.opponent`: `tester` (stanza o coda, scritte dalla stanza), `spirito` o `locale` (mandate dall'app, `client_id` unico).
 *  - `pt_answers`: un questionario per tester, questionario e contesto (regole + avversario), in bozza, inviato o saltato.
 *  - `pt_reports`: le segnalazioni dalla partita.
 * SQLite non aggiunge colonne UNIQUE con ALTER TABLE: l'unicità di `client_id` è un indice.
 */
export const m0004: Migration = {
  id: '0004_fase3',
  statements: [
    `ALTER TABLE pt_games ADD COLUMN opponent TEXT NOT NULL DEFAULT 'tester'`,
    `ALTER TABLE pt_games ADD COLUMN bot INTEGER`,
    `ALTER TABLE pt_games ADD COLUMN bot_label TEXT`,
    `ALTER TABLE pt_games ADD COLUMN bot_params TEXT`,
    `ALTER TABLE pt_games ADD COLUMN app_version TEXT`,
    `ALTER TABLE pt_games ADD COLUMN client_id TEXT`,
    `ALTER TABLE pt_games ADD COLUMN abandoned INTEGER NOT NULL DEFAULT 0`,
    `CREATE UNIQUE INDEX idx_pt_games_client ON pt_games(client_id)`,
    `ALTER TABLE testers ADD COLUMN experience TEXT`,
    `CREATE TABLE pt_answers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tester_id INTEGER NOT NULL REFERENCES testers(id),
      survey TEXT NOT NULL,
      version INTEGER NOT NULL,
      context TEXT NOT NULL,
      game_id INTEGER,
      games_done INTEGER NOT NULL,
      status TEXT NOT NULL,
      answers TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      UNIQUE (tester_id, survey, context)
    )`,
    `CREATE TABLE pt_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tester_id INTEGER NOT NULL REFERENCES testers(id),
      game TEXT,
      move INTEGER,
      context TEXT,
      kind TEXT NOT NULL,
      text TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`,
  ],
};
