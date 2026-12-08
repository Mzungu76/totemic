/** API dell'area admin: /api/pt/admin/*. Il chiamante ha già superato il controllo di Cloudflare Access (vedi index.ts). */
import { randomToken, sha256Hex } from './crypto';
import { COMPLETED_GAMES_SQL, CREDIT_MIN_GAMES, VETERAN_DONE_SQL } from './credit';
import { latestTerms, many, one, run, testerCode, type TesterRow, type TesterStatus } from './db';
import type { Deps, PtEnv } from './env';
import { fail, json, secure } from './http';
import { mailEnabled, sendMail } from './mail';
import { sessionAdminApi } from './sessions';
import { statsAdminApi } from './stats';
import { endAllSessions } from './session';
import { csvCell, readJson, sameOrigin } from './validate';

const STATUSES: TesterStatus[] = ['pending', 'approved', 'rejected', 'blocked'];

/** Link personale nuovo: i precedenti si revocano. Del gettone si salva solo l'hash, quindi il link in chiaro si vede solo ora. */
async function newPersonalLink(env: PtEnv, testerId: number, now: number, origin: string): Promise<string> {
  const token = randomToken();
  await run(env.DB, "UPDATE access_tokens SET revoked_at = ? WHERE tester_id = ? AND kind = 'personal' AND revoked_at IS NULL", now, testerId);
  await run(env.DB, "INSERT INTO access_tokens (hash, tester_id, kind, created_at) VALUES (?, ?, 'personal', ?)", await sha256Hex(token), testerId, now);
  return `${origin}/#/entra/${token}`;
}

async function listTesters(env: PtEnv, status: string | null) {
  const rows = await many<TesterRow & { accepted: number | null; accepted_at: number | null; link_active: number; games: number; survey_done: number }>(
    env.DB,
    `SELECT t.*,
       (SELECT MAX(version) FROM acceptances a WHERE a.tester_id = t.id) AS accepted,
       (SELECT MAX(accepted_at) FROM acceptances a WHERE a.tester_id = t.id) AS accepted_at,
       (SELECT COUNT(*) FROM access_tokens k WHERE k.tester_id = t.id AND k.kind = 'personal' AND k.revoked_at IS NULL) AS link_active,
       ${COMPLETED_GAMES_SQL.replaceAll('?1', 't.id')} AS games,
       ${VETERAN_DONE_SQL.replaceAll('?1', 't.id')} AS survey_done
     FROM testers t WHERE t.status != 'deleted' ${status && STATUSES.includes(status as TesterStatus) ? 'AND t.status = ?' : ''} ORDER BY t.created_at DESC`,
    ...(status && STATUSES.includes(status as TesterStatus) ? [status] : []),
  );
  return rows.map((t) => ({
    id: t.id,
    code: testerCode(t.num),
    email: t.email,
    name: t.name,
    nick: t.nick,
    status: t.status,
    note: t.admin_note,
    createdAt: t.created_at,
    lastLoginAt: t.last_login_at,
    privacyAt: t.privacy_at,
    acceptedVersion: t.accepted ?? 0,
    acceptedAt: t.accepted_at,
    hasPersonalLink: t.link_active > 0,
    creditMode: t.credit_mode,
    creditText: t.credit_text ?? '',
    games: t.games,
    surveyDone: t.survey_done > 0,
    creditMin: CREDIT_MIN_GAMES,
  }));
}

export async function adminApi(request: Request, env: PtEnv, deps: Deps, path: string, adminEmail: string): Promise<Response> {
  const now = deps.now();
  const method = request.method;
  const url = new URL(request.url);
  const origin = env.PUBLIC_URL?.replace(/\/+$/, '') || url.origin;
  if (method !== 'GET' && !sameOrigin(request)) return fail(403, 'origine_non_valida');

  if (path === '/whoami' && method === 'GET') return json({ email: adminEmail, mailEnabled: mailEnabled(env) });

  if (path === '/testers' && method === 'GET') return json({ testers: await listTesters(env, url.searchParams.get('status')) });

  const m = path.match(/^\/testers\/(\d+)\/(approve|reject|block|unblock|link|send-link|note)$/);
  if (m && method === 'POST') {
    const id = Number(m[1]);
    const t = await one<TesterRow>(env.DB, 'SELECT * FROM testers WHERE id = ?', id);
    if (!t || t.status === 'deleted') return fail(404, 'non_trovato', 'Tester non trovato.');
    const action = m[2];
    const setStatus = (s: TesterStatus) => run(env.DB, 'UPDATE testers SET status = ? WHERE id = ?', s, id);
    if (action === 'approve') {
      await setStatus('approved');
      return json({ ok: true, status: 'approved', link: await newPersonalLink(env, id, now, origin) });
    }
    if (action === 'reject') {
      await setStatus('rejected');
      return json({ ok: true, status: 'rejected' });
    }
    if (action === 'block') {
      await setStatus('blocked');
      await endAllSessions(env.DB, id);
      await run(env.DB, 'UPDATE access_tokens SET revoked_at = ? WHERE tester_id = ? AND revoked_at IS NULL', now, id);
      return json({ ok: true, status: 'blocked' });
    }
    if (action === 'unblock') {
      if (t.status !== 'blocked') return fail(409, 'stato_non_valido', 'Il tester non è bloccato.');
      await setStatus('approved');
      return json({ ok: true, status: 'approved', link: await newPersonalLink(env, id, now, origin) });
    }
    if (action === 'link' || action === 'send-link') {
      if (t.status !== 'approved') return fail(409, 'stato_non_valido', 'Il tester non è approvato.');
      const link = await newPersonalLink(env, id, now, origin);
      if (action === 'link') return json({ ok: true, link });
      if (!mailEnabled(env)) return fail(409, 'email_spenta', "L'invio delle email non è attivo (serve la chiave Resend e un mittente verificato).");
      const sent = await sendMail(env, deps, {
        to: t.email,
        subject: 'Il tuo link per il playtest di Makoka',
        text: `Ciao ${t.name},\n\necco il tuo link personale per entrare nel playtest di Makoka. Non condividerlo con nessuno:\n\n${link}\n\nMakoka è riservato: non condividere immagini, video o regole.\n© 2026 D. Mansetti. Tutti i diritti riservati.`,
      });
      return sent ? json({ ok: true, sent: true }) : fail(502, 'invio_fallito', "L'email non è partita: controlla la configurazione di Resend.");
    }
    if (action === 'note') {
      const b = await readJson(request);
      const note = typeof b?.note === 'string' ? b.note.slice(0, 1000) : null;
      if (note === null) return fail(400, 'dati_non_validi');
      await run(env.DB, 'UPDATE testers SET admin_note = ? WHERE id = ?', note, id);
      return json({ ok: true });
    }
  }

  const del = path.match(/^\/testers\/(\d+)$/);
  if (del && method === 'DELETE') {
    const id = Number(del[1]);
    const t = await one<TesterRow>(env.DB, 'SELECT * FROM testers WHERE id = ?', id);
    if (!t || t.status === 'deleted') return fail(404, 'non_trovato', 'Tester non trovato.');
    // cancellazione = anonimizzazione: la riga resta con il suo codice (le partite future lo useranno), ma senza dati personali
    await endAllSessions(env.DB, id);
    await run(env.DB, 'DELETE FROM access_tokens WHERE tester_id = ?', id);
    await run(env.DB, 'DELETE FROM acceptances WHERE tester_id = ?', id);
    await run(env.DB, 'DELETE FROM pt_notes WHERE tester_id = ?', id);
    await run(env.DB, "UPDATE testers SET email = ?, name = '', nick = NULL, face = NULL, admin_note = '', credit_mode = 'no', credit_text = NULL, credit_at = NULL, status = 'deleted' WHERE id = ?", `cancellato-${id}@invalid`, id);
    return json({ ok: true });
  }

  if (path === '/terms' && method === 'GET') {
    return json({ terms: await many<{ version: number; text: string; created_at: number }>(env.DB, 'SELECT version, text, created_at FROM terms ORDER BY version DESC') });
  }
  if (path === '/terms' && method === 'POST') {
    const b = await readJson(request);
    const text = typeof b?.text === 'string' ? b.text.trim() : '';
    if (text.length < 50 || text.length > 15_000) return fail(400, 'dati_non_validi', 'Il testo deve avere tra 50 e 15000 caratteri.');
    const cur = await latestTerms(env.DB);
    if (text === cur.text.trim()) return fail(409, 'nessuna_modifica', 'Il testo è uguale alla versione attuale.');
    await run(env.DB, 'INSERT INTO terms (version, text, created_at) VALUES (?, ?, ?)', cur.version + 1, text, now);
    return json({ ok: true, version: cur.version + 1 });
  }

  const ses = await sessionAdminApi(request, env, now, path);
  if (ses) return ses;

  const st = await statsAdminApi(env.DB, method, path, url);
  if (st) return st;

  if (path === '/acceptances' && method === 'GET') {
    return json({ acceptances: await acceptanceRows(env) });
  }
  if (path === '/acceptances.csv' && method === 'GET') {
    const rows = await acceptanceRows(env);
    const lines = [['codice', 'versione', 'accettato_il', 'ip', 'user_agent'].join(';'), ...rows.map((r) => [r.code, r.version, new Date(r.acceptedAt).toISOString(), r.ip, r.userAgent].map(csvCell).join(';'))];
    return secure(new Response('﻿' + lines.join('\r\n') + '\r\n', { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="accettazioni.csv"' } }), { 'Cache-Control': 'no-store' });
  }

  return fail(404, 'non_trovato');
}

async function acceptanceRows(env: PtEnv) {
  const rows = await many<{ num: number; version: number; accepted_at: number; ip: string | null; user_agent: string | null }>(env.DB, 'SELECT t.num, a.version, a.accepted_at, a.ip, a.user_agent FROM acceptances a JOIN testers t ON t.id = a.tester_id ORDER BY a.accepted_at DESC, a.id DESC');
  return rows.map((r) => ({ code: testerCode(r.num), version: r.version, acceptedAt: r.accepted_at, ip: r.ip, userAgent: r.user_agent }));
}
