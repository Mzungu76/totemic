/**
 * «Rivedi»: la partita appena giocata, mossa per mossa. Una barra con un segno per mossa (colore = chi ha giocato), frecce e
 * Play; con «Analisi» ogni segno dice se la mossa era vincente (★), neutra (·) o l'errore che ha perso la partita (!), grazie
 * al solutore esatto del motore.
 */
import { useEffect, useMemo, useState } from 'react';
import { useBackLayer } from '../../app/useBackLayer';
import { ANIMAL_NAMES_IT, totemFor, withArticle } from '../../domain/model/constants';
import { locksFromOrientations } from '../../domain/rules/kernel';
import { applyMove, groupFor, maxStepsFor, mustWin, winningMoves, type IMove, type IState } from '../../domain/interlock/model';
import { animalAt, applySleepMove, horizonVerdict, inOpening, sealedJoints, sleepGroupInfo, sleepLocked, sleepMaxSteps, sleepMoves, sleepMustWin, splitInfo } from '../../domain/interlock/sleep';
import { spezzaVerdict } from '../../domain/interlock/spezzaBot';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import { totemBlocks } from './totemBlocks';
import { Face } from '../profile/profile';
import { SpiritRing } from './SpiritRing';
import type { SeatInfo } from './Seats';
import { TurnStage } from './TurnStage';
import { useTweenedPositions, useTweenedAngles } from './motion';

type Verdict = 'win' | 'ok' | 'err';
/** Con la Rabbia non c'è il solutore esatto: le mosse si giudicano con una ricerca limitata a questo numero di mezzi turni. */
const RAGE_VERDICT_DEPTH = 7;

const stepsText = (n: number) => `${n} ${n === 1 ? 'scatto' : 'scatti'}`;
const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, k) => lo + k);

/** Il gruppo che si muove (con o senza Sonno, dove chi dorme può stare in mezzo). */
function grpOf(st: IState, pos: number) {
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
const mustWinAt = (st: IState) => (st.sleep ? sleepMustWin(st) : mustWin(st.o));
const stepOn = (st: IState, m: IMove) => (st.sleep ? applySleepMove(st, m) : applyMove(st, m));
const winningAt = (st: IState): IMove[] =>
  st.sleep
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
  useBackLayer(true, onClose); // il tasto indietro del telefono chiude «Rivedi»
  const n = initial.o.length;
  const order = useMemo(() => totemFor(n), [n]);
  const base0 = useMemo(() => range(0, n - 1), [n]);

  // gli stati dopo ogni mossa, rigiocando il registro dall'inizio, e il giudizio su ciascuna mossa
  const { states, verdicts } = useMemo(() => {
    const st: IState[] = [initial];
    const vd: Verdict[] = [];
    let s = initial;
    final.log.forEach((e, i) => {
      if (e.timeout || inOpening(s) || initial.sleep?.v2) vd.push('ok'); // in apertura e nella versione torneo 2 non c'è un giudizio: il solutore esatto è quello del gioco normale
      else if (initial.sleep?.rounds && !initial.sleep.tok) vd.push(spezzaVerdict(s, e.move)); // Tre giri senza effetti: esatto (con Spezza e Sigilla a 6 teste, ricerca limitata)
      else if (initial.sleep?.rage) {
        // ricerca limitata: «vincente» = forza la vittoria entro l'orizzonte; «errore» = manca una vittoria forzata o ne regala una all'avversario
        const v = horizonVerdict(s, e.move, RAGE_VERDICT_DEPTH);
        vd.push(i === 0 && v === 'err' ? 'ok' : v); // la prima mossa ha il limite di uno scatto
      }
      else {
        const winning = mustWinAt(s);
        const played = winningAt(s).some((m) => m.pos === e.move.pos && m.steps === e.move.steps );
        // la prima mossa ha il limite di uno scatto: non la si giudica come errore
        vd.push(winning && played ? 'win' : !winning || i === 0 ? 'ok' : 'err');
      }
      s = stepOn(s, e.move);
      st.push(s);
    });
    return { states: st, verdicts: vd };
  }, [initial, final]);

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
  const asleepMove = entry?.sleep !== undefined;
  const rageMove = entry?.rage !== undefined;
  const fearMove = entry?.fear !== undefined;
  const splitMove = entry?.split !== undefined;
  const info = before && entry && !timeoutMove && !asleepMove && !rageMove && !fearMove && !splitMove ? grpOf(before, entry.move.pos) : null;

  // partita finita per mancanza di mosse (Rabbia): all'ultima mossa il totem si mostra chiuso, come quando si gioca
  const closed = cur === total && final.log.at(-1)?.stuck !== undefined;
  // Speed: il giro intero si vede (memorizzato: un array nuovo a ogni disegno farebbe ripartire l'animazione all'infinito)
  const oShown = useMemo(() => (closed ? state.o.map(() => 0) : state.o), [closed, state]);
  const permNow = state.sleep?.perm ?? base0;
  const angles = useTweenedAngles(permNow, oShown, reduced ? 0 : stepMs);
  const posTarget = useMemo(() => base0.map((a) => permNow.indexOf(a)), [base0, permNow]);
  const posF = useTweenedPositions(posTarget, reduced ? 0 : stepMs);
  // la mossa dell'avversario si fa con l'animale ancora arrabbiato: lo si vede finché la mossa è mostrata
  const angryDuring = before && entry && entry.rage === undefined && (before.sleep?.angry ?? -1) >= 0 ? before.sleep!.angry! : -1;
  const nameAt = (st: Pick<IState, 'sleep'>, pos: number) => ANIMAL_NAMES_IT[order[animalAt(st, pos)]];
  const sleeper = state.sleep ? state.sleep.sleeper : -1;
  const blocks: RenderBlock[] = useMemo(() => totemBlocks(state, order, angles, posF, angryDuring), [angles, posF, order, state, angryDuring]);
  const opening = !!state.sleep && inOpening(state);
  const locked = opening ? oShown.map(() => false) : state.sleep ? sleepLocked(oShown, sleeper) : locksFromOrientations(oShown);
  // in apertura gli allineamenti sono solo provvisori: runa tratteggiata, nessun legame
  const provisional = opening ? locksFromOrientations(oShown) : undefined;

  const caption0 = (() => {
    if (!entry || !before) return 'Il totem prima della prima mossa.';
    const who = seats[entry.player].name;
    const nm = (j: number) => withArticle(ANIMAL_NAMES_IT[order[animalAt(before, j)]]);
    const trig = '';
    if (timeoutMove) return `${who} ha finito il tempo: il turno passa all’avversario.`;
    if (fearMove) {
      const f = entry.fear!;
      const dest = f.to === order.length - 1 ? 'in cima' : f.to === 0 ? 'alla base' : `al posto ${f.to + 1}`;
      return `${who} fa scappare ${withArticle(ANIMAL_NAMES_IT[order[f.animal]])}: ${f.to > f.from ? 'sale' : 'scende'} ${dest} e gli altri scivolano.${state.sleep?.v2 ? ' Resta bloccata per la mossa dell’avversario.' : ''}${entry.skipped !== undefined ? ` ${seats[entry.skipped].name} non ha mosse e salta il turno.` : ''}`;
    }
    if (rageMove) return `${who} fa arrabbiare ${withArticle(nameAt(before, entry.rage!))}${entry.rageWith !== undefined ? ` e ${nm(entry.rageWith)}` : ''}${entry.detached ? (entry.rageWith !== undefined ? ': ruotano entrambe di uno scatto' : ': si sblocca di uno scatto') : ''}.${trig}${entry.stuck !== undefined ? ` ${seats[entry.stuck].name} non ha nessuna mossa legale e perde: il totem si chiude da solo.` : ''}${entry.skipped !== undefined ? ` ${seats[entry.skipped].name} non ha mosse e salta il turno.` : ''}`;
    if (asleepMove) return `${who} addormenta ${withArticle(nameAt(before, entry.sleep!))}.${trig}${entry.skipped !== undefined ? ` ${seats[entry.skipped].name} non ha mosse e salta il turno.` : ''}`;
    if (splitMove) {
      const p0 = entry.split!;
      const sp = splitInfo(before, p0);
      const head = withArticle(nameAt(before, p0));
      const under = p0 === 0 ? 'il Fuoco' : withArticle(nameAt(before, p0 - 1));
      return `${who} spezza tra ${under} e ${head}: ${head} ruota${sp && sp.members.length > 1 ? ' con le teste sopra' : ''} di ${stepsText(entry.move.to ?? 1)}${entry.gluedAbove ? ' e si allinea al blocco sopra' : ''}. Il giunto è sigillato.`;
    }
    if (!info) return 'Il totem prima della prima mossa.';
    const group = info.members.length > 1 ? ' (con i blocchi già allineati)' : '';
    const glue = entry.gluedBelow && entry.gluedAbove ? ' e si allinea sopra e sotto' : entry.gluedBelow ? ' e si allinea al blocco sotto' : entry.gluedAbove ? ' e si allinea al blocco sopra' : '';
    const broke = entry.broke !== undefined ? ` Il legame con ${withArticle(nameAt(before, entry.broke))} che dorme si spezza.` : '';
    const wake = entry.wakeWin ? ` ${withArticle(nameAt(before, before.sleep!.sleeper)).replace(/^./, (c) => c.toUpperCase())} dormiva: al risveglio il totem è completo e vince ${seats[entry.player === 0 ? 1 : 0].name}.` : '';
    return `${who} ruota ${withArticle(nameAt(before, info.lo))}${group} di ${stepsText(entry.move.steps)}${glue}.${broke}${wake}${trig}${entry.skipped !== undefined ? ` ${seats[entry.skipped].name} non ha mosse e salta il turno.` : ''}`;
  })();
  // Tre giri: chi ha vinto il giro e il punteggio
  const caption = entry?.lapWin !== undefined && entry.lapPts ? `${caption0} ${seats[entry.lapWin].name} vince la Luna (${entry.lapPts[0]}–${entry.lapPts[1]}).` : caption0;
  const verdict = cur > 0 ? verdicts[cur - 1] : null;
  const horizon = initial.sleep?.rage ? ` (entro ${RAGE_VERDICT_DEPTH} mezzi turni)` : '';
  const verdictText = verdict === 'win' ? `mossa vincente${horizon}` : verdict === 'err' ? `errore${horizon}` : initial.sleep?.rage ? 'nessuna vittoria forzata in vista' : 'mossa neutra';
  const mover = entry ? entry.player : null;
  /** Va a una mossa (ferma la riproduzione). */
  const go = (c: number) => {
    setPlaying(false);
    setCur(Math.max(0, Math.min(total, c)));
  };
  // riepilogo dell'analisi: errori e mosse vincenti, per giocatore e in tutto (numeri di mossa, da 1)
  const errs = verdicts.flatMap((v, i) => (v === 'err' ? [i + 1] : []));
  const wins = verdicts.flatMap((v, i) => (v === 'win' ? [i + 1] : []));
  const stat = [0, 1].map((p) => ({ err: errs.filter((m) => final.log[m - 1].player === p).length, win: wins.filter((m) => final.log[m - 1].player === p).length }));
  const prevErr = [...errs].reverse().find((m) => m < cur);
  const nextErr = errs.find((m) => m > cur);

  return (
    <main className="mscreen" data-testid="replay" data-move={cur}>
      <TurnStage
        reduced={reduced}
        blocks={blocks}
        interactive={false}
        selected={info ? info.members : asleepMove ? [entry!.sleep!] : rageMove ? [entry!.rage!, ...(entry!.rageWith !== undefined ? [entry!.rageWith] : [])] : fearMove ? [entry!.fear!.to] : null}
        locked={locked}
        provisional={provisional}
        sealed={state.sleep?.spezza ? sealedJoints(state) : undefined}
        insetTop={140}
        insetBottom={analysis ? 346 : 290}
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

      <div className="rv-top">
        <button type="button" className="rv-btn" aria-label="Chiudi Rivedi" onClick={onClose} data-testid="replay-close">
          <svg viewBox="0 0 24 24" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <div className="rv-title">
          <b>Rivedi la partita</b>
          <span data-testid="replay-pill">
            {cur === 0 ? 'Inizio' : `Mossa ${cur} di ${total}`}
            {initial.sleep?.open && <span data-testid="replay-phase"> · {inOpening(state) ? 'Apertura' : 'Gioco'}</span>}
          </span>
        </div>
        <button type="button" className={`rv-sw${analysis ? ' on' : ''}`} aria-pressed={analysis} onClick={() => setAnalysis((a) => !a)} data-testid="replay-analysis">
          Analisi
          <i aria-hidden />
        </button>
      </div>
      <div className="rv-seats">
        {([0, 1] as const).map((p) => (
          <div key={p} className={`rv-seat p${p}${mover === p ? ' on' : ''}`}>
            <Face src={seats[p].src} size={36} />
            <div>
              <b>{seats[p].name}</b>
              {analysis && <small data-testid={`replay-stat-${p}`}>{`${stat[p].err} ${stat[p].err === 1 ? 'errore' : 'errori'} · ${stat[p].win} ★`}</small>}
            </div>
          </div>
        ))}
      </div>

      <div className="rv-sheet" data-testid="replay-bar">
        <div className="rv-head">
          {mover !== null && <Face src={seats[mover].src} size={30} />}
          <b>{mover !== null ? `${seats[mover].name} · mossa ${cur}` : 'Prima della prima mossa'}</b>
          {analysis && verdict && (
            <span className={`rv-chip ${verdict}`} data-testid="replay-verdict">
              {verdict === 'win' ? '★' : verdict === 'err' ? '!' : '·'} {verdictText}
            </span>
          )}
        </div>
        <p className="rv-cap" data-testid="replay-caption" aria-live="polite">
          {caption}
        </p>
        <div className="rv-time" data-testid="replay-timeline">
          <i className="rv-lane l0" />
          <i className="rv-lane l1" />
          {Array.from({ length: total }, (_, i) => {
            const v = verdicts[i];
            const mark = analysis && v !== 'ok';
            const f = total > 1 ? i / (total - 1) : 0;
            return (
              <span key={i} className={`rv-dot p${final.log[i].player}${mark ? ` mk ${v}` : ''}`} style={{ left: `calc(8px + (100% - 16px) * ${f})` }} aria-hidden>
                {mark ? (v === 'win' ? '★' : '!') : ''}
              </span>
            );
          })}
          <i className="rv-head-mark" style={{ left: `calc(8px + (100% - 16px) * ${total > 1 ? Math.max(0, cur - 1) / (total - 1) : 0})` }} aria-hidden />
          <input
            type="range"
            className="rv-scrub"
            min={1}
            max={Math.max(1, total)}
            step={1}
            value={Math.max(1, cur)}
            aria-label="Mossa"
            aria-valuetext={cur === 0 ? 'Inizio' : `Mossa ${cur} di ${total}`}
            data-testid="replay-scrub"
            onChange={(e) => go(Number(e.target.value))}
          />
        </div>
        {analysis && (
          <div className="rv-nav" data-testid="replay-errors">
            <button type="button" className="rv-btn txt" disabled={prevErr === undefined} onClick={() => prevErr !== undefined && go(prevErr)} data-testid="replay-prev-error">
              ‹ Errore
            </button>
            <span>{`${errs.length} ${errs.length === 1 ? 'errore' : 'errori'} · ${wins.length} ${wins.length === 1 ? 'vincente' : 'vincenti'}`}</span>
            <button type="button" className="rv-btn txt" disabled={nextErr === undefined} onClick={() => nextErr !== undefined && go(nextErr)} data-testid="replay-next-error">
              Errore ›
            </button>
          </div>
        )}
        <div className="rv-ctl">
          <button type="button" className="rv-btn" aria-label="Vai all’inizio" disabled={cur === 0} onClick={() => go(0)} data-testid="replay-first">
            <svg viewBox="0 0 24 24" aria-hidden><path d="M6 5v14M18 5l-9 7 9 7z" /></svg>
          </button>
          <button type="button" className="rv-btn" aria-label="Mossa precedente" disabled={cur === 0} onClick={() => go(cur - 1)} data-testid="replay-prev">
            <svg viewBox="0 0 24 24" aria-hidden><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <button type="button" className="rv-play" aria-label={playing ? 'Pausa' : 'Riproduci'} data-testid="replay-play" onClick={() => (setPlaying((p) => !p), cur >= total && setCur(0))}>
            <svg viewBox="0 0 24 24" aria-hidden>
              {playing ? <path d="M8 5v14M16 5v14" /> : <path d="M8 5v14l11-7z" />}
            </svg>
          </button>
          <button type="button" className="rv-btn" aria-label="Mossa successiva" disabled={cur === total} onClick={() => go(cur + 1)} data-testid="replay-next">
            <svg viewBox="0 0 24 24" aria-hidden><path d="M9 5l7 7-7 7" /></svg>
          </button>
          <button type="button" className="rv-btn" aria-label="Vai alla fine" disabled={cur === total} onClick={() => go(total)} data-testid="replay-last">
            <svg viewBox="0 0 24 24" aria-hidden><path d="M18 5v14M6 5l9 7-9 7z" /></svg>
          </button>
        </div>
      </div>
    </main>
  );
}
