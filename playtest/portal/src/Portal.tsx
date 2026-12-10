/**
 * Portale dei tester: presentazione, iscrizione, stato della richiesta, accesso con link, area del tester.
 * Percorsi con l'hash (#/iscrizione, #/entra/GETTONE…): il gettone del link non viaggia mai verso il server nell'indirizzo.
 */
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { api, type Me, type Result } from './api';
import { Fire } from '../../../src/components/night';
import sceneTop from './scene-top.webp';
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

/** Pulsante principale: lo stesso medaglione di fuoco del GIOCA del gioco. È un link se ha `href`, altrimenti un pulsante. */
function FireButton({ children, href, onClick, type = 'button', disabled, testid, size = 'm' }: { children: ReactNode; href?: string; onClick?: () => void; type?: 'button' | 'submit'; disabled?: boolean; testid?: string; size?: 'm' | 'l' }) {
  const h = size === 'l' ? 60 : 46;
  const inner = (
    <>
      <span className="pt-fire-cta__fire" aria-hidden>
        <Fire w={336} h={h} />
      </span>
      <span className="pt-fire-cta__lbl">{children}</span>
    </>
  );
  const cls = `pt-fire-cta pt-fire-cta--${size}`;
  if (href) return <a className={cls} href={href} data-testid={testid}>{inner}</a>;
  return <button type={type} className={cls} onClick={onClick} disabled={disabled} data-testid={testid}>{inner}</button>;
}

/** I passi di un percorso: pietre esagonali (fatto = oro, adesso = fuoco, dopo = spento). */
function Steps({ n, labels }: { n: number; labels: string[] }) {
  return (
    <ol className="pt-stones pt-stones--sm" data-testid="steps" aria-label={`Passo ${n} di ${labels.length}`}>
      {labels.map((l, k) => (
        <li key={l} data-state={k + 1 < n ? 'done' : k + 1 === n ? 'now' : 'lock'}>
          <i aria-hidden>{k + 1 < n ? '✓' : k + 1}</i>
          <span>{l}</span>
        </li>
      ))}
    </ol>
  );
}

function Shell({ children, onBack, home }: { children: ReactNode; onBack?: () => void; home?: boolean }) {
  const back = onBack ?? (() => (window.history.length > 1 ? window.history.back() : go('')));
  return (
    <div className="pt pt-shell">
      <div className="pt-strip" aria-hidden>
        <img src={sceneTop} alt="" />
      </div>
      <header className="pt-topbar">
        {home ? <span /> : (
          <button type="button" className="pt-back" onClick={back} aria-label="Indietro" data-testid="back">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 5l-7 7 7 7" /></svg>
          </button>
        )}
        <span className="pt-tag">Playtest · Riservato</span>
      </header>
      <main className="pt-main">{children}</main>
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

function Page({ children, testid, center }: { children: ReactNode; testid?: string; center?: boolean }) {
  return (
    <section className={`pt-page${center ? ' pt-center' : ''}`} data-testid={testid}>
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
      return <Signup creditMin={s.config?.creditMin ?? null} onDone={() => { void s.reload(); go('stato'); }} />;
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
        <FireButton size="l" onClick={() => go('area')} testid="goto-area">Vai alla tua area</FireButton>
      ) : (
        <>
          <FireButton size="l" onClick={() => go(me ? 'stato' : 'iscrizione')} testid="goto-signup">{me ? 'La tua richiesta' : 'Diventa playtester'}</FireButton>
          <button type="button" className="pt-ghost" onClick={() => go('accedi')} data-testid="goto-login">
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

const SIGNUP_STEPS = ['Chi sei', 'Cosa chiediamo', 'Accordo'];

function Signup({ onDone, creditMin }: { onDone: () => void; creditMin: number | null }) {
  const terms = useTerms();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [privacy, setPrivacy] = useState(false);
  const [nda, setNda] = useState(false);
  const [credit, setCredit] = useState<CreditValue>({ mode: 'no', text: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const next = (e: FormEvent) => {
    e.preventDefault();
    setStep((v) => Math.min(3, v + 1));
  };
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
    <Shell onBack={() => (step > 1 ? setStep(step - 1) : go(''))}>
      <section className="pt-page" data-testid="signup" data-step={step}>
        {step === 1 && (
          <form onSubmit={next} className="pt-form">
            <h1>Diventa playtester</h1>
            <p>Makoka è un gioco da tavolo per due persone: giri i blocchi del totem, incastri le teste e chiudi il totem per fare Makoka. Prima che esca, lo facciamo provare a un gruppo ristretto di persone.</p>
            <Steps n={1} labels={SIGNUP_STEPS} />
            <label className="pt-field">
              <span>Il tuo nome</span>
              <input type="text" name="name" autoComplete="name" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} data-testid="signup-name" />
            </label>
            <label className="pt-field">
              <span>Email</span>
              <input type="email" name="email" autoComplete="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} data-testid="signup-email" />
            </label>
            <p className="pt-muted">L’autore legge ogni richiesta e la approva a mano: ti arriverà il link per entrare.</p>
            <div className="pt-ctabar">
              <FireButton type="submit" size="l" testid="signup-next">Avanti</FireButton>
            </div>
          </form>
        )}
        {step === 2 && (
          <form onSubmit={next} className="pt-form">
            <h1>Cosa ti chiediamo</h1>
            <Steps n={2} labels={SIGNUP_STEPS} />
            <ul className="pt-asks">
              <li><i aria-hidden>🔥</i><span><b>Gioca alcune partite</b><small>contro altri tester e contro gli spiriti</small></span></li>
              <li><i aria-hidden>✎</i><span><b>Rispondi ai questionari</b><small>a 1, 3 e 10 partite, e segnala ciò che non funziona o non è chiaro</small></span></li>
              <li><i aria-hidden>🤫</i><span><b>Tieni tutto riservato</b><small>il gioco non è ancora pubblico: niente immagini, video o regole fuori</small></span></li>
            </ul>
            <p className="pt-note">
              <b>I tuoi dati.</b> Raccogliamo nome, email, le partite che giochi e le risposte ai questionari, solo per studiare il gioco. Nelle statistiche compari con un codice anonimo. Dettagli nell’<a href="#/privacy">informativa sulla privacy</a>.
            </p>
            <CreditChoice value={credit} onChange={setCredit} min={creditMin} name={name.trim()} />
            <div className="pt-ctabar">
              <FireButton type="submit" size="l" testid="signup-next">Avanti</FireButton>
            </div>
          </form>
        )}
        {step === 3 && (
          <form onSubmit={submit} className="pt-form">
            <h1>Accordo e consenso</h1>
            <Steps n={3} labels={SIGNUP_STEPS} />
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
            <details className="pt-details">
              <summary>Leggi l’accordo{terms ? ` (versione ${terms.version})` : ''}</summary>
              <div className="pt-terms" data-testid="terms-text">
                {terms?.text ?? 'Caricamento…'}
              </div>
            </details>
            {error && (
              <p className="pt-err" role="alert" data-testid="signup-error">
                {error}
              </p>
            )}
            <div className="pt-ctabar">
              <FireButton type="submit" size="l" disabled={busy || !privacy || !nda || !name.trim() || !email.trim()} testid="signup-submit">{busy ? 'Invio…' : 'Invia la richiesta'}</FireButton>
              {(!privacy || !nda) && <p className="pt-muted pt-ctabar__hint">Spunta le due caselle per inviare</p>}
            </div>
          </form>
        )}
      </section>
    </Shell>
  );
}

function Status({ s }: { s: ReturnType<typeof useSession> }) {
  const { me, config } = s;
  if (me === undefined) return <Page><p>Caricamento…</p></Page>;
  if (!me)
    return (
      <Page testid="status" center>
        <h1>Nessuna richiesta su questo dispositivo</h1>
        <p>Se hai già fatto richiesta da un altro dispositivo, aspetta il link dell’autore. Altrimenti puoi iscriverti ora.</p>
        <FireButton size="l" onClick={() => go('iscrizione')}>Chiedi di partecipare</FireButton>
      </Page>
    );
  return (
    <Page testid="status" center>
      <span className="pt-bigstone" data-kind={me.status} aria-hidden>{me.status === 'pending' ? '…' : me.status === 'approved' ? '✓' : '✕'}</span>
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
    </Page>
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
      <Page testid="login">
        <h1>Ho già un accesso</h1>
        <p>Entri con il <b>link personale</b> che ti manda l’autore dopo l’approvazione.</p>
        <ol className="pt-nums">
          <li><i aria-hidden>1</i><span>Apri il link <b>da questo dispositivo</b>.</span></li>
          <li><i aria-hidden>2</i><span>Sei dentro: l’accesso dura <b>30 giorni</b> su ogni dispositivo.</span></li>
        </ol>
        <p className="pt-note"><b>Hai perso il link?</b> Chiedi all’autore di generartene uno nuovo.</p>
        <button type="button" className="pt-ghost" onClick={() => go('')}>
          Torna alla presentazione
        </button>
      </Page>
    );
  return (
    <Page testid="login">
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
          <FireButton type="submit" size="l" disabled={busy || !email.trim()}>Mandami il link</FireButton>
        </form>
      )}
    </Page>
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
    <Page testid="enter" center>
      {!error ? (
        <h1>Ti stiamo facendo entrare…</h1>
      ) : (
        <>
          <span className="pt-bigstone" data-kind="rejected" aria-hidden>✕</span>
          <h1>Non è andata</h1>
          <p className="pt-err" role="alert" data-testid="enter-error">{error}</p>
          <p className="pt-muted">I link personali valgono una volta sola. Puoi chiederne uno nuovo.</p>
          <FireButton size="l" onClick={() => go('accedi')}>Chiedi un link nuovo</FireButton>
        </>
      )}
    </Page>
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
  if (me === undefined) return <Shell><Page><p>Caricamento…</p></Page></Shell>;
  if (!me || me.kind !== 'full' || me.status !== 'approved')
    return (
      <Shell><Page testid="area-locked" center>
        <h1>Area del tester</h1>
        <p>Per entrare apri il tuo link personale (quello che ti ha mandato l’autore).</p>
        <FireButton size="l" onClick={() => go('accedi')}>Come si entra</FireButton>
      </Page></Shell>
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
      <Shell><Page testid="area-terms">
        <h1>Condizioni aggiornate</h1>
        <p>Il testo dell’accordo di riservatezza è cambiato. Leggilo e accettalo per continuare a giocare.</p>
        <div className="pt-terms">{terms?.text ?? 'Caricamento…'}</div>
        {error && <p className="pt-err" role="alert">{error}</p>}
        <div className="pt-ctabar">
          <FireButton size="l" onClick={() => void accept()} disabled={!terms} testid="accept-terms">Accetto (versione {terms?.version})</FireButton>
        </div>
      </Page></Shell>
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
          <FireButton size="l" href="/gioca/" testid="open-game">Apri il gioco</FireButton>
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

/** Riga che si apre e si chiude (solo titolo e testo). */
function Acc({ title, children, open: initial = false }: { title: string; children: ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <section className="pt-fold n-glass n-glass--hi">
      <button type="button" className="pt-fold__head pt-fold__head--s" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className="pt-fold__txt"><b>{title}</b></span>
        <span className="pt-fold__chev" aria-hidden data-open={open} />
      </button>
      {open && <div className="pt-fold__body">{children}</div>}
    </section>
  );
}

function Privacy() {
  return (
    <Page testid="privacy">
      <h1>Informativa sulla privacy</h1>
      <p className="pt-note">Bozza di partenza: da far rivedere prima di usarla con persone reali.</p>
      <Acc title="Chi tratta i dati">
        <p>D. Mansetti, autore di Makoka, è il titolare del trattamento.</p>
      </Acc>
      <Acc title="Quali dati" open>
        <ul>
        <li>Nome ed email, che ci dai iscrivendoti.</li>
        <li>Data, indirizzo IP e browser al momento dell’accettazione dell’accordo di riservatezza.</li>
        <li>Soprannome e volto scelti nel gioco.</li>
        <li>Le partite che giochi (mosse, tempi, risultato), le risposte ai questionari, le segnalazioni e le note libere che scegli di scrivere dopo 20 partite.</li>
        <li>Solo se lo scegli: il nome o nickname con cui vuoi essere citato, se Makoka sarà pubblicato.</li>
      </ul>
      </Acc>
      <Acc title="A che scopo">
        <p>Solo per gestire il playtest e studiare il gioco: capire quanto è chiaro, equilibrato e divertente. Non li vendiamo e non li usiamo per pubblicità.</p>
      </Acc>
      <Acc title="Chi li vede">
        <p>Solo l’autore. Nelle statistiche e negli export compari con un codice anonimo (per esempio T-012); l’email resta nell’anagrafica. Il servizio gira su Cloudflare; per l’invio dei link per email può essere usato Resend.</p>
      </Acc>
      <Acc title="La citazione (facoltativa)">
        <p>Se scegli di essere citato, il testo che scrivi può comparire nella pagina dei playtester quando Makoka sarà pubblicato, dopo molte partite completate e un questionario in più. È un consenso a parte: nessuno è citato se non lo chiede, e puoi cambiare idea o toglierlo quando vuoi dalla tua area, o chiedendolo all’autore. Prima di ogni pubblicazione vale la scelta di quel momento.</p>
      </Acc>
      <Acc title="Per quanto tempo">
        <p>Per la durata del playtest e per il tempo necessario allo studio dei risultati; poi vengono cancellati o resi anonimi.</p>
      </Acc>
      <Acc title="I tuoi diritti">
        <p>Puoi chiedere in qualsiasi momento di vedere, correggere o cancellare i tuoi dati, e lasciare il playtest quando vuoi. Cancellando un tester, i suoi dati personali vengono eliminati; le partite restano solo con il codice anonimo.</p>
      </Acc>
    </Page>
  );
}
