/**
 * «Rivedi»: la partita appena giocata, mossa per mossa. Una barra con un segno per mossa (colore = chi ha giocato), frecce e
 * Play; con «Analisi» ogni segno dice se la mossa era vincente (★), neutra (·) o l'errore che ha perso la partita (!), grazie
 * al solutore esatto del motore.
 */
import { useEffect, useMemo, useState } from 'react';
import { ANIMAL_NAMES_IT, totemFor, withArticle } from '../../domain/model/constants';
import { locksFromOrientations } from '../../domain/rules/kernel';
import { applyMove, groupFor, inCaos, maxStepsFor, mustWin, winningMoves, type IMove, type IState } from '../../domain/interlock/model';
import { caosMustWin, caosWinningMoves } from '../../domain/interlock/caosBot';
import { animalAt, applySleepMove, groupAt, horizonVerdict, inOpening, openTurns, sleepGroupInfo, sleepLocked, sleepMaxSteps, sleepMoves, sleepMustWin, stateLocks } from '../../domain/interlock/sleep';
import { lapsMoveValue, lapsSolve, progressOfState } from '../../domain/interlock/laps';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import { totemBlocks } from './totemBlocks';
import { Face } from '../profile/profile';
import { SpiritRing } from './SpiritRing';
import { Seats, type SeatInfo } from './Seats';
import { TurnStage } from './TurnStage';
import { useTweenedPositions, useTweenedAngles } from './motion';
import { MIconButton } from './ui';

type Verdict = 'win' | 'ok' | 'err';
/** Con la Rabbia non c'è il solutore esatto: le mosse si giudicano con una ricerca limitata a questo numero di mezzi turni. */
const RAGE_VERDICT_DEPTH = 7;

const stepsText = (n: number) => `${n} ${n === 1 ? 'scatto' : 'scatti'}`;
const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, k) => lo + k);

/** Il gruppo che si muove (con o senza Sonno, dove chi dorme può stare in mezzo). */
function grpOf(st: IState, pos: number) {
  if (st.sleep?.laps) {
    const g = groupAt(st, pos);
    return g ? { lo: g.lo, hi: g.hi, members: g.members, below: g.below, above: g.above } : null;
  }
  if (st.sleep && inOpening(st)) {
    // apertura della variante da torneo: una testa gira da sola
    const o = st.o;
    return { lo: pos, hi: pos, members: [pos], below: pos > 0 ? (o[pos - 1] - o[pos] + 6) % 6 : (6 - o[0]) % 6, above: pos < o.length - 1 ? (o[pos + 1] - o[pos] + 6) % 6 : Infinity };
  }
  if (st.sleep) {
    const g = sleepGroupInfo(st.o, st.sleep.sleeper, pos);
    return g ? { lo: g.lo, hi: g.hi, members: g.members, below: g.below, above: g.above } : null;
  }
  const g = groupFor(st, pos);
  return { lo: g.lo, hi: g.hi, members: range(g.lo, g.hi), below: g.below, above: g.above };
}
const maxOf = (st: IState, pos: number) => (st.sleep ? sleepMaxSteps(st, pos) : maxStepsFor(st, pos));
const mustWinAt = (st: IState) => (st.sleep ? sleepMustWin(st) : st.caos ? caosMustWin(st.o, !inCaos(st)) : mustWin(st.o));
const stepOn = (st: IState, m: IMove) => (st.sleep ? applySleepMove(st, m) : applyMove(st, m));
const winningAt = (st: IState): IMove[] =>
  st.caos
    ? caosWinningMoves(st)
    : st.sleep
    ? sleepMoves(st).filter((m) => {
        const n = applySleepMove(st, m);
        return n.over || !sleepMustWin(n);
      })
    : winningMoves(st.o);

interface Props {
  /** Stato iniziale (prima della prima mossa) e partita finita con il registro delle mosse. */
  initial: IState;
  final: IState;
  seats: [SeatInfo, SeatInfo];
  reduced: boolean;
  stepMs: number;
  onClose: () => void;
}

export function Replay({ initial, final, seats, reduced, stepMs, onClose }: Props) {
  const n = initial.o.length;
  const order = useMemo(() => totemFor(n), [n]);
  const base0 = useMemo(() => range(0, n - 1), [n]);

  // gli stati dopo ogni mossa, rigiocando il registro dall'inizio, e il giudizio su ciascuna mossa
  const { states, verdicts } = useMemo(() => {
    const st: IState[] = [initial];
    const vd: Verdict[] = [];
    let s = initial;
    final.log.forEach((e, i) => {
      if (initial.sleep?.laps && !e.timeout) {
        // Due giri e Speed: giudizio esatto (a 6 teste il solutore impiega qualche secondo: lì nessun giudizio); Mix: nessun giudizio
        if (n >= 6 || initial.sleep.mix || initial.sleep.sfx) vd.push('ok'); // Speed con effetti: nessun giudizio
        else {
          const c = progressOfState(s);
          const speed = !!initial.sleep.speed;
          const winning = lapsSolve(c, speed).win;
          vd.push(winning ? (lapsMoveValue(c, e.move, speed).win ? 'win' : 'err') : 'ok');
        }
      } else if (e.timeout || inOpening(s) || initial.sleep?.v2) vd.push('ok'); // in Caos e nella versione torneo 2 non c'è un giudizio: il solutore esatto è quello del gioco normale
      else if (initial.sleep?.rage) {
        // ricerca limitata: «vincente» = forza la vittoria entro l'orizzonte; «errore» = manca una vittoria forzata o ne regala una all'avversario
        const v = horizonVerdict(s, e.move, RAGE_VERDICT_DEPTH);
        vd.push(i === 0 && v === 'err' ? 'ok' : v); // la prima mossa ha il limite di uno scatto
      }
      else {
        const winning = mustWinAt(s);
        const played = winningAt(s).some((m) => m.pos === e.move.pos && m.steps === e.move.steps && !!m.then === !!e.move.then);
        // la prima mossa ha il limite di uno scatto: non la si giudica come errore
        vd.push(winning && played ? 'win' : !winning || i === 0 ? 'ok' : 'err');
      }
      s = stepOn(s, e.move);
      st.push(s);
    });
    return { states: st, verdicts: vd };
  }, [initial, final, n]);

  const total = final.log.length;
  const [cur, setCur] = useState(total); // si parte dall'ultima mossa: il totem chiuso
  const [analysis, setAnalysis] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setCur((c) => {
        if (c >= total) {
          setPlaying(false);
          return c;
        }
        return c + 1;
      });
    }, Math.max(700, stepMs * 3.4));
    return () => clearInterval(t);
  }, [playing, total, stepMs]);

  const state = states[cur];
  const entry = cur > 0 ? final.log[cur - 1] : null;
  const before = cur > 0 ? states[cur - 1] : null;
  const timeoutMove = !!entry?.timeout;
  const chaseMove = entry?.chase !== undefined;
  const asleepMove = entry?.sleep !== undefined;
  const rageMove = entry?.rage !== undefined;
  const fearMove = entry?.fear !== undefined;
  const pickMove = entry?.pick !== undefined;
  const info = before && entry && !timeoutMove && !chaseMove && !asleepMove && !rageMove && !fearMove && !pickMove ? grpOf(before, entry.move.pos) : null;

  // partita finita per mancanza di mosse (Rabbia): all'ultima mossa il totem si mostra chiuso, come quando si gioca
  const closed = cur === total && final.log.at(-1)?.stuck !== undefined;
  // Speed: il giro intero si vede (memorizzato: un array nuovo a ogni disegno farebbe ripartire l'animazione all'infinito)
  const oShown = useMemo(() => (closed ? state.o.map(() => 0) : state.sleep?.speed ? progressOfState(state) : state.o), [closed, state]);
  const permNow = state.sleep?.perm ?? base0;
  const angles = useTweenedAngles(permNow, oShown, reduced ? 0 : stepMs);
  const posTarget = useMemo(() => base0.map((a) => permNow.indexOf(a)), [base0, permNow]);
  const posF = useTweenedPositions(posTarget, reduced ? 0 : stepMs);
  // la mossa dell'avversario si fa con l'animale ancora arrabbiato: lo si vede finché la mossa è mostrata
  const angryDuring = before && entry && entry.rage === undefined && (before.sleep?.angry ?? -1) >= 0 ? before.sleep!.angry! : -1;
  const nameAt = (st: Pick<IState, 'sleep'>, pos: number) => ANIMAL_NAMES_IT[order[animalAt(st, pos)]];
  const sleeper = state.sleep ? state.sleep.sleeper : -1;
  const blocks: RenderBlock[] = useMemo(() => totemBlocks(state, order, angles, posF, angryDuring, state.caos && inCaos(state) ? state.o.map((_, p) => p).filter((p) => state.caos!.open[p] > 0) : inOpening(state) ? state.o.map((_, p) => p).filter((p) => openTurns(state, p) > 0) : null), [angles, posF, order, state, angryDuring]);
  const locked = state.sleep?.laps ? stateLocks(state) : (state.sleep && inOpening(state)) || (state.caos && inCaos(state)) ? oShown.map(() => false) : state.sleep ? sleepLocked(oShown, sleeper) : locksFromOrientations(oShown);

  const caption0 = (() => {
    if (!entry || !before) return 'Il totem prima della prima mossa.';
    const who = seats[entry.player].name;
    const nm = (j: number) => withArticle(ANIMAL_NAMES_IT[order[animalAt(before, j)]]);
    const trig = '';
    if (chaseMove) return `${who} insegue: ${withArticle(nameAt(before, entry.chase!.first)).replace(/^./, (c) => c.toUpperCase())} ruota di ${entry.chase!.r[0]} ${entry.chase!.r[0] === 1 ? 'scatto' : 'scatti'}${entry.chase!.second >= 0 ? ` e ${nm(entry.chase!.second)} di ${entry.chase!.r[1]} ${entry.chase!.r[1] === 1 ? 'scatto' : 'scatti'}` : ''}.${entry.skipped !== undefined ? ` ${seats[entry.skipped].name} non ha mosse e salta il turno.` : ''}`;
    if (timeoutMove) return `${who} ha finito il tempo: il turno passa all’avversario.`;
    if (pickMove) return `${who} ${entry.pick === 'chase' ? 'scambia il Sonno con l’Inseguimento' : 'tiene il Sonno'}.${entry.skipped !== undefined ? ` ${seats[entry.skipped].name} non ha mosse e salta il turno.` : ''}`;
    if (fearMove) {
      const f = entry.fear!;
      const dest = f.to === order.length - 1 ? 'in cima' : f.to === 0 ? 'alla base' : `al posto ${f.to + 1}`;
      return `${who} fa scappare ${withArticle(ANIMAL_NAMES_IT[order[f.animal]])}: ${f.to > f.from ? 'sale' : 'scende'} ${dest} e gli altri scivolano.${state.sleep?.v2 ? ' Resta bloccata per la mossa dell’avversario.' : ''}${entry.skipped !== undefined ? ` ${seats[entry.skipped].name} non ha mosse e salta il turno.` : ''}`;
    }
    if (rageMove) return `${who} fa arrabbiare ${withArticle(nameAt(before, entry.rage!))}${entry.rageWith !== undefined ? ` e ${nm(entry.rageWith)}` : ''}${entry.detached ? (entry.rageWith !== undefined ? ': ruotano entrambe di uno scatto' : ': si stacca di uno scatto') : ''}.${trig}${entry.stuck !== undefined ? ` ${seats[entry.stuck].name} non ha nessuna mossa legale e perde: il totem si chiude da solo.` : ''}${entry.skipped !== undefined ? ` ${seats[entry.skipped].name} non ha mosse e salta il turno.` : ''}`;
    if (asleepMove) return `${who} addormenta ${withArticle(nameAt(before, entry.sleep!))}.${trig}${entry.skipped !== undefined ? ` ${seats[entry.skipped].name} non ha mosse e salta il turno.` : ''}`;
    if (!info) return 'Il totem prima della prima mossa.';
    const group = info.members.length > 1 ? ' (con i blocchi già allineati)' : '';
    const glue = entry.gluedBelow && entry.gluedAbove ? ' e si allinea sopra e sotto' : entry.gluedBelow ? ' e si allinea al blocco sotto' : entry.gluedAbove ? ' e si allinea al blocco sopra' : '';
    const broke = entry.broke !== undefined ? ` Il legame con ${withArticle(nameAt(before, entry.broke))} che dorme si spezza.` : '';
    const wake = entry.wakeWin ? ` ${withArticle(nameAt(before, before.sleep!.sleeper)).replace(/^./, (c) => c.toUpperCase())} dormiva: al risveglio il totem è completo e vince ${seats[entry.player === 0 ? 1 : 0].name}.` : '';
    const dbl = entry.double ? ` Poi (2) gira ${withArticle(nameAt(before, entry.double.pos))} di ${stepsText(entry.double.steps)}: la caccia riesce e il totem è completo!` : '';
    return `${who} ${entry.double ? 'lancia la caccia: prima gira' : 'gira'} ${withArticle(nameAt(before, info.lo))}${group} di ${stepsText(entry.move.steps)}${glue}.${dbl}${broke}${wake}${trig}${entry.closeLap ? ' Chiude il primo giro e sceglie il premio.' : ''}${entry.skipped !== undefined ? ` ${seats[entry.skipped].name} non ha mosse e salta il turno.` : ''}`;
  })();
  // Tre giri: chi ha vinto il giro e il punteggio
  const caption = entry?.lapWin !== undefined && entry.lapPts ? `${caption0} ${seats[entry.lapWin].name} vince il giro (${entry.lapPts[0]}–${entry.lapPts[1]}).` : caption0;
  const verdict = cur > 0 ? verdicts[cur - 1] : null;
  const horizon = initial.sleep?.rage ? ` (entro ${RAGE_VERDICT_DEPTH} mezzi turni)` : '';
  const verdictText = verdict === 'win' ? `mossa vincente${horizon}` : verdict === 'err' ? `errore${horizon}` : initial.sleep?.rage ? 'nessuna vittoria forzata in vista' : 'mossa neutra';
  const mover = entry ? entry.player : null;

  return (
    <main className="mscreen" data-testid="replay" data-move={cur}>
      <TurnStage
        reduced={reduced}
        blocks={blocks}
        interactive={false}
        selected={info ? info.members : chaseMove ? [entry!.chase!.first, ...(entry!.chase!.second >= 0 ? [entry!.chase!.second] : [])] : asleepMove ? [entry!.sleep!] : rageMove ? [entry!.rage!, ...(entry!.rageWith !== undefined ? [entry!.rageWith] : [])] : fearMove ? [entry!.fear!.to] : null}
        locked={locked}
        insetTop={146}
        insetBottom={190}
        victory={cur === total && final.over}
        overlay={(api) =>
          info && before && entry ? (
            <SpiritRing
              watch
              head={api.blockRect(info.lo)}
              group={api.blockRect(info.lo)}
              stageWidth={api.width}
              max={maxOf(before, info.lo)}
              facing={before.o[info.lo] * 60 - api.yaw}
              steps={entry.move.steps}
              below={info.below}
              above={info.above === Infinity ? 0 : info.above}
              holdMs={0}
            />
          ) : null
        }
      />

      <div className="mtop">
        <MIconButton icon="x" label="Chiudi Rivedi" onClick={onClose} data-testid="replay-close" />
        <span className="mpill" data-testid="replay-pill">
          {cur === 0 ? 'Inizio' : `Mossa ${cur} di ${total}`}
          {(initial.sleep?.open || initial.caos) && <span data-testid="replay-phase"> · {(state.sleep ? inOpening(state) : inCaos(state)) ? 'Caos' : 'Ordine'}</span>}
        </span>
        <MIconButton icon="eye" label={analysis ? 'Nascondi analisi' : 'Mostra analisi'} onClick={() => setAnalysis((a) => !a)} aria-pressed={analysis} data-testid="replay-analysis" />
      </div>
      <div className="minfo">
        <Seats seats={seats} active={mover} />
      </div>

      <div className="rscrub" data-testid="replay-bar">
        <div className="rscrub__cap" data-testid="replay-caption" aria-live="polite">
          {mover !== null && <Face src={seats[mover].src} size={30} />}
          <span>{caption}</span>
          {analysis && verdict && (
            <span className={`rbadge ${verdict}`} data-testid="replay-verdict">
              {verdict === 'win' ? '★' : verdict === 'err' ? '!' : '·'} {verdictText}
            </span>
          )}
        </div>
        <div className="rscrub__ticks" role="group" aria-label="Mosse">
          {Array.from({ length: total }, (_, i) => {
            const v = verdicts[i];
            return (
              <button key={i} type="button" className={`rtick p${final.log[i].player}${cur === i + 1 ? ' cur' : ''}`} aria-label={`Mossa ${i + 1}`} aria-current={cur === i + 1} data-testid={`rtick-${i + 1}`} onClick={() => (setPlaying(false), setCur(i + 1))}>
                {analysis && <i className={v}>{v === 'win' ? '★' : v === 'err' ? '!' : '·'}</i>}
              </button>
            );
          })}
        </div>
        <div className="rscrub__ctl">
          <MIconButton icon="back" label="Mossa precedente" onClick={() => (setPlaying(false), setCur((c) => Math.max(0, c - 1)))} disabled={cur === 0} data-testid="replay-prev" />
          <button type="button" className="rplay" aria-label={playing ? 'Pausa' : 'Riproduci'} data-testid="replay-play" onClick={() => (setPlaying((p) => !p), cur >= total && setCur(0))}>
            <svg viewBox="0 0 24 24" aria-hidden>
              {playing ? <path d="M8 5v14M16 5v14" /> : <path d="M8 5v14l11-7z" />}
            </svg>
          </button>
          <MIconButton icon="back" label="Mossa successiva" onClick={() => (setPlaying(false), setCur((c) => Math.min(total, c + 1)))} disabled={cur === total} data-testid="replay-next" style={{ transform: 'scaleX(-1)' }} />
        </div>
      </div>
    </main>
  );
}
