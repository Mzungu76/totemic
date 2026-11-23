/**
 * Controller della partita: collega motore, animazione, bot e salvataggio.
 * Il motore è l'unica autorità sulle regole: l'animazione riproduce la traccia
 * calcolata dal motore e lo stato finale è sempre quello di applyMove.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  applyMove,
  deriveRigidGroups,
  movingIndices,
  simulateMove,
  stepsToAlignment,
  chooseFirstPlayer,
  chooseStartingPlayer,
  type GameState,
  type MoveInput,
  type StepTrace,
} from '../../domain';
import { matchService } from '../../services/gameRepository';
import { requestBotMove } from '../../services/botClient';
import { recordGame } from '../../services/statistics';
import { stepDuration, type Settings } from '../../services/settings';

export type Phase = 'choose-start' | 'idle' | 'animating' | 'bot-thinking' | 'handoff' | 'over';

export interface LastMoveInfo {
  playerName: string;
  groupLabel: string;
  /** Scatti richiesti dal giocatore. */
  steps: number;
  /** Scatti eseguiti: meno di quelli richiesti se la rotazione si è fermata all'allineamento. */
  effectiveSteps: number;
  newLocks: number;
}

interface AnimState {
  trace: StepTrace[];
  start: number[];
  startLocks: boolean[];
  stepIdx: number;
  t: number;
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export function useGameController(initial: GameState, settings: Settings, onStorageError: (m: string) => void) {
  const [game, setGame] = useState<GameState>(initial);
  const [selected, setSelected] = useState<number | null>(null);
  const [steps, setSteps] = useState(1);
  const [phase, setPhase] = useState<Phase>(() => initialPhase(initial));
  const [anim, setAnim] = useState<AnimState | null>(null);
  const [flashLinks, setFlashLinks] = useState<number[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [lastMove, setLastMove] = useState<LastMoveInfo | null>(null);
  const gameRef = useRef(game);
  useLayoutEffect(() => {
    gameRef.current = game;
  }, [game]);
  const token = useRef(0);
  const busy = phase === 'animating' || phase === 'bot-thinking';

  const groups = useMemo(() => deriveRigidGroups(game), [game]);
  const selectedGroup = selected === null ? null : (groups.find((g) => g.stackIndices.includes(selected)) ?? null);
  // Blocchi che ruotano con la selezione: il gruppo e tutti quelli appoggiati sopra.
  const movingSet = useMemo(() => (selected === null ? [] : movingIndices(game.locks.map((l) => l.locked), selected)), [game, selected]);
  // Scatti che mancano all'allineamento del blocco più basso che ruota.
  const maxSteps = useMemo(
    () => (selected === null ? 5 : Math.max(1, stepsToAlignment(game.blocks.map((b) => b.orientation), game.locks.map((l) => l.locked), selected))),
    [game, selected],
  );
  // Con «scatti rimasti» nascosti il selettore non rivela l'allineamento: arriva a 5 e la
  // rotazione si ferma da sola quando il blocco si allinea (regola 4).
  const stepCap = settings.showStepsLeft ? maxSteps : 5;
  const current = game.players[game.currentPlayerIndex];
  const movable = useMemo(() => groups.filter((g) => !g.anchored).flatMap((g) => g.stackIndices), [groups]);

  // Angoli e collegamenti da disegnare: durante l'animazione seguono la traccia del motore.
  const display = useMemo(() => {
    const base = game.blocks.map((b) => b.orientation);
    const locks = game.locks.map((l) => l.locked);
    if (!anim) return { angles: base, locks };
    const step = anim.trace[anim.stepIdx];
    const from = anim.stepIdx === 0 ? anim.start : anim.trace[anim.stepIdx - 1].orientationsAfter;
    const angles = from.map((o, i) => (step.movedStackIndices.includes(i) ? o + ease(anim.t) : o));
    const shown = [...anim.startLocks];
    for (let k = 0; k < anim.stepIdx; k++) anim.trace[k].newLinks.forEach((l) => (shown[l] = true));
    return { angles, locks: shown };
  }, [game, anim]);

  const finishMove = useCallback(
    (prev: GameState, input: MoveInput, requested: number = input.steps) => {
      const next = applyMove(prev, input);
      const rec = next.moveHistory[next.moveHistory.length - 1];
      const mover = prev.players[prev.currentPlayerIndex];
      const idx = rec.move.selectedGroupBlockIds.map((id) => prev.blocks.findIndex((b) => b.blockId === id) + 1);
      setLastMove({
        playerName: mover.name,
        groupLabel: idx.length > 1 ? `${idx[0]}–${idx[idx.length - 1]}` : `${idx[0]}`,
        steps: requested,
        effectiveSteps: rec.move.effectiveSteps,
        newLocks: rec.move.newLocks.length,
      });
      setAnim(null);
      setSelected(null);
      setSteps(1);
      setGame(next);
      gameRef.current = next;
      const saved = next.status === 'playing' ? matchService.repository.saveCurrent(next) : (matchService.repository.clearCurrent(), { ok: true as const });
      if (!saved.ok) onStorageError('Non riesco a salvare la partita su questo dispositivo: potrai continuare, ma non riprenderla dopo un riavvio.');
      if (next.status !== 'playing') {
        const r = recordGame(next, `${next.seed}`);
        if (!r.ok) onStorageError('Statistiche non salvate: archiviazione non disponibile.');
        setPhase('over');
        return;
      }
      const nextPlayer = next.players[next.currentPlayerIndex];
      const humans = next.players.filter((p) => p.type === 'human').length;
      if (nextPlayer.type === 'bot') setPhase('bot-thinking');
      else if (mover.type === 'human' && humans > 1) setPhase('handoff');
      else setPhase('idle');
    },
    [onStorageError],
  );

  /** Anima la traccia del motore scatto per scatto, poi applica la mossa. */
  const play = useCallback(
    (input: MoveInput, requested: number = input.steps) => {
      const prev = gameRef.current;
      const sim = simulateMove(prev, input);
      if (!sim.validation.valid) {
        setMessage(sim.validation.message);
        return false;
      }
      setMessage(null);
      const my = ++token.current;
      let d = stepDuration(settings);
      if (sim.trace.length > 6) d *= 0.55;
      if (d === 0) {
        setFlashLinks(sim.newLocks);
        finishMove(prev, input, requested);
        return true;
      }
      setPhase('animating');
      const start = prev.blocks.map((b) => b.orientation);
      const startLocks = prev.locks.map((l) => l.locked);
      let stepIdx = 0;
      let t0 = performance.now();
      let pauseUntil = 0;
      setAnim({ trace: sim.trace, start, startLocks, stepIdx: 0, t: 0 });
      const frame = (now: number) => {
        if (token.current !== my) return;
        if (now < pauseUntil) {
          requestAnimationFrame(frame);
          return;
        }
        const t = Math.min(1, (now - t0) / d);
        setAnim({ trace: sim.trace, start, startLocks, stepIdx, t });
        if (t >= 1) {
          const links = sim.trace[stepIdx].newLinks;
          if (links.length) {
            setFlashLinks(links);
            pauseUntil = now + 220;
          }
          stepIdx++;
          if (stepIdx >= sim.trace.length) {
            setTimeout(() => token.current === my && finishMove(prev, input, requested), links.length ? 220 : 60);
            return;
          }
          setAnim({ trace: sim.trace, start, startLocks, stepIdx, t: 0 });
          t0 = Math.max(now, pauseUntil);
        }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      return true;
    },
    [settings, finishMove],
  );

  // Turno dei bot: la fase 'bot-thinking' è impostata da chi passa il turno.
  useEffect(() => {
    if (game.status !== 'playing' || phase !== 'bot-thinking' || current.type !== 'bot') return;
    const my = ++token.current;
    const started = performance.now();
    const minThink = stepDuration(settings) === 0 ? 150 : 650;
    requestBotMove(game, current.botLevel ?? 1).then(async (decision) => {
      const wait = Math.max(0, minThink - (performance.now() - started));
      await new Promise((r) => setTimeout(r, wait));
      if (token.current !== my) return;
      if (!decision.move) {
        setMessage(`Il bot non ha trovato mosse: ${decision.reason}`);
        setPhase('idle');
        return;
      }
      const g = gameRef.current;
      setSelected(g.blocks.findIndex((b) => b.blockId === decision.move!.selectedBlockId));
      setSteps(decision.move.steps);
      await new Promise((r) => setTimeout(r, stepDuration(settings) === 0 ? 80 : 480));
      if (token.current !== my) return;
      play(decision.move);
    });
    // Il turno si annulla solo allo smontaggio (vedi sotto) o con una nuova mossa:
    // il token rende innocue le risposte arrivate in ritardo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, phase, current]);

  useEffect(() => {
    if (!flashLinks.length) return;
    const t = setTimeout(() => setFlashLinks([]), 900);
    return () => clearTimeout(t);
  }, [flashLinks]);

  useEffect(() => () => void token.current++, []);

  const selectBlock = useCallback(
    (stackIndex: number) => {
      if (busy || phase !== 'idle' || current.type !== 'human') return;
      const g = groups.find((x) => x.stackIndices.includes(stackIndex));
      if (!g) return;
      if (g.anchored) {
        setMessage('Questo blocco è collegato al Fuoco Sacro: il suo gruppo non può più ruotare.');
        return;
      }
      setMessage(null);
      setSelected(stackIndex);
      const max = stepsToAlignment(
        gameRef.current.blocks.map((b) => b.orientation),
        gameRef.current.locks.map((l) => l.locked),
        stackIndex,
      );
      setSteps((s) => Math.min(s, settings.showStepsLeft ? max : 5));
    },
    [busy, phase, current, groups, settings.showStepsLeft],
  );

  const rotate = useCallback(() => {
    if (busy || phase !== 'idle' || current.type !== 'human') return;
    if (selected === null) {
      setMessage('Tocca prima un blocco del Totem.');
      return;
    }
    const real = stepsToAlignment(
      game.blocks.map((b) => b.orientation),
      game.locks.map((l) => l.locked),
      selected,
    );
    // La rotazione non supera mai l'allineamento: si ferma lì.
    play({ selectedBlockId: game.blocks[selected].blockId, steps: Math.min(steps, real) }, steps);
  }, [busy, phase, current, selected, steps, game, play]);

  /** Chi inizia: scelto dal secondo giocatore (umano dal pannello, bot in automatico). */
  const chooseStart = useCallback(
    (index: number) => {
      const g = gameRef.current;
      if (g.startChosen) return;
      const next = chooseFirstPlayer(g, index);
      setGame(next);
      gameRef.current = next;
      const saved = matchService.repository.saveCurrent(next);
      if (!saved.ok) onStorageError('Non riesco a salvare la partita su questo dispositivo.');
      const starter = next.players[index];
      const chooser = next.players[next.chooserIndex];
      if (starter.type === 'bot') setPhase('bot-thinking');
      else if (chooser.type === 'human' && index !== next.chooserIndex && next.players.filter((p) => p.type === 'human').length > 1) setPhase('handoff');
      else setPhase('idle');
    },
    [onStorageError],
  );

  // Se il secondo giocatore è un bot, sceglie da solo dopo una breve pausa.
  useEffect(() => {
    if (phase !== 'choose-start') return;
    const chooser = game.players[game.chooserIndex];
    if (chooser.type !== 'bot') return;
    const t = setTimeout(
      () => {
        const choice = chooseStartingPlayer(gameRef.current, chooser.botLevel ?? 1, { timeBudgetMs: 800 });
        chooseStart(choice.index);
      },
      stepDuration(settings) === 0 ? 200 : 1100,
    );
    return () => clearTimeout(t);
  }, [phase, game, settings, chooseStart]);

  const acceptHandoff = useCallback(() => setPhase('idle'), []);

  return {
    game,
    chooseStart,
    stepCap,
    selected,
    selectedGroup,
    movingSet,
    maxSteps,
    selectBlock,
    steps,
    setSteps: (v: number) => {
      setSteps(Math.max(1, Math.min(stepCap, v)));
      setMessage(null);
    },
    rotate,
    phase,
    busy,
    current,
    movable,
    display,
    flashLinks,
    message,
    clearMessage: () => setMessage(null),
    lastMove,
    acceptHandoff,
  };
}

function initialPhase(g: GameState): Phase {
  if (g.status !== 'playing') return 'over';
  if (!g.startChosen) return 'choose-start';
  return g.players[g.currentPlayerIndex].type === 'bot' ? 'bot-thinking' : 'idle';
}
