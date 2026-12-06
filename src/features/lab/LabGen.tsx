/**
 * Scheda «Genera»: combina le opzioni del regolamento, misura ogni combinazione con l'analisi esatta e le ordina secondo gli obiettivi
 * scelti (anche più di uno). Tre modi: tutte le combinazioni delle opzioni usate dalle versioni presenti; prove a caso tra tutte le opzioni
 * (anche quelle che nessuna versione usa); «migliora»: le combinazioni a un'opzione di distanza dalle prime in classifica; «migliora queste»:
 * dalle versioni scelte si cambia un'opzione alla volta finché il punteggio sale (ricerca in salita). Filtro «le più semplici»: solo le
 * versioni che nessun'altra batte con meno regole e numeri non peggiori. I risultati restano in questo browser: si può fermare e riprendere, e cambiare gli obiettivi senza ricalcolare.
 */
import { useMemo, useRef, useState } from 'react';
import { Segmented } from '../../components/night';
import type { LabRules } from '../../lab/engine';
import { allCount, bestStep, candidates, complexity, genName, neighbors, normalize, OBJECTIVES, randomDims, rank, ruleKey, type GenDims, type GenResult } from '../../lab/explore';
import { labExact } from '../../lab/labClient';
import { loadGen, saveGen } from '../../lab/store';

export function LabGen({ rules, n, busy, onSave }: { rules: LabRules[]; n: number; busy: boolean; onSave: (r: LabRules) => void }) {
  const [mode, setMode] = useState<'present' | 'random' | 'improve' | 'climb'>('present');
  const [picked, setPicked] = useState<string[]>(['magie-risposta']);
  const [simplest, setSimplest] = useState(false);
  const [path, setPath] = useState<string[]>([]);
  const [withElo, setWithElo] = useState(false);
  /** Partite per coppia di bot quando si misura anche l'Elo. */
  const ELO_GAMES = 10;
  const [objs, setObjs] = useState<string[]>(['tree', 'matters']);
  const [noDraw, setNoDraw] = useState(true);
  const [all, setAll] = useState(loadGen);
  const [running, setRunning] = useState<{ done: number; total: number; name: string } | null>(null);
  const stop = useRef(false);
  // (i risultati salvati prima delle opzioni nuove si portano al formato di adesso)
  const results = useMemo(() => (all[String(n)] ?? []).map((r) => ({ ...r, dims: normalize(r.dims), key: JSON.stringify(normalize(r.dims)) })), [all, n]);
  const cands = useMemo(() => candidates(rules, true), [rules]);
  // con l'Elo da misurare, anche le versioni già misurate senza Elo si rifanno (non quelle troppo grandi)
  const doneKeys = new Set(results.filter((r) => !withElo || !r.stats || r.stats.elo).map((r) => r.key));
  const isNew = (c: GenDims) => !doneKeys.has(JSON.stringify(c));
  const todo = cands.filter(isNew);
  const existing = new Map(rules.filter((r) => r.kind === 'lab').map((r) => [ruleKey(r), r.name] as [string, string]));
  const ranked = rank(results, objs, noDraw, simplest);
  // migliora: le vicine (un'opzione diversa) delle prime 3 in classifica, non ancora misurate
  const near = (() => {
    const out = new Map<string, GenDims>();
    for (const { r } of ranked.slice(0, 3)) for (const d of neighbors(r.dims)) if (isNew(d)) out.set(JSON.stringify(d), d);
    return [...out.values()].slice(0, 40);
  })();
  const BATCH = 20;
  const total = allCount();
  const tooBig = results.filter((r) => !r.stats).length;
  const draws = results.filter((r) => r.stats?.startValue === 'draw').length;

  const store = (fn: (cur: GenResult[]) => GenResult[]) =>
    setAll((cur) => {
      const next = { ...cur, [String(n)]: fn(cur[String(n)] ?? []) };
      saveGen(next);
      return next;
    });

  const measureOne = async (d: GenDims, known: Map<string, GenResult>) => {
    const key = JSON.stringify(d);
    const had = known.get(key);
    if (had && (!withElo || !had.stats || had.stats.elo)) return;
    const stats = await labExact({ id: 'gen', name: 'gen', kind: 'lab', ...d }, n, withElo ? ELO_GAMES : undefined);
    const r = { key, dims: d, stats };
    known.set(key, r);
    store((cur) => [...cur.filter((x) => x.key !== key), r]);
  };
  /** Migliora queste: a ogni giro si misurano le vicine di ogni versione e si passa alla migliore, finché nessuna migliora. */
  const climb = async () => {
    stop.current = false;
    const known = new Map(results.map((r) => [r.key, r] as [string, GenResult]));
    let seeds = rules.filter((r) => r.kind === 'lab' && picked.includes(r.id)).map((r) => normalize(r));
    const log: string[] = [];
    setPath([]);
    for (let round = 1; round <= 10 && seeds.length && !stop.current; round++) {
      const list = [...seeds, ...seeds.flatMap((sd) => neighbors(sd))].filter((d) => {
        const had = known.get(JSON.stringify(d));
        return !had || (withElo && had.stats && !had.stats.elo);
      });
      for (let i = 0; i < list.length && !stop.current; i++) {
        setRunning({ done: i, total: list.length, name: `giro ${round} · ${genName(list[i])}` });
        try {
          await measureOne(list[i], known);
        } catch (e) {
          console.error(e);
        }
      }
      if (stop.current) break;
      const next = new Map<string, GenDims>();
      for (const sd of seeds) {
        const b = bestStep(sd, [...known.values()], objs, noDraw);
        log.push(b ? `${round}. ${genName(sd)} → ${genName(b)}` : `${round}. ${genName(sd)}: nessuna regola in più o in meno la migliora`);
        if (b) next.set(JSON.stringify(b), b);
      }
      setPath([...log]);
      seeds = [...next.values()];
    }
    setRunning(null);
  };

  const start = async () => {
    if (mode === 'climb') return climb();
    stop.current = false;
    let list: GenDims[] = mode === 'present' ? todo : near;
    if (mode === 'random') {
      const pick = new Map<string, GenDims>();
      for (let t = 0; t < 5000 && pick.size < BATCH; t++) {
        const d = randomDims(Math.random);
        if (isNew(d)) pick.set(JSON.stringify(d), d);
      }
      list = [...pick.values()];
    }
    for (let i = 0; i < list.length && !stop.current; i++) {
      const d = list[i];
      setRunning({ done: i, total: list.length, name: genName(d) });
      try {
        const stats = await labExact({ id: 'gen', name: 'gen', kind: 'lab', ...d }, n, withElo ? ELO_GAMES : undefined);
        const key = JSON.stringify(d);
        store((cur) => [...cur.filter((r) => r.key !== key), { key, dims: d, stats }]);
      } catch (e) {
        console.error(e);
      }
    }
    setRunning(null);
  };

  const save = (r: GenResult, id: string) => {
    const labels = OBJECTIVES.filter((o) => objs.includes(o.id));
    onSave({
      id,
      name: `Gen · ${genName(r.dims)}`,
      note: `Generata con ${n} teste (${labels.map((o) => o.label.toLowerCase()).join(', ') || 'nessun obiettivo'}): ${r.stats ? labels.map((o) => o.show(r.stats!)).join(', ') : ''}.`,
      kind: 'lab',
      ...r.dims,
    });
  };

  return (
    <section className="lab-list" data-testid="lab-gen">
      <div className="n-glass n-card lab-gen">
        <p className="n-muted">
          Combina le opzioni del regolamento e misura ogni combinazione con l'analisi esatta ({n} teste{n > 4 ? ': con 5 o 6 teste molte combinazioni hanno troppe posizioni, conviene 4' : ''}). Poi le ordina secondo gli obiettivi scelti.
        </p>
        <div className="lab-field">
          <span>Combina</span>
          <Segmented
            id="lab-gen-mode"
            label="Combina"
            value={mode}
            options={[
              ['present', 'Opzioni delle versioni'],
              ['random', 'Tutte, a caso'],
              ['improve', 'Migliora le prime'],
              ['climb', 'Migliora queste'],
            ]}
            onChange={setMode}
          />
        </div>
        <div className="lab-field">
          <span>Obiettivi (anche più di uno: conta il posto medio in classifica)</span>
          <div className="lab-gen__objs">
            {OBJECTIVES.map((o) => (
              <label key={o.id} className="lab-check" title={o.help}>
                <input type="checkbox" checked={objs.includes(o.id)} onChange={(e) => setObjs((cur) => (e.target.checked ? [...cur, o.id] : cur.filter((x) => x !== o.id)))} data-testid={`lab-obj-${o.id}`} /> {o.label}
              </label>
            ))}
          </div>
        </div>
        {mode === 'climb' && (
          <div className="lab-field">
            <span>Versioni da migliorare (si cambia una regola alla volta, finché il punteggio sale)</span>
            <div className="lab-gen__objs">
              {rules
                .filter((r) => r.kind === 'lab')
                .map((r) => (
                  <label key={r.id} className="lab-check">
                    <input type="checkbox" checked={picked.includes(r.id)} onChange={(e) => setPicked((cur) => (e.target.checked ? [...cur, r.id] : cur.filter((x) => x !== r.id)))} data-testid={`lab-climb-${r.id}`} /> {r.name}
                  </label>
                ))}
            </div>
          </div>
        )}
        <label className="lab-check">
          <input type="checkbox" checked={withElo} onChange={(e) => setWithElo(e.target.checked)} data-testid="lab-gen-elo" /> Misura anche l'Elo ({ELO_GAMES} partite per coppia di bot: molto più lento; serve per gli obiettivi Elo)
        </label>
        <label className="lab-check">
          <input type="checkbox" checked={simplest} onChange={(e) => setSimplest(e.target.checked)} data-testid="lab-gen-simplest" /> Solo le più semplici: nessun'altra ha meno regole e numeri non peggiori negli obiettivi scelti
        </label>
        <label className="lab-check">
          <input type="checkbox" checked={noDraw} onChange={(e) => setNoDraw(e.target.checked)} /> Escludi le versioni patte col gioco perfetto (si gira in tondo)
        </label>
        <p className="n-muted" data-testid="lab-gen-count">
          {mode === 'present'
            ? `${cands.length} combinazioni delle opzioni usate dalle versioni · ${cands.length - todo.length} già misurate con ${n} teste${todo.length ? ` · ${todo.length} da misurare` : ''}`
            : mode === 'random'
              ? `${total.toLocaleString('it-IT')} combinazioni con tutte le opzioni (anche quelle nuove: due sensi, giro esatto, scatti massimi, apertura corta, Fuoco per ultimo, chi chiude perde, un solo tipo di Magia): ne prova ${BATCH} a caso alla volta. Misurate finora: ${results.length}.`
              : mode === 'climb'
                ? `${picked.length} versioni scelte: a ogni giro si misurano tutte le versioni con una regola diversa (circa 20–30 a testa) e si passa alla migliore.`
                : ranked.length
                  ? `${near.length} combinazioni a un'opzione di distanza dalle prime 3 in classifica, da misurare.`
                  : 'Prima serve qualche risultato in classifica.'}
        </p>
        {objs.some((o) => o.startsWith('elo')) && !withElo && (
          <p className="n-muted" data-testid="lab-gen-elo-hint">
            Gli obiettivi Elo usano solo le versioni con l'Elo misurato: spunta «Misura anche l'Elo».
          </p>
        )}
        <div className="lab-acts">
          {running ? (
            <button type="button" className="n-cta" onClick={() => (stop.current = true)} data-testid="lab-gen-stop">
              Ferma
            </button>
          ) : (
            <button type="button" className="n-cta n-cta--gold" disabled={busy || (mode === 'present' ? todo.length === 0 : mode === 'improve' ? near.length === 0 : mode === 'climb' ? picked.length === 0 : false)} onClick={() => void start()} data-testid="lab-gen-start">
               {mode === 'random' ? `Prova ${BATCH} a caso` : mode === 'improve' || mode === 'climb' ? 'Migliora' : cands.length - todo.length > 0 ? 'Continua' : 'Genera'}
            </button>
          )}
          {!running && results.length > 0 && (
            <button type="button" className="n-chip" onClick={() => window.confirm(`Cancellare i risultati con ${n} teste?`) && store(() => [])}>
              Azzera
            </button>
          )}
        </div>
        {running && (
          <div className="lab-run" role="status" data-testid="lab-gen-running">
            <b>{running.name}</b> · {running.done + 1} di {running.total}
            <div className="lab-bar">
              <i style={{ width: `${Math.round((running.done / running.total) * 100)}%` }} />
            </div>
          </div>
        )}
        {path.length > 0 && (
          <ol className="lab-gen__path n-muted" data-testid="lab-climb-log">
            {path.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ol>
        )}
      </div>

      {ranked.length > 0 && (
        <ol className="lab-gen__list" data-testid="lab-gen-results">
          {ranked.slice(0, 20).map(({ r, score }, i) => {
            const have = existing.get(r.key);
            return (
              <li key={r.key} className="n-glass lab-rule">
                <div className="lab-rule__main">
                  <b>
                    {i + 1}. {genName(r.dims)} <span className="n-badge">{Math.round(score * 100)}</span>
                  </b>
                  <small>
                    {r.stats!.startValue === 'first' ? 'vince chi inizia' : r.stats!.startValue === 'second' ? 'vince chi risponde' : 'patta'} ·{' '}
                    {OBJECTIVES.filter((o) => (objs.includes(o.id) || o.id === 'states') && o.id !== 'simple')
                      .map((o) => o.show(r.stats!))
                      .join(' · ')}{' '}
                    · {complexity(r.dims) === 0 ? 'nessuna regola in più' : `${complexity(r.dims)} ${complexity(r.dims) === 1 ? 'regola' : 'regole'} in più`}
                  </small>
                </div>
                <div className="lab-rule__acts">
                  {have ? (
                    <span className="n-muted">c'è già: {have}</span>
                  ) : (
                    <button type="button" className="n-chip" onClick={() => save(r, `g${Date.now().toString(36)}`)} data-testid={`lab-gen-save-${i}`}>
                      Salva come versione
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {results.length > 0 && (tooBig > 0 || (noDraw && draws > 0)) && (
        <p className="n-muted">
          {tooBig > 0 && `${tooBig} combinazioni con troppe posizioni per l'analisi esatta (non in classifica). `}
          {noDraw && draws > 0 && `${draws} patte col gioco perfetto escluse.`}
        </p>
      )}
    </section>
  );
}
