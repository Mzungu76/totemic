/**
 * Laboratorio delle regole (nascosto: #/lab, si sblocca con un codice in questo browser). Qui si provano regolamenti nuovi senza toccare
 * l'app: si scrivono più versioni, si giocano contro i bot o in due, si misurano (analisi esatta e partite tra bot) e si confrontano.
 * Il motore è separato da quello ufficiale (`src/lab/engine.ts`); le partite non vanno sul server e non contano per niente.
 */
import { useState } from 'react';
import { useApp } from '../../app/AppContext';
import { NIcon, Segmented } from '../../components/night';
import { systemPrefersReducedMotion } from '../../services/settings';
import { describeRules, isUnlocked, loadMeasures, loadRules, lock, measureKey, saveMeasures, saveRules, tryUnlock, type MeasureMap } from '../../lab/store';
import type { LabRules } from '../../lab/engine';
import { labMeasure } from '../../lab/labClient';
import { LabPlay } from './LabPlay';
import { MeasureView, CompareTable } from './LabMeasures';
import { RuleEditor } from './RuleEditor';
import { LabGen } from './LabGen';
import './lab.css';

type Tab = 'rules' | 'play' | 'measure' | 'compare' | 'gen';
const HEIGHTS = [4, 5, 6] as const;

export function LabScreen() {
  const [open, setOpen] = useState(isUnlocked);
  return open ? <Lab onLock={() => setOpen(false)} /> : <Gate onOpen={() => setOpen(true)} />;
}

function Gate({ onOpen }: { onOpen: () => void }) {
  const { go } = useApp();
  const [code, setCode] = useState('');
  const [err, setErr] = useState(false);
  return (
    <main className="n-page lab" data-testid="lab-gate">
      <form
        className="n-glass n-card lab-gate"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await tryUnlock(code)) onOpen();
          else setErr(true);
        }}
      >
        <h1 className="n-d">Pagina riservata</h1>
        <label className="lab-field">
          <span>Codice</span>
          <input type="password" value={code} autoComplete="off" data-testid="lab-code" onChange={(e) => (setCode(e.target.value), setErr(false))} />
        </label>
        {err && (
          <p className="lab-err" role="alert">
            Codice sbagliato.
          </p>
        )}
        <button type="submit" className="n-cta n-cta--gold" data-testid="lab-unlock">
          Entra
        </button>
        <button type="button" className="n-link" onClick={() => go('home')}>
          Torna al gioco
        </button>
      </form>
    </main>
  );
}

function Lab({ onLock }: { onLock: () => void }) {
  const { go, settings } = useApp();
  const reduced = settings.reducedMotion ?? systemPrefersReducedMotion();
  const [rules, setRules] = useState<LabRules[]>(loadRules);
  const [selId, setSelId] = useState<string>('sposta-su');
  const [n, setN] = useState<number>(5);
  const [tab, setTab] = useState<Tab>('rules');
  const [measures, setMeasures] = useState<MeasureMap>(loadMeasures);
  const [editing, setEditing] = useState<LabRules | null>(null);
  const [playing, setPlaying] = useState(false);
  const [games, setGames] = useState<number>(40);
  const [run, setRun] = useState<{ name: string; phase: string; f: number; queue: number } | null>(null);
  const sel = rules.find((r) => r.id === selId) ?? rules[0];

  const updateRules = (next: LabRules[]) => {
    setRules(next);
    saveRules(next);
  };
  const storeMeasure = (m: MeasureMap[string]) =>
    setMeasures((cur) => {
      const next = { ...cur, [measureKey(m.rulesId, m.n)]: m };
      saveMeasures(next);
      return next;
    });

  const measureMany = async (list: LabRules[]) => {
    if (run) return;
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      setRun({ name: r.name, phase: 'Inizio', f: 0, queue: list.length - i - 1 });
      try {
        const m = await labMeasure(r, n, r.kind === 'official' ? Math.min(games, 20) : games, (phase, f) => setRun({ name: r.name, phase, f, queue: list.length - i - 1 }));
        storeMeasure(m);
      } catch (e) {
        console.error(e);
      }
    }
    setRun(null);
  };

  if (playing && sel.kind === 'lab') return <LabPlay rules={sel} n={n} reduced={reduced} onClose={() => setPlaying(false)} />;

  return (
    <main className="n-page lab" data-testid="lab">
      <header className="lab-head">
        <button type="button" className="n-round" aria-label="Torna al gioco" onClick={() => go('home')}>
          <NIcon name="close" size={20} />
        </button>
        <div>
          <h1 className="n-d">Laboratorio</h1>
          <p className="n-muted">Regole in prova: l'app non cambia.</p>
        </div>
        <button
          type="button"
          className="n-chip"
          onClick={() => {
            lock();
            onLock();
          }}
        >
          Blocca
        </button>
      </header>

      <div className="lab-pick n-glass">
        <label className="lab-field">
          <span>Versione</span>
          <select value={sel.id} onChange={(e) => setSelId(e.target.value)} data-testid="lab-select">
            {rules.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
        <Segmented id="lab-n" label="Teste" value={String(n)} options={HEIGHTS.map((h) => [String(h), String(h)] as [string, string])} onChange={(v) => setN(Number(v))} />
      </div>

      <nav className="lab-tabs" role="tablist">
        {(
          [
            ['rules', 'Regolamenti'],
            ['play', 'Gioca'],
            ['measure', 'Misura'],
            ['compare', 'Confronta'],
            ['gen', 'Genera'],
          ] as [Tab, string][]
        ).map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={`lab-tab${tab === k ? ' on' : ''}`} data-testid={`lab-tab-${k}`} onClick={() => setTab(k)}>
            {t}
          </button>
        ))}
      </nav>

      {run && (
        <div className="lab-run n-glass" role="status" data-testid="lab-running">
          <b>{run.name}</b> · {run.phase} {Math.round(run.f * 100)}%{run.queue > 0 ? ` · ancora ${run.queue}` : ''}
          <div className="lab-bar">
            <i style={{ width: `${Math.round(run.f * 100)}%` }} />
          </div>
        </div>
      )}

      {tab === 'rules' && (
        <section className="lab-list">
          {rules.map((r) => (
            <article key={r.id} className={`n-glass lab-rule${r.id === sel.id ? ' on' : ''}`} data-testid={`lab-rule-${r.id}`}>
              <button type="button" className="lab-rule__main" onClick={() => setSelId(r.id)}>
                <b>{r.name}</b>
                <small>{describeRules(r)}</small>
                {r.note && <span className="n-muted">{r.note}</span>}
              </button>
              <div className="lab-rule__acts">
                {r.kind === 'lab' && (
                  <button type="button" className="n-chip" onClick={() => setEditing({ ...r, id: `v${Date.now().toString(36)}`, name: `${r.name} (copia)`, builtin: false })} data-testid={`lab-dup-${r.id}`}>
                    Duplica
                  </button>
                )}
                {!r.builtin && (
                  <>
                    <button type="button" className="n-chip" onClick={() => setEditing(r)}>
                      Modifica
                    </button>
                    <button
                      type="button"
                      className="n-chip"
                      onClick={() => {
                        if (window.confirm(`Eliminare «${r.name}»?`)) {
                          updateRules(rules.filter((x) => x.id !== r.id));
                          if (selId === r.id) setSelId('base');
                        }
                      }}
                    >
                      Elimina
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
          <button type="button" className="n-cta" onClick={() => setEditing({ id: `v${Date.now().toString(36)}`, name: 'Nuova versione', kind: 'lab', opening: true, shift: 'none', shiftBreaks: true, shiftLimit: 0 })} data-testid="lab-new">
            Nuova versione
          </button>
        </section>
      )}

      {tab === 'play' && (
        <section className="n-glass n-card">
          <h2 className="n-d">{sel.name}</h2>
          <p className="n-muted">{describeRules(sel)}</p>
          {sel.kind === 'official' ? (
            <p>Il regolamento ufficiale si gioca nell'app (GIOCA → Allenati).</p>
          ) : (
            <button type="button" className="n-cta n-cta--gold" onClick={() => setPlaying(true)} data-testid="lab-play">
              Gioca con {n} teste
            </button>
          )}
        </section>
      )}

      {tab === 'measure' && (
        <section className="lab-list">
          <div className="n-glass n-card">
            <Segmented id="lab-games" label="Partite per coppia di bot" value={String(games)} options={['20', '40', '100'].map((g) => [g, g] as [string, string])} onChange={(v) => setGames(Number(v))} />
            <div className="lab-acts">
              <button type="button" className="n-cta n-cta--gold" disabled={!!run} onClick={() => void measureMany([sel])} data-testid="lab-measure">
                Misura «{sel.name}»
              </button>
              <button type="button" className="n-cta" disabled={!!run} onClick={() => void measureMany(rules)} data-testid="lab-measure-all">
                Misura tutte ({n} teste)
              </button>
            </div>
            {sel.kind === 'official' && <p className="n-muted">Il regolamento ufficiale si misura solo con partite tra bot (al massimo 20 per coppia: i suoi bot sono lenti).</p>}
          </div>
          {measures[measureKey(sel.id, n)] ? <MeasureView m={measures[measureKey(sel.id, n)]} /> : <p className="n-muted">Nessuna misura per questa versione con {n} teste.</p>}
        </section>
      )}

      {tab === 'compare' && <CompareTable rules={rules} n={n} measures={measures} />}

      {tab === 'gen' && (
        <LabGen
          rules={rules}
          n={n}
          busy={!!run}
          onSave={(r) => {
            updateRules([...rules, r]);
            setSelId(r.id);
          }}
        />
      )}

      {editing && (
        <RuleEditor
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={(r) => {
            const exists = rules.some((x) => x.id === r.id);
            updateRules(exists ? rules.map((x) => (x.id === r.id ? r : x)) : [...rules, r]);
            setSelId(r.id);
            setEditing(null);
          }}
        />
      )}
    </main>
  );
}

export default LabScreen;
