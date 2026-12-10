/** API pubbliche del portale e dell'app dei tester: /api/pt/* (esclusa l'area admin, vedi admin.ts). */
import { randomToken, sha256Hex } from './crypto';
import { cleanCredit, completedGames, CREDIT_MIN_GAMES, veteranDone } from './credit';
import { acceptedVersion, latestTerms, one, pickNumber, run, testerCode, type TesterRow } from './db';
import type { Deps, PtEnv } from './env';
import { fail, json } from './http';
import { mailEnabled, sendMail } from './mail';
import { notesApi } from './notes';
import { clearCookieHeader, cookieHeader, createSession, endSession, getSession, type Session } from './session';
import { cleanEmail, cleanName, readJson, sameOrigin } from './validate';

export const MAGIC_MINUTES = 15;
export const SIGNUP_PER_IP_HOUR = 5;
const NAME_MAX = 40;
export const NICK_MAX = 14;
export const FACES = 40;

/** Stato del tester come lo vede il suo browser. */
export async function meView(env: PtEnv, s: Session) {
  const t = s.tester;
  const terms = await latestTerms(env.DB);
  const accepted = await acceptedVersion(env.DB, t.id);
  return {
    code: testerCode(t.num),
    name: t.name,
    nick: t.nick,
    face: t.face,
    status: t.status,
    kind: s.kind,
    termsVersion: terms.version,
    acceptedVersion: accepted,
    needsTerms: accepted < terms.version,
    noticeAck: t.notice_ack_at !== null,
    credit: { mode: t.credit_mode, text: t.credit_text ?? '', games: await completedGames(env.DB, t.id), min: CREDIT_MIN_GAMES, surveyDone: await veteranDone(env.DB, t.id) },
  };
}

/** Dal testo incollato (il link personale intero o il solo gettone) al gettone. */
export function tokenFromLink(text: string): string {
  const t = text.trim();
  const m = t.match(/#\/entra\/([A-Za-z0-9_-]+)/);
  return m ? m[1] : t.replace(/\s+/g, '');
}

export type Entered = { ok: true; cookie: string } | { ok: false; status: number; error: string; message: string };

/** Entra con il gettone del link personale (o di un link magico): apre la sessione e restituisce il valore del cookie da impostare. */
export async function enterWithToken(env: PtEnv, raw: string, now: number, https: boolean): Promise<Entered> {
  const no = (status: number, error: string, message: string): Entered => ({ ok: false, status, error, message });
  const token = raw.trim();
  if (token.length < 20 || token.length > 100) return no(400, 'link_non_valido', 'Il link non è valido.');
  const hash = await sha256Hex(token);
  const row = await one<{ tester_id: number; kind: string; expires_at: number | null; used_at: number | null; revoked_at: number | null }>(env.DB, 'SELECT tester_id, kind, expires_at, used_at, revoked_at FROM access_tokens WHERE hash = ?', hash);
  if (!row || row.revoked_at !== null) return no(403, 'link_non_valido', 'Il link non è valido o è stato sostituito.');
  if (row.kind === 'magic' && (row.used_at !== null || (row.expires_at ?? 0) <= now)) return no(403, 'link_scaduto', 'Il link è scaduto o già usato: chiedine uno nuovo.');
  const tester = await one<TesterRow>(env.DB, 'SELECT * FROM testers WHERE id = ?', row.tester_id);
  if (!tester || tester.status === 'deleted') return no(403, 'link_non_valido', 'Il link non è valido.');
  if (tester.status !== 'approved') return no(403, `stato_${tester.status}`, tester.status === 'pending' ? 'La tua richiesta non è ancora stata approvata.' : 'Accesso non disponibile.');
  if (row.kind === 'magic') {
    // monouso, in modo atomico: se due richieste arrivano insieme ne passa una sola
    const changed = await run(env.DB, 'UPDATE access_tokens SET used_at = ? WHERE hash = ? AND used_at IS NULL AND revoked_at IS NULL', now, hash);
    if (changed !== 1) return no(403, 'link_scaduto', 'Il link è già stato usato: chiedine uno nuovo.');
  }
  await run(env.DB, 'UPDATE testers SET last_login_at = ? WHERE id = ?', now, tester.id);
  return { ok: true, cookie: cookieHeader(await createSession(env.DB, tester.id, 'full', now), https) };
}

const isHttps = (r: Request) => new URL(r.url).protocol === 'https:';

export async function publicApi(request: Request, env: PtEnv, deps: Deps, path: string): Promise<Response> {
  const now = deps.now();
  const method = request.method;
  const origin = env.PUBLIC_URL?.replace(/\/+$/, '') || new URL(request.url).origin;

  if (method !== 'GET' && method !== 'HEAD' && !sameOrigin(request)) return fail(403, 'origine_non_valida', 'Richiesta da un altro sito.');

  if (path === '/config' && method === 'GET') {
    return json({ mailEnabled: mailEnabled(env), termsVersion: (await latestTerms(env.DB)).version, creditMin: CREDIT_MIN_GAMES });
  }
  if (path === '/terms' && method === 'GET') {
    const t = await latestTerms(env.DB);
    return json({ version: t.version, text: t.text, date: t.created_at });
  }

  if (path === '/signup' && method === 'POST') {
    const b = await readJson(request);
    const email = cleanEmail(b?.email);
    const name = cleanName(b?.name, NAME_MAX);
    if (!b || !email || !name) return fail(400, 'dati_non_validi', 'Controlla nome ed email.');
    if (b.privacy !== true) return fail(400, 'privacy', 'Serve il consenso al trattamento dei dati.');
    if (b.nda !== true) return fail(400, 'accordo', "Serve l'accettazione dell'accordo di riservatezza.");
    // citazione facoltativa: se c'è, deve essere valida (altrimenti si perderebbe in silenzio una scelta dell'utente)
    const credit = b.credit === undefined || b.credit === null ? ({ mode: 'no', text: '' } as const) : cleanCredit(b.credit);
    if (!credit) return fail(400, 'citazione', 'Scrivi come vuoi essere citato (da 2 a 40 caratteri, senza email né indirizzi web).');
    const ip = request.headers.get('CF-Connecting-IP') ?? '';
    if (ip) {
      const recent = await one<{ n: number }>(env.DB, 'SELECT COUNT(*) AS n FROM acceptances WHERE ip = ? AND accepted_at > ?', ip, now - 3_600_000);
      if ((recent?.n ?? 0) >= SIGNUP_PER_IP_HOUR) return fail(429, 'troppe_richieste', 'Troppe richieste da questo indirizzo: riprova più tardi.');
    }
    // risposta identica se l'email c'è già: chi scrive non scopre chi è iscritto
    const exists = await one<{ id: number }>(env.DB, 'SELECT id FROM testers WHERE email = ?', email);
    if (exists) return json({ ok: true });
    const terms = await latestTerms(env.DB);
    const num = await pickNumber(env.DB, deps.rand);
    if (num === null) return fail(503, 'numeri_esauriti', 'Le iscrizioni al playtest sono chiuse: i posti sono finiti.');
    const id = (await env.DB.prepare('INSERT INTO testers (email, name, status, privacy_at, created_at, num, credit_mode, credit_text, credit_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(email, name, 'pending', now, now, num, credit.mode, credit.mode === 'no' ? null : credit.text, credit.mode === 'no' ? null : now).run()).meta.last_row_id;
    await run(env.DB, 'INSERT INTO acceptances (tester_id, version, accepted_at, ip, user_agent) VALUES (?, ?, ?, ?, ?)', id, terms.version, now, ip || null, (request.headers.get('User-Agent') ?? '').slice(0, 300) || null);
    const token = await createSession(env.DB, id, 'request', now);
    return json({ ok: true }, 200, { 'Set-Cookie': cookieHeader(token, isHttps(request)) });
  }

  if (path === '/login-link' && method === 'POST') {
    // risposta sempre uguale: non si scopre chi è iscritto. L'email parte solo se serve e se l'invio è attivo.
    const b = await readJson(request);
    const email = cleanEmail(b?.email);
    if (!email) return fail(400, 'dati_non_validi', 'Scrivi un indirizzo email valido.');
    if (mailEnabled(env)) {
      const t = await one<TesterRow>(env.DB, 'SELECT * FROM testers WHERE email = ?', email);
      if (t?.status === 'approved') {
        const last = await one<{ created_at: number }>(env.DB, "SELECT created_at FROM access_tokens WHERE tester_id = ? AND kind = 'magic' ORDER BY created_at DESC LIMIT 1", t.id);
        if (!last || now - last.created_at > 60_000) {
          const token = randomToken();
          await run(env.DB, "INSERT INTO access_tokens (hash, tester_id, kind, created_at, expires_at) VALUES (?, ?, 'magic', ?, ?)", await sha256Hex(token), t.id, now, now + MAGIC_MINUTES * 60_000);
          await sendMail(env, deps, {
            to: t.email,
            subject: 'Il tuo link per il playtest di Makoka',
            text: `Ciao ${t.name},\n\napri questo link per entrare nel playtest di Makoka (vale ${MAGIC_MINUTES} minuti e una volta sola):\n\n${origin}/#/entra/${token}\n\nSe non l'hai chiesto tu, ignora questa email.\n\nMakoka è riservato: non condividere immagini, video o regole.\n© 2026 D. Mansetti. Tutti i diritti riservati.`,
          });
        }
      }
    }
    return json({ ok: true, mailEnabled: mailEnabled(env) });
  }

  if (path === '/enter' && method === 'POST') {
    const b = await readJson(request);
    const r = await enterWithToken(env, typeof b?.token === 'string' ? b.token : '', now, isHttps(request));
    return r.ok ? json({ ok: true, status: 'approved' }, 200, { 'Set-Cookie': r.cookie }) : fail(r.status, r.error, r.message);
  }

  const session = await getSession(env.DB, request, now);

  if (path === '/logout' && method === 'POST') {
    if (session) await endSession(env.DB, session.hash);
    return json({ ok: true }, 200, { 'Set-Cookie': clearCookieHeader(isHttps(request)) });
  }

  if (path === '/me' && method === 'GET') {
    if (!session) return fail(401, 'nessuna_sessione', 'Non hai effettuato l\'accesso.');
    return json(await meView(env, session));
  }

  if (path === '/accept' && method === 'POST') {
    if (!session) return fail(401, 'nessuna_sessione');
    const b = await readJson(request);
    const terms = await latestTerms(env.DB);
    if (b?.version !== terms.version) return fail(409, 'versione_cambiata', 'Il testo è cambiato: rileggi e accetta di nuovo.');
    if ((await acceptedVersion(env.DB, session.tester.id)) < terms.version) {
      await run(env.DB, 'INSERT INTO acceptances (tester_id, version, accepted_at, ip, user_agent) VALUES (?, ?, ?, ?, ?)', session.tester.id, terms.version, now, request.headers.get('CF-Connecting-IP') || null, (request.headers.get('User-Agent') ?? '').slice(0, 300) || null);
    }
    return json(await meView(env, session));
  }

  if (path === '/notice' && method === 'POST') {
    if (!session || session.kind !== 'full') return fail(401, 'nessuna_sessione');
    await run(env.DB, 'UPDATE testers SET notice_ack_at = COALESCE(notice_ack_at, ?) WHERE id = ?', now, session.tester.id);
    return json({ ok: true });
  }

  if (path === '/credit' && method === 'POST') {
    if (!session || session.kind !== 'full' || session.tester.status !== 'approved') return fail(401, 'nessuna_sessione');
    const credit = cleanCredit(await readJson(request));
    if (!credit) return fail(400, 'citazione', 'Scrivi come vuoi essere citato (da 2 a 40 caratteri, senza email né indirizzi web).');
    await run(env.DB, 'UPDATE testers SET credit_mode = ?, credit_text = ?, credit_at = ? WHERE id = ?', credit.mode, credit.mode === 'no' ? null : credit.text, now, session.tester.id);
    return json({ ok: true });
  }

  if (path.startsWith('/notes')) {
    if (!session || session.kind !== 'full' || session.tester.status !== 'approved') return fail(401, 'nessuna_sessione');
    const r = await notesApi(request, env.DB, session.tester.id, now, path);
    if (r) return r;
  }

  if (path === '/profile' && method === 'POST') {
    if (!session || session.kind !== 'full' || session.tester.status !== 'approved') return fail(401, 'nessuna_sessione');
    const b = await readJson(request);
    const nick = cleanName(b?.nick, NICK_MAX);
    const face = b?.face;
    if (!nick || typeof face !== 'number' || !Number.isInteger(face) || face < 0 || face >= FACES) return fail(400, 'dati_non_validi');
    await run(env.DB, 'UPDATE testers SET nick = ?, face = ? WHERE id = ?', nick, face, session.tester.id);
    return json({ ok: true });
  }

  return fail(404, 'non_trovato');
}

