/**
 * Area admin, fase 3: statistiche descrittive (per capire, non per decidere) ed export CSV.
 * Un blocco per regole (le ufficiali o una sessione); dentro, un riquadro per tipo di avversario. Conteggi sempre accanto alle quote.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { api } from './api';

interface Spread {
  median: number | null;
  min: number | null;
  max: number | null;
}
interface Wins {
  wins: number;
  games: number;
}
interface ItemStat {
  item: string;
  text: string;
  area?: string;
  kind: 'scale' | 'choice' | 'text';
  n: number;
  dist: number[];
  nv: number;
  missing: number;
  median: string | null;
  options?: Record<string, number>;
}
interface Sub {
  key: string;
  label: string;
  games: {
    games: number;
    testers: number;
    completed: number;
    moves: Spread;
    minutes: Spread;
    lune: Spread;
    starterWins: Wins;
    magie: { total: number; median: number | null };
    voli: { total: number; median: number | null };
    balzi: { total: number; median: number | null };
    thinkSec: { median: number | null; n: number };
    abandoned: number;
    timeouts: number;
    resigned: number;
    voided: number;
    byRules: { height: number; mode: string; games: number; starterWins: Wins }[];
  };
  surveys: { survey: string; version: number; title: string; sent: number; items: ItemStat[] }[];
  open: { survey: string; item: string; code: string; context: string; gamesDone: number; answer: string }[];
  reports: { kind: string; label: string; n: number; items: { code: string; text: string; move: number | null }[] }[];
}
interface Stats {
  blocks: { key: string; label: string }[];
  block: string;
  subs: Sub[];
}

/**
 * Misure del laboratorio con le regole ufficiali, copiate dai documenti (`docs/laboratorio.md`, `docs/versioni.md`): sono di bot contro
 * bot, non di persone, e si leggono accanto ai numeri dei tester, non al loro posto.
 */
const LAB: { text: string; source: string }[] = [
  {
    text: 'Scintilla ufficiale (3 Magie), una Luna fra due bot Sciamano (ricerca a tempo, 20 ms a mossa; 90 Lune, chi inizia si alterna): 31 mezze mosse, 4,5 Magie a Luna. Con il Volo: 33 mezze mosse, 4,6 Magie e 2,2 voli a Luna.',
    source: 'laboratorio, 07/12/2026',
  },
  { text: 'A 4 teste, bot Medio contro Medio: una Luna dura 21 mosse con le Magie, 25 con il Volo.', source: 'laboratorio, 07/12/2026' },
  { text: 'Con il gioco perfetto vince sempre chi inizia la Luna (con o senza Volo); le prime mosse vincenti sono 1 su 20 a 4 teste.', source: 'laboratorio, 07/12/2026' },
  {
    text: 'Tre Lune, bot Medio e Difficile a 4–5 teste (60–120 partite per caso, campioni piccoli): la prima Luna la vince chi la inizia il 44–55% delle volte.',
    source: 'versioni, «Tre giri»',
  },
];

const MODE: Record<string, string> = { lune: 'Tre Lune', scintilla: 'Scintilla' };
const num = (x: number | null, unit = '') => (x === null ? '—' : `${String(x).replace('.', ',')}${unit}`);
const spread = (s: Spread, unit = '') => (s.median === null ? '—' : `${num(s.median, unit)} (da ${num(s.min)} a ${num(s.max)})`);
const ofN = (w: Wins) => (w.games ? `${w.wins} su ${w.games}` : '—');

function Box({ children, testid }: { children: ReactNode; testid?: string }) {
  return (
    <section className="pt-card n-glass n-glass--hi" data-testid={testid}>
      {children}
    </section>
  );
}

function GamesBox({ s }: { s: Sub }) {
  const g = s.games;
  const local = s.key === 'locale';
  return (
    <>
      <div className="pt-meta" data-testid={`stats-games-${s.key}`}>
        <span>
          Partite: <b data-testid="st-games">{g.games}</b> (finite sul totem: <b>{g.completed}</b>)
        </span>
        {!local && (
          <span>
            Tester: <b>{g.testers}</b>
          </span>
        )}
        <span>
          Mosse: <b>{spread(g.moves)}</b>
        </span>
        <span>
          Minuti: <b>{spread(g.minutes)}</b>
        </span>
        <span>
          Lune: <b>{spread(g.lune)}</b>
        </span>
        <span>
          Vince chi inizia: <b data-testid="st-starter">{ofN(g.starterWins)}</b>
        </span>
        <span>
          Magie: <b>{g.magie.total}</b> (a partita: {num(g.magie.median)})
        </span>
        <span>
          Voli: <b>{g.voli.total}</b> (a partita: {num(g.voli.median)})
        </span>
        <span>
          Balzi: <b>{g.balzi.total}</b> (a partita: {num(g.balzi.median)})
        </span>
        <span>
          Riflessione: <b>{num(g.thinkSec.median, ' s')}</b> ({g.thinkSec.n} mosse)
        </span>
        <span>
          Lasciate a metà: <b>{g.abandoned}</b>
        </span>
        <span>
          Tempo scaduto: <b>{g.timeouts}</b>
        </span>
        <span>
          Abbandonate: <b>{g.resigned}</b>
        </span>
        <span>
          Annullate: <b>{g.voided}</b>
        </span>
      </div>
      {g.byRules.length > 1 && (
        <table className="pt-table">
          <thead>
            <tr>
              <th>Teste</th>
              <th>Modalità</th>
              <th>Partite</th>
              <th>Vince chi inizia</th>
            </tr>
          </thead>
          <tbody>
            {g.byRules.map((r) => (
              <tr key={`${r.height}-${r.mode}`}>
                <td>{r.height}</td>
                <td>{MODE[r.mode] ?? r.mode}</td>
                <td>{r.games}</td>
                <td>{ofN(r.starterWins)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

function SurveysBox({ s }: { s: Sub }) {
  if (!s.surveys.length) return <p className="pt-muted">Nessun questionario inviato.</p>;
  return (
    <>
      {s.surveys.map((q) => (
        <div key={`${q.survey}@${q.version}`} data-testid={`stats-survey-${q.survey}`}>
          <h4>
            {q.title} · versione {q.version} · <span data-testid="st-sent">{q.sent}</span> inviati
          </h4>
          <div className="pt-scroll">
            <table className="pt-table">
              <thead>
                <tr>
                  <th>Domanda</th>
                  <th>Valide</th>
                  <th>1 · 2 · 3 · 4 · 5</th>
                  <th>N.V.</th>
                  <th>Mancanti</th>
                  <th>Mediana</th>
                </tr>
              </thead>
              <tbody>
                {q.items
                  .filter((it) => it.kind !== 'text')
                  .map((it) => (
                    <tr key={it.item} data-testid={`st-item-${it.item}`}>
                      <td title={it.text}>
                        <b>{it.item}</b> {it.text}
                      </td>
                      <td>{it.n}</td>
                      <td>{it.kind === 'scale' ? it.dist.join(' · ') : Object.entries(it.options ?? {}).map(([o, k]) => `${o}: ${k}`).join(' · ') || '—'}</td>
                      <td>{it.kind === 'scale' ? it.nv : '—'}</td>
                      <td>{it.missing}</td>
                      <td data-testid="st-median">{it.median ?? '—'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
      {s.open.length > 0 && (
        <>
          <h4>Risposte aperte</h4>
          <ul className="pt-open" data-testid="stats-open">
            {s.open.map((o, i) => (
              <li key={i}>
                <small>
                  {o.code} · {o.context} · dopo {o.gamesDone} {o.gamesDone === 1 ? 'partita' : 'partite'} · {o.item}
                </small>
                <p>{o.answer}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

interface AdminNote {
  id: number;
  code: string;
  kind: string;
  text: string;
  createdAt: number;
}

/** Le note libere dei tester (dopo la 20ª partita): evidenza soggettiva, da leggere accanto ai dati. */
function NotesPanel() {
  const [notes, setNotes] = useState<AdminNote[] | null>(null);
  const [kinds, setKinds] = useState<Record<string, string>>({});
  useEffect(() => {
    void api<{ notes: AdminNote[]; kinds: Record<string, string> }>('/api/pt/admin/notes').then((r) => {
      if (r.ok) {
        setNotes(r.data.notes);
        setKinds(r.data.kinds);
      }
    });
  }, []);
  if (!notes) return null;
  const by = new Map<string, AdminNote[]>();
  for (const n of notes) by.set(n.code, [...(by.get(n.code) ?? []), n]);
  return (
    <Box testid="notes-admin">
      <h2>Note dei tester</h2>
      <p className="pt-note">Scritte liberamente da chi ha completato 20 partite. Sono impressioni singole: una proposta non diventa una modifica senza altri riscontri.</p>
      {notes.length === 0 && <p>Nessuna nota.</p>}
      {[...by.entries()].map(([code, list]) => (
        <div key={code}>
          <h3>{code} ({list.length})</h3>
          <ul>
            {list.map((n) => (
              <li key={n.id}>
                <b>{kinds[n.kind] ?? n.kind}</b> · {new Date(n.createdAt).toLocaleDateString('it-IT')}: {n.text}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Box>
  );
}

export function StatsPanel() {
  const [block, setBlock] = useState('ufficiali');
  const [data, setData] = useState<Stats | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    void api<Stats>(`/api/pt/admin/stats?block=${encodeURIComponent(block)}`).then((r) => {
      if (!alive) return;
      if (r.ok) {
        setData(r.data);
        setError('');
      } else setError(r.message);
    });
    return () => {
      alive = false;
    };
  }, [block]);
  return (
    <>
      <Box testid="stats">
        <h2>Statistiche</h2>
        <p className="pt-note" data-testid="stats-note">
          I numeri descrivono, non dimostrano: con pochi tester valgono i conteggi, non le percentuali. Le condizioni (regole, tipo di avversario,
          versione del questionario) non si mescolano. N.V. e risposte mancanti non entrano nella mediana.
        </p>
        <label className="pt-field">
          <span>Regole</span>
          <select value={block} onChange={(e) => setBlock(e.target.value)} data-testid="stats-block">
            {(data?.blocks ?? [{ key: 'ufficiali', label: 'Regole ufficiali' }]).map((b) => (
              <option key={b.key} value={b.key}>
                {b.key === 'ufficiali' ? b.label : `Sessione: ${b.label}`}
              </option>
            ))}
          </select>
        </label>
        <div className="pt-actions">
          {(['partite', 'mosse', 'risposte', 'segnalazioni', 'note', 'citazioni'] as const).map((n) => (
            <a key={n} className="n-btn pt-btn-link" href={`/api/pt/admin/export/${n}.csv`} download data-testid={`csv-${n}`}>
              CSV {n}
            </a>
          ))}
        </div>
        {error && <p className="pt-err">{error}</p>}
      </Box>
      {!data ? (
        !error && <p>Caricamento…</p>
      ) : (
        data.subs.map((s) => (
          <Box key={s.key} testid={`stats-${s.key}`}>
            <h3>{s.label}</h3>
            {s.key !== 'veterani' && <GamesBox s={s} />}
            {s.key !== 'locale' && <SurveysBox s={s} />}
            {s.reports.length > 0 && (
              <>
                <h4>Segnalazioni</h4>
                <ul className="pt-open" data-testid={`stats-reports-${s.key}`}>
                  {s.reports.map((r) => (
                    <li key={r.kind}>
                      <b>
                        {r.label}: {r.n}
                      </b>
                      {r.items.map((x, i) => (
                        <p key={i}>
                          <small>
                            {x.code}
                            {x.move !== null ? ` · mossa ${x.move}` : ''}
                          </small>{' '}
                          {x.text}
                        </p>
                      ))}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {s.key.startsWith('spirito') && <small className="pt-muted">Le partite contro uno spirito raccontano l’esperienza contro quel bot, non l’equilibrio fra persone.</small>}
          </Box>
        ))
      )}
      {data?.block === 'ufficiali' && (
        <Box testid="stats-lab">
          <h3>Dal laboratorio (bot contro bot, stesse regole)</h3>
          <p className="pt-note">Misure già salvate nei documenti, non calcolate qui: dicono come giocano i bot, non le persone.</p>
          <ul>
            {LAB.map((l) => (
              <li key={l.text}>
                {l.text} <small className="pt-muted">({l.source})</small>
              </li>
            ))}
          </ul>
        </Box>
      )}
      <NotesPanel />
    </>
  );
}
