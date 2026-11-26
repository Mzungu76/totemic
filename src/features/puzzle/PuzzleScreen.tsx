/**
 * Puzzle del giorno: un totem a metà partita in cui tocca a te e hai una vittoria forzata. Muovi per primo contro il
 * Maestro, che gioca alla perfezione: se sbagli, ti punisce. Stelle e serie di giorni restano nel browser.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { createGameFrom } from '../../domain/interlock/model';
import { dateKeyOf, puzzleFor, starsFor, type Puzzle } from '../../domain/interlock/puzzle';
import { Play, type PuzzleCtx } from '../incastro/IncastroScreen';
import { MButton, MIconButton } from '../incastro/ui';
import { lastDays, loadDays, recordTry, streakOf, type PuzzleDays } from './puzzleStore';

const LEVELS = ['facile', 'facile', 'media', 'media', 'difficile', 'difficile', 'esperta'];
const dayName = (key: string) => new Date(`${key}T00:00:00Z`).toLocaleDateString('it-IT', { weekday: 'short', timeZone: 'UTC' });

export function PuzzleScreen() {
  const { go, settings, toast } = useApp();
  const today = useMemo(() => dateKeyOf(), []);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [days, setDays] = useState<PuzzleDays>(loadDays);
  const [attempt, setAttempt] = useState<number | null>(null);
  const [result, setResult] = useState<PuzzleCtx['result']>(null);
  const [help, setHelp] = useState(false);
  const [menu, setMenu] = useState(false);

  // il totem del giorno si calcola con il solutore: un attimo dopo aver mostrato la schermata
  useEffect(() => {
    const t = setTimeout(() => setPuzzle(puzzleFor(today)), 40);
    return () => clearTimeout(t);
  }, [today]);

  const finish = useCallback(
    (solved: boolean, used: number) => {
      if (!puzzle || attempt === null) return;
      const stars = solved ? starsFor(attempt, used, puzzle.moves) : 0;
      setResult({ solved, used, stars });
      setDays((d) => recordTry(d, puzzle.dateKey, solved, stars));
    },
    [puzzle, attempt],
  );

  const share = useCallback(() => {
    if (!puzzle || !result) return;
    const text = `Makoka · Puzzle #${puzzle.id} ${'★'.repeat(result.stars)}${'☆'.repeat(3 - result.stars)} (${attempt} ${attempt === 1 ? 'tentativo' : 'tentativi'}) ${window.location.origin}`;
    if (typeof navigator.share === 'function') void navigator.share({ text }).catch(() => undefined);
    else void navigator.clipboard?.writeText(text).then(() => toast('Risultato copiato'), () => toast('Non riesco a copiare'));
  }, [puzzle, result, attempt, toast]);

  if (puzzle && attempt !== null) {
    const ctx: PuzzleCtx = {
      moves: puzzle.moves,
      attempt,
      result,
      onFinish: finish,
      onRetry: () => (setResult(null), setAttempt((a) => (a ?? 0) + 1)),
      onShare: share,
    };
    return (
      <Play
        key={attempt}
        game0={{ ...createGameFrom(puzzle.o, 0), turn: 1 }}
        seed={puzzle.id}
        opp={3}
        series={{ fmt: 'single', wins: [0, 0], game: 1, loser: null, done: false }}
        onGameOver={() => undefined}
        onNext={() => undefined}
        onRestart={() => undefined}
        onChange={() => go('home')}
        onHome={() => go('home')}
        help={help}
        setHelp={setHelp}
        menu={menu}
        setMenu={setMenu}
        settings={settings}
        puzzle={ctx}
      />
    );
  }

  const today0 = days[today];
  const streak = streakOf(days, today);
  return (
    <main className="mscreen" data-testid="puzzle">
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(7,14,26,.6)' }} />
      <div className="mtop">
        <MIconButton icon="back" label="Indietro" onClick={() => go('home')} data-testid="puzzle-back" />
        <span className="mpill">Puzzle del giorno</span>
        <span style={{ width: 40 }} aria-hidden />
      </div>
      <div className="mscroll" style={{ zIndex: 10 }}>
        <div className="mpanel mcol pz" style={{ padding: '16px 14px' }}>
          {puzzle ? (
            <>
              <div className="pz__no">
                N° {puzzle.id} · {new Date(`${puzzle.dateKey}T00:00:00Z`).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', timeZone: 'UTC' })}
              </div>
              <h1 className="pz__goal" data-testid="puzzle-goal">
                Allinea il totem in <b>{puzzle.moves}</b> {puzzle.moves === 1 ? 'mossa' : 'mosse'}
              </h1>
              <p className="pz__sub">Tocca a te. Il Maestro gioca alla perfezione: se sbagli, ti punisce.</p>
              <div className="pz__level" aria-label={`Livello ${LEVELS[puzzle.level - 1]}`}>
                {Array.from({ length: 7 }, (_, i) => (
                  <i key={i} className={i < puzzle.level ? 'on' : ''} />
                ))}
                <span>{LEVELS[puzzle.level - 1]}</span>
              </div>
              {today0?.solved && (
                <p className="pz__done" data-testid="puzzle-solved">
                  Già risolto {'★'.repeat(today0.stars)}
                  {'☆'.repeat(3 - today0.stars)} · puoi rigiocarlo
                </p>
              )}
              <MButton tone="pri" onClick={() => (setResult(null), setAttempt(1))} data-testid="puzzle-start" style={{ fontSize: '1.3rem' }}>
                {today0?.solved ? 'Rigioca' : today0?.tries ? 'Riprova' : 'Inizia'}
              </MButton>
              <div className="pz__week" aria-label="Ultimi sette giorni">
                {lastDays(days, today).map(({ key, result: r }) => (
                  <span key={key} className={`pz__day${r?.solved ? ' ok' : r ? ' tried' : ''}${key === today ? ' today' : ''}`} title={key}>
                    <b>{dayName(key).slice(0, 2)}</b>
                    <i>{r?.solved ? '★' : r ? '·' : ''}</i>
                  </span>
                ))}
              </div>
              <p className="pz__streak" data-testid="puzzle-streak">
                Serie: <b>{streak}</b> {streak === 1 ? 'giorno' : 'giorni'}
              </p>
            </>
          ) : (
            <div className="onl__wait" role="status">
              <span className="onl__spin" aria-hidden />
              <b>Preparo il puzzle…</b>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
