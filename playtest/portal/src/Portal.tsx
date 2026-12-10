/**
 * Portale dei tester: presentazione, iscrizione, stato della richiesta, accesso con link, area del tester.
 * Percorsi con l'hash (#/iscrizione, #/entra/GETTONE…): il gettone del link non viaggia mai verso il server nell'indirizzo.
 */
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { api, type Me, type Result } from './api';
import { Fire } from '../../../src/components/night';
import { Landing } from './Landing';

function useHash(): string {
  const [h, setH] = useState(() => window.location.hash.replace(/^#\/?/, ''));
  useEffect(() => {
    const on = () => setH(window.location.hash.replace(/^#\/?/, ''));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return h;
}
const go = (to: string) => {
  window.location.hash = `#/${to}`;
};

interface Config {
  mailEnabled: boolean;
  termsVersion: number;
  /** Partite completate per poter essere citati. */
  creditMin: number;
}
interface Terms {
  version: number;
  text: string;
}

/** Cosa sappiamo di chi apre il portale: sessione (se c'è), configurazione e testo delle condizioni. */
function useSession() {
  const [me, setMe] = useState<Me | null | undefined>(undefined); // undefined = si sta caricando
  const [config, setConfig] = useState<Config | null>(null);
  const reload = useCallback(async () => {
    const [m, c] = await Promise.all([api<Me>('/api/pt/me'), api<Config>('/api/pt/config')]);
    setMe(m.ok ? m.data : null);
    if (c.ok) setConfig(c.data);
  }, []);
  useEffect(() => {
    // il caricamento parte dopo il primo disegno: gli aggiornamenti dello stato arrivano dalla risposta, non dall'effetto
    const t = setTimeout(() => void reload(), 0);
    return () => clearTimeout(t);
  }, [reload]);
  return { me, config, reload };
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="pt">
      <header className="pt-brand">
        <b>MAKOKA</b>
        <span>Playtest · Riservato</span>
      </header>
      {children}
      <Foot />
    </div>
  );
}

function Foot() {
  return (
    <footer className="pt-foot">
      <span>
        <a href="#/privacy">Privacy</a> · <a href="#/">Presentazione</a>
      </span>
      <span>© 2026 D. Mansetti. Tutti i diritti riservati.</span>
    </footer>
  );
}

function Card({ children, testid }: { children: ReactNode; testid?: string }) {
  return (
    <section className="pt-card n-glass n-glass--hi" data-testid={testid}>
      {children}
    </section>
  );
}

export function Portal() {
  const hash = useHash();
  const s = useSession();
  const [route, arg] = hash.split('/');
  let view: ReactNode;
  switch (route) {
    case 'iscrizione':
      view = <Signup creditMin={s.config?.creditMin ?? null} onDone={() => { void s.reload(); go('stato'); }} />;
      break;
    case 'stato':
      view = <Status s={s} />;
      break;
    case 'accedi':
      view = <Login mailEnabled={s.config?.mailEnabled ?? false} />;
      break;
    case 'entra':
      view = <Enter token={arg ?? ''} onDone={async () => { await s.reload(); go('area'); }} />;
      break;
    case 'area':
      return <Area s={s} />;
    case 'privacy':
      view = <Privacy />;
      break;
    default:
      return (
        <Landing footer={<Foot />}>
          <Intro me={s.me} />
        </Landing>
      );
  }
  return <Shell>{view}</Shell>;
}

function Intro({ me }: { me: Me | null | undefined }) {
  return (
    <div className="pt-landing__cta">
      {me?.kind === 'full' && me.status === 'approved' ? (
        <button type="button" className="n-cta n-cta--gold" onClick={() => go('area')} data-testid="goto-area">
          Vai alla tua area
        </button>
      ) : (
        <>
          <button type="button" className="n-cta n-cta--gold" onClick={() => go(me ? 'stato' : 'iscrizione')} data-testid="goto-signup">
            {me ? 'La tua richiesta' : 'Diventa playtester'}
          </button>
          <button type="button" className="n-btn" onClick={() => go('accedi')} data-testid="goto-login">
            Ho già un accesso
          </button>
        </>
      )}
    </div>
  );
}

function useTerms(): Terms | null {
  const [t, setT] = useState<Terms | null>(null);
  useEffect(() => {
    let alive = true;
    void api<Terms>('/api/pt/terms').then((r) => alive && r.ok && setT(r.data));
    return () => {
      alive = false;
    };
  }, []);
  return t;
}

type CreditMode = 'no' | 'name' | 'nick';
interface CreditValue {
  mode: CreditMode;
  text: string;
}

/** Scelta facoltativa: essere citati, se Makoka sarà pubblicato, con il nome o con un nickname (dopo un numero minimo di partite). */
function CreditChoice({ value, onChange, min, name }: { value: CreditValue; onChange: (v: CreditValue) => void; min: number | null; name?: string }) {
  const pick = (mode: CreditMode) => onChange({ mode, text: mode === 'no' ? '' : mode === 'name' && !value.text ? (name ?? '') : value.text });
  const opt = (mode: CreditMode, label: string) => (
    <label className="pt-check">
      <input type="radio" name="credit" checked={value.mode === mode} onChange={() => pick(mode)} data-testid={`credit-mode-${mode}`} />
      <span>{label}</span>
    </label>
  );
  return (
    <fieldset className="pt-credit" data-testid="credit">
      <legend>Citazione (facoltativa)</legend>
      <p>
        Se Makoka sarà pubblicato, la pagina dei playtester può citarti. Hai la parola: scegli se vuoi comparire e come. Vale dopo almeno <b>{min ? `${min} partite completate` : 'molte partite'}</b> e il questionario che compare dopo l’ultima.{' '}
        Puoi cambiare idea quando vuoi, dalla tua area. Nelle statistiche resti sempre il tuo codice anonimo.
      </p>
      {opt('no', 'Preferisco non essere citato')}
      {opt('name', 'Citatemi con il mio nome')}
      {opt('nick', 'Citatemi con un nickname')}
      {value.mode !== 'no' && (
        <label className="pt-field">
          <span>{value.mode === 'name' ? 'Come scrivere il tuo nome (anche solo nome e iniziale)' : 'Il tuo nickname'}</span>
          <input type="text" maxLength={40} value={value.text} onChange={(e) => onChange({ mode: value.mode, text: e.target.value })} data-testid="credit-text" />
        </label>
      )}
    </fieldset>
  );
}

function Signup({ onDone, creditMin }: { onDone: () => void; creditMin: number | null }) {
  const terms = useTerms();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [privacy, setPrivacy] = useState(false);
  const [nda, setNda] = useState(false);
  const [credit, setCredit] = useState<CreditValue>({ mode: 'no', text: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const r = await api('/api/pt/signup', { name, email, privacy, nda, ...(credit.mode === 'no' ? {} : { credit }) });
    setBusy(false);
    if (r.ok) onDone();
    else setError(r.message);
  };
  return (
    <Card testid="signup">
      <h1>Diventa playtester</h1>
      <p>
        Makoka è un gioco da tavolo per due persone: giri i blocchi del totem, incastri le teste e chiudi il totem per fare Makoka. Prima che esca, lo facciamo provare a un gruppo ristretto di persone.
      </p>
      <h2>Cosa ti chiediamo</h2>
      <ul>
        <li>Giocare alcune partite, contro altri tester e contro gli spiriti.</li>
        <li>Rispondere a un breve questionario a 1, 3 e 10 partite e segnalare ciò che non funziona o non è chiaro.</li>
        <li>Tenere tutto riservato: il gioco non è ancora pubblico, quindi niente immagini, video o regole condivise fuori.</li>
      </ul>
      <h2>I tuoi dati</h2>
      <p>
        Raccogliamo nome, email, le partite che giochi e le risposte ai questionari, solo per studiare il gioco. Nelle statistiche compari con un codice anonimo. Dettagli nell’<a href="#/privacy">informativa sulla privacy</a>.
      </p>
      <h2>Chiedi di partecipare</h2>
      <p>L’autore legge ogni richiesta e la approva a mano: ti arriverà il link per entrare.</p>
      <form onSubmit={submit} style={{ display: 'contents' }}>
        <label className="pt-field">
          <span>Il tuo nome</span>
          <input type="text" name="name" autoComplete="name" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} data-testid="signup-name" />
        </label>
        <label className="pt-field">
          <span>Email</span>
          <input type="email" name="email" autoComplete="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} data-testid="signup-email" />
        </label>
        <CreditChoice value={credit} onChange={setCredit} min={creditMin} name={name.trim()} />
        <label className="pt-check">
          <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} data-testid="signup-privacy" />
          <span>
            Ho letto l’<a href="#/privacy" target="_blank" rel="noreferrer">informativa sulla privacy</a> e acconsento al trattamento dei miei dati per il playtest.
          </span>
        </label>
        <label className="pt-check">
          <input type="checkbox" checked={nda} onChange={(e) => setNda(e.target.checked)} data-testid="signup-nda" />
          <span>Accetto l’accordo di riservatezza e le condizioni del playtest (testo completo qui sotto).</span>
        </label>
        <details>
          <summary style={{ cursor: 'pointer', fontWeight: 800, minHeight: 36 }}>Leggi l’accordo{terms ? ` (versione ${terms.version})` : ''}</summary>
          <div className="pt-terms" data-testid="terms-text">
            {terms?.text ?? 'Caricamento…'}
          </div>
        </details>
        {error && (
          <p className="pt-err" role="alert" data-testid="signup-error">
            {error}
          </p>
        )}
        <button type="submit" className="n-cta n-cta--gold" disabled={busy || !privacy || !nda || !name.trim() || !email.trim()} data-testid="signup-submit">
          {busy ? 'Invio…' : 'Invia la richiesta'}
        </button>
      </form>
    </Card>
  );
}

function Status({ s }: { s: ReturnType<typeof useSession> }) {
  const { me, config } = s;
  if (me === undefined) return <Card><p>Caricamento…</p></Card>;
  if (!me)
    return (
      <Card testid="status">
        <h1>Nessuna richiesta su questo dispositivo</h1>
        <p>Se hai già fatto richiesta da un altro dispositivo, aspetta il link dell’autore. Altrimenti puoi iscriverti ora.</p>
        <button type="button" className="n-cta n-cta--gold" onClick={() => go('iscrizione')}>
          Chiedi di partecipare
        </button>
      </Card>
    );
  return (
    <Card testid="status">
      <h1>Ciao {me.name}</h1>
      {me.status === 'pending' && (
        <>
          <p>
            <span className="pt-badge pt-badge--pending" data-testid="status-badge">In attesa</span>
          </p>
          <p>Abbiamo ricevuto la tua richiesta. L’autore la guarderà presto e, se la approva, ti manderà il link per entrare.</p>
        </>
      )}
      {me.status === 'approved' && (
        <>
          <p>
            <span className="pt-badge pt-badge--approved" data-testid="status-badge">Approvata</span>
          </p>
          <p>La tua richiesta è stata approvata! Apri il link personale che ti ha mandato l’autore (da questo dispositivo, con il browser che preferisci).</p>
          {config?.mailEnabled && (
            <p>
              Non hai il link? <a href="#/accedi">Fatti mandare un link per email</a>.
            </p>
          )}
        </>
      )}
      {me.status === 'rejected' && (
        <>
          <p>
            <span className="pt-badge pt-badge--rejected" data-testid="status-badge">Non accolta</span>
          </p>
          <p>Questa volta non è stato possibile accogliere la richiesta. Grazie per l’interesse.</p>
        </>
      )}
      {me.status === 'blocked' && (
        <p>
          <span className="pt-badge pt-badge--blocked" data-testid="status-badge">Accesso sospeso</span>
        </p>
      )}
      <p className="pt-note">Il tuo codice anonimo è <b>{me.code}</b>: nelle statistiche compari solo con questo.</p>
    </Card>
  );
}

function Login({ mailEnabled }: { mailEnabled: boolean }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const r = await api('/api/pt/login-link', { email });
    setBusy(false);
    if (r.ok) setSent(true);
    else setError(r.message);
  };
  if (!mailEnabled)
    return (
      <Card testid="login">
        <h1>Ho già un accesso</h1>
        <p>L’accesso avviene con il <b>link personale</b> che ti manda l’autore dopo l’approvazione: aprilo da questo dispositivo e sei dentro. Dura 30 giorni su ogni dispositivo.</p>
        <p>Se l’hai perso, chiedi all’autore di generartene uno nuovo.</p>
        <button type="button" className="n-btn" onClick={() => go('')}>
          Indietro
        </button>
      </Card>
    );
  return (
    <Card testid="login">
      <h1>Ho già un accesso</h1>
      {sent ? (
        <p className="pt-ok" data-testid="login-sent">
          Se l’indirizzo è quello di un tester approvato, ti abbiamo mandato un link (vale 15 minuti). Controlla anche lo spam.
        </p>
      ) : (
        <form onSubmit={submit} style={{ display: 'contents' }}>
          <p>Scrivi la tua email: ti mandiamo un link per entrare.</p>
          <label className="pt-field">
            <span>Email</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} data-testid="login-email" />
          </label>
          {error && <p className="pt-err" role="alert">{error}</p>}
          <button type="submit" className="n-cta n-cta--gold" disabled={busy || !email.trim()}>
            Mandami il link
          </button>
        </form>
      )}
    </Card>
  );
}

/** Una sola richiesta per gettone: i link magici sono monouso, e React in sviluppo esegue gli effetti due volte. */
const entering = new Map<string, Promise<Result<unknown>>>();

function Enter({ token, onDone }: { token: string; onDone: () => Promise<void> }) {
  const [error, setError] = useState('');
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    let alive = true;
    let p = entering.get(token);
    if (!p) {
      p = api('/api/pt/enter', { token });
      entering.set(token, p);
    }
    void p.then(async (r) => {
      if (!alive) return;
      if (r.ok) await done.current();
      else setError(r.message);
    });
    return () => {
      alive = false;
    };
  }, [token]);
  return (
    <Card testid="enter">
      {!error ? (
        <h1>Ti stiamo facendo entrare…</h1>
      ) : (
        <>
          <h1>Non è andata</h1>
          <p className="pt-err" role="alert" data-testid="enter-error">{error}</p>
          <button type="button" className="n-btn" onClick={() => go('accedi')}>
            Chiedi un link nuovo
          </button>
        </>
      )}
    </Card>
  );
}

function creditSub(me: Me): string {
  const m = me.credit.mode;
  return m === 'no' ? 'Preferisco non essere citato · Modifica' : `${m === 'name' ? 'Con il mio nome' : 'Con un nickname'}: ${me.credit.text} · Modifica`;
}

function CreditCard({ me, reload }: { me: Me; reload: () => Promise<void> }) {
  const [v, setV] = useState<CreditValue>({ mode: me.credit.mode, text: me.credit.text });
  const [state, setState] = useState<'' | 'ok' | string>('');
  const save = async () => {
    const r = await api('/api/pt/credit', v);
    if (r.ok) {
      setState('ok');
      await reload();
    } else setState(r.message);
  };
  const { games, min, surveyDone } = me.credit;
  const ready = games >= min && surveyDone;
  return (
    <Fold icon="★" title="Citazione" sub={creditSub(me)} testid="credit-card">
      <p data-testid="credit-progress">
        Partite completate: <b>{games}</b> su <b>{min}</b>. Dopo la {min}ª ti chiediamo un questionario in più, scritto per chi ha giocato molto
        {surveyDone ? ' (già inviato).' : '.'} {ready ? 'Hai tutto per essere citato.' : 'Servono entrambe le cose per essere citato.'}
      </p>
      <CreditChoice value={v} onChange={(x) => { setV(x); setState(''); }} min={min} name={me.name} />
      {state === 'ok' && <p className="pt-ok" data-testid="credit-saved">Salvato.</p>}
      {state && state !== 'ok' && <p className="pt-err" role="alert">{state}</p>}
      <button type="button" className="n-btn" onClick={() => void save()} data-testid="credit-save" disabled={v.mode !== 'no' && v.text.trim().length < 2}>
        Salva la scelta
      </button>
    </Fold>
  );
}

interface NoteView {
  id: number;
  kind: string;
  text: string;
}
interface NotesState {
  open: boolean;
  games: number;
  min: number;
  max: number;
  perDay: number;
  kinds: Record<string, string>;
  notes: NoteView[];
}

/** Note libere: si aprono dopo la 20ª partita completata. Volontarie, non sono un questionario. */
function NotesCard() {
  const [st, setSt] = useState<NotesState | null>(null);
  const [kind, setKind] = useState('osservazione');
  const [text, setText] = useState('');
  const [editing, setEditing] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const load = useCallback(async () => {
    const r = await api<NotesState>('/api/pt/notes');
    if (r.ok) setSt(r.data);
  }, []);
  useEffect(() => {
    let alive = true;
    void api<NotesState>('/api/pt/notes').then((r) => {
      if (alive && r.ok) setSt(r.data);
    });
    return () => {
      alive = false;
    };
  }, []);
  if (!st) return null;
  const save = async () => {
    const r = editing === null ? await api('/api/pt/notes', { kind, text }) : await api(`/api/pt/notes/${editing}`, { kind, text });
    if (r.ok) {
      setText('');
      setEditing(null);
      setMsg('Nota salvata.');
      await load();
    } else setMsg(r.message);
  };
  const remove = async (id: number) => {
    await api(`/api/pt/notes/${id}`, undefined, 'DELETE');
    if (editing === id) {
      setEditing(null);
      setText('');
    }
    await load();
  };
  if (!st.open)
    return (
      <Fold icon="✎" title="Le tue note" sub={`Si aprono dopo la ${st.min}ª partita · ${st.games} su ${st.min}`} testid="notes-card">
        <div className="pt-bar" aria-hidden><i style={{ width: `${Math.min(100, (st.games / st.min) * 100)}%` }} /></div>
        <p data-testid="notes-locked">
          Dopo la {st.min}ª partita completata si apre uno spazio tutto tuo per scrivere osservazioni, proposte e domande. Non è obbligatorio. Partite completate: <b>{st.games}</b> su <b>{st.min}</b>.
        </p>
      </Fold>
    );
  return (
    <Fold icon="✎" title="Le tue note" sub={`Aperte · ${st.notes.length} ${st.notes.length === 1 ? 'nota' : 'note'}`} testid="notes-card">
      <p>
        Uno spazio libero e volontario: scrivi quello che ti viene in mente su Makoka, quando vuoi. Racconta cosa è successo e cosa hai pensato: le note sono per l’autore e si leggono come
        indizi da verificare, non come richieste da eseguire. Come da accordo, i suggerimenti possono essere usati liberamente. Fino a {st.perDay} note al giorno.
      </p>
      <label className="pt-field">
        <span>Tipo</span>
        <select value={kind} onChange={(e) => setKind(e.target.value)} data-testid="note-kind">
          {Object.entries(st.kinds).map(([k, l]) => (
            <option key={k} value={k}>{l}</option>
          ))}
        </select>
      </label>
      <label className="pt-field">
        <span>Nota ({text.length}/{st.max})</span>
        <textarea value={text} maxLength={st.max} onChange={(e) => { setText(e.target.value); setMsg(''); }} data-testid="note-text" />
      </label>
      {msg && <p className={msg === 'Nota salvata.' ? 'pt-ok' : 'pt-err'} role="status" data-testid="note-msg">{msg}</p>}
      <div className="pt-actions">
        <button type="button" className="n-btn" onClick={() => void save()} disabled={!text.trim()} data-testid="note-save">
          {editing === null ? 'Salva la nota' : 'Salva la modifica'}
        </button>
        {editing !== null && (
          <button type="button" className="n-btn" onClick={() => { setEditing(null); setText(''); }}>Annulla</button>
        )}
      </div>
      {st.notes.length > 0 && (
        <ul className="pt-list" data-testid="note-list">
          {st.notes.map((n) => (
            <li key={n.id}>
              <b>{st.kinds[n.kind] ?? n.kind}</b>: {n.text}{' '}
              <button type="button" className="n-btn" onClick={() => { setEditing(n.id); setKind(n.kind); setText(n.text); setMsg(''); }}>Modifica</button>{' '}
              <button type="button" className="n-btn" onClick={() => void remove(n.id)}>Cancella</button>
            </li>
          ))}
        </ul>
      )}
    </Fold>
  );
}

/** Riga che si apre e si chiude: titolo, riga di riassunto e, aperta, il contenuto. */
function Fold({ icon, title, sub, testid, children, open: initial = false }: { icon: string; title: string; sub: ReactNode; testid: string; children: ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <section className="pt-fold n-glass n-glass--hi" data-testid={testid}>
      <button type="button" className="pt-fold__head" aria-expanded={open} onClick={() => setOpen((v) => !v)} data-testid={`${testid}-toggle`}>
        <span className="pt-fold__icon" aria-hidden>{icon}</span>
        <span className="pt-fold__txt">
          <b>{title}</b>
          <small>{sub}</small>
        </span>
        <span className="pt-fold__chev" aria-hidden data-open={open} />
      </button>
      {open && <div className="pt-fold__body">{children}</div>}
    </section>
  );
}

/** Come installare l'app di prova sul telefono: la si installa dal gioco, non dal portale. */
function InstallCard() {
  const [os, setOs] = useState<'a' | 'i'>(() => (/iPhone|iPad|iPod/.test(navigator.userAgent) ? 'i' : 'a'));
  return (
    <Fold icon="📲" title="Installa l’app" sub="Icona sul telefono, a schermo intero" testid="install-card">
      <div className="pt-seg" role="group" aria-label="Il tuo telefono">
        <button type="button" aria-pressed={os === 'a'} onClick={() => setOs('a')}>Android</button>
        <button type="button" aria-pressed={os === 'i'} onClick={() => setOs('i')}>iPhone</button>
      </div>
      {os === 'a' ? (
        <p>Apri il gioco in Chrome, poi tocca «Installa l’app» nel riquadro «Playtest · Riservato» in alto, oppure il menu ⋮ e «Installa app».</p>
      ) : (
        <p>Apri il gioco in Safari, tocca Condividi e poi «Aggiungi alla schermata Home».</p>
      )}
      <p className="pt-muted">Se il telefono non ricorda l’accesso (succede spesso su iPhone), incolla il tuo link personale: serve la connessione.</p>
    </Fold>
  );
}

function Area({ s }: { s: ReturnType<typeof useSession> }) {
  const { me, reload } = s;
  const terms = useTerms();
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);
  if (me === undefined) return <Shell><Card><p>Caricamento…</p></Card></Shell>;
  if (!me || me.kind !== 'full' || me.status !== 'approved')
    return (
      <Shell><Card testid="area-locked">
        <h1>Area del tester</h1>
        <p>Per entrare apri il tuo link personale (quello che ti ha mandato l’autore).</p>
        <button type="button" className="n-btn" onClick={() => go('accedi')}>
          Come si entra
        </button>
      </Card></Shell>
    );
  const accept = async () => {
    if (!terms) return;
    const r = await api('/api/pt/accept', { version: terms.version });
    if (r.ok) {
      setOk(true);
      setError('');
      await reload();
    } else setError(r.message);
  };
  const logout = async () => {
    await api('/api/pt/logout', {});
    await reload();
    go('');
  };
  if (me.needsTerms)
    return (
      <Shell><Card testid="area-terms">
        <h1>Condizioni aggiornate</h1>
        <p>Il testo dell’accordo di riservatezza è cambiato. Leggilo e accettalo per continuare a giocare.</p>
        <div className="pt-terms">{terms?.text ?? 'Caricamento…'}</div>
        {error && <p className="pt-err" role="alert">{error}</p>}
        <button type="button" className="n-cta n-cta--gold" onClick={() => void accept()} disabled={!terms} data-testid="accept-terms">
          Accetto (versione {terms?.version})
        </button>
      </Card></Shell>
    );
  const games = me.credit.games;
  return (
    <div data-testid="area">
      <Landing
        className="pt-area-hero"
        bottom={300}
        testid="area-hero"
        footer={null}
        chip={
          <span className="pt-codechip">
            <small>Tester</small>
            <b className="pt-code" data-testid="tester-code">{me.code}</b>
          </span>
        }
      >
        <div className="pt-hero">
          <h2>Ciao {me.nick ?? me.name}</h2>
          <p>Il totem ti aspetta. Ogni partita che giochi conta per il playtest.</p>
          {ok && <p className="pt-ok">Grazie, condizioni accettate.</p>}
          <a className="pt-fire-cta" href="/gioca/" data-testid="open-game">
            <span className="pt-fire-cta__fire" aria-hidden>
              <Fire w={336} h={60} />
            </span>
            <span className="pt-fire-cta__lbl">APRI IL GIOCO</span>
          </a>
          <button type="button" className="pt-scroll-cue" onClick={() => document.getElementById('percorso')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })} data-testid="goto-path">
            Il tuo percorso · {games} {games === 1 ? 'partita' : 'partite'}
            <span className="pt-fold__chev" aria-hidden />
          </button>
        </div>
      </Landing>
      <div className="pt pt-area-rest" id="percorso">
        <h1 className="pt-path-title">Il tuo percorso</h1>
        <Card testid="path-card">
          <ol className="pt-stones" data-testid="path">
            {[1, 3, 10].map((n) => (
              <li key={n} data-state={games >= n ? 'done' : n === [1, 3, 10].find((x) => games < x) ? 'now' : 'lock'}>
                <i aria-hidden>{games >= n ? '✓' : n}</i>
                <span>{n}ª partita<br />+ questionario</span>
              </li>
            ))}
          </ol>
          <p className="pt-path-note" data-testid="path-note">
            {games === 0 ? <>Gioca la prima partita: il questionario si apre da solo alla fine.</> : <>Hai giocato <b>{games}</b> {games === 1 ? 'partita' : 'partite'}. Grazie!</>}
          </p>
        </Card>
        <NotesCard />
        <CreditCard me={me} reload={reload} />
        <InstallCard />
        <p className="pt-secret">Il gioco è riservato: non condividere immagini, video o regole. Vale l’accordo che hai accettato.</p>
        <button type="button" className="n-btn" onClick={() => void logout()} data-testid="logout">
          Esci da questo dispositivo
        </button>
        <Foot />
      </div>
    </div>
  );
}

function Privacy() {
  return (
    <Card testid="privacy">
      <h1>Informativa sulla privacy</h1>
      <p className="pt-note">Bozza di partenza: da far rivedere prima di usarla con persone reali.</p>
      <h2>Chi tratta i dati</h2>
      <p>D. Mansetti, autore di Makoka, è il titolare del trattamento.</p>
      <h2>Quali dati</h2>
      <ul>
        <li>Nome ed email, che ci dai iscrivendoti.</li>
        <li>Data, indirizzo IP e browser al momento dell’accettazione dell’accordo di riservatezza.</li>
        <li>Soprannome e volto scelti nel gioco.</li>
        <li>Le partite che giochi (mosse, tempi, risultato), le risposte ai questionari, le segnalazioni e le note libere che scegli di scrivere dopo 20 partite.</li>
        <li>Solo se lo scegli: il nome o nickname con cui vuoi essere citato, se Makoka sarà pubblicato.</li>
      </ul>
      <h2>A che scopo</h2>
      <p>Solo per gestire il playtest e studiare il gioco: capire quanto è chiaro, equilibrato e divertente. Non li vendiamo e non li usiamo per pubblicità.</p>
      <h2>Chi li vede</h2>
      <p>Solo l’autore. Nelle statistiche e negli export compari con un codice anonimo (per esempio T-012); l’email resta nell’anagrafica. Il servizio gira su Cloudflare; per l’invio dei link per email può essere usato Resend.</p>
      <h2>La citazione (facoltativa)</h2>
      <p>Se scegli di essere citato, il testo che scrivi può comparire nella pagina dei playtester quando Makoka sarà pubblicato, dopo molte partite completate e un questionario in più. È un consenso a parte: nessuno è citato se non lo chiede, e puoi cambiare idea o toglierlo quando vuoi dalla tua area, o chiedendolo all’autore. Prima di ogni pubblicazione vale la scelta di quel momento.</p>
      <h2>Per quanto tempo</h2>
      <p>Per la durata del playtest e per il tempo necessario allo studio dei risultati; poi vengono cancellati o resi anonimi.</p>
      <h2>I tuoi diritti</h2>
      <p>Puoi chiedere in qualsiasi momento di vedere, correggere o cancellare i tuoi dati, e lasciare il playtest quando vuoi. Cancellando un tester, i suoi dati personali vengono eliminati; le partite restano solo con il codice anonimo.</p>
      <button type="button" className="n-btn" onClick={() => window.history.length > 1 ? window.history.back() : go('')}>
        Indietro
      </button>
    </Card>
  );
}
