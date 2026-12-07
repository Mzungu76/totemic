/**
 * D1 finto per i test: stesso comportamento di `prepare().bind().first()/all()/run()` e `batch()` sopra SQLite in memoria (node:sqlite).
 * Serve a provare il Worker intero in vitest, senza avviare workerd.
 */
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

export function memoryD1(): D1Database {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  const make = (sql: string, params: SQLInputValue[] = []) => {
    const self = {
      bind: (...p: unknown[]) => make(sql, p as SQLInputValue[]),
      first: async () => (db.prepare(sql).get(...params) as unknown) ?? null,
      all: async () => ({ results: db.prepare(sql).all(...params) as unknown[], success: true, meta: {} }),
      run: async () => {
        const r = db.prepare(sql).run(...params);
        return { results: [], success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
      },
    };
    return self;
  };
  return {
    prepare: (sql: string) => make(sql),
    batch: async (stmts: ReturnType<typeof make>[]) => {
      db.exec('BEGIN');
      try {
        const out = [];
        for (const s of stmts) out.push(await s.run());
        db.exec('COMMIT');
        return out;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  } as unknown as D1Database;
}
