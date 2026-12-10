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
import { NIcon, Sheet, TabBar } from '../../components/night';
import { totemFor } from '../../domain/model/constants';
import voloEagle from '../../assets/effects/volo-eagle.webp';
import { TotemPreview } from '../incastro/Tile';
import { PlaySheet } from '../home/PlaySheet';
import { FxIcons, MonthCal } from './MonthCal';
import { BOT_CHARS, PLAYER_FACES, useProfile } from '../profile/profile';
import { MILESTONES } from '../../domain/progress/rules';
import { streakState } from '../../domain/progress/streak';
import { awardDaily } from '../progress/progressStore';
import { takeRequestedDay } from './dayRequest';
import { readJSON, writeJSON } from '../../services/localStorage';
import { finishOfficial, lastDays, loadDays, officialSpent, startOfficial, type PuzzleDays } from './puzzleStore';

const FX_NAME = { sleep: 'Sonno', rage: 'Rabbia', fear: 'Paura' } as const;
const order = (n: number) => totemFor(n);
const LEVELS = ['facile', 'facile', 'media', 'media', 'difficile', 'difficile', 'esperta'];
const dayName = (key: string) => new Date(`${key}T00:00:00Z`).toLocaleDateString('it-IT', { weekday: 'short', timeZone: 'UTC' });

/** «il Sonno», «il Sonno e la Rabbia», «la Rabbia» (la Paura resta solo per i dati vecchi). */
const PUZZLE_CACHE_KEY = 'totem.puzzleCache.v1';
/**
 * L'enigma di un giorno, ricordato una volta calcolato (gli ultimi 30 giorni). Il generatore è deterministico, ma una nuova versione dell'app
 * può cambiarlo da una certa data: con la memoria chi ha già visto l'enigma di un giorno ritrova quello, anche nella soluzione, dopo un
 * aggiornamento. La memoria evita anche l'attesa del calcolo. Non cambiare la chiave: si perderebbero gli enigmi già visti.
 */
function cachedPuzzle(dateKey: string): Puzzle {
  const cache = readJSON<Record<string, Puzzle>>(PUZZLE_CACHE_KEY, {});
  const hit = cache[dateKey];
  if (hit && Array.isArray(hit.o) && hit.dateKey === dateKey) return hit;
  const p = puzzleFor(dateKey);
  const keep = Object.keys(cache).sort().slice(-29);
  writeJSON(PUZZLE_CACHE_KEY, { ...Object.fromEntries(keep.map((k) => [k, cache[k]])), [dateKey]: p });
  return p;
}

function fxNames(fx: NonNullable<Puzzle['fx']>): string {
  const names = [fx.sleep && 'il Sonno', fx.rage && 'la Rabbia', fx.fear && 'la Paura'].filter(Boolean) as string[];
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} e ${names.at(-1)}` : names[0] ?? '';
}

export function PuzzleScreen() {
  const { go, settings, toast } = useApp();
  const realToday = useMemo(() => dateKeyOf(), []);
  // il giorno aperto: oggi (con il tentativo ufficiale) o un giorno passato scelto dall'album (solo allenamento)
  const [today, setToday] = useState(() => takeRequestedDay() ?? realToday);
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [play, setPlay] = useState(false);
  const [how, setHow] = useState(false);
  const pick = (k: string) => {
    if (k === today) return;
    setPuzzle(null);
    setToday(k);
  };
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

  // il totem del giorno si calcola con il solutore: un attimo dopo aver mostrato la schermata (e si ricorda: con il Volo ci vuole un po')
  useEffect(() => {
    const t = setTimeout(() => setPuzzle(cachedPuzzle(today)), 40);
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
    () => (solutionOpen && puzzle && game0 ? (puzzle.fx || puzzle.volo ? fxPuzzleSolution(puzzle).reduce(applySleepMove, game0) : puzzleSolution(puzzle.o).reduce(applyMove, game0)) : null),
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
  const nextMilestone = MILESTONES.find((m) => Math.max(sk.best, streak) < m.days) ?? null;
  const prevDays = [...MILESTONES].reverse().find((m) => streak >= m.days)?.days ?? 0;
  const fxKinds = puzzle?.fx ? (['sleep', 'rage', 'fear'] as const).filter((k) => puzzle.fx![k]) : [];
  const dateLabel = new Date(`${today}T00:00:00Z`).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const playedToday = !!days[realToday]?.solved;
  return (
    <main className="mscreen" data-testid="puzzle">
      {solutionView}
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(4,12,16,.72)' }} />
      <div className="n-page n-daily">
        <div className="n-page__in">
          <header className="n-phead">
            <div>
              <h1 className="n-d">Makoka del giorno</h1>
            </div>
            <button type="button" className="n-round" aria-label="Come funziona" onClick={() => setHow(true)} data-testid="puzzle-how">
              <NIcon name="help" size={20} stroke={2.6} />
            </button>
          </header>

          <section className="n-day n-glass n-glass--hi" aria-label="L'enigma del giorno">
            {puzzle ? (
              <>
                <TotemPreview
                  className="n-day__preview"
                  width={80}
                  heads={[...puzzle.o].map((o, pos) => ({ o, animal: order(puzzle.blocks)[puzzle.perm?.[pos] ?? pos] }))}
                />
                <div className="n-day__info">
                  <span className="n-lbl">
                    {dateLabel} · N° {puzzle.id}
                  </span>
                  <span className="n-day__kind">
                    {fxKinds.length ? (
                      <>
                        <FxIcons fx={puzzle.fx!} size={28} />
                        <b className="n-d">{fxKinds.map((k) => FX_NAME[k]).join(' e ')}</b>
                      </>
                    ) : (
                      <b className="n-d">Classico</b>
                    )}
                  </span>
                  <span className="n-day__goal" data-testid="puzzle-goal">
                    Vinci in <b>{puzzle.moves}</b> {puzzle.moves === 1 ? 'mossa' : 'mosse'}
                  </span>
                  <span className="n-day__lvl" aria-label={`Livello ${LEVELS[puzzle.level - 1]}`}>
                    {Array.from({ length: 7 }, (_, i) => (
                      <i key={i} className={i < puzzle.level ? 'on' : ''} />
                    ))}
                    <small>{LEVELS[puzzle.level - 1]}</small>
                  </span>
                </div>
                {(puzzle.fx || puzzle.volo) && (
                  <ul className="n-day__rules">
                    {puzzle.fx && (
                      <li data-testid="puzzle-fx">
                        <FxIcons fx={puzzle.fx} size={26} />
                        <span>Hai {fxNames(puzzle.fx)}, Luna Grigia nessuna. Senza Magie non si vince.</span>
                      </li>
                    )}
                    {puzzle.volo && (
                      <li data-testid="puzzle-volo">
                        <img src={voloEagle} alt="" width={26} height={26} />
                        <span>Si vola: aquila e gufo non allineati possono scendere al posto di una mossa.</span>
                      </li>
                    )}
                  </ul>
                )}
                {spent && (
                  <p className={`n-day__state${today0?.solved ? ' ok' : ''}`} data-testid={today0?.solved ? 'puzzle-solved' : 'puzzle-failed'}>
                    {today0?.solved ? (
                      <>
                        <b>Risolto</b> <span className="n-day__stars">{'★'.repeat(today0.stars)}{'☆'.repeat(3 - today0.stars)}</span>
                      </>
                    ) : isPast && !today0 ? (
                      'Giorno non giocato: si recupera in allenamento'
                    ) : isPast ? (
                      'Quel giorno non è andata'
                    ) : (
                      <>
                        <b>Oggi non è andata</b> <span>Domani ci riprovi</span>
                      </>
                    )}
                  </p>
                )}
                {spent ? (
                  <div className="n-day__actions">
                    <button type="button" className="n-cta n-cta--soft" onClick={start} data-testid="puzzle-start">
                      <NIcon name="play" size={20} />
                      Allenati
                    </button>
                    <button type="button" className="n-cta n-cta--soft" onClick={() => setSolutionOpen(true)} data-testid="puzzle-solution-btn">
                      Soluzione
                    </button>
                  </div>
                ) : (
                  <>
                    <button type="button" className="n-cta n-day__go" onClick={start} data-testid="puzzle-start">
                      <NIcon name="play" size={22} />
                      GIOCA
                    </button>
                    <p className="n-day__note" data-testid="puzzle-once">
                      Un solo tentativo ufficiale al giorno: conta il primo, e uscire a metà vale come fallito.
                    </p>
                  </>
                )}
                {isPast && (
                  <button type="button" className="n-link n-day__link" onClick={() => pick(realToday)} data-testid="puzzle-today">
                    Torna a oggi
                    <NIcon name="chev" size={14} stroke={2.6} />
                  </button>
                )}
              </>
            ) : (
              <div className="n-day__wait" role="status">
                <span className="onl__spin" aria-hidden />
                <b>Preparo il Makoka del giorno…</b>
              </div>
            )}
          </section>

          <section className="n-streak n-glass" aria-label="Serie di giorni">
            <span className="n-streak__ico" aria-hidden>
              <svg viewBox="0 0 24 24" width={30} height={30}>
                <path d="M12 2c1 3.500-1.500 5-1.500 8 0 1.500 1 2.500 2 2.500 1.500 0 2-1.200 2-2.500 2 1.500 3.500 4 3.500 6.500A6 6 0 0 1 6 16.500C6 11 12 8 12 2z" fill={streak > 0 ? '#ef5b3f' : 'rgba(251,241,220,.25)'} stroke="#1d130d" strokeWidth={1.6} strokeLinejoin="round" />
              </svg>
            </span>
            <span className="n-streak__txt">
              <span className="n-streak__row" data-testid="puzzle-streak">
                <b className="n-d">{streak}</b> {streak === 1 ? 'giorno di fila' : 'giorni di fila'}
                {sk.graces > 0 && (
                  <span className="n-streak__grace" data-testid="puzzle-graces" title="Giorni di grazia: coprono un giorno saltato">
                    {'◇'.repeat(sk.graces)} <span className="sr-only">{sk.graces === 1 ? 'giorno di grazia' : 'giorni di grazia'}</span>
                  </span>
                )}
              </span>
              {nextMilestone && (
                <>
                  <span className="n-streak__bar" aria-hidden>
                    <i style={{ width: `${Math.min(100, Math.round(((streak - prevDays) / Math.max(1, nextMilestone.days - prevDays)) * 100))}%`, background: nextMilestone.color }} />
                  </span>
                  <small className="n-muted" data-testid="puzzle-next-ms">
                    {playedToday ? 'Domani' : 'Oggi'}: {streak + 1} {streak + 1 === 1 ? 'giorno' : 'giorni'} · a {nextMilestone.days} la cornice {nextMilestone.name}
                  </small>
                </>
              )}
            </span>
          </section>

          <div className="n-card n-glass">
            <MonthCal month={month} days={days} today={realToday} selected={today} onMonth={setMonth} onPick={pick} />
          </div>
          <button type="button" className="n-link" onClick={() => go('album')} data-testid="puzzle-album">
            Album delle stelle
            <NIcon name="chev" size={14} stroke={2.6} />
          </button>
        </div>
      </div>
      <TabBar active="puzzle" onPlay={() => setPlay(true)} />
      {play && <PlaySheet onClose={() => setPlay(false)} />}
      {how && (
        <Sheet title="Come funziona" onClose={() => setHow(false)} testid="puzzle-how-sheet">
          <ul className="n-how">
            <li>Ogni giorno un totem a metà partita: tocca a te e c’è una vittoria sicura. Luna Grigia risponde alla perfezione.</li>
            <li>Conta solo il primo tentativo: le stelle dipendono dalle mosse. Uscire a metà vale come fallito.</li>
            <li>Martedì, giovedì, venerdì e sabato l’enigma ha le Magie: senza non si vince.</li>
            <li>Ogni giorno risolto allunga la serie; ogni 7 giorni di fila guadagni un giorno di grazia, che copre un giorno saltato.</li>
            <li>I giorni passati si recuperano in allenamento, senza stelle né punti.</li>
          </ul>
        </Sheet>
      )}
    </main>
  );
}
