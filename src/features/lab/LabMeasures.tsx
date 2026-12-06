/** Risultati delle misure: la scheda di una versione e la tabella di confronto tra versioni. */
import type { LabRules } from '../../lab/engine';
import { measureKey, type MeasureMap } from '../../lab/store';
import { levelName, type Measure } from '../../lab/stats';

const pct = (x: number) => `${Math.round(x * 100)}%`;
const num = (x: number) => x.toLocaleString('it-IT', { maximumFractionDigits: 1 });

interface Row {
  id: string;
  group: 'exact' | 'bots';
  label: (m: Measure) => string;
  help: string;
  get: (m: Measure) => string | null;
}

const ROWS: Row[] = [
  { id: 'states', group: 'exact', label: () => 'Posizioni possibili', help: 'Quante situazioni diverse del totem si possono raggiungere. Più sono, più il gioco è vario.', get: (m) => (m.exact ? num(m.exact.states) : null) },
  { id: 'branch', group: 'exact', label: () => 'Mosse possibili a turno', help: "In media, tra quante mosse si sceglie a ogni turno dopo l'apertura (analisi esatta: su tutte le posizioni).", get: (m) => (m.exact ? num(m.exact.branchingPlay) : null) },
  { id: 'start', group: 'exact', label: () => 'Col gioco perfetto vince', help: 'Chi vince se entrambi giocano senza errori.', get: (m) => (m.exact ? { first: 'chi inizia', second: 'chi risponde', draw: 'nessuno: si gira in tondo' }[m.exact.startValue] : null) },
  { id: 'plen', group: 'exact', label: () => 'Durata col gioco perfetto', help: 'Mosse della Luna se entrambi giocano alla perfezione (chi vince chiude presto, chi perde resiste il più a lungo). Più è lunga, più il gioco è profondo.', get: (m) => (m.exact ? (m.exact.perfectLength === null ? '∞' : `${m.exact.perfectLength} mosse`) : null) },
  { id: 'first', group: 'exact', label: () => 'Prime mosse vincenti', help: 'Quante delle mosse possibili al primo turno vincono con il gioco perfetto.', get: (m) => (m.exact ? `${m.exact.firstWinning} su ${m.exact.firstMoves}` : null) },
  { id: 'draws', group: 'exact', label: () => 'Posizioni senza fine', help: 'Quota di posizioni da cui chi sta perdendo può far durare la Luna per sempre (succede solo con gli spostamenti).', get: (m) => (m.exact ? pct(m.exact.drawShare) : null) },
  { id: 'prec', group: 'exact', label: () => 'Mosse giuste quando sei avanti', help: 'Nelle posizioni vincenti, quante mosse (in media) mantengono la vittoria. Poche = serve precisione: il gioco punisce gli errori.', get: (m) => (m.exact ? pct(m.exact.precision) : null) },
  { id: 'only', group: 'exact', label: () => 'Una sola mossa vincente', help: 'Quota di posizioni vincenti in cui c’è una sola mossa che vince: momenti da «trova la mossa».', get: (m) => (m.exact ? pct(m.exact.onlyMoveShare) : null) },
  { id: 'len', group: 'bots', label: () => 'Durata media (Medio contro Medio)', help: 'Mosse di una Luna tra due bot di livello Medio.', get: (m) => `${num(m.mirror.avgLen)} mosse` },
  { id: 'mbranch', group: 'bots', label: () => 'Mosse possibili a turno (in partita)', help: 'In media, tra quante mosse si sceglie a ogni turno nelle partite Medio contro Medio (apertura compresa).', get: (m) => num(m.mirror.avgBranch) },
  { id: 'fw', group: 'bots', label: () => 'Vince chi inizia (Medio contro Medio)', help: 'Vicino al 50% = nessun vantaggio per chi inizia.', get: (m) => pct(m.mirror.firstWin) },
  { id: 'mdraw', group: 'bots', label: () => 'Lune senza fine (Medio contro Medio)', help: 'Lune arrivate a 200 mosse senza vincitore (patta).', get: (m) => pct(m.mirror.draws) },
  { id: 'special', group: 'bots', label: (m) => (m.rules.kind === 'official' ? 'Magie sul totale delle mosse' : 'Spostamenti sul totale delle mosse'), help: 'Quanto viene usata la mossa speciale nelle partite Medio contro Medio.', get: (m) => pct(m.rules.kind === 'official' ? m.mirror.magicShare : m.mirror.shiftShare) },
  ...[0, 1, 2].map(
    (i): Row => ({
      id: `ladder${i}`,
      group: 'bots',
      label: (m) => `${levelName(m.rules, m.ladder[i].a, m.perfect)} batte ${levelName(m.rules, m.ladder[i].b, m.perfect)}`,
      help: 'Gradino di bravura: quanto spesso vince il bot più forte. Più è alto, più conta giocare bene (più strati di gioco da imparare).',
      get: (m) => (m.ladder[i] ? pct(m.ladder[i].aWin) : null),
    }),
  ),
];

export function MeasureView({ m }: { m: Measure }) {
  return (
    <div className="n-glass n-card lab-measure" data-testid="lab-measure-view">
      <h2 className="n-d">
        {m.rulesName} · {m.n} teste
      </h2>
      <p className="n-muted">
        {new Date(m.at).toLocaleString('it-IT')} · {m.games} partite per coppia di bot{m.perfect ? ' · il livello Perfetto usa l’analisi esatta' : ''}
      </p>
      {(['exact', 'bots'] as const).map((g) => (
        <section key={g}>
          <h3 className="n-lbl">{g === 'exact' ? 'Analisi esatta' : 'Partite tra bot'}</h3>
          {g === 'exact' && !m.exact ? (
            <p className="n-muted">{m.rules.kind === 'official' ? 'Non disponibile per il regolamento ufficiale (le Magie rendono le posizioni troppe).' : 'Troppe posizioni per l’analisi esatta: valgono solo le partite tra bot.'}</p>
          ) : (
            <dl className="lab-dl">
              {ROWS.filter((r) => r.group === g).map((r) => {
                const v = r.get(m);
                return v === null ? null : (
                  <div key={r.id} className="lab-dl__row" data-testid={`lab-m-${r.id}`}>
                    <dt>
                      {r.label(m)}
                      <small>{r.help}</small>
                    </dt>
                    <dd>{v}</dd>
                  </div>
                );
              })}
            </dl>
          )}
        </section>
      ))}
    </div>
  );
}

export function CompareTable({ rules, n, measures }: { rules: LabRules[]; n: number; measures: MeasureMap }) {
  const cols = rules.map((r) => measures[measureKey(r.id, n)]).filter((m): m is Measure => !!m);
  if (!cols.length) return <p className="n-muted">Nessuna misura con {n} teste: vai su «Misura» e misura una o più versioni.</p>;
  return (
    <div className="n-glass lab-cmp" data-testid="lab-compare">
      <table>
        <thead>
          <tr>
            <th scope="col">{n} teste</th>
            {cols.map((m) => (
              <th key={m.rulesId} scope="col">
                {m.rulesName}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.id}>
              <th scope="row" title={r.help}>
                {r.id.startsWith('ladder') ? `Gradino ${Number(r.id.slice(6)) + 1}: ${r.label(cols[0])}` : r.label(cols[0])}
              </th>
              {cols.map((m) => (
                <td key={m.rulesId}>{r.get(m) ?? '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="n-muted lab-cmp__foot">Tieni premuto (o passa sopra) il nome di una riga per la spiegazione. I gradini confrontano i bot: Facile–Casuale, Medio–Facile, Perfetto–Medio.</p>
    </div>
  );
}
