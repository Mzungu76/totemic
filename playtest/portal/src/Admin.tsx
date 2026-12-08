/** Area dell'autore: richieste dei tester, link personali, condizioni e accettazioni, sessioni di gioco e archivio delle partite. Protetta da Cloudflare Access (vedi worker/access.ts). */
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Games, Sessions } from './AdminPlay';
import { StatsPanel } from './AdminStats';
import { api, fmtDate } from './api';

type Status = 'pending' | 'approved' | 'rejected' | 'blocked';
interface Tester {
  id: number;
  code: string;
  email: string;
  name: string;
  nick: string | null;
  status: Status;
  note: string;
  createdAt: number;
  lastLoginAt: number | null;
  privacyAt: number;
  acceptedVersion: number;
  acceptedAt: number | null;
  hasPersonalLink: boolean;
  creditMode: 'no' | 'name' | 'nick';
  creditText: string;
  games: number;
  surveyDone: boolean;
  creditMin: number;
}
interface TermsRow {
  version: number;
  text: string;
  created_at: number;
}
interface AcceptanceRow {
  code: string;
  version: number;
  acceptedAt: number;
  ip: string | null;
  userAgent: string | null;
}

interface FreshLink {
  id: number;
  code: string;
  name: string;
  link: string;
  email: string;
}

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

const LABEL: Record<Status, string> = { pending: 'In attesa', approved: 'Approvati', rejected: 'Rifiutati', blocked: 'Bloccati' };
type Tab = Status | 'all' | 'terms' | 'acceptances' | 'sessions' | 'games' | 'stats';

export function Admin() {
  const [tab, setTab] = useState<Tab>('pending');
  const [who, setWho] = useState<{ email: string; mailEnabled: boolean } | null>(null);
  const [denied, setDenied] = useState('');
  /** Link personali appena generati: in chiaro si vedono solo ora (sul server c'è solo l'hash), quindi restano qui finché non si nascondono. */
  const [fresh, setFresh] = useState<FreshLink[]>([]);
  const [flash, setFlash] = useState('');
  /** Archivio: sessione scelta (null = tutte). */
  const [gamesOf, setGamesOf] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    void api<{ email: string; mailEnabled: boolean }>('/api/pt/admin/whoami').then((r) => {
      if (!alive) return;
      if (r.ok) setWho(r.data);
      else setDenied(r.message);
    });
    return () => {
      alive = false;
    };
  }, []);
  if (denied)
    return (
      <div className="pt">
        <p className="pt-err" role="alert">{denied}</p>
      </div>
    );
  if (!who) return <div className="pt"><p>Caricamento…</p></div>;
  const tabs: [Tab, string][] = [...(['pending', 'approved', 'rejected', 'blocked'] as Status[]).map((s): [Tab, string] => [s, LABEL[s]]), ['all', 'Tutti'], ['terms', 'Condizioni'], ['acceptances', 'Accettazioni'], ['sessions', 'Sessioni'], ['games', 'Partite'], ['stats', 'Statistiche']];
  return (
    <div className="pt pt--wide" data-testid="admin">
      <header className="pt-brand">
        <b>MAKOKA</b>
        <span>Playtest · Admin · {who.email}</span>
      </header>
      <nav className="pt-tabs" aria-label="Sezioni">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} data-testid={`tab-${id}`}>
            {label}
          </button>
        ))}
      </nav>
      {flash && <p className="pt-ok" role="status" data-testid="flash">{flash}</p>}
      {fresh.map((f) => (
        <section key={f.id} className="pt-card n-glass n-glass--hi" data-testid={`fresh-link-${f.code}`}>
          <h2>Link personale di {f.name} ({f.code})</h2>
          <p>
            Mandalo tu al tester: <b data-testid="fresh-email">{f.email}</b>. Lo vedi solo ora: se lo perdi, ne generi uno nuovo.
          </p>
          <div className="pt-linkbox" data-testid="personal-link">
            <code>{f.link}</code>
            <button type="button" className="n-btn n-btn--gold" onClick={() => void copy(f.link).then((ok) => setFlash(ok ? 'Link copiato.' : 'Non riesco a copiare: selezionalo a mano.'))} data-testid="copy-link">
              Copia
            </button>
            <a className="n-btn" href={mailtoFor(f)} data-testid="mailto-link">
              Scrivi email
            </a>
            {typeof navigator !== 'undefined' && 'share' in navigator && (
              <button type="button" className="n-btn" onClick={() => void navigator.share({ title: 'MAKOKA · Playtest', text: inviteText(f) }).catch(() => undefined)}>
                Condividi
              </button>
            )}
            <button type="button" className="n-btn" onClick={() => setFresh((l) => l.filter((x) => x.id !== f.id))}>
              Nascondi
            </button>
          </div>
        </section>
      ))}
      {tab === 'sessions' ? (
        <Sessions
          onGames={(id) => {
            setGamesOf(id);
            setTab('games');
          }}
        />
      ) : tab === 'games' ? (
        <Games session={gamesOf} onSession={setGamesOf} />
      ) : tab === 'stats' ? (
        <StatsPanel />
      ) : tab === 'terms' ? (
        <Terms />
      ) : tab === 'acceptances' ? (
        <Acceptances />
      ) : (
        <Testers status={tab === 'all' ? null : tab} mailEnabled={who.mailEnabled} onLink={(t, link) => setFresh((l) => [{ id: t.id, code: t.code, name: t.name, email: t.email, link }, ...l.filter((x) => x.id !== t.id)])} onFlash={setFlash} />
      )}
      <footer className="pt-foot">
        <span>© 2026 D. Mansetti. Tutti i diritti riservati.</span>
      </footer>
    </div>
  );
}

function inviteText(f: FreshLink): string {
  return `Ciao ${f.name}, sei tra i tester di MAKOKA. Questo è il tuo link personale per entrare (non condividerlo): ${f.link}`;
}

function mailtoFor(f: FreshLink): string {
  const subject = 'MAKOKA · il tuo link per il playtest';
  const body = `Ciao ${f.name},\n\nsei stato ammesso al playtest di MAKOKA. Questo è il tuo link personale per entrare: è solo tuo, non condividerlo.\n\n${f.link}\n\nA presto!`;
  return `mailto:${encodeURIComponent(f.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function Box({ children, testid }: { children: ReactNode; testid?: string }) {
  return (
    <section className="pt-card n-glass n-glass--hi" data-testid={testid}>
      {children}
    </section>
  );
}

function Testers({ status, mailEnabled, onLink, onFlash }: { status: Status | null; mailEnabled: boolean; onLink: (t: Tester, link: string) => void; onFlash: (m: string) => void }) {
  const [list, setList] = useState<Tester[] | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    const r = await api<{ testers: Tester[] }>(`/api/pt/admin/testers${status ? `?status=${status}` : ''}`);
    if (r.ok) setList(r.data.testers);
    else setError(r.message);
  }, [status]);
  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  const act = async (t: Tester, action: string, confirm?: string) => {
    if (confirm && !window.confirm(confirm)) return;
    setError('');
    onFlash('');
    const r = action === 'delete' ? await api(`/api/pt/admin/testers/${t.id}`, undefined, 'DELETE') : await api<{ link?: string; sent?: boolean }>(`/api/pt/admin/testers/${t.id}/${action}`, {});
    if (!r.ok) return setError(r.message);
    const data = r.data as { link?: string; sent?: boolean };
    if (data.link) onLink(t, data.link);
    if (data.sent) onFlash(`Email mandata a ${t.email}.`);
    await load();
  };
  const saveNote = async (t: Tester, note: string) => {
    if (note === t.note) return;
    await api(`/api/pt/admin/testers/${t.id}/note`, { note });
  };

  if (!list) return <Box><p>{error || 'Caricamento…'}</p></Box>;
  return (
    <>
      {error && <p className="pt-err" role="alert">{error}</p>}
      {list.length === 0 && <Box><p data-testid="empty">Nessun tester qui.</p></Box>}
      {list.map((t) => (
        <section key={t.id} className="pt-tester n-glass n-glass--hi" data-testid={`tester-${t.code}`}>
          <header>
            <b>{t.name}</b>
            <span className={`pt-badge pt-badge--${t.status}`} data-testid="tester-status">{LABEL[t.status].replace(/i$/, 'o')}</span>
            <small>{t.code} · {t.email}</small>
          </header>
          <div className="pt-meta">
            <span>Richiesta: <b>{fmtDate(t.createdAt)}</b></span>
            <span>Ultimo accesso: <b>{fmtDate(t.lastLoginAt)}</b></span>
            <span>Accordo: <b>v{t.acceptedVersion} · {fmtDate(t.acceptedAt)}</b></span>
            <span data-testid="tester-credit">
              Citazione: <b>{t.creditMode === 'no' ? 'no' : `${t.creditMode === 'name' ? 'nome' : 'nickname'} «${t.creditText}»`}</b>
              {t.creditMode !== 'no' && <> · {t.games}/{t.creditMin} partite · questionario {t.surveyDone ? 'inviato' : 'no'}{t.games >= t.creditMin && t.surveyDone ? ' · idoneo' : ''}</>}
            </span>
            <span>Soprannome: <b>{t.nick ?? '—'}</b></span>
          </div>
          <label className="pt-field">
            <span>Note</span>
            <input type="text" defaultValue={t.note} maxLength={1000} onBlur={(e) => void saveNote(t, e.target.value)} />
          </label>
          <div className="pt-actions">
            {(t.status === 'pending' || t.status === 'rejected') && (
              <button type="button" className="n-btn n-btn--gold" onClick={() => void act(t, 'approve')} data-testid="approve">
                Approva
              </button>
            )}
            {t.status === 'pending' && (
              <button type="button" className="n-btn" onClick={() => void act(t, 'reject')} data-testid="reject">
                Rifiuta
              </button>
            )}
            {t.status === 'approved' && (
              <>
                <button type="button" className="n-btn" onClick={() => void act(t, 'link', 'Genero un link nuovo: quello vecchio smette di funzionare. Continuo?')} data-testid="regen">
                  {t.hasPersonalLink ? 'Nuovo link personale' : 'Crea il link'}
                </button>
                {mailEnabled && (
                  <button type="button" className="n-btn" onClick={() => void act(t, 'send-link', `Mando un link nuovo a ${t.email}?`)} data-testid="send-link">
                    Manda per email
                  </button>
                )}
                <button type="button" className="n-btn" onClick={() => void act(t, 'block', `Blocco ${t.code}? Perde subito l'accesso.`)} data-testid="block">
                  Blocca
                </button>
              </>
            )}
            {t.status === 'blocked' && (
              <button type="button" className="n-btn" onClick={() => void act(t, 'unblock')} data-testid="unblock">
                Sblocca
              </button>
            )}
            <button type="button" className="n-btn" onClick={() => void act(t, 'delete', `Cancello ${t.code}? Nome ed email vengono eliminati (le partite restano con il codice anonimo). Non si può annullare.`)} data-testid="delete">
              Cancella
            </button>
          </div>
        </section>
      ))}
    </>
  );
}

function Terms() {
  const [rows, setRows] = useState<TermsRow[] | null>(null);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const load = useCallback(async () => {
    const r = await api<{ terms: TermsRow[] }>('/api/pt/admin/terms');
    if (r.ok) {
      setRows(r.data.terms);
      setText((cur) => cur || r.data.terms[0]?.text || '');
    }
  }, []);
  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);
  const publish = async () => {
    if (!window.confirm('Pubblico una nuova versione: tutti i tester dovranno riaccettarla prima di giocare. Continuo?')) return;
    const r = await api<{ version: number }>('/api/pt/admin/terms', { text });
    setMsg(r.ok ? { ok: true, text: `Pubblicata la versione ${r.data.version}.` } : { ok: false, text: r.message });
    await load();
  };
  if (!rows) return <Box><p>Caricamento…</p></Box>;
  return (
    <Box testid="terms">
      <h2>Accordo di riservatezza e condizioni · versione attuale {rows[0].version}</h2>
      <p className="pt-note">Il testo di partenza è una bozza: fallo rivedere a un legale. Pubblicando una versione nuova, al primo accesso i tester devono riaccettare.</p>
      <label className="pt-field">
        <span>Testo</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} data-testid="terms-editor" />
      </label>
      {msg && <p className={msg.ok ? 'pt-ok' : 'pt-err'} role="status">{msg.text}</p>}
      <button type="button" className="n-cta n-cta--gold" onClick={() => void publish()} disabled={text.trim() === rows[0].text.trim()} data-testid="terms-publish">
        Pubblica come versione {rows[0].version + 1}
      </button>
      <h2>Versioni precedenti</h2>
      <ul>
        {rows.map((r) => (
          <li key={r.version}>Versione {r.version} · {fmtDate(r.created_at)}</li>
        ))}
      </ul>
    </Box>
  );
}

function Acceptances() {
  const [rows, setRows] = useState<AcceptanceRow[] | null>(null);
  useEffect(() => {
    let alive = true;
    void api<{ acceptances: AcceptanceRow[] }>('/api/pt/admin/acceptances').then((r) => alive && r.ok && setRows(r.data.acceptances));
    return () => {
      alive = false;
    };
  }, []);
  return (
    <Box testid="acceptances">
      <h2>Chi ha accettato cosa e quando</h2>
      <a className="n-btn pt-btn-link" href="/api/pt/admin/acceptances.csv" download data-testid="acceptances-csv">
        Scarica il CSV
      </a>
      {!rows ? (
        <p>Caricamento…</p>
      ) : (
        <div className="pt-scroll">
          <table className="pt-table">
            <thead>
              <tr><th>Tester</th><th>Versione</th><th>Quando</th><th>IP</th><th>Browser</th></tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>{r.code}</td>
                  <td>{r.version}</td>
                  <td>{fmtDate(r.acceptedAt)}</td>
                  <td>{r.ip ?? '—'}</td>
                  <td>{(r.userAgent ?? '—').slice(0, 60)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Box>
  );
}
