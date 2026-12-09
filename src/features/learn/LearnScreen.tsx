/**
 * «Come si gioca»: quattro partite vere, ognuna aggiunge una regola (livelli in `levels.ts`). Si parte da un breve spiegone, poi si gioca
 * contro uno spirito con Luna Grigia che guida; a fine partita si passa al livello dopo o si rigioca. Si può rifare qualunque livello.
 */
import { useState } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { NIcon } from '../../components/night';
import { createGame, type IState } from '../../domain/interlock/model';
import { withRounds } from '../../domain/interlock/sleep';
import { Play, testStart, type Series } from '../incastro/IncastroScreen';
import { BOT_CHARS, Face } from '../profile/profile';
import { LEVELS, type Level } from './levels';
import { takeIntro } from './intro';
import { Rulebook } from './Rulebook';

type View = { t: 'path' } | { t: 'explain'; n: number; i: number } | { t: 'play'; n: number };

export function LearnScreen() {
  const { go, back, settings, updateSettings } = useApp();
  const [view, setView] = useState<View>({ t: 'path' });
  const [rules, setRules] = useState(false);
  const [intro] = useState(takeIntro);
  const leave = () => (intro ? go('home') : back());
  const done = settings.learnDone;
  const open = Math.min(4, Math.max(1, settings.learnOpen));
  const levelOf = (n: number): Level => LEVELS[n - 1];
  const win = (n: number) => updateSettings({ learnDone: done.includes(n) ? done : [...done, n], learnOpen: Math.max(open, Math.min(4, n + 1)), tutorialSeen: true });
  const unlock = (n: number) => updateSettings({ learnOpen: Math.max(open, Math.min(4, n)), tutorialSeen: true });

  if (view.t === 'play') {
    const level = levelOf(view.n);
    return (
      <LevelPlay
        key={level.n}
        level={level}
        onWin={() => win(level.n)}
        onNext={() => {
          unlock(level.n + 1);
          setView({ t: 'explain', n: level.n + 1, i: 0 });
        }}
        onBack={() => setView({ t: 'path' })}
        onFree={() => go('incastro')}
      />
    );
  }

  const first = LEVELS.find((l) => !done.includes(l.n))?.n ?? 4;
  const body =
    view.t === 'explain' ? (
      <Explain level={levelOf(view.n)} i={view.i} onStep={(i) => setView({ t: 'explain', n: view.n, i })} onPlay={() => setView({ t: 'play', n: view.n })} onBack={() => setView({ t: 'path' })} />
    ) : (
      <>
        <header className="n-phead">
          <button type="button" className="n-round" aria-label="Indietro" onClick={leave} data-testid="learn-back">
            <span style={{ display: 'flex', transform: 'scaleX(-1)' }}>
              <NIcon name="chev" size={20} stroke={2.8} />
            </span>
          </button>
          <div>
            <h1 className="n-d">Come si gioca</h1>
            <p className="n-muted">Impari giocando: quattro partite, ognuna aggiunge una regola. Si può rifare qualunque livello.</p>
          </div>
        </header>
        <div className="lv-list" data-testid="learn-levels">
          {LEVELS.map((l) => {
            const locked = l.n > open;
            const state = done.includes(l.n) ? 'Fatto' : locked ? 'Si sblocca dopo' : 'Da fare';
            return (
              <button key={l.n} type="button" className={`lv-card n-glass${done.includes(l.n) ? ' is-done' : ''}`} disabled={locked} onClick={() => setView({ t: 'explain', n: l.n, i: 0 })} data-testid={`level-${l.n}`} data-state={state}>
                <span className="lv-card__n n-d">{l.n}</span>
                <span className="lv-card__txt">
                  <b>{l.title}</b>
                  <small>{l.rules}</small>
                  <small>{l.goal}</small>
                </span>
                <span className="lv-card__state">{state}</span>
              </button>
            );
          })}
        </div>
        <button type="button" className="n-cta" disabled={first > open} onClick={() => setView({ t: 'explain', n: first, i: 0 })} data-testid="learn-continue">
          <NIcon name="play" size={22} />
          {done.length === 0 ? 'COMINCIA DAL LIVELLO 1' : done.length === 4 ? 'RIGIOCA DAL LIVELLO 1' : `CONTINUA DAL LIVELLO ${first}`}
        </button>
        <button type="button" className="n-link" onClick={() => setRules(true)} data-testid="learn-rules">
          Regolamento completo
          <NIcon name="chev" size={14} stroke={2.6} />
        </button>
      </>
    );
  return (
    <main className="mscreen" data-testid="learn" data-view={view.t}>
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(4,12,16,.78)' }} />
      <div className="n-page n-train">
        <div className="n-page__in lv-page">{body}</div>
      </div>
      {rules && <Rulebook onClose={() => setRules(false)} />}
    </main>
  );
}

/** La breve spiegazione prima della partita: i concetti del livello, poi «Gioca». */
function Explain({ level, i, onStep, onPlay, onBack }: { level: Level; i: number; onStep: (i: number) => void; onPlay: () => void; onBack: () => void }) {
  const page = level.explain[i];
  const lastPage = i === level.explain.length - 1;
  return (
    <section className="lv-explain" data-testid="learn-explain" data-level={level.n} data-page={i}>
      <header className="n-phead">
        <button type="button" className="n-round" aria-label={i > 0 ? 'Indietro' : 'Torna ai livelli'} onClick={() => (i > 0 ? onStep(i - 1) : onBack())} data-testid="explain-back">
          <span style={{ display: 'flex', transform: 'scaleX(-1)' }}>
            <NIcon name="chev" size={20} stroke={2.8} />
          </span>
        </button>
        <div>
          <p className="n-muted">
            Livello {level.n} di 4 · {level.title}
          </p>
          <h1 className="n-d">{page.title}</h1>
        </div>
      </header>
      <div className="lv-luna n-glass">
        <Face src={BOT_CHARS[3].src} size={46} />
        <ul>
          {page.lines.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
      <button type="button" className="n-cta" onClick={lastPage ? onPlay : () => onStep(i + 1)} data-testid={lastPage ? 'explain-play' : 'explain-next'}>
        <NIcon name="play" size={22} />
        {lastPage ? `GIOCA IL LIVELLO ${level.n}` : 'AVANTI'}
      </button>
    </section>
  );
}

interface Run {
  game: IState;
  seed: number;
  id: number;
  series: Series;
}
const makeRun = (level: Level, id: number): Run => {
  const seed = (Math.random() * 2 ** 32) >>> 0;
  // livelli 1-3: comincia chi gioca (l'apertura la vede subito); al 4 si estrae a sorte come in una partita vera
  const forced = testStart(); // (solo per i test: una partita già oltre l'apertura, da questa posizione)
  const g = withRounds(createGame(seed, level.lune ? undefined : 0, forced ? forced.length : level.heads, false), level.lune ? 2 : 1, level.magie, level.volo);
  const game = forced ? { ...g, o: forced, turn: 2, sleep: { ...g.sleep!, open: forced.map(() => 1) } } : g;
  return { game, seed, id, series: { fmt: 'single', wins: [0, 0], game: 1, loser: null, done: false } };
};

/** La partita di un livello: la stessa di Allenamento, con le regole del livello e Luna Grigia che guida. */
function LevelPlay({ level, onWin, onNext, onBack, onFree }: { level: Level; onWin: () => void; onNext: () => void; onBack: () => void; onFree: () => void }) {
  const { settings } = useApp();
  const [run, setRun] = useState(() => makeRun(level, 1));
  const [help, setHelp] = useState(false);
  const [menu, setMenu] = useState(false);
  const retry = () => setRun((r) => makeRun(level, r.id + 1));
  const over = (winner: 0 | 1) => {
    setRun((r) => ({ ...r, series: { ...r.series, wins: winner === 0 ? [1, 0] : [0, 1], done: true, loser: winner === 0 ? 1 : 0 } }));
    if (winner === 0) onWin();
  };
  return (
    <Play
      key={run.id}
      game0={run.game}
      seed={run.seed}
      opp={level.bot}
      series={run.series}
      onGameOver={over}
      onNext={onNext}
      onRestart={retry}
      onChange={onBack}
      onHome={onBack}
      help={help}
      setHelp={setHelp}
      menu={menu}
      setMenu={setMenu}
      settings={settings}
      pie={false}
      limit={0}
      lesson={{ level, onNext, onRetry: retry, onBack, onFree }}
    />
  );
}
