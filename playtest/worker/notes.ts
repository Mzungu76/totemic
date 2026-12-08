/**
 * Note dei tester: dopo `NOTES_MIN_GAMES` partite completate chi vuole può scrivere osservazioni, proposte o domande libere.
 * Volontarie (nessun obbligo, nessuna scala). Limiti: lunghezza del testo e numero di note al giorno. Il tester vede, modifica e cancella le sue.
 *   GET    /api/pt/notes          le mie note + limiti
 *   POST   /api/pt/notes          nuova nota { kind, text }
 *   POST   /api/pt/notes/:id      modifica { kind, text }
 *   DELETE /api/pt/notes/:id      cancella
 */
import { completedGames } from './credit';
import { many, one, run } from './db';
import { fail, json } from './http';
import { readJson } from './validate';

export const NOTES_MIN_GAMES = 20;
export const NOTE_MAX = 1500;
export const NOTES_PER_DAY = 5;
export const NOTE_KINDS = { osservazione: 'Osservazione', proposta: 'Proposta', domanda: 'Domanda' } as const;
export type NoteKind = keyof typeof NOTE_KINDS;

export interface NoteRow {
  id: number;
  tester_id: number;
  kind: string;
  text: string;
  created_at: number;
  updated_at: number;
}

const view = (n: NoteRow) => ({ id: n.id, kind: n.kind, text: n.text, createdAt: n.created_at, updatedAt: n.updated_at });

function clean(b: unknown): { kind: NoteKind; text: string } | null {
  if (!b || typeof b !== 'object') return null;
  const { kind, text } = b as { kind?: unknown; text?: unknown };
  if (typeof kind !== 'string' || !Object.hasOwn(NOTE_KINDS, kind) || typeof text !== 'string') return null;
  // eslint-disable-next-line no-control-regex
  const t = text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim();
  if (!t || t.length > NOTE_MAX) return null;
  return { kind: kind as NoteKind, text: t };
}

export async function notesApi(request: Request, db: D1Database, testerId: number, now: number, path: string): Promise<Response | null> {
  const m = path.match(/^\/notes(?:\/(\d+))?$/);
  if (!m) return null;
  const games = await completedGames(db, testerId);
  const limits = { min: NOTES_MIN_GAMES, max: NOTE_MAX, perDay: NOTES_PER_DAY, kinds: NOTE_KINDS };
  const id = m[1] ? Number(m[1]) : null;
  const mine = () => many<NoteRow>(db, 'SELECT * FROM pt_notes WHERE tester_id = ? ORDER BY id DESC', testerId);

  if (id === null && request.method === 'GET') {
    return json({ open: games >= NOTES_MIN_GAMES, games, ...limits, notes: (await mine()).map(view) });
  }
  if (games < NOTES_MIN_GAMES) return fail(403, 'note_chiuse', `Le note si aprono dopo ${NOTES_MIN_GAMES} partite completate.`);

  if (id === null && request.method === 'POST') {
    const c = clean(await readJson(request));
    if (!c) return fail(400, 'nota_non_valida', `Scegli il tipo e scrivi da 1 a ${NOTE_MAX} caratteri.`);
    const recent = (await one<{ n: number }>(db, 'SELECT COUNT(*) AS n FROM pt_notes WHERE tester_id = ? AND created_at > ?', testerId, now - 86_400_000))?.n ?? 0;
    if (recent >= NOTES_PER_DAY) return fail(429, 'troppe_note', `Al massimo ${NOTES_PER_DAY} note al giorno: riprova domani, oppure modifica una nota già scritta.`);
    await run(db, 'INSERT INTO pt_notes (tester_id, kind, text, created_at, updated_at) VALUES (?, ?, ?, ?, ?)', testerId, c.kind, c.text, now, now);
    return json({ ok: true });
  }
  if (id !== null) {
    const n = await one<NoteRow>(db, 'SELECT * FROM pt_notes WHERE id = ? AND tester_id = ?', id, testerId);
    if (!n) return fail(404, 'non_trovato', 'Nota non trovata.');
    if (request.method === 'DELETE') {
      await run(db, 'DELETE FROM pt_notes WHERE id = ?', id);
      return json({ ok: true });
    }
    if (request.method === 'POST') {
      const c = clean(await readJson(request));
      if (!c) return fail(400, 'nota_non_valida', `Scegli il tipo e scrivi da 1 a ${NOTE_MAX} caratteri.`);
      await run(db, 'UPDATE pt_notes SET kind = ?, text = ?, updated_at = ? WHERE id = ?', c.kind, c.text, now, id);
      return json({ ok: true });
    }
  }
  return fail(405, 'metodo_non_consentito');
}
