/** Risultati delle misure: la scheda di una versione, la tabella di confronto tra versioni e quella con altri giochi. */
import type { LabRules } from '../../lab/engine';
import { BUILTIN_RULES, measureKey, type MeasureMap } from '../../lab/store';
import { eloGap, eloLadder, KNOWN_STATES, levelName, solKey, type MatchStats, type Measure } from '../../lab/stats';

/** Nella versione contano le Magie (e non gli spostamenti)? */
const magicOf = (m: Measure): boolean => m.rules.kind === 'official' || ((m.rules.magic ?? 0) > 0 && m.rules.shift === 'none');
const pct = (x: number | undefined) => (x === undefined ? null : `${Math.round(x * 100)}%`);
const pct1 = (x: number | undefined) => (x === undefined ? null : `${(x * 100).toLocaleString('it-IT', { maximumFractionDigits: 1 })}%`);
const num = (x: number | undefined, d = 1) => (x === undefined ? null : x.toLocaleString('it-IT', { maximumFractionDigits: d }));
const pow10 = (x: number) => `10^${x.toLocaleString('it-IT', { maximumFractionDigits: 1 })}`;
const elo = (x: number) => `${x > 0 ? '+' : ''}${x}${Math.abs(x) >= 800 ? ' (≥)' : ''}`;

/** Complessità dell'albero di gioco (Allis 1994): log10(b^d), con b mosse possibili a turno e d durata media in mosse. */
export const matchTreeLog = (m: MatchStats): number => m.plies * Math.log10(Math.max(1, m.branch));
/** Posizioni (log10): dall'analisi esatta o, se troppe per l'app, dal conto fatto a parte su un computer. */
const statesLog = (m: Measure): { log: number; known: boolean; more?: boolean } | null => {
  if (m.exact) return { log: Math.log10(m.exact.states), known: true };
  // l'ufficiale dell'app ha le stesse posizioni della sua copia nel laboratorio (una Luna: stesse mosse, verificato)
  const same = m.rules.kind === 'lab' ? m.rules : BUILTIN_RULES.find((r) => r.id === 'magie');
  const k = same ? KNOWN_STATES[solKey(same, m.n)] : undefined;
  return k ? { log: Math.log10(Math.abs(k)), known: false, more: k < 0 } : null;
};
export const treeLog = (m: Measure): number => m.mirror.avgLen * Math.log10(Math.max(1, m.mirror.avgBranch));

type Group = 'cmp' | 'exact' | 'bots' | 'skill';
const GROUPS: [Group, string][] = [
  ['cmp', 'Per confrontare con altri giochi'],
  ['exact', 'Analisi esatta'],
  ['bots', 'Partite tra bot'],
  ['skill', 'Bravura ed errori'],
];

interface Row {
  id: string;
  group: Group;
  label: (m: Measure) => string;
  help: string;
  get: (m: Measure) => string | null;
}

const ex = <T,>(m: Measure, f: (e: NonNullable<Measure['exact']>) => T): T | null => (m.exact ? f(m.exact) : null);

const ROWS: Row[] = [
  // confronto con altri giochi (le stesse grandezze della letteratura)
  { id: 'logstates', group: 'cmp', label: () => 'Posizioni possibili', help: 'Complessità dello spazio degli stati: quante posizioni diverse si raggiungono (Tris 10^3, Scacchi 10^44).', get: (m) => ex(m, (e) => `${pow10(Math.log10(e.states))} (${num(e.states, 0)})`) },
  { id: 'tree', group: 'cmp', label: () => 'Complessità dell’albero', help: 'Quante partite diverse ci sono, circa: (mosse possibili a turno) elevato alla (durata media). Misura di Allis (1994): Tris 10^5, Scacchi 10^123.', get: (m) => pow10(treeLog(m)) },
  { id: 'b', group: 'cmp', label: () => 'Mosse possibili a turno', help: 'Fattore di ramificazione medio nelle partite Medio contro Medio (Scacchi 35, Forza 4 circa 4).', get: (m) => num(m.mirror.avgBranch) },
  { id: 'd', group: 'cmp', label: () => 'Durata media', help: 'Mosse di una Luna tra due bot Medio (Scacchi circa 80 mezze mosse, Forza 4 circa 36).', get: (m) => `${num(m.mirror.avgLen)} mosse` },
  { id: 'start', group: 'cmp', label: () => 'Col gioco perfetto', help: 'Chi vince se entrambi giocano senza errori (Forza 4: chi inizia; Tris e Dama: patta).', get: (m) => ex(m, (e) => ({ first: 'vince chi inizia', second: 'vince chi risponde', draw: 'patta (si gira in tondo o si blocca)' })[e.startValue]) },
  // analisi esatta
  { id: 'plen', group: 'exact', label: () => 'Durata col gioco perfetto', help: 'Mosse dalla partenza se entrambi giocano alla perfezione (chi vince chiude presto, chi perde resiste).', get: (m) => ex(m, (e) => (e.perfectLength === null ? '∞' : `${e.perfectLength} mosse`)) },
  { id: 'avgdepth', group: 'exact', label: () => 'Profondità media e massima', help: 'Da tutte le posizioni decise: quante mosse mancano alla fine col gioco perfetto, in media e al massimo. Più è alta, più lontano bisogna vedere.', get: (m) => ex(m, (e) => (e.avgDepth === undefined ? null : `${num(e.avgDepth)} · max ${e.maxDepth}`)) },
  { id: 'branch', group: 'exact', label: () => 'Mosse a turno (tutte le posizioni)', help: 'Media su tutte le posizioni dopo l’apertura, non solo su quelle delle partite.', get: (m) => ex(m, (e) => num(e.branchingPlay)) },
  { id: 'first', group: 'exact', label: () => 'Prime mosse vincenti', help: 'Quante delle mosse possibili al primo turno vincono col gioco perfetto.', get: (m) => ex(m, (e) => `${e.firstWinning} su ${e.firstMoves}`) },
  { id: 'matters', group: 'exact', label: () => 'Posizioni in cui la scelta conta', help: 'Quota di posizioni dove le mosse non portano tutte allo stesso risultato: lì una decisione cambia la partita. Bassa = molte mosse «indifferenti».', get: (m) => ex(m, (e) => pct(e.matters)) },
  { id: 'safe', group: 'exact', label: () => 'Mosse senza danno', help: 'In media, quante delle mosse possibili non peggiorano il risultato. Bassa = il gioco punisce gli errori.', get: (m) => ex(m, (e) => pct(e.safeShare)) },
  { id: 'prec', group: 'exact', label: () => 'Mosse che tengono la vittoria', help: 'Nelle posizioni vincenti, quante mosse mantengono la vittoria. Poche = serve precisione.', get: (m) => ex(m, (e) => pct(e.precision)) },
  { id: 'only', group: 'exact', label: () => 'Una sola mossa vincente', help: 'Posizioni vincenti con una sola mossa che vince: momenti da «trova la mossa».', get: (m) => ex(m, (e) => pct(e.onlyMoveShare)) },
  { id: 'wins', group: 'exact', label: () => 'Posizioni vinte da chi muove', help: 'Dopo l’apertura. Vicino al 50% = equilibrio tra chi muove e chi aspetta.', get: (m) => ex(m, (e) => pct(e.winShare)) },
  { id: 'draws', group: 'exact', label: () => 'Posizioni senza vincitore', help: 'Posizioni da cui chi sta perdendo può far durare la Luna per sempre o bloccarla.', get: (m) => ex(m, (e) => pct(e.drawShare)) },
  // partite tra bot
  { id: 'lenq', group: 'bots', label: () => 'Durata: 10% · mediana · 90%', help: 'Distribuzione delle durate Medio contro Medio: le Lune corte, quelle tipiche, quelle lunghe.', get: (m) => (m.mirror.lenMed === undefined ? null : `${m.mirror.lenP10} · ${m.mirror.lenMed} · ${m.mirror.lenP90}`) },
  { id: 'fw', group: 'bots', label: () => 'Vince chi inizia', help: 'Medio contro Medio. Vicino al 50% = nessun vantaggio per chi inizia.', get: (m) => pct(m.mirror.firstWin) },
  { id: 'mdraw', group: 'bots', label: () => 'Lune senza vincitore', help: 'Medio contro Medio: patte (200 mosse o totem bloccato).', get: (m) => pct(m.mirror.draws) },
  { id: 'special', group: 'bots', label: (m) => (magicOf(m) ? 'Magie sul totale delle mosse' : 'Spostamenti sul totale delle mosse'), help: 'Quanto viene usata la mossa speciale (Medio contro Medio).', get: (m) => pct(magicOf(m) ? m.mirror.magicShare : m.mirror.shiftShare) },
  { id: 'flips', group: 'bots', label: () => 'Cambi di fronte per Luna', help: 'Quante volte, in una Luna Medio contro Medio, cambia chi vincerebbe col gioco perfetto (per un errore). Più cambi = più rimonte e tensione.', get: (m) => num(m.mirror.flips) },
  { id: 'settled', group: 'bots', label: () => 'La Luna si decide al', help: 'Punto della Luna (in % della durata) dopo cui il risultato non cambia più. Vicino al 100% = incerta fino alla fine.', get: (m) => pct(m.mirror.settledAt) },
  // bravura
  { id: 'elo', group: 'skill', label: (m) => `Scala di bravura (Elo): ${['Casuale', 'Facile', 'Medio', levelName(m.rules, 3, m.perfect)].join(' → ')}`, help: 'Punti Elo di ogni livello, Casuale = 0, dai risultati dei gradini. Più è ampia, più c’è da imparare (più livelli di bravura distinguibili). ≥ = il più forte vince quasi sempre: il gradino vero è anche più ampio.', get: (m) => eloLadder(m).map((x) => num(x, 0)).join(' → ') },
  { id: 'elospan', group: 'skill', label: () => 'Ampiezza della scala', help: 'Elo tra Casuale e il livello più forte, e quanti «livelli» da 200 Elo ci stanno (una classe di gioco).', get: (m) => {
      const l = eloLadder(m);
      const span = l[l.length - 1];
      return `${span} Elo · ${num(span / 200)} classi`;
    } },
  ...[0, 1, 2].map(
    (i): Row => ({
      id: `ladder${i}`,
      group: 'skill',
      label: (m) => `${levelName(m.rules, m.ladder[i].a, m.perfect)} batte ${levelName(m.rules, m.ladder[i].b, m.perfect)}`,
      help: 'Gradino di bravura: quanto spesso vince il più forte (patte a metà) e la differenza Elo che ne viene.',
      get: (m) => (m.ladder[i] ? `${pct(m.ladder[i].aWin)} · ${elo(eloGap(m.ladder[i].aWin + m.ladder[i].draws / 2))} Elo` : null),
    }),
  ),
  ...[0, 1, 2].map(
    (l): Row => ({
      id: `err${l}`,
      group: 'skill',
      label: (m) => `Errori del ${levelName(m.rules, l, m.perfect)}`,
      help: 'Mosse che peggiorano il risultato teorico, sul totale delle sue mosse; poi quota di posizioni vinte che si lascia scappare. Dice quanto è facile sbagliare.',
      get: (m) => (m.levelErr ? `${pct1(m.levelErr[l].err)} delle mosse · ${pct(m.levelErr[l].blow)} vittorie perse` : null),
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
      {GROUPS.map(([g, title]) => {
        const rows = ROWS.filter((r) => r.group === g)
          .map((r) => ({ r, v: r.get(m) }))
          .filter((x) => x.v !== null);
        return (
          <section key={g}>
            <h3 className="n-lbl">{title}</h3>
            {rows.length === 0 ? (
              <p className="n-muted">{m.rules.kind === 'official' ? 'Serve l’analisi esatta: non disponibile per il regolamento ufficiale (con le Magie le posizioni sono troppe).' : 'Serve l’analisi esatta: troppe posizioni, oppure misura fatta con una versione precedente del laboratorio (rifalla).'}</p>
            ) : (
              <dl className="lab-dl">
                {rows.map(({ r, v }) => (
                  <div key={r.id} className="lab-dl__row" data-testid={`lab-m-${r.id}`}>
                    <dt>
                      {r.label(m)}
                      <small>{r.help}</small>
                    </dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        );
      })}
    </div>
  );
}

/**
 * Altri giochi, valori indicativi dalla letteratura (Allis 1994; van den Herik, Uiterwijk e van Rijswijck 2002; Tromp per gli scacchi):
 * posizioni (log10), complessità dell'albero (log10), mosse a turno, durata in mezze mosse, risultato col gioco perfetto.
 */
const OTHER_GAMES: [string, number, number, string, string, string][] = [
  ['Tris', 3, 5, '4', '9', 'patta'],
  ['Forza 4', 13, 21, '4', '36', 'vince chi inizia'],
  ['Dama inglese', 20, 31, '2,8', '70', 'patta'],
  ['Othello', 28, 58, '10', '58', 'patta (2023)'],
  ['Scacchi', 44, 123, '35', '80', 'non si sa'],
  ['Go 19×19', 170, 360, '250', '150', 'non si sa'],
];

export function CompareTable({ rules, n, measures }: { rules: LabRules[]; n: number; measures: MeasureMap }) {
  const cols = rules.map((r) => measures[measureKey(r.id, n)]).filter((m): m is Measure => !!m);
  if (!cols.length) return <p className="n-muted">Nessuna misura con {n} teste: vai su «Misura» e misura una o più versioni.</p>;
  return (
    <>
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
          {GROUPS.map(([g, title]) => (
            <tbody key={g}>
              <tr className="lab-cmp__grp">
                <th scope="rowgroup" colSpan={cols.length + 1}>
                  {title}
                </th>
              </tr>
              {ROWS.filter((r) => r.group === g).map((r) => (
                <tr key={r.id}>
                  <th scope="row" title={r.help}>
                    {r.label(cols[0])}
                  </th>
                  {cols.map((m) => (
                    <td key={m.rulesId}>{r.get(m) ?? '—'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
        <p className="n-muted lab-cmp__foot">Tieni premuto (o passa sopra) il nome di una riga per la spiegazione. Le righe con «—» richiedono l’analisi esatta o una misura rifatta con questa versione del laboratorio.</p>
      </div>
      <div className="n-glass lab-cmp" data-testid="lab-other-games">
        <h3 className="n-lbl">Makoka e altri giochi</h3>
        <table>
          <thead>
            <tr>
              <th scope="col">Gioco</th>
              <th scope="col">Posizioni</th>
              <th scope="col">Albero</th>
              <th scope="col">Mosse a turno</th>
              <th scope="col">Durata</th>
              <th scope="col">Gioco perfetto</th>
            </tr>
          </thead>
          <tbody>
            {cols.map((m) => {
              const states = statesLog(m);
              return (
                <tr key={m.rulesId} className="lab-cmp__me">
                  <th scope="row">
                    {m.rulesName} ({n})
                  </th>
                  <td>{states ? `${states.more ? '> ' : ''}${pow10(states.log)}${states.known ? '' : ' †'}` : '—'}</td>
                  <td>{m.match ? `${pow10(Math.round(matchTreeLog(m.match)))}${m.match.treeErr ? ` ±${Math.max(1, Math.round(2 * m.match.treeErr))}` : ''}` : `${pow10(treeLog(m))} *`}</td>
                  <td>{num(m.match ? m.match.branch : m.mirror.avgBranch)}</td>
                  <td>{m.match ? `${num(m.match.plies, 0)} (${num(m.match.lune)} Lune)` : `${num(m.mirror.avgLen)} *`}</td>
                  <td>{m.exact ? { first: 'vince chi inizia', second: 'vince chi risponde', draw: 'patta' }[m.exact.startValue] : '—'}</td>
                </tr>
              );
            })}
            {OTHER_GAMES.map(([name, s, tr, b, d, res]) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{pow10(s)}</td>
                <td>{pow10(tr)}</td>
                <td>{b}</td>
                <td>{d}</td>
                <td>{res}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="n-muted lab-cmp__foot">
          Come per gli altri giochi (Allis 1994; van den Herik e altri 2002), mosse a turno e durata vengono da partite intere tra buoni giocatori: per
          Makoka incontri completi al meglio delle Tre Lune tra due bot forti (Sciamano; Difficile per l’ufficiale dell’app), albero = mosse a
          turno elevato alla durata; «±» = margine (gli incontri sono molto diversi tra loro: rifacendo la misura il valore
          cambia, quasi sempre entro il margine). Posizioni: dall’analisi esatta; † = contate a parte su un computer (troppe per il telefono). * = misura vecchia, su una Luna sola tra bot Medio: rifai la misura per il confronto giusto.
        </p>
      </div>
    </>
  );
}
