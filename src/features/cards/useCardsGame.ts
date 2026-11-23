/**
 * Controller del prototipo «carte e dado»: una persona (posto 0) contro 1-3 bot.
 * Il motore (src/domain/cards) è l'unica autorità sulle regole; qui si costruisce
 * l'azione dalle carte toccate, si anima la rotazione e si fanno giocare i bot.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ANIMAL_IDS, ANIMAL_NAMES_IT } from '../../domain/model/constants';
import { CARD_BOTS, type Bot } from '../../domain/cards/bots';
import { NUM_HEADS, handTotal, type Action, type CState } from '../../domain/cards/model';
import { applyAction, legalActions, taxFor } from '../../domain/cards/rules';
import { groupBounds, isAnchoredBounds, locksFromOrientations, movingIndices, stepsToAlignment } from '../../domain/rules/kernel';
import type { CardsConfig } from './cardsConfig';
import { createCardsMatch } from './cardsConfig';

export type CardMode = 'move' | 'swap';

export interface Plan {
  action: Action | null;
  /** Testa scelta come blocco da muovere (prima carta). */
  head: number | null;
  steps: number;
  tax: number;
  /** Scatti massimi fino all'allineamento (null se non c'è un blocco scelto). */
  maxSteps: number | null;
  /** Perché la mossa non è ancora giocabile (stringa vuota se è giocabile). */
  problem: string;
  /** Per lo scambio: direzioni consentite. */
  swapDirs: (1 | -1)[];
  /** Stato sintetico della mossa, per i comandi contestuali sul Totem. */
  state: 'none' | 'anchored' | 'need' | 'max' | 'ok';
  /** Carte che mancano per completare la mossa (quando state = 'need'). */
  missing: number;
  /**
   * Tris giocabile come spostamento verticale con le carte scelte (senza modalità separata):
   * dirs = direzioni consentite; missing = carte che mancano (tassa del dado).
   */
  trio: { dirs: (1 | -1)[]; missing: number } | null;
}

interface Anim {
  k: number;
  moved: number[];
  t: number;
}

/** Ritmo quasi lineare: ogni vista intermedia del blocco resta visibile per un tempo simile. */
const ease = (t: number) => t + (t * t * (3 - 2 * t) - t) * 0.4;
export const headName = (h: number) => ANIMAL_NAMES_IT[ANIMAL_IDS[h]];

export function useCardsGame(cfg: CardsConfig, humanName: string, stepMs: number, seed: number) {
  const players = cfg.opponents + 1;
  const names = useMemo(() => [humanName, ...Array.from({ length: cfg.opponents }, (_, i) => (cfg.opponents > 1 ? `${CARD_BOTS[cfg.level].name} ${i + 1}` : CARD_BOTS[cfg.level].name))], [cfg, humanName]);

  const [game, setGame] = useState<CState>(() => createCardsMatch(cfg, seed));
  const [selection, setSelection] = useState<number[]>([]);
  const [mode, setMode] = useState<CardMode>('move');
  const [log, setLog] = useState<string[]>([]);
  const [anim, setAnim] = useState<Anim | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const gameRef = useRef(game);
  const bots = useRef<Bot[]>(Array.from({ length: players }, () => CARD_BOTS[cfg.level].make()));
  const rands = useRef(Array.from({ length: players }, (_, i) => ({ rng: (seed + i * 7919) >>> 0 })));
  const token = useRef(0);

  const hand = game.hands[0];
  /** La mano come lista ordinata per testa: ogni elemento è una carta (una testa). */
  const handList = useMemo(() => {
    const out: number[] = [];
    for (let h = 0; h < NUM_HEADS; h++) for (let c = 0; c < hand[h]; c++) out.push(h);
    return out;
  }, [hand]);

  const locked = useMemo(() => locksFromOrientations(game.o), [game.o]);
  const humanTurn = game.current === 0 && !game.over && !anim;
  const legal = useMemo(() => (game.current === 0 ? legalActions(game) : []), [game]);

  const plan: Plan = useMemo(() => {
    const none: Plan = { action: null, head: null, steps: 0, tax: 0, maxSteps: null, problem: '', swapDirs: [], state: 'none', missing: 0, trio: null };
    if (selection.length === 0) return { ...none, state: 'none', problem: mode === 'move' ? 'Scegli una carta: la testa del blocco da ruotare.' : 'Scegli la testa di cui hai un tris.' };
    const cards = selection.map((i) => handList[i]);
    const head = cards[0];
    const pos = game.order.indexOf(head);
    const [lo] = groupBounds(locked, pos);
    const anchored = isAnchoredBounds(locked, lo);
    const tax = taxFor(game, head);
    const set = game.rules.swapSetSize;
    const sameCount = cards.filter((h) => h === head).length;
    const swapDirsLegal = legal.flatMap((a) => (a.kind === 'swap' && a.head === head ? [a.dir] : []));
    const trio = set > 0 && sameCount >= set && swapDirsLegal.length > 0 ? { dirs: swapDirsLegal, missing: Math.max(0, set + tax - cards.length) } : null;
    if (mode === 'swap') {
      return { ...none, head, tax, swapDirs: swapDirsLegal, trio, state: swapDirsLegal.length ? 'ok' : 'none', problem: swapDirsLegal.length ? '' : `Non puoi spostare ${headName(head)}: servono un tris e blocchi non collegati.` };
    }
    if (anchored) return { ...none, head, trio, state: 'anchored', problem: `${headName(head)} è bloccato sul Fuoco Sacro: non si muove più.` };
    const maxSteps = stepsToAlignment(game.o, locked, pos);
    const rest = cards.slice(1);
    const steps = rest.length - tax;
    const base = { ...none, head, tax, steps, maxSteps, trio };
    if (game.rules.taxKind === 'same' && tax > 0 && rest.filter((h) => h === head).length < tax) {
      return { ...base, state: 'need' as const, missing: tax - rest.filter((h) => h === head).length, problem: `Il dado: serve un'altra carta ${headName(head)} in più.` };
    }
    if (steps < 1) return { ...base, state: 'need' as const, missing: 1 - steps, problem: tax > 0 ? `Dado su ${headName(head)}: servono ${tax + 1} carte oltre alla testa.` : 'Aggiungi almeno una carta: ogni carta è uno scatto.' };
    if (steps > maxSteps) return { ...base, state: 'max' as const, missing: steps - maxSteps, problem: `Il blocco si allinea dopo ${maxSteps} ${maxSteps === 1 ? 'scatto' : 'scatti'}: togli delle carte.` };
    const spend = new Array<number>(NUM_HEADS).fill(0);
    for (const h of rest) spend[h]++;
    return { ...base, state: 'ok' as const, action: { kind: 'move', head, steps, spend }, problem: '' };
  }, [selection, handList, mode, game, locked, legal]);

  const describe = useCallback((before: CState, a: Action, after: CState, who: string): string => {
    switch (a.kind) {
      case 'draw':
        return `${who} pesca ${handTotal(after.hands[before.current]) - handTotal(before.hands[before.current])} carte`;
      case 'move': {
        const lock = after.stats.locksCreated > before.stats.locksCreated;
        return `${who} ruota ${headName(a.head)} di ${a.steps} ${a.steps === 1 ? 'scatto' : 'scatti'}${taxFor(before, a.head) ? ' (dado)' : ''}${lock ? ' → nuovo collegamento!' : ''}`;
      }
      case 'swap':
        return `${who} scambia ${headName(a.head)} ${a.dir === 1 ? 'verso l’alto' : 'verso il basso'}${after.stats.locksCreated > before.stats.locksCreated ? ' → nuovo collegamento!' : ''}`;
      case 'mulligan':
        return `${who} cambia la mano`;
      default:
        return `${who} finisce il turno`;
    }
  }, []);

  /** Anima la rotazione: i blocchi mossi partono dall'orientamento precedente. */
  const startAnim = useCallback(
    (k: number, moved: number[]) => {
      const my = ++token.current;
      const dur = Math.min(900, stepMs * Math.max(1, k) * 0.8 + 150);
      const t0 = performance.now();
      setAnim({ k, moved, t: 0 });
      const frame = (now: number) => {
        if (token.current !== my) return;
        const t = Math.min(1, (now - t0) / dur);
        if (t >= 1) return setAnim(null);
        setAnim({ k, moved, t });
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    },
    [stepMs],
  );

  const act = useCallback(
    (a: Action) => {
      const before = gameRef.current;
      const after = applyAction(before, a);
      const who = names[before.current];
      setLog((l) => [describe(before, a, after, who), ...l].slice(0, 40));
      if (a.kind === 'move' && stepMs > 0) {
        const pos = before.order.indexOf(a.head);
        startAnim(a.steps, movingIndices(locksFromOrientations(before.o), pos));
      }
      gameRef.current = after;
      setGame(after);
      setSelection([]);
      setMessage(null);
      if (after.over === 'won') setLog((l) => [`${names[after.winner!]} completa il Totem!`, ...l]);
    },
    [describe, names, stepMs, startAnim],
  );

  // Turno dei bot.
  useEffect(() => {
    if (game.over || game.current === 0 || anim) return;
    const t = setTimeout(
      () => {
        const g = gameRef.current;
        if (g.over || g.current === 0) return;
        act(bots.current[g.current](g, rands.current[g.current]));
      },
      stepMs === 0 ? 120 : 850,
    );
    return () => clearTimeout(t);
  }, [game, anim, act, stepMs]);

  // Se dopo aver giocato resta solo «fine turno», si chiude da soli.
  useEffect(() => {
    if (!humanTurn || !game.acted || legal.length !== 1 || legal[0].kind !== 'end') return;
    const t = setTimeout(() => act({ kind: 'end' }), stepMs === 0 ? 150 : 700);
    return () => clearTimeout(t);
  }, [humanTurn, game, legal, act, stepMs]);

  const selectCard = useCallback(
    (i: number) => {
      if (!humanTurn) return;
      setMessage(null);
      if (mode === 'swap') {
        const h = handList[i];
        const idx = handList.flatMap((x, k) => (x === h ? [k] : [])).slice(0, game.rules.swapSetSize);
        setSelection((s) => (s.length && handList[s[0]] === h ? [] : idx));
        return;
      }
      setSelection((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));
    },
    [humanTurn, mode, handList, game.rules.swapSetSize],
  );

  /** Toccando un blocco del Totem si sceglie come «blocco da muovere» una carta con la sua testa. */
  const tapBlock = useCallback(
    (pos: number) => {
      if (!humanTurn) return;
      const head = game.order[pos];
      const idx = handList.indexOf(head);
      if (idx < 0) {
        setMessage(`Non hai la testa ${headName(head)} in mano.`);
        return;
      }
      setMessage(null);
      if (mode === 'swap') return selectCard(idx);
      setSelection((s) => {
        if (s.length && handList[s[0]] === head) return s;
        return [idx, ...s.slice(1).filter((x) => x !== idx)];
      });
    },
    [humanTurn, game.order, handList, mode, selectCard],
  );

  const play = useCallback(() => {
    if (!humanTurn) return;
    if (plan.action) act(plan.action);
    else setMessage(plan.problem);
  }, [humanTurn, plan, act]);

  /** Scambio verticale con le carte scelte: il tris (e l'eventuale carta del dado) sono già selezionati. */
  const swapSelected = useCallback(
    (dir: 1 | -1) => {
      if (!humanTurn || plan.head === null || !plan.trio || plan.trio.missing > 0) return;
      const set = game.rules.swapSetSize;
      const cards = selection.map((i) => handList[i]);
      const spend = new Array<number>(NUM_HEADS).fill(0);
      let skipped = 0;
      for (const h of cards) {
        if (h === plan.head && skipped < set) skipped++;
        else spend[h]++;
      }
      act({ kind: 'swap', head: plan.head, dir, spend });
    },
    [humanTurn, plan, game.rules.swapSetSize, selection, handList, act],
  );

  const swap = useCallback(
    (dir: 1 | -1) => {
      if (!humanTurn || plan.head === null) return;
      act({ kind: 'swap', head: plan.head, dir });
    },
    [humanTurn, plan.head, act],
  );

  const displayAngles = useMemo(
    () => game.o.map((v, i) => (anim && anim.moved.includes(i) ? v - anim.k * (1 - ease(anim.t)) : v)),
    [game.o, anim],
  );

  return {
    game,
    names,
    handList,
    selection,
    mode,
    setMode: (m: CardMode) => {
      setMode(m);
      setSelection([]);
      setMessage(null);
    },
    plan,
    legal,
    humanTurn,
    anim,
    log,
    message,
    selectCard,
    tapBlock,
    clearSelection: () => setSelection([]),
    play,
    swap,
    swapSelected,
    draw: () => humanTurn && act({ kind: 'draw' }),
    endTurn: () => humanTurn && act({ kind: 'end' }),
    mulligan: () => humanTurn && act({ kind: 'mulligan' }),
    displayAngles,
    locked,
    movingSet: plan.head !== null && mode === 'move' ? movingIndices(locked, game.order.indexOf(plan.head)) : [],
  };
}
