/**
 * Playtest (solo build dei tester): il foglio del questionario dovuto, sopra l'app.
 * A pagine (una per ambito; i questionari brevi in una pagina sola), con l'avanzamento; ogni risposta si salva subito come bozza
 * (`PUT /api/pt/survey`), così chiudendo o ricaricando non si perde nulla. «Più tardi» chiude il foglio, ma finché il questionario non è
 * inviato non si inizia un'altra partita (surveyGate.ts).
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { BOT_CHARS } from '../features/profile/profile';
import { NV, NV_LABEL, SCALE, type Answer, type Item } from './surveys';
import { closeSurvey, refreshSurvey, useSurveyGate, type Due } from './surveyGate';

const SHORT = 6;

/** «Regole ufficiali · contro Lepre Veloce». */
export function contextLabel(ctx: string): string {
  if (ctx === 'tutti') return 'Tutte le tue partite';
  const [rules, opp, bot] = ctx.split(':');
  const r = rules === 'ufficiali' ? 'Regole ufficiali' : 'Sessione di prova';
  const o = opp === 'spirito' ? `contro ${BOT_CHARS[Number(bot)]?.name ?? 'uno spirito'}` : 'contro un tester';
  return `${r} · ${o}`;
}

/** Pagine: i questionari brevi in una sola, gli altri per ambito (domande vicine dello stesso ambito insieme). */
function pagesOf(items: Item[]): Item[][] {
  if (items.length <= SHORT) return [items];
  const out: Item[][] = [];
  for (const it of items) {
    const last = out[out.length - 1];
    if (last && last[0].area === it.area) last.push(it);
    else out.push([it]);
  }
  return out;
}

const missing = (page: Item[], a: Record<string, Answer>) => page.filter((it) => it.required && (a[it.id] === undefined || a[it.id] === null || a[it.id] === ''));

/**
 * Invito a fine partita, dentro la scheda di fine: il questionario dovuto si propone con calma, senza coprire il risultato.
 * Il foglio si apre solo con «Compila ora» (o quando si prova a iniziare un'altra partita).
 */
export function SurveyInvite() {
  const { due, invite, open, show } = useSurveyGate();
  if (!due || !invite || open) return null;
  return (
    <div className="pt-invite" data-testid="survey-invite">
      <span>
        <b>Un questionario per te</b>
        <small>
          {due.title} · {due.items.length} domande. Puoi farlo ora o prima della prossima partita.
        </small>
      </span>
      <button type="button" className="n-btn" onClick={show} data-testid="survey-invite-open">
        Compila ora
      </button>
    </div>
  );
}

export function SurveySheet() {
  const { due, open } = useSurveyGate();
  if (!due || !open) return null;
  return <Sheet key={`${due.survey}|${due.context}`} due={due} />;
}

function Sheet({ due }: { due: Due }) {
  const pages = useMemo(() => pagesOf(due.items), [due.items]);
  const [answers, setAnswers] = useState<Record<string, Answer>>(due.draft);
  const [page, setPage] = useState(0);
  const [shown, setShown] = useState(false); // dopo «Avanti» o «Invia» con risposte mancanti, si evidenziano
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const total = due.items.length;
  const answered = due.items.filter((it) => answers[it.id] !== undefined && answers[it.id] !== null && answers[it.id] !== '').length;
  const cur = pages[page];
  const lacking = missing(cur, answers);
  const last = page === pages.length - 1;

  const save = (next: Record<string, Answer>) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void fetch('/api/pt/survey', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ survey: due.survey, context: due.context, answers: next }) }).catch(() => undefined);
    }, 400);
  };
  useEffect(() => () => void (saveTimer.current && clearTimeout(saveTimer.current)), []);
  const answer = (id: string, v: Answer) => {
    setAnswers((prev) => {
      const next = { ...prev, [id]: v };
      save(next);
      return next;
    });
  };

  const next = async () => {
    if (lacking.length) {
      setShown(true);
      document.getElementById(`q-${lacking[0].id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    setShown(false);
    if (!last) {
      setPage((p) => p + 1);
      bodyRef.current?.scrollTo({ top: 0 });
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      const r = await fetch('/api/pt/survey', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ survey: due.survey, context: due.context, answers }) });
      if (r.ok || r.status === 409) {
        closeSurvey();
        await refreshSurvey();
        return;
      }
      const e = (await r.json().catch(() => null)) as { message?: string } | null;
      setError(e?.message ?? 'Non sono riuscito a inviare le risposte. Riprova.');
    } catch {
      setError('Senza rete non posso inviare: le risposte restano salvate, riprova quando torna la connessione.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pt-survey" role="dialog" aria-modal="true" aria-labelledby="pt-survey-title" data-testid="survey" data-survey={due.survey}>
      <div className="pt-survey__sheet n-glass n-glass--hi">
        <div className="pt-survey__body" ref={bodyRef}>
          <span className="pt-survey__lbl">
            {contextLabel(due.context)} · {due.played}ª partita
          </span>
          <h2 id="pt-survey-title">{due.title}</h2>
          {page === 0 && <p className="pt-survey__sub">{due.intro} Le risposte le legge solo l’autore, con il tuo codice anonimo.</p>}
          <div className="pt-survey__bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered} aria-label={`${answered} risposte su ${total}`}>
            <i style={{ width: `${(answered / total) * 100}%` }} />
          </div>
          <small className="pt-survey__count" data-testid="survey-progress">
            {total} domande · {pages.length > 1 ? `pagina ${page + 1} di ${pages.length}` : 'una pagina'}
          </small>
          {cur.map((it) => (
            <Question key={it.id} item={it} value={answers[it.id]} onChange={(v) => answer(it.id, v)} flag={shown && lacking.includes(it)} />
          ))}
          {error && (
            <p className="pt-survey__err" role="alert">
              {error}
            </p>
          )}
        </div>
        <div className="pt-survey__btns">
          {page > 0 && (
            <button type="button" className="n-btn" onClick={() => (setPage((p) => p - 1), setShown(false))} data-testid="survey-back">
              Indietro
            </button>
          )}
          <button type="button" className="n-cta n-cta--gold" onClick={() => void next()} disabled={busy} data-testid="survey-next">
            {last ? 'INVIA' : 'AVANTI'}
          </button>
          <button type="button" className="n-btn" onClick={closeSurvey} data-testid="survey-later">
            Più tardi
          </button>
        </div>
        <p className="pt-survey__note">Le risposte si salvano mentre scrivi. Per giocare ancora serve inviare il questionario.</p>
      </div>
    </div>
  );
}

function Question({ item, value, onChange, flag }: { item: Item; value: Answer | undefined; onChange: (v: Answer) => void; flag: boolean }) {
  return (
    <div className={`pt-q${flag ? ' pt-q--missing' : ''}`} id={`q-${item.id}`} data-testid={`q-${item.id}`}>
      <b>
        {item.text}
        {!item.required && <span className="pt-q__opt"> (facoltativa)</span>}
      </b>
      {item.kind === 'scale' && (
        <>
          <div className="pt-q__scale" role="radiogroup" aria-label={item.text}>
            {SCALE.map((label, i) => (
              <button key={i} type="button" role="radio" aria-checked={value === i + 1} aria-label={`${i + 1} — ${label}`} className={value === i + 1 ? 'on' : ''} onClick={() => onChange(i + 1)} data-testid={`q-${item.id}-${i + 1}`}>
                {i + 1}
              </button>
            ))}
          </div>
          <div className="pt-q__ends">
            <span>{SCALE[0]}</span>
            <span>{SCALE[4]}</span>
          </div>
          <button type="button" role="radio" aria-checked={value === NV} className={`pt-q__nv${value === NV ? ' on' : ''}`} onClick={() => onChange(NV)} data-testid={`q-${item.id}-nv`}>
            {NV_LABEL}
          </button>
        </>
      )}
      {item.kind === 'choice' && (
        <div className="pt-q__choices" role="radiogroup" aria-label={item.text}>
          {item.options!.map((o, i) => (
            <button key={o} type="button" role="radio" aria-checked={value === o} className={value === o ? 'on' : ''} onClick={() => onChange(o)} data-testid={`q-${item.id}-c${i}`}>
              {o}
            </button>
          ))}
        </div>
      )}
      {item.kind === 'text' && (
        <textarea value={typeof value === 'string' ? value : ''} maxLength={2000} rows={3} onChange={(e) => onChange(e.target.value)} data-testid={`q-${item.id}-text`} aria-label={item.text} />
      )}
      {flag && <small className="pt-q__flag">Manca la risposta.</small>}
    </div>
  );
}
