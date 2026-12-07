import type { Migration } from './index';

/** Fase 1: tester, gettoni d'accesso, sessioni di accesso, testo delle condizioni e accettazioni. */
export const m0001: Migration = {
  id: '0001_iscrizioni',
  statements: [
    // `status`: pending | approved | rejected | blocked | deleted (cancellato = anonimizzato: la riga resta per il codice T-nnn).
    `CREATE TABLE testers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      nick TEXT,
      face INTEGER,
      status TEXT NOT NULL DEFAULT 'pending',
      privacy_at INTEGER NOT NULL,
      admin_note TEXT NOT NULL DEFAULT '',
      notice_ack_at INTEGER,
      created_at INTEGER NOT NULL,
      last_login_at INTEGER
    )`,
    // `kind`: magic (link per email, 15 minuti, monouso) | personal (link dell'admin, revocabile). Del gettone si salva solo l'hash.
    `CREATE TABLE access_tokens (
      hash TEXT PRIMARY KEY,
      tester_id INTEGER NOT NULL REFERENCES testers(id),
      kind TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER,
      used_at INTEGER,
      revoked_at INTEGER
    )`,
    `CREATE INDEX idx_access_tokens_tester ON access_tokens(tester_id, kind)`,
    // `kind`: request (dopo l'iscrizione: vede solo lo stato della richiesta) | full (da un link: può entrare in /gioca/).
    `CREATE TABLE login_sessions (
      hash TEXT PRIMARY KEY,
      tester_id INTEGER NOT NULL REFERENCES testers(id),
      kind TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    )`,
    `CREATE INDEX idx_login_sessions_tester ON login_sessions(tester_id)`,
    `CREATE TABLE terms (
      version INTEGER PRIMARY KEY,
      text TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )`,
    `CREATE TABLE acceptances (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tester_id INTEGER NOT NULL REFERENCES testers(id),
      version INTEGER NOT NULL,
      accepted_at INTEGER NOT NULL,
      ip TEXT,
      user_agent TEXT
    )`,
    `CREATE INDEX idx_acceptances_tester ON acceptances(tester_id)`,
    `CREATE INDEX idx_acceptances_ip ON acceptances(ip, accepted_at)`,
  ],
};
