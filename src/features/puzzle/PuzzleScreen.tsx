/**
 * Makoka del giorno: un totem a metà partita in cui tocca a te e hai una vittoria forzata. Muovi per primo contro il
 * Maestro, che gioca alla perfezione: se sbagli, ti punisce. Conta solo il primo tentativo del giorno (stelle e serie restano
 * nel browser); poi ci si può allenare quanto si vuole e vedere la soluzione, senza che nulla venga salvato.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { applyMove } from '../../domain/interlock/model';
import { dateKeyOf, fxPuzzleSolution, puzzleFor, puzzleGame, puzzleSolution, starsFor, type Puzzle } from '../../domain/interlock/puzzle';
import { applySleepMove } from '../../domain/interlock/sleep';
import { Play, type PuzzleCtx } from '../incastro/IncastroScreen';
import { Replay } from '../incastro/Replay';
import { renderShareCard } from './shareCard';
import { MButton, MIconButton } from '../incastro/ui';
import { BOT_CHARS, PLAYER_FACES, useProfile } from '../profile/profile';
import { MILESTONES } from '../../domain/progress/rules';
import { streakState } from '../../domain/progress/streak';
import { awardDaily } from '../progress/progressStore';
import { takeRequestedDay } from './dayRequest';
import { finishOfficial, lastDays, loadDays, officialSpent, startOfficial, type PuzzleDays } from './puzzleStore';

const LEVELS = ['facile', 'facile', 'media', 'media', 'difficile', 'difficile', 'esperta'];
const dayName = (key: string) => new Date(`${key}T00:00:00Z`).toLocaleDateString('it-IT', { weekday: 'short', timeZone: 'UTC' });

/** «il Sonno», «il Sonno e la Paura», «la Rabbia»… */
function fxNames(fx: NonNullable<Puzzle['fx']>): string {
  const names = [fx.sleep && 'il Sonno', fx.rage && 'la Rabbia', fx.fear && 'la Paura'].filter(Boolean) as string[];
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names.at(-1)}` : names[0] ?? '';
}

export function PuzzleScreen() {
  const { go, settings, toast } = useApp();
  const realToday = useMemo(() => dateKeyOf(), []);
  // il giorno aperto: oggi (con il tentativo ufficiale) o un giorno passato scelto dall'album (solo allenamento)
  const [today] = useState(() => takeRequestedDay() ?? realToday);
  const isPast = today !== realToday;
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [days, setDays] = useState<PuzzleDays>(loadDays);
  // la partita in corso: ufficiale (il primo del giorno) o di allenamento; `n` serve solo a ricominciare da capo
  const [run, setRun] = useState<{ kind: 'official' | 'practice'; n: number } | null>(null);
  const [result, setResult] = useState<PuzzleCtx['result']>(null);
  const [solutionOpen, setSolutionOpen] = useState(false);
  const profile = useProfile();
  const [help, setHelp] = useState(false);
  const [menu, setMenu] = useState(false);

  // il totem del giorno si calcola con il solutore: un attimo dopo aver mostrato la schermata
  useEffect(() => {
    const t = setTimeout(() => setPuzzle(puzzleFor(today)), 40);
    return () => clearTimeout(t);
  }, [today]);

  const start = useCallback(() => {
    if (!puzzle) return;
    setResult(null);
    if (!isPast && !officialSpent(days, puzzle.dateKey)) {
      setDays((d) => startOfficial(d, puzzle.dateKey)); // si registra subito: uscire a metà vale come fallito
      setRun({ kind: 'official', n: 1 });
    } else setRun((r) => ({ kind: 'practice', n: (r?.n ?? 0) + 1 }));
  }, [puzzle, days, isPast]);

  const finish = useCallback(
    (solved: boolean, used: number) => {
      if (!puzzle || !run) return;
      const official = run.kind === 'official';
      const stars = solved && official ? starsFor(1, used, puzzle.moves) : 0;
      setResult({ solved, used, stars });
      if (official) {
        const next = finishOfficial(days, puzzle.dateKey, solved, stars);
        setDays(next);
        const st = streakState(next, puzzle.dateKey);
        const a = awardDaily(puzzle.dateKey, solved, stars, st.streak, puzzle.level);
        // il Makoka del giorno è allenamento: solo esperienza, la bravura non cambia
        const xp = a.points > 0 ? `+${a.points} esperienza` : '';
        if (a.milestone) toast(`${a.milestone.name}! Cornice sbloccata${xp ? ` · ${xp}` : ''}`);
        else if (xp) toast(xp);
      }
    },
    [puzzle, run, days, toast],
  );

  const share = useCallback(async () => {
    if (!puzzle || !result) return;
    const text = `Makoka del giorno #${puzzle.id} ${'★'.repeat(result.stars)}${'☆'.repeat(3 - result.stars)} · ${result.used} ${result.used === 1 ? 'mossa' : 'mosse'}\n${window.location.origin}`;
    const sk2 = streakState(days, puzzle.dateKey);
    const blob = await renderShareCard({
      id: puzzle.id,
      dateLabel: new Date(`${puzzle.dateKey}T00:00:00Z`).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', timeZone: 'UTC' }),
      stars: result.stars,
      moves: result.used,
      blocks: puzzle.blocks,
      streak: sk2.streak,
      week: lastDays(days, puzzle.dateKey).map(({ key, result: r }) => ({ label: dayName(key).slice(0, 2), state: r?.solved ? ('ok' as const) : sk2.graceDays.includes(key) ? ('grace' as const) : ('none' as const) })),
      origin: window.location.origin,
    });
    const file = blob ? new File([blob], `makoka-${puzzle.id}.png`, { type: 'image/png' }) : null;
    if (file && navigator.canShare?.({ files: [file] })) {
      void navigator.share({ files: [file], text }).catch(() => undefined);
      return;
    }
    if (typeof navigator.share === 'function') {
      void navigator.share({ text }).catch(() => undefined);
      return;
    }
    if (file) {
      // niente foglio di condivisione (computer): si scarica la cartolina
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast('Cartolina salvata');
      return;
    }
    void navigator.clipboard?.writeText(text).then(() => toast('Risultato copiato'), () => toast('Non riesco a copiare'));
  }, [puzzle, result, days, toast]);

  const game0 = useMemo(() => (puzzle ? puzzleGame(puzzle) : null), [puzzle]);
  // la soluzione si calcola solo quando serve (con gli effetti il solutore impiega qualche istante)
  const solution = useMemo(
    () => (solutionOpen && puzzle && game0 ? (puzzle.fx ? fxPuzzleSolution(puzzle).reduce(applySleepMove, game0) : puzzleSolution(puzzle.o).reduce(applyMove, game0)) : null),
    [solutionOpen, puzzle, game0],
  );

  const solutionView =
    solutionOpen && game0 && solution ? (
      <div style={{ position: 'fixed', inset: 0, zIndex: 80 }} data-testid="puzzle-solution-view">
        <Replay
          initial={game0}
          final={solution}
          seats={[
            { name: profile.nick, src: PLAYER_FACES[profile.face].src },
            { name: BOT_CHARS[3].name, src: BOT_CHARS[3].src },
          ]}
          reduced={settings.animationSpeed === 'instant'}
          stepMs={240}
          onClose={() => setSolutionOpen(false)}
        />
      </div>
    ) : null;

  if (puzzle && run && game0) {
    const ctx: PuzzleCtx = {
      moves: puzzle.moves,
      strict: !!puzzle.fx,
      practice: run.kind === 'practice',
      result,
      onFinish: finish,
      onRetry: () => (setResult(null), setRun((r) => ({ kind: 'practice', n: (r?.n ?? 0) + 1 }))),
      onShare: share,
      onSolution: () => setSolutionOpen(true),
    };
    return (
      <>
      <Play
        key={`${run.kind}-${run.n}`}
        game0={game0}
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
      {solutionView}
      </>
    );
  }

  const today0 = days[today];
  const spent = isPast || officialSpent(days, today);
  const sk = streakState(days, realToday);
  const streak = sk.streak;
  const nextMilestone = MILESTONES.find((m) => sk.best < m.days) ?? null;
  return (
    <main className="mscreen" data-testid="puzzle">
      {solutionView}
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(7,14,26,.6)' }} />
      <div className="mtop">
        <MIconButton icon="back" label="Indietro" onClick={() => go('home')} data-testid="puzzle-back" />
        <span className="mpill">Makoka del giorno</span>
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
              {puzzle.fx ? (
                <p className="pz__sub" data-testid="puzzle-fx">
                  Enigma con effetti: hai {fxNames(puzzle.fx)}, il Maestro nessuno. Con le sole rotazioni non ce la fai: vinci entro {puzzle.moves} mosse o l'enigma non è risolto.
                </p>
              ) : (
                <p className="pz__sub">Tocca a te. Il Maestro gioca alla perfezione: se sbagli, ti punisce.</p>
              )}
              <div className="pz__level" aria-label={`Livello ${LEVELS[puzzle.level - 1]}`}>
                {Array.from({ length: 7 }, (_, i) => (
                  <i key={i} className={i < puzzle.level ? 'on' : ''} />
                ))}
                <span>{LEVELS[puzzle.level - 1]}</span>
              </div>
              {spent ? (
                <>
                  <p className={today0?.solved ? 'pz__done' : 'pz__sub'} data-testid={today0?.solved ? 'puzzle-solved' : 'puzzle-failed'}>
                    {today0?.solved ? `Tentativo ufficiale: risolto ${'★'.repeat(today0.stars)}${'☆'.repeat(3 - today0.stars)}` : isPast && !today0 ? 'Giorno non giocato' : isPast ? 'Tentativo ufficiale di quel giorno: non riuscito' : 'Tentativo ufficiale di oggi: non riuscito'}
                  </p>
                  <MButton tone="pri" onClick={start} data-testid="puzzle-start" style={{ fontSize: '1.3rem' }}>
                    Allenati
                  </MButton>
                  <p className="pz__sub">{isPast ? 'Giorno passato: ci si allena senza stelle né punti.' : "L'allenamento non viene salvato."}</p>
                  <button type="button" className="pz__link" onClick={() => setSolutionOpen(true)} data-testid="puzzle-solution-btn">
                    Vedi la soluzione
                  </button>
                  <button type="button" className="pz__link" onClick={() => go('album')} data-testid="puzzle-album">
                    Album delle stelle
                  </button>
                </>
              ) : (
                <>
                  <MButton tone="pri" onClick={start} data-testid="puzzle-start" style={{ fontSize: '1.3rem' }}>
                    Inizia
                  </MButton>
                  <p className="pz__sub" data-testid="puzzle-once">Hai un solo tentativo ufficiale al giorno: conta il primo. Se esci prima della fine, vale come fallito. Poi potrai allenarti e vedere la soluzione.</p>
                  <button type="button" className="pz__link" onClick={() => go('album')} data-testid="puzzle-album">
                    Album delle stelle
                  </button>
                </>
              )}
              <div className="pz__week" aria-label="Ultimi sette giorni">
                {lastDays(days, realToday).map(({ key, result: r }) => (
                  <span key={key} className={`pz__day${r?.solved ? ' ok' : r ? ' tried' : ''}${sk.graceDays.includes(key) ? ' grace' : ''}${key === realToday ? ' today' : ''}`} title={key}>
                    <b>{dayName(key).slice(0, 2)}</b>
                    <i>{r?.solved ? '★' : sk.graceDays.includes(key) ? '◇' : r ? '·' : ''}</i>
                  </span>
                ))}
              </div>
              <p className="pz__streak" data-testid="puzzle-streak">
                Serie: <b>{streak}</b> {streak === 1 ? 'giorno' : 'giorni'}
                {sk.graces > 0 && <span data-testid="puzzle-graces"> · {sk.graces} {sk.graces === 1 ? 'giorno di grazia' : 'giorni di grazia'}</span>}
              </p>
              {nextMilestone && (
                <p className="pz__sub" data-testid="puzzle-next-ms">
                  Prossimo traguardo: {nextMilestone.days} giorni ({nextMilestone.name}, cornice per il profilo).
                </p>
              )}
            </>
          ) : (
            <div className="onl__wait" role="status">
              <span className="onl__spin" aria-hidden />
              <b>Preparo il Makoka del giorno…</b>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
