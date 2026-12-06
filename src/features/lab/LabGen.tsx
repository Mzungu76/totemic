/**
 * Scheda «Genera»: combina le opzioni del regolamento, misura ogni combinazione con l'analisi esatta e le ordina secondo gli obiettivi
 * scelti (anche più di uno). I risultati restano in questo browser: si può fermare e riprendere, e cambiare gli obiettivi senza ricalcolare.
 */
import { useMemo, useRef, useState } from 'react';
import { Segmented } from '../../components/night';
import type { LabRules } from '../../lab/engine';
import { candidates, genName, OBJECTIVES, rank, ruleKey, type GenResult } from '../../lab/explore';
import { labExact } from '../../lab/labClient';
import { loadGen, saveGen } from '../../lab/store';

export function LabGen({ rules, n, busy, onSave }: { rules: LabRules[]; n: number; busy: boolean; onSave: (r: LabRules) => void }) {
  const [present, setPresent] = useState(true);
  const [objs, setObjs] = useState<string[]>(['tree', 'matters']);
  const [noDraw, setNoDraw] = useState(true);
  const [all, setAll] = useState(loadGen);
  const [running, setRunning] = useState<{ done: number; total: number; name: string } | null>(null);
  const stop = useRef(false);
  const results = useMemo(() => all[String(n)] ?? [], [all, n]);
  const cands = useMemo(() => candidates(rules, present), [rules, present]);
  const doneKeys = new Set(results.map((r) => r.key));
  const todo = cands.filter((c) => !doneKeys.has(JSON.stringify(c)));
  const existing = new Map(rules.filter((r) => r.kind === 'lab').map((r) => [ruleKey(r), r.name] as [string, string]));
  const ranked = rank(results, objs, noDraw);
  const tooBig = results.filter((r) => !r.stats).length;
  const draws = results.filter((r) => r.stats?.startValue === 'draw').length;

  const store = (fn: (cur: GenResult[]) => GenResult[]) =>
    setAll((cur) => {
      const next = { ...cur, [String(n)]: fn(cur[String(n)] ?? []) };
      saveGen(next);
      return next;
    });

  const start = async () => {
    stop.current = false;
    const list = todo;
    for (let i = 0; i < list.length && !stop.current; i++) {
      const d = list[i];
      setRunning({ done: i, total: list.length, name: genName(d) });
      try {
        const stats = await labExact({ id: 'gen', name: 'gen', kind: 'lab', ...d }, n);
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
            value={present}
            options={[
              [true, 'Le opzioni delle versioni presenti'],
              [false, 'Tutte le opzioni'],
            ]}
            onChange={setPresent}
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
        <label className="lab-check">
          <input type="checkbox" checked={noDraw} onChange={(e) => setNoDraw(e.target.checked)} /> Escludi le versioni patte col gioco perfetto (si gira in tondo)
        </label>
        <p className="n-muted" data-testid="lab-gen-count">
          {cands.length} combinazioni · {cands.length - todo.length} già misurate con {n} teste{todo.length ? ` · ${todo.length} da misurare` : ''}
        </p>
        <div className="lab-acts">
          {running ? (
            <button type="button" className="n-cta" onClick={() => (stop.current = true)} data-testid="lab-gen-stop">
              Ferma
            </button>
          ) : (
            <button type="button" className="n-cta n-cta--gold" disabled={busy || todo.length === 0} onClick={() => void start()} data-testid="lab-gen-start">
              {cands.length - todo.length > 0 ? 'Continua' : 'Genera'}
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
                    {OBJECTIVES.filter((o) => objs.includes(o.id) || o.id === 'states')
                      .map((o) => o.show(r.stats!))
                      .join(' · ')}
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
