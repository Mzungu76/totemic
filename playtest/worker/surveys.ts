/**
 * Fase 3: questionari obbligatori.
 *   GET  /api/pt/survey   il questionario dovuto (o null), con le domande e la bozza salvata
 *   PUT  /api/pt/survey   salva la bozza   { survey, context, answers }
 *   POST /api/pt/survey   invia            { survey, context, answers } → 200, 400 (risposte) o 409 (non dovuto)
 * Calendario fisso: alla 1ª, 3ª e 10ª partita completata nello stesso contesto (regole + avversario, `contextOf`). Contano le partite
 * finite (anche per abbandono o tempo), non quelle annullate, lasciate a metà o giocate in due sullo stesso telefono.
 * Arretrati: si propone solo il questionario della soglia più recente; quelli prima, mai inviati, diventano «saltato».
 * Con un questionario dovuto il server rifiuta coda e stanze (play.ts); le domande e la validazione sono in src/playtest/surveys.ts.
 */
import { REPORT_KINDS, REPORT_MAX, THRESHOLDS, SURVEYS, VETERAN_AT, VETERAN_CONTEXT, invalidAnswer, itemsOf, surveyFor, type Answer, type SurveyId } from '../../src/playtest/surveys';
import { contextOf } from './games';
import { many, one, run } from './db';
import { fail, json } from './http';
import { readJson } from './validate';

export interface DueSurvey {
  survey: SurveyId;
  context: string;
  /** Id della partita (in `pt_games`) con cui si è raggiunta la soglia. */
  afterGame: number;
  /** Partite completate nel contesto. */
  played: number;
  /** L'esperienza con i giochi strategici non è ancora stata chiesta. */
  askExperience: boolean;
}

/** Corpo massimo: le risposte aperte possono essere lunghe. */
const MAX_SURVEY_BODY = 100_000;

export async function dueSurvey(db: D1Database, testerId: number, now: number): Promise<DueSurvey | null> {
  const games = await many<{ id: number; session_id: number | null; opponent: string; bot: number | null }>(
    db,
    `SELECT id, session_id, opponent, bot FROM pt_games
     WHERE (tester0 = ?1 OR tester1 = ?1) AND void = 0 AND abandoned = 0 AND reason != 'abandon' AND opponent != 'locale'
     ORDER BY ended_at, id`,
    testerId,
  );
  if (!games.length) return null;
  const order = new Map<number, number>(games.map((g, i) => [g.id, i]));
  const byContext = new Map<string, { spirit: boolean; ids: number[] }>();
  for (const g of games) {
    const k = contextOf({ session: g.session_id, opponent: g.opponent, bot: g.bot });
    const e = byContext.get(k) ?? { spirit: g.opponent === 'spirito', ids: [] };
    e.ids.push(g.id);
    byContext.set(k, e);
  }
  const done = new Set(
    (await many<{ survey: string; context: string }>(db, `SELECT survey, context FROM pt_answers WHERE tester_id = ? AND status IN ('inviato', 'saltato')`, testerId)).map(
      (r) => `${r.survey}|${r.context}`,
    ),
  );
  let best: Omit<DueSurvey, 'askExperience'> | null = null;
  for (const [context, { spirit, ids }] of byContext) {
    const reached = THRESHOLDS.filter((t) => t <= ids.length);
    if (!reached.length) continue;
    const last = reached[reached.length - 1];
    // le soglie prima dell'ultima, mai inviate: saltate (una bozza rimasta indietro diventa saltata)
    for (const t of reached.slice(0, -1)) {
      const sid = surveyFor(t, spirit);
      if (done.has(`${sid}|${context}`)) continue;
      await run(
        db,
        `INSERT INTO pt_answers (tester_id, survey, version, context, game_id, games_done, status, answers, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'saltato', '{}', ?, ?)
         ON CONFLICT (tester_id, survey, context) DO UPDATE SET status = 'saltato', updated_at = excluded.updated_at WHERE status = 'bozza'`,
        testerId,
        sid,
        SURVEYS[sid].version,
        context,
        ids[t - 1],
        t,
        now,
        now,
      );
      done.add(`${sid}|${context}`);
    }
    const sid = surveyFor(last, spirit);
    if (done.has(`${sid}|${context}`)) continue;
    const cand = { survey: sid, context, afterGame: ids[last - 1], played: ids.length };
    if (!best || order.get(cand.afterGame)! > order.get(best.afterGame)!) best = cand;
  }
  // dopo i questionari dei contesti, quello per chi ha giocato molto (una volta, a 30 partite completate in tutto)
  if (!best && games.length >= VETERAN_AT && !done.has(`veterano|${VETERAN_CONTEXT}`)) {
    best = { survey: 'veterano', context: VETERAN_CONTEXT, afterGame: games[VETERAN_AT - 1].id, played: games.length };
  }
  if (!best) return null;
  const t = await one<{ experience: string | null }>(db, 'SELECT experience FROM testers WHERE id = ?', testerId);
  return { ...best, askExperience: !t?.experience };
}

/** Risposte dal client: solo le domande del questionario, valori semplici. */
function cleanAnswers(v: unknown, ids: Set<string>): Record<string, Answer> | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const out: Record<string, Answer> = {};
  for (const [k, a] of Object.entries(v as Record<string, unknown>)) {
    if (!ids.has(k)) continue;
    if (a === null || typeof a === 'string' || (typeof a === 'number' && Number.isFinite(a))) out[k] = a;
    else return null;
  }
  return out;
}

export async function surveyApi(request: Request, db: D1Database, testerId: number, now: number): Promise<Response> {
  const due = await dueSurvey(db, testerId, now);
  if (request.method === 'GET') {
    if (!due) return json({ due: null });
    const s = SURVEYS[due.survey];
    const row = await one<{ answers: string }>(db, `SELECT answers FROM pt_answers WHERE tester_id = ? AND survey = ? AND context = ? AND status = 'bozza'`, testerId, due.survey, due.context);
    return json({
      due: { survey: due.survey, version: s.version, title: s.title, intro: s.intro, context: due.context, played: due.played, afterGame: due.afterGame, items: itemsOf(due.survey, due.askExperience), draft: row ? (JSON.parse(row.answers) as Record<string, Answer>) : {} },
    });
  }
  if (request.method !== 'PUT' && request.method !== 'POST') return fail(405, 'metodo');
  const b = await readJson(request, MAX_SURVEY_BODY);
  if (!b) return fail(400, 'corpo', 'Risposte non leggibili.');
  if (!due || b.survey !== due.survey || b.context !== due.context) return fail(409, 'non_dovuto', 'Questo questionario non è da compilare adesso.');
  const items = itemsOf(due.survey, due.askExperience);
  const answers = cleanAnswers(b.answers, new Set(items.map((i) => i.id)));
  if (!answers) return fail(400, 'risposte', 'Risposte non valide.');
  const send = request.method === 'POST';
  if (send) {
    const bad = invalidAnswer(items, answers);
    if (bad) return fail(400, 'risposte', `Manca o non va la risposta alla domanda «${bad}».`);
  } else if (JSON.stringify(answers).length > MAX_SURVEY_BODY) return fail(400, 'risposte', 'Risposte troppo lunghe.');
  await run(
    db,
    `INSERT INTO pt_answers (tester_id, survey, version, context, game_id, games_done, status, answers, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (tester_id, survey, context) DO UPDATE SET status = excluded.status, answers = excluded.answers, version = excluded.version,
       game_id = excluded.game_id, games_done = excluded.games_done, updated_at = excluded.updated_at`,
    testerId,
    due.survey,
    SURVEYS[due.survey].version,
    due.context,
    due.afterGame,
    due.played,
    send ? 'inviato' : 'bozza',
    JSON.stringify(answers),
    now,
    now,
  );
  if (send && due.askExperience && typeof answers.esperienza === 'string') await run(db, 'UPDATE testers SET experience = ? WHERE id = ?', answers.esperienza, testerId);
  return json({ ok: true });
}

/** «Segnala»: tipo, una frase, la partita (chiave dell'archivio: `c-<id>` per le partite dell'app, `<stanza>-<n>` online), la mossa e il contesto. */
export async function reportApi(request: Request, db: D1Database, testerId: number, now: number): Promise<Response> {
  const b = await readJson(request);
  const bad = () => fail(400, 'segnalazione', 'Segnalazione non valida.');
  if (!b || typeof b.kind !== 'string' || !Object.hasOwn(REPORT_KINDS, b.kind)) return bad();
  const text = typeof b.text === 'string' ? b.text.trim() : '';
  if (!text || text.length > REPORT_MAX) return bad();
  const game = typeof b.game === 'string' && /^[A-Za-z0-9-]{1,80}$/.test(b.game) ? b.game : null;
  const move = typeof b.move === 'number' && Number.isInteger(b.move) && b.move >= 0 && b.move <= 5000 ? b.move : null;
  if (b.move !== undefined && move === null) return bad();
  const context = typeof b.context === 'string' && /^[a-z0-9:]{1,60}$/.test(b.context) ? b.context : null;
  if (b.context !== undefined && context === null) return bad();
  await run(db, 'INSERT INTO pt_reports (tester_id, game, move, context, kind, text, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', testerId, game, move, context, b.kind, text, now);
  return json({ ok: true });
}
