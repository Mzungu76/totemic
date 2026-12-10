/**
 * Versione dell'app per i tester (build con VITE_PLAYTEST=1, servita da /gioca/ dal Worker «makoka-playtest»).
 * Avvolge l'app normale con: controllo dell'accesso, promemoria di riservatezza al primo ingresso, fascia «Playtest · Riservato»,
 * filigrana con il codice del tester e sincronizzazione di nome e volto con il suo account di gioco (separato dall'app pubblica).
 * Tutto questo file esiste solo nella build dei tester: nella build pubblica non c'è.
 */
import { useEffect, useState } from 'react';
import { App } from '../app/App';
import { InstallButton } from '../app/InstallButton';
import { getProfile, hasSavedProfile, saveProfile, useProfile } from '../features/profile/profile';
import './playtest.css';
import { startGamesSync } from './games';
import { SurveySheet } from './Survey';
import { refreshSurvey } from './surveyGate';

interface TesterMe {
  code: string;
  name: string;
  nick: string | null;
  face: number | null;
  status: string;
  kind: string;
  needsTerms: boolean;
  noticeAck: boolean;
}

type Phase = { name: 'load' } | { name: 'out'; why: 'session' | 'terms' | 'offline' } | { name: 'notice'; me: TesterMe } | { name: 'ok'; me: TesterMe };

const COPYRIGHT = '© 2026 D. Mansetti. Tutti i diritti riservati.';

async function loadMe(): Promise<Phase> {
  try {
    const res = await fetch('/api/pt/me', { cache: 'no-store', credentials: 'same-origin' });
    if (res.status === 401) return { name: 'out', why: 'session' };
    if (!res.ok) return { name: 'out', why: 'offline' };
    const me = (await res.json()) as TesterMe;
    if (me.kind !== 'full' || me.status !== 'approved') return { name: 'out', why: 'session' };
    if (me.needsTerms) return { name: 'out', why: 'terms' };
    return me.noticeAck ? { name: 'ok', me } : { name: 'notice', me };
  } catch {
    return { name: 'out', why: 'offline' };
  }
}

export function PlaytestRoot() {
  const [phase, setPhase] = useState<Phase>({ name: 'load' });
  useEffect(() => {
    let alive = true;
    void loadMe().then((p) => alive && setPhase(p));
    startGamesSync(); // partite rimaste nel telefono (giocate senza rete): partono adesso o quando torna la rete
    void refreshSurvey(); // un questionario rimasto da compilare si ripropone al prossimo tentativo di gioco
    return () => {
      alive = false;
    };
  }, []);

  if (phase.name === 'load') return <div className="pt-gate" aria-busy="true" />;
  if (phase.name === 'out') return <Out why={phase.why} />;
  if (phase.name === 'notice') {
    return (
      <Notice
        me={phase.me}
        onConfirm={async () => {
          await fetch('/api/pt/notice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).catch(() => undefined);
          setPhase({ name: 'ok', me: phase.me });
        }}
      />
    );
  }
  return (
    <>
      <App />
      <SurveySheet />
      <ProfileSync me={phase.me} />
      <Watermark code={phase.me.code} />
      <Band code={phase.me.code} />
    </>
  );
}

function Out({ why }: { why: 'session' | 'terms' | 'offline' }) {
  const text =
    why === 'terms'
      ? "Il testo dell'accordo di riservatezza è cambiato: aprilo dal portale e accettalo di nuovo per continuare."
      : why === 'offline'
        ? 'Non riesco a collegarmi al server. Controlla la connessione e riprova.'
        : 'La tua sessione non è più valida. Torna al portale e apri il tuo link personale.';
  return (
    <main className="pt-gate" data-testid="pt-out">
      <section className="pt-gate__card n-glass n-glass--hi">
        <h1>Playtest</h1>
        <p>{text}</p>
        <a className="n-cta n-cta--gold" href={why === 'terms' ? '/#/area' : '/'} style={{ textDecoration: 'none' }}>
          Vai al portale
        </a>
        {why === 'offline' && (
          <button type="button" className="n-btn" onClick={() => window.location.reload()}>
            Riprova
          </button>
        )}
      </section>
    </main>
  );
}

function Notice({ me, onConfirm }: { me: TesterMe; onConfirm: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <main className="pt-gate" data-testid="pt-notice">
      <section className="pt-gate__card n-glass n-glass--hi">
        <h1>Il gioco è riservato</h1>
        <p>
          Makoka non è ancora pubblico. Non condividere immagini, video o regole, e non parlarne con chi non partecipa al playtest: vale l’accordo che hai accettato.
        </p>
        <p>
          Sulla schermata di gioco compare in piccolo il tuo codice <b>{me.code}</b>: se una cattura finisce in giro, si sa da chi viene.
        </p>
        <button
          type="button"
          className="n-cta n-cta--gold"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void onConfirm();
          }}
          data-testid="pt-notice-ok"
        >
          Ho capito, entro
        </button>
        <small className="n-muted">{COPYRIGHT}</small>
      </section>
    </main>
  );
}

/** Fascia in alto: ricorda che questa è la versione di prova. Un tocco apre le informazioni. */
function Band({ code }: { code: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="pt-band" onClick={() => setOpen((o) => !o)} aria-expanded={open} data-testid="pt-band">
        Playtest · Riservato
      </button>
      {open && (
        <div className="pt-info n-glass n-glass--hi" role="dialog" aria-label="Informazioni sul playtest" data-testid="pt-info">
          <p>
            <b>Playtest di Makoka</b> · tester <b>{code}</b>
          </p>
          <p>Il gioco è riservato: non condividere immagini, video o regole.</p>
          <p className="n-muted">{COPYRIGHT}</p>
          <InstallButton tone="gld" />
          <div style={{ display: 'flex', gap: 8 }}>
            <a className="n-btn" href="/" style={{ flex: 1, textDecoration: 'none' }}>
              Portale
            </a>
            <button type="button" className="n-btn" style={{ flex: 1 }} onClick={() => setOpen(false)}>
              Chiudi
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/** Il codice del tester, leggero e fisso: ripetuto in diagonale su tutta la schermata e più marcato in un angolo. */
function Watermark({ code }: { code: string }) {
  const tile = `<svg xmlns="http://www.w3.org/2000/svg" width="190" height="130"><text x="12" y="80" transform="rotate(-24 95 65)" font-family="sans-serif" font-size="17" font-weight="800" fill="#fff">${code}</text></svg>`;
  return (
    <>
      <div className="pt-wm" aria-hidden style={{ backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(tile)}")` }} data-testid="pt-watermark" />
      <span className="pt-wm__corner" aria-hidden>
        {code}
      </span>
    </>
  );
}

/** Nome e volto del tester stanno anche sul suo account del playtest: se il browser è nuovo li riprende, poi li tiene aggiornati. */
function ProfileSync({ me }: { me: TesterMe }) {
  const profile = useProfile();
  useEffect(() => {
    if (!hasSavedProfile() && me.nick && me.face !== null) saveProfile({ nick: me.nick, face: me.face });
    // solo all'avvio
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!hasSavedProfile()) return;
    const p = getProfile();
    if (p.nick === me.nick && p.face === me.face) return;
    const t = setTimeout(() => {
      void fetch('/api/pt/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nick: p.nick, face: p.face }) }).catch(() => undefined);
    }, 600);
    return () => clearTimeout(t);
  }, [profile.nick, profile.face, me.nick, me.face]);
  return null;
}
