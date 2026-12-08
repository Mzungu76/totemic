import type { Migration } from './index';

/** Fase 2: sessioni di gioco (regole, date, questionario, attesa per chi abbandona) e archivio delle partite fra tester. */
export const m0002: Migration = {
  id: '0002_sessioni',
  statements: [
    // `rules`: JSON con le regole della partita (MatchConfig: height, mode, magie, volo, clockS, incS).
    // `active` 1 = si gioca (entro le date, se ci sono); `survey_every` = N del questionario (0 = solo a richiesta); `quit_penalty` 1 = attesa
    // in coda per chi abbandona spesso, come nell'app.
    `CREATE TABLE pt_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      rules TEXT NOT NULL,
      starts_at INTEGER,
      ends_at INTEGER,
      active INTEGER NOT NULL DEFAULT 0,
      survey_every INTEGER NOT NULL DEFAULT 0,
      quit_penalty INTEGER NOT NULL DEFAULT 1,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    // Una riga per partita finita, scritta dalla stanza una volta sola (`key` = stanza-numero della partita).
    // `moves`: JSON di MoveRec; `by`: chi ha fatto ogni mossa; `at`: ora del server di ogni mossa (ms). `origin`: queue | room.
    `CREATE TABLE pt_games (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT NOT NULL UNIQUE,
      session_id INTEGER REFERENCES pt_sessions(id),
      room TEXT NOT NULL,
      game INTEGER NOT NULL,
      origin TEXT NOT NULL,
      tester0 INTEGER,
      tester1 INTEGER,
      config TEXT NOT NULL,
      starter INTEGER NOT NULL,
      moves TEXT NOT NULL,
      by TEXT NOT NULL,
      at TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      ended_at INTEGER NOT NULL,
      reason TEXT NOT NULL,
      winner INTEGER NOT NULL,
      quitter INTEGER,
      void INTEGER NOT NULL DEFAULT 0
    )`,
    `CREATE INDEX idx_pt_games_session ON pt_games(session_id, ended_at)`,
    `CREATE INDEX idx_pt_games_t0 ON pt_games(tester0, ended_at)`,
    `CREATE INDEX idx_pt_games_t1 ON pt_games(tester1, ended_at)`,
  ],
};
