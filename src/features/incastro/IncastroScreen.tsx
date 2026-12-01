/**
 * «Nim a incastro»: due giocatori (o una persona contro un bot) girano a turno un gruppo di blocchi; chi allinea
 * tutto il totem fa Makoka e vince. Tutto è pubblico: niente segreti, quindi niente stanza/online per ora (la partita è locale).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ANIMAL_NAMES_IT, totemFor, withArticle } from '../../domain/model/constants';
import { createRng } from '../../domain/model/rng';
import { locksFromOrientations } from '../../domain/rules/kernel';
import { applyMove, botMoveFor, createCaosGame, inCaos, caosLeft, groupFor, balancedStart, startFavorsFirst, createGameFrom, movesFor, createGame, firstMoveSteps, HEIGHTS, isFinished, MAX_BLOCKS, maxStepsFor, turnGroup, type IMove, type IState } from '../../domain/interlock/model';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { Modal } from '../../components/Modal';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import type { SceneEffect } from '../../rendering/scene/CampScene';
import { readJSON, writeJSON } from '../../services/localStorage';
import { stepDuration, systemPrefersReducedMotion } from '../../services/settings';
import { sfx } from '../../services/audio';
import { useTweenedAngles, useTweenedPositions } from './motion';
import { totemBlocks } from './totemBlocks';
import { SpiritRing } from './SpiritRing';
import { SLIM_DIMS } from '../../rendering/geometry/hexPrism';
import { SPRITE_UNITS } from '../../rendering/sprites/blockSprites';
import { MButton, MIcon, MIconButton } from './ui';
import { Face, BOT_CHARS, GUEST, PLAYER_FACES, useProfile } from '../profile/profile';
import { HowTo } from './HowTo';
import { ChooseStage, PrepStage } from './PieStages';
import { clearTutorialRequest, peekTutorialRequest } from './tutorial';
import { dateKeyOf } from '../../domain/interlock/puzzle';
import { awardMessage, awardSeries } from '../progress/progressStore';
import { vibrate } from '../../services/haptics';
import { PASS_STEPS } from '../../domain/interlock/model';
import { animalAt, applySleepMove, groupAt, isLaps, isMix, rotationFinishes, stateLocks, withLaps, withMix, withSpeed, isSpeed, withSpeedFx, isSpeedFx, withRounds, inOpening, canChase, canChaseAnimal, chaseApply, chaseTargets, canFear, canFearAnimal, fearMoves, canRage, canRageAnimal, canSleep, canSleepAnimal, fireBlocked, sleepStartingPlayerWins, sleepLocked, sleepMaxSteps, withSleep } from '../../domain/interlock/sleep';
import { botCaosMove } from '../../domain/interlock/caosBot';
import { requestSleepBotMove } from '../../services/sleepBotClient';
import { progressOfState } from '../../domain/interlock/laps';
import { Replay } from './Replay';
import { LapPopup, RewardPopup } from './RewardPopup';
import type { EffectKind } from '../../components/EffectIcon';
import { Seats } from './Seats';
import { TurnStage } from './TurnStage';

/** Avversario: 0–3 = bot (Facile…Maestro), 4 = un'altra persona sullo stesso telefono. */
const OPP_KEY = 'totem.incastro.opp.v1';
const OPPONENTS = [
  { name: 'Facile', hint: '' },
  { name: 'Medio', hint: '' },
  { name: 'Difficile', hint: '' },
  { name: 'Maestro', hint: 'Non sbaglia mai' },
  { name: 'Due persone', hint: 'Si passa il telefono' },
] as const;
/** Riquadro che copre i blocchi lo…hi (il gruppo che gira). */
function groupRect(api: { blockRect: (pos: number) => { left: number; top: number; width: number; height: number } }, lo: number, hi: number) {
  const a = api.blockRect(lo);
  const b = api.blockRect(hi);
  const bodyH = (SLIM_DIMS.height / SPRITE_UNITS) * b.height;
  const top = b.top + b.height - bodyH;
  return { left: a.left, width: a.width, top, height: a.top + a.height - top };
}
const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, k) => lo + k);

/** Il gruppo che contiene `pos`, con o senza Sonno (con il Sonno chi dorme è un muro: divide il totem in due parti). */
interface Grp {
  lo: number;
  hi: number;
  members: number[];
  below: number;
  above: number;
  max: number;
  anchored: boolean;
}
function grpOf(state: Pick<IState, 'o' | 'sleep' | 'turn' | 'current' | 'over' | 'caos'>, pos: number): Grp | null {
  if (state.sleep && inOpening(state)) {
    // apertura (Tre giri): ogni testa gira da sola, senza tornare al Fuoco
    const o = state.o;
    return { lo: pos, hi: pos, members: [pos], below: Infinity, above: pos < o.length - 1 ? (o[pos + 1] - o[pos] + 6) % 6 || Infinity : Infinity, max: sleepMaxSteps(state as IState, pos), anchored: false };
  }
  if (state.sleep) {
    const g = groupAt(state, pos);
    return g ? { lo: g.lo, hi: g.hi, members: g.members, below: g.below, above: g.above, max: g.max, anchored: g.anchored } : null;
  }
  const g = groupFor(state, pos);
  return { lo: g.lo, hi: g.hi, members: range(g.lo, g.hi), below: g.below, above: g.above, max: state.caos ? maxStepsFor(state, pos) : g.max, anchored: g.anchored };
}
const maxFor = (state: IState, pos: number) => (state.sleep ? sleepMaxSteps(state, pos) : maxStepsFor(state, pos));
const applyAny = (state: IState, m: IMove) => (state.sleep ? applySleepMove(state, m) : applyMove(state, m));

/** Altezza del totem: 6 = intero; meno blocchi per partite più veloci. */
const TIME_KEY = 'totem.incastro.time.v1';
const TIME_OPTIONS: [number, string][] = [[0, 'Libero'], [30, '30 s'], [60, '1 min'], [120, '2 min'], [300, '5 min']];
const clockText = (ms: number) => {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};
const HEIGHT_KEY = 'totem.incastro.height.v1';
const DRAG_KEY = 'totem.incastro.dragHint.v1';
const HEIGHT_LABEL: Record<number, string> = { 3: 'lampo', 4: 'veloce', 5: 'media', 6: 'completo' };
const firstMoveText = (n: number) => (firstMoveSteps(n) === 1 ? 'un solo scatto' : `al massimo ${firstMoveSteps(n)} scatti`);

/** Formato: meglio di tre partite (chi ne vince due) oppure partita singola. */
type Fmt = 'bo3' | 'single';
const FMT_KEY = 'totem.incastro.fmt.v1';
/** Gioco: 'effetti' (Classico con Sonno, Rabbia e Inseguimento) oppure 'caos' (Caos e Ordine, senza effetti, con la doppia mossa di chiusura). */
const MODE_KEY = 'totem.incastro.mode.v1';
type GameMode = 'effetti' | 'caos';
/** Quanto resta sullo schermo il titolo «Caos» / «Ordine». */
const PHASE_TITLE_MS = 1700;
const PIE_KEY = 'totem.incastro.pie.v1';
/** Regole: il gioco con gli effetti (predefinito) oppure la variante di prova «Due giri» (laps.ts). */
type Rules = 'effects' | 'laps' | 'mix' | 'speed' | 'speedfx' | 'rounds';
const RULES_KEY = 'totem.incastro.rules.v1';
export interface Series {
  fmt: Fmt;
  wins: [number, number];
  /** Numero della partita in corso (1..3). */
  game: number;
  /** Chi ha perso l'ultima partita: inizia la prossima. */
  loser: 0 | 1 | null;
  done: boolean;
}
const NEW_SERIES = (fmt: Fmt): Series => ({ fmt, wins: [0, 0], game: 1, loser: null, done: false });

function testNumber(key: string): number | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? null : Number(raw);
  } catch {
    return null;
  }
}

/** Solo per i test: posizione di partenza fissa delle varianti di prova (`totem.secretStart`, es. «0,0,0,4»). */
function testStart(): number[] | null {
  try {
    const raw = window.localStorage.getItem('totem.secretStart');
    const o = raw ? raw.split(',').map(Number) : [];
    return o.length >= 3 && o.length <= 6 && o.every((v) => Number.isInteger(v) && v >= 0 && v < 6) && !o.every((v) => v === 0) ? o : null;
  } catch {
    return null;
  }
}

/** Solo per i test: avanzamento di partenza (0..12 per testa) di una partita Mix o Speed (`totem.secretMix`, es. «5,12,12,12»). */
function testMix(): number[] | null {
  try {
    const raw = window.localStorage.getItem('totem.secretMix');
    const c = raw ? raw.split(',').map(Number) : [];
    return c.length >= 4 && c.length <= 6 && c.every((v) => Number.isInteger(v) && v >= 1 && v <= 12) && !c.every((v) => v === 12) ? c : null;
  } catch {
    return null;
  }
}

const steps = (n: number) => `${n} ${n === 1 ? 'scatto' : 'scatti'}`;

/** Premi tra cui scegliere quando si chiude il primo giro (oggi solo il Sonno). */
const SLEEP_REWARD: EffectKind[] = ['sleep'];
/** Speed con effetti: il premio di chi chiude il primo giro. */
const SFX_PICK: EffectKind[] = ['sleep', 'chase'];

export function IncastroScreen() {
  const { go, back, settings, toast } = useApp();
  // «Prova con una partita guidata»: parte subito, contro Lepre Veloce, con un totem da 3 blocchi
  const [boot] = useState(peekTutorialRequest);
  useEffect(() => {
    clearTutorialRequest();
  }, []);
  const [bootSeed] = useState(() => (Math.random() * 2 ** 32) >>> 0);
  const [opp, setOpp] = useState<number>(() => (boot ? 0 : Math.min(4, Math.max(0, readJSON<number>(OPP_KEY, 1)))));
  const [game, setGame] = useState<IState | null>(() => (boot ? createGame(bootSeed, undefined, 3, false) : null));
  const [seed, setSeed] = useState(() => (boot ? bootSeed : 0));
  const [gameId, setGameId] = useState(boot ? 1 : 0);
  const [height, setHeight] = useState<number>(() => {
    if (boot) return 3;
    const h = readJSON<number>(HEIGHT_KEY, MAX_BLOCKS);
    return (HEIGHTS as readonly number[]).includes(h) ? h : MAX_BLOCKS;
  });
  const [mode, setMode] = useState<GameMode>(() => (!boot && readJSON<string>(MODE_KEY, 'effetti') === 'caos' ? 'caos' : 'effetti'));
  /** Gioco della serie in corso (fissato quando si preme «Gioca»). */
  const seriesMode = useRef<GameMode>('effetti');
  const [fmt, setFmt] = useState<Fmt>(() => (boot || readJSON<string>(FMT_KEY, 'bo3') === 'single' ? 'single' : 'bo3'));
  const [series, setSeries] = useState<Series>(() => NEW_SERIES(boot ? 'single' : 'bo3'));
  const [pieChoice, setPie] = useState<boolean>(() => !boot && readJSON<boolean>(PIE_KEY, false) === true);
  /** Tempo per turno (secondi, 0 = libero): scelto qui, fissato all'avvio della serie. */
  const [timeLimit, setTimeLimit] = useState<number>(() => {
    if (boot) return 0;
    const t = readJSON<number>(TIME_KEY, 0);
    return TIME_OPTIONS.some(([v]) => v === t) ? t : 0;
  });
  /** Tempo per turno della serie in corso (ms, 0 = libero). */
  const [seriesTime, setSeriesTime] = useState(0);
  const [rules, setRules] = useState<Rules>(() => {
    const r = boot ? 'effects' : readJSON<string>(RULES_KEY, 'effects');
    return r === 'laps' || r === 'mix' || r === 'speed' || r === 'speedfx' || r === 'rounds' ? r : 'effects';
  });
  /** Il Mix e Speed si giocano da 4 a 6 teste; Speed con effetti da 4 a 5 (a 6 teste il bot impiegherebbe troppo a calcolare). */
  const minHeight = rules === 'mix' || rules === 'speed' || rules === 'speedfx' || rules === 'rounds' ? 4 : 3;
  const maxHeight = rules === 'speedfx' ? 5 : 6;
  const gameHeight = Math.min(maxHeight, Math.max(minHeight, height));
  /** La regola della torta (non in Caos e Ordine né nei Due giri: il totem parte sempre allineato). */
  const pie = pieChoice && mode === 'effetti' && rules === 'effects';
  /** Regola della torta: totem da preparare (chi prepara) o da scegliere (chi sceglie chi inizia). */
  const [pre, setPre] = useState<{ o: number[]; preparer: 0 | 1; stage: 'prep' | 'choose' } | null>(null);
  const [help, setHelp] = useState(false);
  const [menu, setMenu] = useState(false);
  const seriesStamp = useRef(0);
  const profile = useProfile();
  const pieNames = [profile.nick, opp < 4 ? BOT_CHARS[opp].name : GUEST.name];
  const pieFaces = [PLAYER_FACES[profile.face].src, opp < 4 ? BOT_CHARS[opp].src : GUEST.src];
  const botBase = testNumber('totem.secretBotDelay') ?? 1000;
  /** Il gioco: Classico con Sonno, Rabbia e Inseguimento (una volta a testa, al posto di girare). */
  /** A 3 teste si gioca senza effetti (il classico puro: con l'Inseguimento il secondo giocatore vincerebbe sempre); da 4 teste ci sono Sonno, Rabbia e Inseguimento. */
  const mk = (g: IState): IState => (g.o.length > 3 ? withSleep(g, false, true, false, false, true) : g);

  // il bot che deve scegliere chi inizia ci pensa un po', poi sceglie (i livelli bassi sbagliano più spesso)
  useEffect(() => {
    if (!pre || pre.stage !== 'choose' || opp >= 4 || pre.preparer !== 0) return;
    const rng = createRng((seed ^ 0x9e3779b1) >>> 0);
    const good = startFavorsFirst(pre.o, pre.o.length > 3) ?? sleepStartingPlayerWins(pre.o); // con il Sonno gli esiti sono diversi dal Classico (tabella: nessun calcolo)
    const first = rng.next() < [0.5, 0.65, 0.85, 1][Math.min(3, opp)] ? good : !good;
    const o = pre.o;
    const t = setTimeout(() => {
      setGame(mk(createGameFrom(o, first ? 1 : 0)));
      setPre(null);
    }, Math.max(250, (botBase * 1.8) | 0));
    return () => clearTimeout(t);
  }, [pre, opp, seed, botBase]);

  const beginGame = (sr: Series) => {
    const s = testNumber('totem.secretSeed') ?? (Math.random() * 2 ** 32) >>> 0;
    setSeed(s);
    setGameId((n) => n + 1);
    if (rules === 'laps') {
      // Due giri (prova): il totem parte allineato sul Fuoco, niente torta; inizia chi ha perso (la prima a sorte)
      setPre(null);
      setGame(withLaps(createGame(s, sr.loser ?? undefined, height, false)));
    } else if (rules === 'rounds') {
      // Tre giri (prova): gioco classico con Sonno, Rabbia e Paura, al meglio di tre giri dal totem allineato con l'apertura a teste singole
      setPre(null);
      const forced = testStart(); // (solo per i test: un giro già oltre l'apertura, da questa posizione)
      const g = withRounds(createGame(s, sr.loser ?? undefined, forced ? forced.length : gameHeight, false));
      setGame(forced ? { ...g, o: forced, turn: 2, sleep: { ...g.sleep!, open: forced.map(() => 1) } } : g);
    } else if (rules === 'speedfx') {
      // Speed con effetti (prova): Sonno per tutti dal secondo giro; chi chiude il primo giro può scambiarlo con l'Inseguimento
      setPre(null);
      const forced = testMix(); // (solo per i test: una partita già avviata da questo avanzamento)
      const g = withSpeedFx(createGame(s, sr.loser ?? undefined, forced ? forced.length : gameHeight, false));
      setGame(forced ? { ...g, o: forced.map((x) => x % 6), turn: 2, sleep: { ...g.sleep!, laps: forced.map((x) => Math.floor(x / 6)), ...(forced.every((x) => x >= 6) ? { closed: true } : {}) } } : g);
    } else if (rules === 'speed') {
      // Speed (prova): come i Due giri, scatti senza limite; nel primo giro tutte le teste si fermano davanti al Fuoco e lì si sciolgono
      setPre(null);
      const forced = testMix(); // (solo per i test: una partita già avviata da questo avanzamento)
      const g = withSpeed(createGame(s, sr.loser ?? undefined, forced ? forced.length : gameHeight, false));
      setGame(forced ? { ...g, o: forced.map((x) => x % 6), turn: 2, sleep: { ...g.sleep!, laps: forced.map((x) => Math.floor(x / 6)) } } : g);
    } else if (rules === 'mix') {
      // Mix (prova): come i Due giri; chi chiude il primo giro (ultima testa sul Fuoco o oltre) vince il Sonno
      setPre(null);
      const forced = testMix(); // (solo per i test: una partita già avviata da questo avanzamento)
      const g = withMix(createGame(s, sr.loser ?? undefined, forced ? forced.length : gameHeight, false));
      setGame(forced ? { ...g, o: forced.map((x) => x % 6), turn: 2, sleep: { ...g.sleep!, laps: forced.map((x) => Math.floor(x / 6)) } } : g);
    } else if (seriesMode.current === 'caos') {
      // Caos e Ordine: il totem parte allineato al Fuoco, niente totem casuale e niente torta; inizia chi ha perso (la prima a sorte)
      setPre(null);
      const forced = testStart(); // (solo per i test: un Ordine già iniziato da questa posizione)
      const base = createCaosGame(forced ? forced.length : height, (sr.loser ?? (s % 2)) as 0 | 1);
      setGame(forced ? { ...base, o: forced, turn: 2, caos: { open: forced.map(() => 1) } } : base);
    } else if (pie) {
      // chi prepara il totem alterna a ogni partita: la prima la prepara il giocatore (posto 0)
      const preparer = ((sr.game - 1) % 2) as 0 | 1;
      const botPrepares = opp < 4 && preparer === 1;
      setGame(null);
      setPre({ o: balancedStart(s, height, height > 3), preparer, stage: botPrepares ? 'choose' : 'prep' });
    } else {
      setPre(null);
      const forced = testStart(); // (solo per i test)
      setGame(mk(forced ? createGameFrom(forced, 1) : createGame(s, sr.loser ?? undefined, height, height > 3)));
    }
  };
  /** Nuova serie (o partita singola). */
  const start = (nextOpp = opp) => {
    const sr = NEW_SERIES(fmt);
    seriesMode.current = mode;
    writeJSON(MODE_KEY, mode);
    seriesStamp.current = Date.now();
    setSeriesTime(boot || timeLimit === 0 ? 0 : (testNumber('totem.secretTimeMs') ?? timeLimit * 1000)); // (solo per i test: `totem.secretTimeMs`)
    writeJSON(TIME_KEY, timeLimit);
    setSeries(sr);
    setOpp(nextOpp);
    writeJSON(OPP_KEY, nextOpp);
    writeJSON(FMT_KEY, fmt);
    writeJSON(HEIGHT_KEY, height);
    writeJSON(PIE_KEY, pieChoice);
    writeJSON(RULES_KEY, rules);
    beginGame(sr);
  };
  const nextGame = () => {
    const sr = { ...series, game: series.game + 1 };
    setSeries(sr);
    beginGame(sr);
  };
  // serie finita contro un bot: punti (non contro l'Ospite sullo stesso telefono)
  useEffect(() => {
    if (!series.done || opp >= 4 || boot || rules !== 'effects') return;
    const a = awardSeries(`bot-${seriesStamp.current}`, { kind: 'bot', level: opp }, series.wins[0] > series.wins[1], series.fmt === 'bo3', dateKeyOf());
    if (a.points > 0 || a.delta !== 0) toast(awardMessage(a.points, a.delta, true));
  }, [series.done]); // eslint-disable-line react-hooks/exhaustive-deps
  const onGameOver = (winner: 0 | 1) =>
    setSeries((prev) => {
      const wins: [number, number] = [prev.wins[0], prev.wins[1]];
      wins[winner]++;
      return { ...prev, wins, loser: winner === 0 ? 1 : 0, done: prev.fmt === 'single' || wins[winner] >= 2 };
    });

  if (!game && pre) {
    const reduced = settings.reducedMotion ?? systemPrefersReducedMotion();
    const chooser = (1 - pre.preparer) as 0 | 1;
    if (pre.stage === 'prep') {
      return <PrepStage key={`p${gameId}`} initial={pre.o} reduced={reduced} stepMs={stepDuration(settings) * 2.2} chooserName={pieNames[chooser]} chooserFace={pieFaces[chooser]} onReady={(o) => setPre({ ...pre, o, stage: 'choose' })} onBack={() => (setPre(null), setGame(null))} />;
    }
    const botChooses = opp < 4 && chooser === 1;
    return (
      <ChooseStage
        key={`c${gameId}`}
        o={pre.o}
        reduced={reduced}
        stepMs={0}
        preparerName={pieNames[pre.preparer]}
        preparerFace={pieFaces[pre.preparer]}
        chooserName={pieNames[chooser]}
        waiting={botChooses}
        onChoose={(first) => {
          setGame(mk(createGameFrom(pre.o, first ? chooser : pre.preparer)));
          setPre(null);
        }}
      />
    );
  }
  if (!game) {
    return (
      <main className="mscreen" data-testid="incastro-setup">
        <CampStage />
        <div className="mdim" style={{ background: 'rgba(7,14,26,.55)' }} />
        <div className="mtop">
          <MIconButton icon="back" label="Indietro" onClick={back} data-testid="incastro-back" />
          <span className="mpill">Makoka</span>
          <MIconButton icon="help" label="Come si gioca" onClick={() => setHelp(true)} data-testid="incastro-help" />
        </div>
        <div className="mscroll" style={{ zIndex: 10 }}>
          <div className="mpanel mcol" style={{ padding: '14px 12px' }}>
            <h1 className="mh1">Chi vince il totem?</h1>
            <p className="msub" style={{ textAlign: 'center', margin: 0 }}>
              Giri un gruppo di blocchi. Chi allinea tutto il totem fa Makoka e vince.
              <br />
              {rules !== 'effects' ? 'Totem allineato sul Fuoco · due giri · prima mossa libera.' : mode === 'caos' ? 'Il totem parte allineato al Fuoco.' : `Totem casuale · prima mossa: ${firstMoveText(height)}.`}
            </p>
            <div className="mlbl" style={{ margin: 0 }}>Regole</div>
            <div className="mtokens" role="radiogroup" aria-label="Regole">
              {([['effects', 'Gioco attuale'], ['laps', 'Due giri (prova)'], ['mix', 'Mix (prova)'], ['speed', 'Speed (prova)'], ['speedfx', 'Speed con effetti (prova)'], ['rounds', 'Tre giri (prova)']] as const).map(([r, name]) => (
                <button key={r} type="button" role="radio" aria-checked={rules === r} className={`mtoken wide ${rules === r ? 'on' : ''}`} onClick={() => setRules(r)} data-testid={`rules-${r}`}>
                  {name}
                </button>
              ))}
            </div>
            {rules === 'effects' && <div className="mlbl" style={{ margin: 0 }}>Caos e Ordine</div>}
            {rules === 'effects' && (
            <div className="mtokens" role="radiogroup" aria-label="Caos e Ordine">
              {([['effetti', 'Disattivato'], ['caos', 'Attivato']] as const).map(([v, name]) => (
                <button key={v} type="button" role="radio" aria-checked={mode === v} className={`mtoken wide ${mode === v ? 'on' : ''}`} onClick={() => setMode(v)} data-testid={`mode-${v}`}>
                  {name}
                </button>
              ))}
            </div>
            )}
            {rules === 'effects' && mode === 'effetti' && (
              <p className="msub" style={{ margin: 0, textAlign: 'center' }} data-testid="mode-off-hint">
                Disattivato: si gioca come al solito, con un totem casuale equilibrato per chi inizia.
              </p>
            )}
            <div className="mlbl" style={{ margin: 0 }}>Avversario</div>
            <div style={{ display: 'grid', gap: 8 }} role="radiogroup" aria-label="Avversario">
              {OPPONENTS.map((o, k) => (
                <button key={o.name} type="button" role="radio" aria-checked={opp === k} className={`mtoken wide mmode ${opp === k ? 'on' : ''}`} onClick={() => setOpp(k)} data-testid={`opp-${k}`} style={{ borderRadius: 16 }}>
                  <span className="mopp">
                    <Face src={k < 4 ? BOT_CHARS[k].src : GUEST.src} size={46} />
                    <span>
                      <b>{k < 4 ? BOT_CHARS[k].name : o.name}</b>
                      <small>{k < 4 ? (o.hint ? `${o.name} · ${o.hint}` : o.name) : o.hint}</small>
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <div className="mlbl" style={{ margin: 0 }}>Altezza del totem</div>
            <div className="mtokens" role="radiogroup" aria-label="Altezza del totem">
              {HEIGHTS.filter((h) => h >= minHeight && h <= maxHeight).map((h) => (
                <button key={h} type="button" role="radio" aria-checked={gameHeight === h} className={`mtoken mmode ${gameHeight === h ? 'on' : ''}`} onClick={() => setHeight(h)} data-testid={`height-${h}`} style={{ width: 'auto', flex: 1, borderRadius: 16 }}>
                  <b>{h}</b>
                  <small>{HEIGHT_LABEL[h]}</small>
                </button>
              ))}
            </div>
            <div className="mlbl" style={{ margin: 0 }}>Formato</div>
            <div className="mtokens" role="radiogroup" aria-label="Formato">
              {([['bo3', 'Meglio di tre'], ['single', 'Partita singola']] as const).map(([f, name]) => (
                <button key={f} type="button" role="radio" aria-checked={fmt === f} className={`mtoken wide ${fmt === f ? 'on' : ''}`} onClick={() => setFmt(f)} data-testid={`fmt-${f}`}>
                  {name}
                </button>
              ))}
            </div>
            <div className="mlbl" style={{ margin: 0 }}>Tempo per turno</div>
            <div className="mtokens" role="radiogroup" aria-label="Tempo per turno">
              {TIME_OPTIONS.map(([t, name]) => (
                <button key={t} type="button" role="radio" aria-checked={timeLimit === t} className={`mtoken ${timeLimit === t ? 'on' : ''}`} onClick={() => setTimeLimit(t)} data-testid={`time-${t}`} style={{ width: 'auto', flex: 1 }}>
                  {name}
                </button>
              ))}
            </div>
            {timeLimit > 0 && (
              <p className="msub" style={{ margin: 0, textAlign: 'center' }} data-testid="time-hint">
                Se il tempo finisce il turno passa all'avversario. Il tempo si ferma solo durante le animazioni.
              </p>
            )}
            {mode === 'effetti' && rules === 'effects' && (
            <>
                <div className="mlbl" style={{ margin: 0 }}>Chi inizia</div>
                <div className="mtokens" role="radiogroup" aria-label="Chi inizia">
                  {([[false, 'A sorte'], [true, 'Regola della torta']] as const).map(([v, name]) => (
                    <button key={name} type="button" role="radio" aria-checked={pie === v} className={`mtoken wide ${pie === v ? 'on' : ''}`} onClick={() => setPie(v)} data-testid={v ? 'pie-on' : 'pie-off'}>
                      {name}
                    </button>
                  ))}
                </div>
                {pie && <p className="msub" style={{ margin: 0, textAlign: 'center' }}>Uno prepara il totem, l'altro sceglie se iniziare.</p>}
            </>
            )}
            {rules === 'rounds' ? (
              <p className="msub" style={{ margin: 0, textAlign: 'center' }} data-testid="rounds-hint">
                Al meglio di tre giri: chi completa il totem vince il giro e un punto, chi arriva a 2 punti vince la partita. Ogni giro parte dal totem allineato sul Fuoco: finché una testa è ancora lì si gira una testa sola (senza tornare al Fuoco), poi si gioca il classico (1–5 scatti, le teste allineate restano unite). Ognuno ha un Sonno, una Rabbia e una Paura per tutta la partita, da usare al posto di una mossa. Il giro successivo lo inizia chi ha perso. Da 4 a 6 teste, partite di prova (senza punti).
              </p>
            ) : rules === 'speedfx' ? (
              <p className="msub" style={{ margin: 0, textAlign: 'center' }} data-testid="speedfx-hint">
                Come Speed: due giri, nessun limite di scatti, nel primo giro tutte le teste si fermano davanti al Fuoco e lì ripartono da sole. In più ognuno parte con un Sonno, che si usa solo dal secondo giro: una volta, al posto di girare, addormenti un animale, che per la mossa dell'avversario è come se non ci fosse. Chi chiude il primo giro sceglie: tiene il Sonno o lo scambia con l'Inseguimento (una testa gira da sola, poi una testa sopra di lei gira da sola, di quanti scatti vuoi). Da 4 a 5 teste, partite di prova (senza punti).
              </p>
            ) : rules === 'speed' ? (
              <p className="msub" style={{ margin: 0, textAlign: 'center' }} data-testid="speed-hint">
                Come i Due giri: il totem parte allineato sul Fuoco, ogni testa deve fare due giri e finché una testa è ancora sul Fuoco ogni mossa gira una sola testa. Ma non c'è limite di scatti: un gruppo gira fin dove le regole lo fermano. Nel primo giro tutte le teste, sole o in blocco, si fermano davanti al Fuoco; lì non sono allineate tra loro e ognuna riparte da sola, subito, senza aspettare le altre (anche con un giro intero in una mossa). Nel secondo giro una rotazione si ferma al primo allineamento con un vicino che sta davanti. Vince chi porta l'ultima testa alla fine del secondo giro. Nessun effetto, da 4 a 6 teste, partite di prova (senza punti).
              </p>
            ) : rules === 'mix' ? (
              <p className="msub" style={{ margin: 0, textAlign: 'center' }} data-testid="mix-hint">
                Come i Due giri: il totem parte allineato sul Fuoco e ogni testa deve fare due giri; le teste si colorano al primo scatto oltre il Fuoco. Al primo passaggio una testa sola supera il Fuoco senza fermarsi (anche la base); un gruppo di teste allineate invece si ferma davanti al Fuoco e lì si scioglie: ogni testa riparte da sola. Chi chiude il primo giro, portando l'ultima testa (o l'ultimo blocco) sul Fuoco o oltre, vince il Sonno: una volta, al posto di girare, addormenta un animale, che per la mossa dell'avversario è come se non ci fosse. Vince chi porta l'ultima testa alla fine del secondo giro (vale anche con un animale addormentato). Da 4 a 6 teste, partite di prova (senza punti).
              </p>
            ) : rules === 'laps' ? (
              <p className="msub" style={{ margin: 0, textAlign: 'center' }} data-testid="laps-hint">
                Ogni testa deve fare due giri. Il totem parte allineato sul Fuoco: finché una testa è ancora lì, ogni mossa gira una sola testa (da 1 a 5 scatti) e nessuna può superare il Fuoco. Poi si gioca come sempre, ma due teste si allineano solo se sono allo stesso giro. Le teste partono con i colori un po' spenti e tornano a colori pieni al primo scatto oltre il Fuoco (ferme davanti al Fuoco restano spente). La base si ferma davanti al Fuoco a fine primo giro e poi riparte. Vince chi porta l'ultima testa alla fine del secondo giro. Nessun effetto, partite di prova (senza punti).
              </p>
            ) : mode === 'caos' ? (
              <p className="msub" style={{ margin: 0, textAlign: 'center' }} data-testid="caos-hint">
                Nessun effetto. CAOS: a turno si ruota una testa da sola (da 1 a 5 scatti, mai di nuovo a 0°) finché tutte hanno lasciato il Fuoco. ORDINE: si gioca il classico; c'è la Caccia: con un cerchio aperto tocchi un'altra testa e premi «Caccia» per muovere due teste una dopo l'altra, ma solo se insieme chiudono il totem. Inizia a sorte la prima partita, poi chi ha perso.
              </p>
            ) : height > 3 ? (
              <p className="msub" style={{ margin: 0, textAlign: 'center' }} data-testid="sleep-hint">
                Una volta a testa puoi addormentare un animale al posto di girare (ogni animale una sola volta per partita): per la mossa dell'avversario è come se non ci fosse. Una volta a testa puoi anche far arrabbiare un animale al posto di girare: se è allineato (con una testa o con il Fuoco) si stacca di uno scatto, e per la mossa dell'avversario non può allinearsi con nessuno. Una volta a testa puoi inseguire: scegli una testa che insegue e una che sta sopra, poi decidi le due rotazioni, a piacere (possono staccare allineamenti e crearne di nuovi). Un solo effetto per animale.
              </p>
            ) : (
              <p className="msub" style={{ margin: 0, textAlign: 'center' }} data-testid="sleep-hint">
                A 3 teste si gioca senza effetti: solo rotazioni, il classico.
              </p>
            )}
            <MButton tone="pri" onClick={() => start(opp)} data-testid="incastro-start" style={{ fontSize: '1.2rem' }}>
              Gioca
            </MButton>
          </div>
        </div>
        {help && <HelpModal n={height} onClose={() => setHelp(false)} />}
      </main>
    );
  }
  return <Play key={gameId} game0={game} seed={seed} opp={opp} series={series} onGameOver={onGameOver} onNext={nextGame} onRestart={() => start(opp)} onChange={() => setGame(null)} onHome={() => go('home')} help={help} setHelp={setHelp} menu={menu} setMenu={setMenu} settings={settings} pie={pie} limit={seriesTime} />;
}

export interface PlayProps {
  game0: IState;
  /** Stato prima della prima mossa, se `game0` è già a partita iniziata (ricollegamento). */
  initial?: IState;
  seed: number;
  opp: number;
  series: Series;
  onGameOver: (winner: 0 | 1) => void;
  onNext: () => void;
  onRestart: () => void;
  onChange: () => void;
  onHome: () => void;
  help: boolean;
  setHelp: (v: boolean) => void;
  menu: boolean;
  setMenu: (v: boolean) => void;
  settings: ReturnType<typeof useApp>['settings'];
  /** Partita online: lo stato arriva dal server (io sono sempre il giocatore 0). */
  remote?: RemotePlay;
  /** Makoka del giorno: nessuna preparazione, nessun suggerimento, fine partita con le stelle. */
  puzzle?: PuzzleCtx;
  /** Regola della torta: a fine partita si dice chi prepara la prossima. */
  pie?: boolean;
  /** Tempo per turno in millisecondi (0 o assente = libero). */
  limit?: number;
}

export interface PuzzleCtx {
  /** Mosse che bastano a chi gioca bene. */
  moves: number;
  /** Allenamento (dopo il tentativo ufficiale): non viene salvato e non dà stelle. */
  practice: boolean;
  /** Esito dell'ultimo tentativo (null finché non finisce). */
  result: { solved: boolean; used: number; stars: number } | null;
  onFinish: (solved: boolean, used: number) => void;
  onRetry: () => void;
  onShare: () => void;
  /** Mostra la soluzione (la linea di gioco perfetta). */
  onSolution: () => void;
}

export interface RemotePlay {
  names: [string, string];
  faces: [string, string];
  send: (m: IMove) => void;
  /** Registra un ascoltatore degli stati che arrivano dal server; restituisce la funzione per annullare. */
  subscribe: (cb: (s: IState) => void) => () => void;
  oppConnected: boolean;
  iAmReady: boolean;
  /** Se la serie è finita perché l'avversario (o io) ha abbandonato: chi vince (0 = io). */
  forfeitWinner: 0 | 1 | null;
}


export function Play({ game0, initial, seed, opp, series, onGameOver, onNext, onRestart, onChange, onHome, help, setHelp, menu, setMenu, settings, remote, puzzle, pie, limit = 0 }: PlayProps) {
  const [game, setGame] = useState<IState>(game0);
  const n = game0.o.length;
  /** Gli animali dalla base alla cima: il gufo sta sempre in cima. */
  const order = useMemo(() => totemFor(n), [n]);
  const base0 = useMemo(() => range(0, n - 1), [n]);
  /** Nome dell'animale che sta in `pos` (con la Paura gli animali cambiano posto). */
  const nameAt = useCallback((g: Pick<IState, 'sleep'>, pos: number) => ANIMAL_NAMES_IT[order[animalAt(g, pos)]], [order]);
  const human2 = !remote && opp === 4;
  const profile = useProfile();
  const names = useMemo(() => (remote ? remote.names : human2 ? [profile.nick, GUEST.name] : [profile.nick, BOT_CHARS[Math.min(3, opp)].name]), [remote, human2, opp, profile.nick]);
  const faceSrc = useMemo(() => (remote ? remote.faces : [PLAYER_FACES[profile.face].src, human2 ? GUEST.src : BOT_CHARS[Math.min(3, opp)].src]), [remote, human2, opp, profile.face]);
  const [replay, setReplay] = useState(false);
  // partita guidata: le prime mosse sono spiegate da Nonno Luna Grigia
  const { updateSettings } = useApp();
  const [tutDone, setTutDone] = useState(false);
  const coachOn = !remote && !puzzle && !settings.tutorialSeen && !tutDone;
  const finishTutorial = () => {
    setTutDone(true);
    updateSettings({ tutorialSeen: true });
  };
  const reduced = settings.reducedMotion ?? systemPrefersReducedMotion();
  const stepMs = stepDuration(settings) * 2.2;
  /** Unità di tempo (ms) e scala delle animazioni: nei test si riducono. */
  const base = testNumber('totem.secretBotDelay') ?? 1000;
  const k = reduced ? 0.02 : Math.max(0.04, base / 1000);

  // preparazione del totem: i blocchi cadono uno dopo l'altro (girati a caso), poi si mettono nella posizione di partenza
  /** Rabbia: chi doveva muovere non ha mosse legali e perde. Prima si spiega perché (`stuck`), poi il totem si chiude da solo (`closing`) e parte il Makoka. */
  const [closing, setClosing] = useState(false);
  const [stuck, setStuck] = useState<{ loser: 0 | 1; animal: number; kind?: 'stall' | 'wake' } | null>(null);
  /** Il volto arrabbiato resta finché l'avversario ha finito la sua mossa (anche dopo che lo stato l'ha già calmato). */
  const [linger, setLinger] = useState<{ pos: number; key: number } | null>(null);
  /** Il totem parte sempre sotto la fascia dei messaggi: lo spazio riservato cresce se i messaggi sono più alti (e non si restringe più, per non far ballare il totem). */
  const infoRef = useRef<HTMLDivElement>(null);
  const [infoInset, setInfoInset] = useState(182);
  useEffect(() => {
    const el = infoRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => setInfoInset((prev) => Math.max(prev, Math.min(Math.ceil(el.offsetTop + el.offsetHeight) + 10, Math.round(window.innerHeight * 0.42))));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  /** Il volto arrabbiato resta finché l'avversario ha finito la sua mossa (anche dopo che lo stato l'ha già calmato). */
  // interfaccia legata al turno: cambiando turno si azzera
  /** `tap`: l'animale toccato (può non essere la base del gruppo); `sleepPick`: animale pronto a essere addormentato (da confermare). */
  type Ui = { dbl?: number | null; dblR2?: number | null; turn: number; sel: number | null; steps: number | null; intent: IMove | null; tap: number | null; sleepPick: number | null; spKind?: 'sleep' | 'rage' | 'chase' | 'fear'; chasing?: boolean; chaseHead?: number | null; chaseTo?: number | null; chaseR1?: number | null; chaseR2?: number | null; fearing?: boolean; fearHead?: number | null; fearTo?: number | null };
  const [uiRaw, setUi] = useState<Ui>({ turn: -1, sel: null, steps: null, intent: null, tap: null, sleepPick: null });
  const ui: Ui = uiRaw.turn === game.turn ? uiRaw : { turn: game.turn, sel: null, steps: null, intent: null, tap: null, sleepPick: null };
  const patch = (p: Partial<typeof ui>) => setUi({ ...ui, ...p, turn: game.turn });
  /** Paura: durante la scelta si vede subito l'anteprima del totem con la testa nel posto scelto (le altre scivolano); a conferma lo stato è già questo. */
  const view: IState = useMemo(() => {
    if (ui.chasing && ui.chaseHead != null && ui.chaseTo != null) {
      // Inseguimento: l'anteprima mostra subito le rotazioni già scelte
      const r1 = ui.chaseR1 ?? 0;
      const r2 = ui.chaseR2 ?? 0;
      if (r1 === 0 && r2 === 0) return game;
      if (isSpeedFx(game)) {
        // Speed con effetti: l'anteprima segue l'avanzamento (giri compresi)
        const c = progressOfState(game).map((x, i) => (i === ui.chaseHead ? x + r1 : i === ui.chaseTo ? x + r2 : x));
        return { ...game, o: c.map((x) => x % 6), sleep: { ...game.sleep!, laps: c.map((x) => Math.floor(x / 6)) } };
      }
      return { ...game, o: chaseApply(game.o, ui.chaseHead, ui.chaseTo, [r1, r2]) };
    }
    if (!ui.fearing || ui.fearHead == null || ui.fearTo == null) return game;
    try {
      return applySleepMove(game, { pos: ui.fearHead, steps: -2, to: ui.fearTo });
    } catch {
      return game;
    }
  }, [game, ui.chasing, ui.chaseHead, ui.chaseTo, ui.chaseR1, ui.chaseR2, ui.fearing, ui.fearHead, ui.fearTo]);
  const [phase, setPhase] = useState<'drop' | 'spin' | 'done'>(reduced || puzzle ? 'done' : 'drop');
  const intro = phase !== 'done';
  // in Speed gli angoli seguono l'avanzamento (0..12), così un giro intero in una mossa si vede girare. Memorizzato: un array nuovo a ogni
  // disegno farebbe ripartire l'animazione all'infinito (ridisegni continui, l'interfaccia non risponde più)
  const speedView = isSpeed(view);
  const shown = useMemo(
    () => (phase === 'drop' ? view.o.map((x) => (game.caos ? x : (x + 2) % 6)) : closing ? view.o.map(() => 0) : speedView ? progressOfState(view) : view.o),
    [phase, view, game.caos, closing, speedView],
  );
  const permNow = view.sleep?.perm ?? base0;
  const angles = useTweenedAngles(permNow, shown, reduced ? 0 : stepMs);
  const posTarget = useMemo(() => base0.map((a) => permNow.indexOf(a)), [base0, permNow]);
  const posF = useTweenedPositions(posTarget, reduced ? 0 : stepMs);
  /** Suggerimento «trascina per girare»: solo finché non si è mai girato il totem. */
  const [dragHint, setDragHint] = useState(() => {
    try {
      return window.localStorage.getItem(DRAG_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const onFirstDrag = useCallback(() => {
    setDragHint(false);
    try {
      window.localStorage.setItem(DRAG_KEY, '1');
    } catch {
      /* senza archiviazione il suggerimento ricompare */
    }
  }, []);
  const botTurn = !remote && !game.over && !human2 && game.current === 1 ? true : false;
  /** Caos e Ordine: titolo grande al centro all'inizio di Caos e Ordine (gioco fermo finché compare). */
  const [phaseTitle, setPhaseTitle] = useState<{ kind: 'chaos' | 'order'; key: number } | null>(null);
  const phaseTitleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showPhaseTitle = useCallback((kind: 'chaos' | 'order') => {
    setPhaseTitle({ kind, key: Date.now() });
    sfx(kind);
    if (phaseTitleTimer.current) clearTimeout(phaseTitleTimer.current);
    phaseTitleTimer.current = setTimeout(() => setPhaseTitle(null), PHASE_TITLE_MS);
  }, []);
  useEffect(() => () => {
    if (phaseTitleTimer.current) clearTimeout(phaseTitleTimer.current);
  }, []);
  /** Turno in cui il Caos è appena finito (si dice che da ora le teste allineate restano incollate). */
  const [openEnd, setOpenEnd] = useState<number | null>(null);
  // finita la preparazione del totem si annuncia il Caos
  useEffect(() => {
    if (intro || puzzle || !game0.caos || game0.turn !== 0) return;
    const t = setTimeout(() => showPhaseTitle('chaos'), 0);
    return () => clearTimeout(t);
  }, [intro, puzzle, game0, showPhaseTitle]);
  /** La Caccia (doppia mossa) è in corso: prima gira la testa 1, poi la 2. */
  const [hunting, setHunting] = useState(false);
  /** Mix: chi chiude il primo giro vince il Sonno; il popup compare a rotazione finita e ferma il gioco finché non si chiude. */
  const [reward, setReward] = useState<{ player: 0 | 1; key: number; shown: boolean; options?: EffectKind[]; title?: string; sub?: string } | null>(null);
  const closeReward = useCallback(() => setReward(null), []);
  /** Speed con effetti: chi ha appena chiuso il primo giro deve scegliere il premio (popup a rotazione finita). */
  const pickPending = !game.over && game.sleep?.pick !== undefined;
  const [pickReady, setPickReady] = useState<number | null>(null);
  /** Tre giri: popup di fine giro (a rotazione finita); ferma il gioco finché non si chiude. */
  const [lapPop, setLapPop] = useState<{ key: number; winner: 0 | 1; pts: [number, number]; nextLap: number; starter: 0 | 1; shown: boolean } | null>(null);
  const closeLap = useCallback(() => setLapPop(null), []);
  const myTurn = !game.over && !botTurn && !intro && !phaseTitle && !hunting && !reward && !pickPending && !lapPop && (!remote || game.current === 0);

  const [fx, setFx] = useState<SceneEffect[]>([]);
  const [caption, setCaption] = useState<{ text: string; key: number } | null>(null);
  // il gruppo che sta girando l'avversario (online o bot): si illumina d'azzurro per tutta la rotazione
  const [oppGlow, setOppGlow] = useState<{ lo: number; hi: number } | null>(null);
  const oppGlowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const vibRef = useRef(settings.vibration);
  useEffect(() => {
    vibRef.current = settings.vibration;
  }, [settings.vibration]);
  const [notice, setNotice] = useState<string | null>(null);
  /** Fine partita: prima l'animazione di vittoria, poi compare il risultato. */
  const [showEnd, setShowEnd] = useState(false);
  /** La festa di vittoria parte quando l'ultima rotazione è finita. */
  const [celebrate, setCelebrate] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const fxTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noIntro = !!puzzle;
  useEffect(() => {
    if (reduced || noIntro) return;
    const t1 = setTimeout(() => setPhase('spin'), 1900 * k);
    const t2 = setTimeout(() => setPhase('done'), 1900 * k + 1250);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [reduced, noIntro, k]);
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      if (fxTimer.current) clearTimeout(fxTimer.current);
    },
    [],
  );

  /** Cosa succede dopo una mossa (didascalia, effetti, fine partita): uguale per le mosse locali e per quelle dal server. */
  const announce = useCallback(
    (state: IState | null, next: IState) => {
      if (state && inCaos(state) && !inCaos(next) && !next.over) {
        // Caos e Ordine: l'ultima testa ha lasciato il Fuoco, inizia l'Ordine
        setOpenEnd(next.turn);
        showPhaseTitle('order');
      }
      if (state && next.log.at(-1)?.pick) {
        // Speed con effetti: chi ha chiuso il primo giro ha scelto il premio
        const ev = next.log.at(-1)!;
        const who = names[ev.player];
        const skip = ev.skipped !== undefined ? ` ${names[ev.skipped]} non ha mosse e salta il turno.` : '';
        setCaption({ text: `${ev.pick === 'chase' ? `${who} scambia il Sonno con l'Inseguimento.` : `${who} tiene il Sonno.`}${skip}`, key: next.turn });
        setOppGlow(null);
        // la scelta del bot (o dell'avversario online) si annuncia con il popup, che si chiude da solo
        if (ev.player === 1 && !human2) setReward({ player: 1, key: next.turn, shown: true, options: [ev.pick!], title: ev.pick === 'chase' ? `${who} sceglie l'Inseguimento` : `${who} tiene il Sonno`, sub: 'Ha chiuso il primo giro e ha scelto il premio.' });
      } else if (state && next.log.at(-1)?.timeout) {
        // tempo scaduto: il turno passa all'avversario
        setCaption({ text: `${names[next.log.at(-1)!.player]} ha finito il tempo: tocca a ${names[next.current]}.`, key: next.turn });
        setOppGlow(null);
      } else if (state && next.log.at(-1)?.fear !== undefined) {
        // Paura: una testa scappa in verticale (sostituisce la rotazione)
        const ev = next.log.at(-1)!;
        const f = ev.fear!;
        const top = n - 1;
        const dest = f.to === top ? 'in cima' : f.to === 0 ? 'alla base' : `al posto ${f.to + 1}`;
        const skip = ev.skipped !== undefined ? ` ${names[ev.skipped]} non ha mosse e salta il turno.` : '';
        setCaption({ text: `${names[ev.player]} fa scappare ${withArticle(ANIMAL_NAMES_IT[order[f.animal]])}: ${f.to > f.from ? 'sale' : 'scende'} ${dest} e gli altri scivolano.${next.sleep?.v2 ? ' Resta bloccat' + (ANIMAL_NAMES_IT[order[f.animal]] === 'Aquila' ? 'a' : 'o') + ' per la mossa dell’avversario.' : ''}${skip}`, key: next.turn });
        setOppGlow(null);
        setFx([{ id: `${next.turn}-fear`, pos: f.to, kind: 'touch' }]);
        if (fxTimer.current) clearTimeout(fxTimer.current);
        fxTimer.current = setTimeout(() => setFx([]), 1600);
      } else if (state && next.over && next.log.at(-1)?.wakeWin) {
        // Sonno: tutto si allinea mentre un animale dorme, quindi il totem è completo solo al suo risveglio, all'inizio del turno di chi l'ha addormentato: vince lui
        const ev = next.log.at(-1)!;
        const winner = next.winner as 0 | 1;
        const sleepPos = state.sleep!.sleeper;
        setCaption({ text: `${names[ev.player]} allinea tutto, ma ${withArticle(nameAt(state, sleepPos))} dorme: al risveglio il totem è completo e vince ${names[winner]}.`, key: next.turn });
        setOppGlow(null);
        setStuck({ loser: ev.player, animal: animalAt(state, sleepPos), kind: 'wake' });
        const animMs = stepMs === 0 ? 0 : Math.min(3000, ev.move.steps * stepMs) + 80;
        const hold = Math.max(300, 3400 * k);
        timers.current.push(
          setTimeout(() => {
            setFx([{ id: `${next.turn}-end`, pos: 0, kind: 'fire' }]);
            vibrate('end', vibRef.current);
            onGameOver(winner);
            setCelebrate(true);
          }, animMs + hold),
        );
        timers.current.push(setTimeout(() => setShowEnd(true), animMs + hold + Math.max(150, 3000 * k)));
        timers.current.push(setTimeout(() => setFx([]), animMs + hold + 4200));
      } else if (state && next.over && next.log.at(-1)?.stuck !== undefined) {
        // Rabbia: l'avversario non ha nessuna mossa legale e perde: lo si dice, poi il totem si chiude da solo e parte il Makoka
        const ev = next.log.at(-1)!;
        const loser = ev.stuck!;
        const animal = ev.rage!;
        setCaption({ text: `${names[ev.player]} fa arrabbiare ${withArticle(nameAt(state, animal))}: ${names[loser]} non ha nessuna mossa legale e perde.`, key: next.turn });
        setOppGlow(null);
        setStuck({ loser, animal: animalAt(state, animal) });
        setFx([{ id: `${next.turn}-rage`, pos: animal, kind: 'touch' }]);
        if (fxTimer.current) clearTimeout(fxTimer.current);
        const hold = Math.max(300, 3400 * k); // il tempo di leggere perché la partita finisce
        const maxSteps = Math.max(...next.o.map((v) => (6 - v) % 6));
        const closeMs = stepMs === 0 ? 0 : Math.min(3000, maxSteps * stepMs) + 80;
        timers.current.push(setTimeout(() => setClosing(true), hold));
        timers.current.push(
          setTimeout(() => {
            setFx([{ id: `${next.turn}-end`, pos: 0, kind: 'fire' }]);
            vibrate('end', vibRef.current);
            onGameOver(next.winner as 0 | 1);
            setCelebrate(true);
          }, hold + closeMs),
        );
        timers.current.push(setTimeout(() => setShowEnd(true), hold + closeMs + Math.max(150, 3000 * k)));
        timers.current.push(setTimeout(() => setFx([]), hold + closeMs + 4200));
      } else if (state && next.log.at(-1)?.chase !== undefined) {
        // Inseguimento: due rotazioni di fila, ognuna fino al suo allineamento (sostituisce la rotazione)
        const ev = next.log.at(-1)!;
        const who = names[ev.player];
        const { first, second, r } = ev.chase!;
        const skip = ev.skipped !== undefined ? ` ${names[ev.skipped]} non ha mosse e salta il turno.` : '';
        const cap1 = (t: string) => t.replace(/^./, (c) => c.toUpperCase());
        const body = second >= 0 ? `${cap1(withArticle(nameAt(state, first)))} ruota di ${steps(r[0])} e ${withArticle(nameAt(state, second))} di ${steps(r[1])}` : `${cap1(withArticle(nameAt(state, first)))} ruota di ${steps(r[0])} (nessuna testa sopra di lei da inseguire)`;
        setCaption({ text: `${who} insegue: ${body}.${next.over ? ' Il totem è completo!' : ''}${skip}`, key: next.turn });
        setOppGlow(null);
        setFx([{ id: `${next.turn}-chase`, pos: first, kind: 'touch' }, ...(second >= 0 ? [{ id: `${next.turn}-chase2`, pos: second, kind: 'touch' as const }] : [])]);
        if (fxTimer.current) clearTimeout(fxTimer.current);
        fxTimer.current = setTimeout(() => setFx([]), 1200);
        if (next.over) {
          onGameOver(next.winner as 0 | 1);
          timers.current.push(setTimeout(() => setCelebrate(true), 300));
          timers.current.push(setTimeout(() => setShowEnd(true), 300 + Math.max(150, 3000 * k)));
        }
      } else if (state && next.log.at(-1)?.rage !== undefined) {
        // Rabbia: un animale si arrabbia (sostituisce la rotazione)
        const ev = next.log.at(-1)!;
        const who = names[ev.player];
        const skip = ev.skipped !== undefined ? ` ${names[ev.skipped]} non ha mosse e salta il turno.` : '';
        setCaption({ text: `${who} fa arrabbiare ${withArticle(nameAt(state, ev.rage!))}${ev.detached ? ': si stacca di uno scatto' : ''}. Per questa mossa non può allinearsi con nessuno.${skip}`, key: next.turn });
        setOppGlow(null);
        setFx([{ id: `${next.turn}-rage`, pos: ev.rage!, kind: 'touch' }]);
        if (fxTimer.current) clearTimeout(fxTimer.current);
        fxTimer.current = setTimeout(() => setFx([]), 1200);
      } else if (state && next.log.at(-1)?.sleep !== undefined) {
        // Sonno: un animale si addormenta (sostituisce la rotazione)
        const ev = next.log.at(-1)!;
        const who = names[ev.player];
        const skip = ev.skipped !== undefined ? ` ${names[ev.skipped]} non ha mosse e salta il turno.` : '';
        setCaption({ text: `${who} addormenta ${withArticle(nameAt(state, ev.sleep!))}: non gira e non si allinea.${skip}`, key: next.turn });
        setOppGlow(null);
        setFx([{ id: `${next.turn}-sleep`, pos: ev.sleep!, kind: 'touch' }]);
        if (fxTimer.current) clearTimeout(fxTimer.current);
        fxTimer.current = setTimeout(() => setFx([]), 1200);
        if (next.over) {
          onGameOver(next.winner as 0 | 1);
          timers.current.push(setTimeout(() => setCelebrate(true), 300));
          timers.current.push(setTimeout(() => setShowEnd(true), 300 + Math.max(150, 3000 * k)));
        }
      } else if (state) {
        const ev = next.log.at(-1)!;
        const m = ev.move;
        const g = grpOf(state, m.pos) ?? { lo: m.pos, hi: m.pos, members: [m.pos], below: 0, above: 0, max: 0, anchored: false };
        const who = names[ev.player];
        const glue = ev.gluedBelow && ev.gluedAbove ? ' e si allinea sopra e sotto' : ev.gluedBelow ? ' e si allinea al blocco sotto' : ev.gluedAbove ? ' e si allinea al blocco sopra' : '';
        const group = g.members.length > 1 ? ' (con i blocchi già allineati)' : '';
        const brokeTxt = ev.broke !== undefined ? ` Il legame con ${withArticle(nameAt(state, ev.broke))} che dorme si spezza.` : '';
        const cap1 = (t: string) => t.replace(/^./, (c) => c.toUpperCase());
        const woke = state.sleep && state.sleep.sleeper >= 0 ? ` ${cap1(withArticle(nameAt(state, state.sleep.sleeper)))} si risveglia.` : state.sleep && (state.sleep.angry ?? -1) >= 0 ? ` ${cap1(withArticle(nameAt(state, state.sleep.angry!)))} si calma.` : '';
        const dbl = ev.double ? ` Poi (2) gira ${withArticle(nameAt(state, ev.double.pos))} di ${steps(ev.double.steps)}: la caccia riesce e il totem è completo!` : '';
        setCaption({ text: `${who} ${ev.double ? 'lancia la caccia: prima gira' : 'gira'} ${withArticle(nameAt(state, g.lo))}${group} di ${steps(m.steps)}${glue}.${dbl}${ev.passWin ? ' Ha chiuso il primo giro (tutte le teste sul Fuoco o oltre): vince il Sonno!' : ''}${ev.closeLap ? ' Chiude il primo giro e sceglie il premio.' : ''}${brokeTxt}${woke}${ev.skipped !== undefined ? ` ${names[ev.skipped]} non ha mosse e salta il turno.` : ''}`, key: next.turn });
        // nessun effetto sulla rotazione: solo quando due teste si allineano (onda di luce sul giunto) o la base si allinea al Fuoco
        const eff: SceneEffect[] = [];
        if (ev.gluedBelow) eff.push(g.lo === 0 ? { id: `${next.turn}-fire`, pos: 0, kind: 'fire' } : { id: `${next.turn}-below`, pos: g.lo - 1, kind: 'glue' });
        if (ev.gluedAbove) eff.push({ id: `${next.turn}-above`, pos: g.hi, kind: 'glue' });
        if ((next.over || ev.lapWin !== undefined) && !eff.some((e) => e.kind === 'fire')) eff.push({ id: `${next.turn}-end`, pos: 0, kind: 'fire' });
        // gli effetti partono quando le teste hanno finito di girare e sono davvero allineate
        const animMs = stepMs === 0 ? 0 : Math.min(3000, (ev.double?.steps ?? m.steps) * stepMs) + 80;
        if (ev.closeLap) {
          const key = next.turn;
          setPickReady(null);
          timers.current.push(setTimeout(() => setPickReady(key), animMs + 120));
        }
        if (ev.passWin && !next.over) {
          const key = next.turn;
          setReward({ player: ev.player, key, shown: false });
          timers.current.push(setTimeout(() => setReward((p) => (p?.key === key ? { ...p, shown: true } : p)), animMs + 120));
        }
        const wasAngry = state.sleep?.angry ?? -1;
        if (wasAngry >= 0) {
          setLinger({ pos: wasAngry, key: next.turn });
          timers.current.push(setTimeout(() => setLinger((p) => (p?.key === next.turn ? null : p)), animMs + Math.max(450, 900 * k)));
        } else setLinger(null);
        if (oppGlowTimer.current) clearTimeout(oppGlowTimer.current);
        if (ev.player === 1) {
          setOppGlow({ lo: g.lo, hi: g.hi });
          oppGlowTimer.current = setTimeout(() => setOppGlow(null), animMs + 450);
        } else setOppGlow(null);
        setFx([]);
        if (fxTimer.current) clearTimeout(fxTimer.current);
        fxTimer.current = setTimeout(() => {
          if (next.over) vibrate('end', vibRef.current);
          else if (eff.length) vibrate(eff.some((e) => e.kind === 'fire') ? 'fire' : 'align', vibRef.current);
          setFx(eff);
          fxTimer.current = setTimeout(() => setFx([]), next.over ? 4200 : 2600);
        }, animMs);
        if (next.over) {
          onGameOver(next.winner as 0 | 1);
          puzzle?.onFinish(next.winner === 0, next.log.filter((e) => e.player === 0).length);
          timers.current.push(setTimeout(() => setCelebrate(true), animMs));
          timers.current.push(setTimeout(() => setShowEnd(true), animMs + Math.max(150, 3000 * k)));
        }
      } else if (next.over) {
        // ci si è riconnessi a partita già finita: niente effetti, subito il risultato
        onGameOver(next.winner as 0 | 1);
        setCelebrate(true);
        setShowEnd(true);
      }
      // Tre giri: un giro vinto (la partita continua): didascalia e popup a rotazione finita
      const lw = next.log.at(-1);
      if (state && lw?.lapWin !== undefined && !next.over && next.sleep?.rounds) {
        const key = next.turn;
        const pts = lw.lapPts!;
        const nextLap = next.sleep.rounds.lap;
        setCaption((c) => ({ text: `${c && c.key === next.turn ? `${c.text} ` : ''}${names[lw.lapWin!]} completa il totem e vince il giro ${nextLap - 1} (${pts[0]}–${pts[1]}). Il giro ${nextLap} lo inizia ${names[next.current]}.`, key: next.turn }));
        const animMs = stepMs === 0 ? 0 : Math.min(3000, Math.max(1, lw.move.steps) * stepMs) + 80;
        setLapPop({ key, winner: lw.lapWin!, pts, nextLap, starter: next.current, shown: false });
        timers.current.push(setTimeout(() => setLapPop((p) => (p?.key === key ? { ...p, shown: true } : p)), animMs + Math.max(400, 900 * k)));
      }
    },
    [names, onGameOver, puzzle, k, order, stepMs, nameAt, n, showPhaseTitle, human2],
  );

  const commit = useCallback(
    (state: IState, m: IMove) => {
      const next = applyAny(state, m);
      announce(state, next);
      setGame(next);
    },
    [announce],
  );

  /** La Caccia si risolve a vista: prima gira la testa 1, una pausa, poi la testa 2 (e il totem si chiude). */
  const playHunt = useCallback(
    (state: IState, m: IMove) => {
      const first = applyMove(state, { pos: m.pos, steps: m.steps });
      const who = names[state.current];
      setHunting(true);
      setOppGlow(null);
      setCaption({ text: `${who} lancia la caccia: prima gira ${withArticle(nameAt(state, m.pos))} (1) di ${steps(m.steps)}…`, key: state.turn });
      setGame({ ...state, o: first.o });
      const wait = stepMs === 0 ? 120 : Math.min(3000, m.steps * stepMs) + Math.max(450, 1100 * k);
      timers.current.push(
        setTimeout(() => {
          setHunting(false);
          commit(state, m);
        }, wait),
      );
    },
    [names, nameAt, stepMs, k, commit],
  );

  // partita online: gli stati arrivano dal server (le mie mosse tornano indietro come quelle dell'avversario)
  const gameRef = useRef(game);
  useEffect(() => {
    gameRef.current = game;
  }, [game]);
  const subscribeRemote = remote?.subscribe;
  useEffect(() => {
    if (!subscribeRemote) return;
    return subscribeRemote((next) => {
      const cur = gameRef.current;
      if (next.log.length <= cur.log.length) return;
      announce(next.log.length === cur.log.length + 1 ? cur : null, next);
      gameRef.current = next;
      setGame(next);
    });
  }, [subscribeRemote, announce]);

  // tempo per turno (solo partite locali): scade → il turno passa all'avversario
  const limitMs = remote || puzzle ? 0 : limit;
  const clockPaused = intro || !!phaseTitle || hunting || !!reward || pickPending || !!lapPop || game.over || closing || replay || limitMs === 0;
  const deadline = useRef(0);
  const [leftMs, setLeftMs] = useState(limitMs);
  useEffect(() => {
    // a ogni turno (e quando il gioco riparte dopo un annuncio) il tempo ricomincia da capo
    deadline.current = Date.now() + limitMs;
  }, [game.turn, limitMs, clockPaused]);
  const timeoutRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    timeoutRef.current = () => {
      const cur = gameRef.current;
      if (cur.over) return;
      sfx('timeout');
      commit(cur, { pos: -1, steps: PASS_STEPS });
    };
  });
  useEffect(() => {
    if (clockPaused) return;
    let lastSec = -1;
    const id = setInterval(() => {
      const rem = deadline.current - Date.now();
      setLeftMs(Math.max(0, rem));
      if (rem <= 0) {
        deadline.current = Date.now() + limitMs; // evita un doppio scatto mentre arriva il nuovo stato
        timeoutRef.current();
        return;
      }
      const sec = Math.ceil(rem / 1000);
      if (sec <= 5 && sec !== lastSec && gameRef.current.current === 0) sfx('tick');
      lastSec = sec;
    }, 250);
    return () => clearInterval(id);
  }, [clockPaused, limitMs, game.turn]);

  // il bot pensa, annuncia (blocco evidenziato, scatti che salgono), poi gira; con il Sonno la ricerca gira in un Web Worker (parte subito)
  useEffect(() => {
    if (!botTurn || intro || phaseTitle || hunting || reward || lapPop || (pickPending && pickReady !== game.turn)) return;
    const moveSeed = (seed ^ Math.imul(game.turn + 1, 0x9e3779b1)) >>> 0;
    let cancelled = false;
    const searching = game.sleep ? requestSleepBotMove(game, opp, moveSeed) : null;
    const t1 = setTimeout(async () => {
      let m: IMove;
      if (searching) m = await searching;
      else {
        const rng = createRng(moveSeed);
        m = game.caos ? botCaosMove(game, opp, () => rng.next()) : botMoveFor(game, opp, () => rng.next());
      }
      if (cancelled) return;
      if (m.steps === -6) {
        // Speed con effetti: la scelta del premio non si mostra sul totem, si annuncia con il popup
        commit(game, m);
        return;
      }
      setUi({ turn: game.turn, sel: null, steps: null, intent: m, tap: null, sleepPick: null });
      timers.current.push(setTimeout(() => (m.then ? playHunt(game, m) : commit(game, m)), base * 2.2));
    }, base * 2.4);
    return () => {
      cancelled = true;
      clearTimeout(t1);
    };
  }, [botTurn, intro, phaseTitle, hunting, reward, lapPop, pickPending, pickReady, game, opp, seed, commit, playHunt, base]);

  const sleeper = game.sleep ? game.sleep.sleeper : -1;
  const lockO = closing ? game.o.map(() => 0) : view.o;
  // in apertura non ci sono legami: le teste ruotano da sole (gli allineamenti diventano legami solo quando l'apertura finisce)
  const locked = isLaps(game) ? (closing ? game.o.map(() => true) : stateLocks(view)) : game.sleep && inOpening(game) ? lockO.map(() => false) : game.sleep ? sleepLocked(lockO, sleeper) : game.caos && inCaos(game) ? lockO.map(() => false) : locksFromOrientations(lockO);
  const sel = ui.sel;
  const info = sel === null ? null : grpOf(game, sel);
  const intentIsSleep = !!ui.intent && ui.intent.steps <= 0; // sonno o rabbia
  const intentInfo = ui.intent && !intentIsSleep ? grpOf(game, ui.intent.pos) : null;
  const active = info ?? intentInfo;
  const tapPos = ui.tap ?? sel;
  /** Paura: i posti dove si può spostare l'animale toccato (e, scelto uno, solo quello). */
  /** Inseguimento: l'inseguitore e l'inseguito (se già scelto) si colorano, tutte le altre teste diventano grigie. */
  const chaseLit: number[] | null = ui.chasing && ui.chaseHead != null ? [ui.chaseHead, ...(ui.chaseTo != null && ui.chaseTo >= 0 ? [ui.chaseTo] : [])] : null;
  const fearLit = ui.fearing ? (ui.fearHead == null ? [] : [ui.fearTo ?? ui.fearHead]) : null;
  const lit: number[] | null = chaseLit ?? fearLit ?? (ui.sleepPick !== null ? [ui.sleepPick] : active ? (ui.dbl != null ? [...active.members, ui.dbl] : active.members) : intentIsSleep ? [ui.intent!.pos, ...(ui.intent!.to !== undefined && ui.intent!.to >= 0 ? [ui.intent!.to] : [])] : null);
  /** Un solo messaggio di stato alla volta (istruzione della Paura, rabbia, sonno): se c'è, non si mostra anche la didascalia dell'ultima mossa. */
  const angryIdx = game.sleep?.angry ?? -1;
  const statusKind: 'fear' | 'chase' | 'rage' | 'sleep' | null = intro || game.over ? null : myTurn && ui.chasing ? 'chase' : myTurn && ui.fearing ? 'fear' : angryIdx >= 0 ? 'rage' : sleeper >= 0 ? 'sleep' : null;
  /** Caos e Ordine: in Caos le teste mai mosse sono grigie, quelle già mosse prendono i loro colori. */
  const caosBright = useMemo(() => (view.caos && inCaos(view) ? view.o.map((_, p) => p).filter((p) => view.caos!.open[p] > 0) : null), [view]);
  const blocks: RenderBlock[] = useMemo(() => totemBlocks(view, order, angles, posF, linger?.pos ?? -1, ui.chasing ? (ui.chaseHead == null ? [] : [ui.chaseHead, ...(ui.chaseTo != null && ui.chaseTo >= 0 ? [ui.chaseTo] : [])]) : ui.fearing ? (ui.fearHead == null ? [] : [ui.fearTo ?? ui.fearHead]) : caosBright), [angles, posF, order, view, linger, caosBright, ui.chasing, ui.chaseHead, ui.chaseTo, ui.fearing, ui.fearHead, ui.fearTo]);
  /** Variante Sonno: l'opzione compare nel cerchio degli spiriti, se tocca a me e il sonno è ancora disponibile. */
  const sleepAvailable = !!game.sleep && myTurn && canSleep(game);
  /** La pietra «Zz» compare solo se quell'animale non è già stato addormentato in questa partita. */
  const sleepOffered = sleepAvailable && (ui.tap ?? sel) !== null && canSleepAnimal(game, (ui.tap ?? sel) as number);
  /** La pietra «Grr» compare accanto a «Zz» se la rabbia è ancora disponibile e quell'animale non ha già ricevuto un effetto. */
  const rageAvailable = !!game.sleep?.rage && myTurn && canRage(game);
  const rageOffered = rageAvailable && (ui.tap ?? sel) !== null && canRageAnimal(game, (ui.tap ?? sel) as number);
  /** Variante Paura: la pietra «Paura» compare se è ancora disponibile e quell'animale può essere spostato. */
  /** Inseguimento: la pietra «Insegui» compare se è ancora disponibile e quell'animale può essere l'inseguitore. */
  const chaseAvailable = !!game.sleep?.chase && myTurn && canChase(game);
  const chaseOffered = chaseAvailable && tapPos !== null && canChaseAnimal(game, tapPos);
  const fearAvailable = !!game.sleep?.fear && myTurn && canFear(game);
  const fearOffered = fearAvailable && tapPos !== null && canFearAnimal(game, tapPos);

  const onBlock = (pos: number) => {
    if (!myTurn) return;
    if (ui.chasing) {
      // Inseguimento: l'inseguitore è già scelto; si tocca la testa inseguita, tra quelle che gli stanno sopra
      if (ui.chaseHead == null) return;
      if (ui.chaseTo == null) {
        if (chaseTargets(game, ui.chaseHead).includes(pos)) patch({ chaseTo: pos, chaseR1: null, chaseR2: null });
        else setNotice('Tocca una testa che sta sopra a quella che insegue.');
      }
      return;
    }
    if (ui.fearing) {
      // Paura: prima si sceglie la testa (tutte in grigio, quella toccata si illumina), poi il posto dove metterla (si vede subito l'anteprima)
      if (ui.fearHead == null) {
        if (canFearAnimal(game, pos)) patch({ fearHead: pos, fearTo: null });
        else setNotice(`${nameAt(game, pos)} non si può spostare: ha già ricevuto un effetto o non cambierebbe nulla.`);
        return;
      }
      const shownHead = ui.fearTo ?? ui.fearHead;
      if (pos === shownHead) {
        if (ui.fearTo == null) patch({ fearHead: null }); // toccando di nuovo la testa scelta si torna alla scelta della testa
        return;
      }
      if (pos === ui.fearHead) patch({ fearTo: null }); // torna al posto di partenza
      else if (fearMoves(game, ui.fearHead).some((m) => m.to === pos)) patch({ fearTo: pos });
      else setNotice('Da lì il totem resta uguale: scegli un altro posto.');
      return;
    }
    if (pos === sleeper) {
      setNotice(`${nameAt(game, pos)} dorme: non gira e non conta per gli allineamenti.`);
      return;
    }
    // Caos e Ordine, nell'Ordine: con un cerchio aperto, toccare un'altra testa apre anche il suo (doppia mossa). Sempre possibile: l'app non suggerisce mai nulla.
    if (game.caos && !inCaos(game) && sel !== null && ui.tap !== null) {
      const first = grpOf(game, sel);
      if (first && !first.members.includes(pos)) {
        patch(ui.dbl === pos ? { dbl: null, dblR2: null } : { dbl: pos, dblR2: null });
        return;
      }
    }
    const g = grpOf(game, pos);
    if (!g) return;
    const max = g.anchored ? 0 : maxFor(game, pos);
    if (max === 0 && !((sleepAvailable && canSleepAnimal(game, pos)) || (rageAvailable && canRageAnimal(game, pos)) || (chaseAvailable && canChaseAnimal(game, pos)) || (fearAvailable && canFearAnimal(game, pos)))) {
      if (isLaps(game)) {
        const who = withArticle(nameAt(game, pos));
        setNotice(g.anchored ? `${who.replace(/^./, (c) => c.toUpperCase())} ha finito i due giri: non si muove più.` : `In apertura nessuna testa può raggiungere il Fuoco: ${who} è già a un passo e potrà ripartire quando tutte le teste avranno lasciato il Fuoco. Muovi un’altra testa.`);
        return;
      }
      if (inOpening(game)) {
        setNotice(`In apertura ogni testa gira da sola e non può tornare al Fuoco: ${withArticle(nameAt(game, pos))} ha già fatto tutto il giro possibile. Muovi un’altra testa.`);
        return;
      }
      setNotice(!g.anchored && angryIdx === pos ? `${withArticle(nameAt(game, pos)).replace(/^./, (c) => c.toUpperCase())} è arrabbiato: in questa mossa non può allinearsi con nessuno, nemmeno col Fuoco.` : 'Questo gruppo è allineato al Fuoco: non si muove più.');
      return;
    }
    setFx((prev) => [...prev.filter((e) => e.kind !== 'touch'), { id: `t-${Date.now()}`, pos, kind: 'touch' }]);
    // un gruppo fermo (allineato al Fuoco) si può comunque addormentare: il cerchio mostra solo la pietra «Zz»
    if (sel !== g.lo || ui.tap !== pos) patch({ sel: g.lo, steps: max > 0 ? Math.min(1, max) : null, tap: pos, sleepPick: null });
  };
  const pick = (st: number) => patch({ steps: st, sleepPick: null });
  const cancel = () => patch({ dbl: null, dblR2: null, sel: null, steps: null, tap: null, sleepPick: null, fearing: false, fearHead: null, fearTo: null, chasing: false, chaseHead: null, chaseTo: null, chaseR1: null, chaseR2: null });
  const pickChase = () => {
    if (tapPos === null || !canChaseAnimal(game, tapPos)) return;
    const targets = chaseTargets(game, tapPos);
    patch({ steps: null, sleepPick: null, chasing: true, chaseHead: tapPos, chaseTo: targets.length ? null : -1, chaseR1: null, chaseR2: null });
  };
  const chaseReady = ui.chasing && ui.chaseHead != null && ui.chaseTo != null && ui.chaseR1 != null && (ui.chaseTo < 0 || ui.chaseR2 != null);
  const confirmChase = () => {
    if (!chaseReady || ui.chaseHead == null || ui.chaseTo == null || ui.chaseR1 == null) {
      setNotice(ui.chaseTo == null ? 'Tocca prima la testa che insegui.' : 'Scegli le rotazioni di tutte e due le teste.');
      return;
    }
    const m: IMove = { pos: ui.chaseHead, steps: -4, to: ui.chaseTo, r: [ui.chaseR1, ui.chaseTo < 0 ? 0 : ui.chaseR2 ?? 1] };
    patch({ sel: null, steps: null, tap: null, sleepPick: null, chasing: false, chaseHead: null, chaseTo: null, chaseR1: null, chaseR2: null });
    if (remote) remote.send(m);
    else commit(game, m);
  };
  const pickFear = () => patch({ steps: null, sleepPick: null, fearing: true, fearHead: null, fearTo: null });
  const confirmFear = () => {
    if (!ui.fearing) return;
    if (ui.fearHead == null) {
      setNotice('Tocca la testa che deve scappare (sono tutte in grigio).');
      return;
    }
    if (ui.fearTo == null) {
      setNotice('Tocca il posto dove vuoi metterla: la vedrai subito spostarsi.');
      return;
    }
    const m: IMove = { pos: ui.fearHead, steps: -2, to: ui.fearTo };
    patch({ sel: null, steps: null, tap: null, sleepPick: null, fearing: false, fearHead: null, fearTo: null });
    commit(game, m);
  };
  const confirmSleep = () => {
    if (ui.sleepPick === null) return;
    const m: IMove = { pos: ui.sleepPick, steps: ui.spKind === 'rage' ? -1 : ui.spKind === 'fear' ? -2 : 0 };
    patch({ sel: null, steps: null, tap: null, sleepPick: null });
    if (remote) remote.send(m); // online: la mossa va al server, che la rimanda a entrambi
    else commit(game, m);
  };
  const confirmDouble = () => {
    if (sel === null || ui.steps === null || ui.dbl == null || ui.dblR2 == null) {
      setNotice('Scegli gli scatti della testa 1 e della testa 2, poi lancia la caccia.');
      return;
    }
    const m: IMove = { pos: sel, steps: ui.steps, then: { pos: ui.dbl, steps: ui.dblR2 } };
    try {
      applyMove(game, m);
    } catch {
      // la seconda azione non chiude il totem: non è possibile, il totem resta com'era a inizio turno
      cancel();
      setNotice('Azione non possibile.');
      return;
    }
    patch({ dbl: null, dblR2: null, sel: null, steps: null, tap: null });
    playHunt(game, m);
  };
  const confirm = () => (ui.dbl != null ? confirmDouble() : ui.chasing ? confirmChase() : ui.fearing ? confirmFear() : ui.sleepPick !== null ? confirmSleep() : rotate());
  const rotate = () => {
    if (sel === null || ui.steps === null) return;
    if (remote) {
      remote.send({ pos: sel, steps: ui.steps });
      patch({ sel: null, steps: null });
      return;
    }
    commit(game, { pos: sel, steps: ui.steps });
  };

  const myMoves = game.log.filter((e) => e.player === 0).length;
  let coachStep: 'first' | 'tap' | 'turn' | 'opp' | 'numbers' | 'goal' | null = null;
  if (coachOn && !intro && !game.over) {
    if (myMoves >= 2) coachStep = 'goal';
    else if (myTurn) coachStep = sel !== null && ui.steps !== null ? 'turn' : myMoves === 0 ? 'tap' : 'numbers';
    else coachStep = myMoves === 0 ? 'first' : 'opp';
  }
  const COACH_TEXT: Record<NonNullable<typeof coachStep>, string> = {
    first: 'Comincia l’avversario: guarda come gira.',
    tap: 'Tocca la testa che pulsa.',
    turn: 'Tocca la pietra con le frecce ↻ per girare. Ciano e arancione allineano.',
    opp: 'Ora gioca l’avversario.',
    numbers: 'Le pietre colorate dicono dove ti allinei: ciano ▼ col blocco sotto, arancione ▲ col blocco sopra.',
    goal: 'Allinea tutte le teste e fai MAKOKA! Buona partita!',
  };

  const endWinner: 0 | 1 = remote?.forfeitWinner ?? (game.winner === 1 ? 1 : 0);
  const showWinner = game.over || remote?.forfeitWinner != null ? names[endWinner] : '';
  /** Sedie: Sonno e Inseguimento di ciascuno (Speed con effetti: chi ha scambiato il Sonno ha l'Inseguimento). */
  const seatZz = (p: 0 | 1): 'used' | 'ready' | undefined => {
    const sl = game.sleep;
    if (!sl) return undefined;
    if (isSpeedFx(game)) return sl.swapped?.[p] ? undefined : sl.used[p] ? 'used' : 'ready';
    return !isLaps(game) || (isMix(game) && sl.won === p) ? (sl.used[p] ? 'used' : 'ready') : undefined;
  };
  const seatCh = (p: 0 | 1): 'used' | 'ready' | undefined => {
    const sl = game.sleep;
    if (!sl?.chase) return undefined;
    if (isSpeedFx(game)) return sl.swapped?.[p] ? (sl.chaseUsed![p] ? 'used' : 'ready') : undefined;
    return sl.chaseUsed![p] ? 'used' : 'ready';
  };
  const youWon = (game.over || remote?.forfeitWinner != null) && endWinner === 0 && !human2;
  const score = series.fmt === 'bo3' ? ` · ${series.wins[0]}–${series.wins[1]}` : '';

  if (replay) return <Replay initial={initial ?? game0} final={game} seats={[{ name: names[0], src: faceSrc[0] }, { name: names[1], src: faceSrc[1] }]} reduced={reduced} stepMs={stepMs || 240} onClose={() => setReplay(false)} />;

  return (
    <main className="mscreen" data-testid="incastro" data-turn={game.turn} data-over={game.over ? 'true' : 'false'} data-current={game.current} data-intro={intro ? 'true' : 'false'} data-o={game.o.join(',')} data-laps={game.sleep?.laps?.join(',')}>
      <TurnStage
        reduced={reduced}
        onFirstDrag={onFirstDrag}
        blocks={blocks}
        interactive={myTurn}
        onSelect={onBlock}
        selected={lit}
        locked={locked}
        insetTop={infoInset}
        insetBottom={0}
        effects={fx}
        intro={phase === 'drop' ? k : 0}
        victory={game.over && celebrate}
        halo={ui.fearing || ui.chasing ? null : info ? { lo: info.lo, hi: info.hi, tone: 'me' } : intentInfo ? { lo: intentInfo.lo, hi: intentInfo.hi, tone: 'opp' } : oppGlow ? { ...oppGlow, tone: 'opp' } : null}
        overlay={(api) => {
          let body = null;
          if (ui.chasing && myTurn && ui.chaseHead != null) {
            // Inseguimento: la testa che insegue e (scelta) quella inseguita si colorano, le altre sono grigie; su ciascuna compare il cerchio degli spiriti per scegliere la rotazione.
            // In basso la pietra «Insegui» (conferma) e «annulla».
            const ringFor = (head: number, steps: number | null, onPickSteps: (k: number) => void, id: string) => (
              <SpiritRing
                key={id}
                bare
                ringId={id}
                head={api.blockRect(head)}
                group={api.blockRect(head)}
                stageWidth={api.width}
                stageHeight={api.height}
                max={isSpeedFx(game) ? 12 - progressOfState(game)[head] : 5}
                facing={game.o[head] * 60 - api.yaw}
                steps={steps}
                below={0}
                above={0}
                holdMs={0}
                onPick={onPickSteps}
              />
            );
            body = (
              <>
                {ui.chaseTo != null && ringFor(ui.chaseHead, ui.chaseR1 ?? null, (k) => patch({ chaseR1: k }), 'ring-chase-a')}
                {ui.chaseTo != null && ui.chaseTo >= 0 && ringFor(ui.chaseTo, ui.chaseR2 ?? null, (k) => patch({ chaseR2: k }), 'ring-chase-b')}
                <SpiritRing
                  dockOnly
                  head={api.blockRect(0)}
                  group={api.blockRect(0)}
                  stageWidth={api.width}
                  max={0}
                  facing={0}
                  steps={null}
                  below={0}
                  above={0}
                  holdMs={0}
                  onPick={pick}
                  onCancel={cancel}
                  onConfirm={confirm}
                  chase={{ chosen: true, ready: !!chaseReady, name: '', label: ui.chaseTo == null ? 'Chi?' : chaseReady ? 'Conferma' : 'Scatti?', onPick: () => undefined }}
                />
              </>
            );
          } else if (ui.fearing && myTurn) {
            // Paura: niente anello; in basso la pietra «Paura» (scegli la testa → scegli il posto → conferma) e «annulla»
            const phaseLabel = ui.fearHead == null ? 'Testa?' : ui.fearTo == null ? 'Dove?' : 'Conferma';
            body = (
              <SpiritRing
                dockOnly
                head={api.blockRect(0)}
                group={api.blockRect(0)}
                stageWidth={api.width}
                max={0}
                facing={0}
                steps={null}
                below={0}
                above={0}
                holdMs={0}
                onPick={pick}
                onCancel={cancel}
                onConfirm={confirm}
                fear={{ chosen: true, ready: ui.fearHead != null && ui.fearTo != null, name: '', label: phaseLabel, onPick: () => undefined }}
              />
            );
          } else if (ui.dbl != null && sel !== null && myTurn && info) {
            // doppia mossa (Caos e Ordine): due cerchi, uno per testa. Toccando la pietra già scelta del secondo cerchio si conferma; se la seconda azione non chiude il totem, l'azione non è possibile.
            const dblRing = (head: number, steps: number | null, onPickSteps: (k: number) => void, id: string, max: number, below: number, above: number) => (
              <SpiritRing
                key={id}
                bare
                ringId={id}
                head={api.blockRect(head)}
                group={api.blockRect(head)}
                stageWidth={api.width}
                stageHeight={api.height}
                max={max}
                facing={game.o[head] * 60 - api.yaw}
                steps={steps}
                below={below}
                above={above}
                holdMs={0}
                onPick={onPickSteps}
                onConfirm={confirm}
              />
            );
            body = (
              <>
                {dblRing(info.lo, ui.steps, pick, 'ring-dbl-a', info.anchored ? 0 : maxFor(game, sel), info.below, info.above !== Infinity ? info.above : 0)}
                {dblRing(ui.dbl, ui.dblR2 ?? null, (k) => patch({ dblR2: k }), 'ring-dbl-b', 5, 0, 0)}
                <SpiritRing dockOnly head={api.blockRect(0)} group={api.blockRect(0)} stageWidth={api.width} max={0} facing={0} steps={null} below={0} above={0} holdMs={0} onPick={pick} onCancel={cancel} onConfirm={confirm} />
                {[info.lo, ui.dbl].map((h, i) => {
                  const r = api.blockRect(h);
                  return (
                    <i key={`hb${i}`} className="hunt-badge" data-testid={`hunt-badge-${i + 1}`} aria-label={i === 0 ? 'Si muove per prima' : 'Si muove per seconda'} style={{ left: 2, top: r.top + r.height * 0.5 - 20 }}>
                      <b>{i + 1}</b>
                      <small>{i === 0 ? 'prima' : 'poi'}</small>
                    </i>
                  );
                })}
                <div className="hunt-bar">
                  <button type="button" className="hunt-go" data-testid="hunt-go" onClick={confirm}>
                    Caccia
                  </button>
                </div>
              </>
            );
          } else if (sel !== null && myTurn && info && (ui.steps !== null || ui.sleepPick !== null || !!ui.fearing || (info.max === 0 && (sleepOffered || rageOffered || chaseOffered || fearOffered)))) {
            const max = info.anchored ? 0 : maxFor(game, sel);
            const win =
              range(1, max).find((st) => (game.caos ? false : game.sleep ? rotationFinishes(game, sel, st) : isFinished(turnGroup(game.o, { pos: sel, steps: st })))) ?? null;
            body = (
              <SpiritRing
                head={api.blockRect(info.lo)}
                group={groupRect(api, info.lo, info.hi)}
                stageWidth={api.width}
                max={ui.fearing ? 0 : max}
                stageHeight={api.height}
                dockTop={infoInset + 8}
                facing={game.o[info.lo] * 60 - api.yaw}
                steps={ui.steps}
                below={info.below}
                above={info.above !== Infinity ? info.above : 0}
                winning={win}
                holdMs={Math.max(150, 800 * k)}
                onPick={pick}
                onCancel={cancel}
                onConfirm={confirm}
                sleep={sleepOffered ? { chosen: ui.sleepPick !== null && ui.spKind === 'sleep', name: withArticle(nameAt(game, (ui.tap ?? sel) as number)), onPick: () => patch({ sleepPick: ui.tap ?? sel, spKind: 'sleep', steps: null, fearing: false, fearTo: null }) } : undefined}
                rage={rageOffered ? { chosen: ui.sleepPick !== null && ui.spKind === 'rage', name: withArticle(nameAt(game, (ui.tap ?? sel) as number)), onPick: () => patch({ sleepPick: ui.tap ?? sel, spKind: 'rage', steps: null, fearing: false, fearTo: null }) } : undefined}
                chase={chaseOffered ? { chosen: false, ready: false, name: withArticle(nameAt(game, tapPos as number)), onPick: pickChase } : undefined}
                fear={fearOffered ? { chosen: !!ui.fearing, ready: !!ui.fearing && ui.fearTo != null, name: withArticle(nameAt(game, tapPos as number)), onPick: pickFear } : undefined}
              />
            );
          }
          let spot = null;
          if (coachStep === 'tap') {
            const mv = movesFor(game)[0];
            if (mv) {
              const r = api.blockRect(mv.pos);
              const bodyH = (SLIM_DIMS.height / SPRITE_UNITS) * r.height;
              spot = <i className="coach__pulse" aria-hidden style={{ left: r.left + r.width * 0.08, top: r.top + r.height - bodyH, width: r.width * 0.84, height: bodyH }} />;
            }
          }
          return (
            <>
              {spot}
              {body}
            </>
          );
        }}
      />

      <div className="mtop">
        <MIconButton icon="menu" label="Menu partita" onClick={() => setMenu(true)} data-testid="match-menu-btn" />
        <span className="mpill" data-testid="round-pill">
          {puzzle ? (puzzle.practice ? 'Allenamento' : 'Makoka del giorno') : game.sleep?.rounds ? `Giro ${game.sleep.rounds.lap} di 3 · ${game.sleep.rounds.pts[0]}–${game.sleep.rounds.pts[1]}` : series.fmt === 'bo3' ? `Partita ${series.game} di 3${score}` : 'Partita singola'}
        </span>
        <MIconButton icon="help" label="Come si gioca" onClick={() => setHelp(true)} data-testid="incastro-help" />
      </div>

      {/* tutti i messaggi in una fascia sotto la barra, sopra il totem: non coprono mai le teste */}
      <div className="minfo" ref={infoRef}>
        <div data-testid="turn-label">
          <Seats
            active={intro ? null : game.current}
            seats={[
              { name: names[0], src: faceSrc[0], zz: seatZz(0), ch: seatCh(0), rg: game.sleep?.rage ? (game.sleep.rageUsed![0] ? 'used' : 'ready') : undefined, fe: game.sleep?.fear ? (game.sleep.fearUsed![0] ? 'used' : 'ready') : undefined, sub: game.over ? (game.winner === 0 && !(stuck && !celebrate) ? 'ha fatto Makoka!' : '') : !intro && game.current === 0 ? 'tocca a te' : '' },
              {
                name: names[1],
                src: faceSrc[1],
                zz: seatZz(1),
                rg: game.sleep?.rage ? (game.sleep.rageUsed![1] ? 'used' : 'ready') : undefined,
                ch: seatCh(1),
                fe: game.sleep?.fear ? (game.sleep.fearUsed![1] ? 'used' : 'ready') : undefined,
                sub: game.over ? (game.winner === 1 && !(stuck && !celebrate) ? 'ha fatto Makoka!' : '') : remote && !remote.oppConnected ? 'scollegato' : !intro && game.current === 1 ? (human2 ? 'tocca a te' : remote ? 'pensa…' : ui.intent ? 'gira…' : 'pensa…') : human2 || remote ? '' : BOT_CHARS[opp].level,
              },
            ]}
          />
        </div>
        {!intro && !game.over && !(remote && remote.forfeitWinner !== null) && (
          <div className={`tbanner ${game.current === 0 ? 'me' : 'opp'}`} data-testid="turn-banner" data-who={game.current === 0 ? 'me' : 'opp'} role="status" aria-live="polite">
            {game.current === 0 ? (human2 ? `Tocca a ${names[0]}` : 'Tocca a te') : `Tocca a ${names[1]}`}
          </div>
        )}
        {limitMs > 0 && !intro && !game.over && (
          <div className={`tclock${leftMs <= 10_000 ? ' tclock--low' : ''}`} data-testid="turn-clock" data-who={game.current === 0 ? 'me' : 'opp'} role="timer" aria-label={`Tempo del turno: ${clockText(leftMs)}`}>
            {clockText(leftMs)}
          </div>
        )}
        {intro && <div className="minfo__msg">Si prepara il totem…</div>}
        {!intro && !game.over && game.sleep?.fireLast && sel !== null && myTurn && fireBlocked(game, sel) && (
          <div className="minfo__msg" data-testid="firelast-note" role="status">
            Il Fuoco per ultimo: la base non può fermarsi sul Fuoco finché le altre teste non sono allineate.
          </div>
        )}
        {stuck && !showEnd && (
          <div className="stuckcard" data-testid="stuck-banner" role="status" aria-live="assertive">
            {stuck.kind === 'wake' ? (
              <>
                <b>Il totem è completo!</b>
                <span>
                  {names[stuck.loser]} ha allineato tutto, ma {withArticle(ANIMAL_NAMES_IT[order[stuck.animal]])} dormiva: si sveglia all’inizio del turno di {names[stuck.loser === 0 ? 1 : 0]} e il totem risulta completo.
                </span>
                <small>Vince chi ha addormentato l’animale.</small>
              </>
            ) : (
              <>
                <b>Senza mosse!</b>
                <span>
                  {names[stuck.loser]} non può muovere: ogni rotazione allineerebbe {withArticle(ANIMAL_NAMES_IT[order[stuck.animal]])} arrabbiato.
                </span>
                <small>Chi non ha mosse legali perde: il totem si chiude da solo.</small>
              </>
            )}
          </div>
        )}
        {!intro && !game.over && (game.sleep?.frightened?.length ?? 0) > 0 && (
          <div className="sleepstat festat" data-testid="fear-status-v2" role="status">
            <b>Paura</b>{' '}
            {game.sleep!.frightened!.map((f) => `${withArticle(nameAt(game, f.pos)).replace(/^./, (c) => c.toUpperCase())} è bloccat${nameAt(game, f.pos) === 'Aquila' ? 'a' : 'o'}: non gira per questa mossa`).join('; ')}.
          </div>
        )}
        {statusKind === 'chase' && (
          <div className="sleepstat chstat" data-testid="chase-status" role="status" data-phase={ui.chaseTo == null ? 'who' : chaseReady ? 'ready' : 'rot'}>
            <b>Insegui</b>{' '}
            {ui.chaseTo == null
              ? 'Tocca la testa che vuoi inseguire, tra quelle che stanno sopra: le altre sono in grigio.'
              : chaseReady
                ? 'Anteprima delle due rotazioni: possono staccare allineamenti e crearne di nuovi. Tocca «Conferma», oppure cambia gli scatti.'
                : ui.chaseTo === -1
                  ? 'Sopra questa testa non c’è nessuno da inseguire: ruota solo lei. Scegli gli scatti.'
                  : 'Scegli gli scatti di tutte e due le teste con i cerchi degli spiriti: ognuna ruota da sola, a piacere.'}
          </div>
        )}
        {statusKind === 'fear' && (
          <div className="sleepstat festat" data-testid="fear-status" role="status" data-phase={ui.fearHead == null ? 'head' : ui.fearTo == null ? 'dest' : 'ready'}>
            <b>Paura</b>{' '}
            {ui.fearHead == null
              ? 'Tocca la testa che deve scappare: sono tutte in grigio, quella scelta si illumina.'
              : ui.fearTo == null
                ? `Tocca il posto dove mettere ${withArticle(nameAt(game, ui.fearHead))}: la vedrai subito spostarsi.`
                : `Anteprima: ${withArticle(nameAt(game, ui.fearHead))} è nel nuovo posto. Tocca «Conferma», oppure un altro posto per cambiare.`}
          </div>
        )}
        {statusKind === 'rage' && (
          <div className="sleepstat rgstat" data-testid="rage-status" role="status">
            <b>Grr</b> {withArticle(nameAt(game, angryIdx)).replace(/^./, (c) => c.toUpperCase())} è arrabbiato: in questa mossa non può allinearsi con nessuno.
          </div>
        )}
        {!intro && !game.over && game.caos && inCaos(game) && (
          <div className="minfo__msg" data-testid="opening-banner" role="status">
            <b>Caos</b> · {caosLeft(game) === 1 ? 'manca 1 testa' : `mancano ${caosLeft(game)} teste`} da staccare dal Fuoco. Ogni testa ruota da sola e non può oltrepassare il Fuoco.
          </div>
        )}
        {!intro && !game.over && game.caos && openEnd !== null && openEnd === game.turn && !inCaos(game) && (
          <div className="minfo__msg" data-testid="opening-end" role="status">
            <b>Inizia l'Ordine</b> · il Caos è finito: da ora le teste allineate restano incollate.
          </div>
        )}
        {statusKind === 'sleep' && (
          <div className="sleepstat" data-testid="sleep-status" role="status">
            <b>Zz</b> {withArticle(nameAt(game, sleeper)).replace(/^./, (c) => c.toUpperCase())} dorme: non gira e non si allinea.
          </div>
        )}
        {!intro && game.turn === 0 && !game.over && !ui.intent && !game.caos && (
          <div className="minfo__msg" data-testid="first-rule">
            Prima mossa della partita: {firstMoveText(n)}.
          </div>
        )}
        {!intro && !statusKind && caption && !ui.intent && !game.over && game.log.at(-1)?.sleep === undefined && !game.sleep?.frightened?.length && (
          <div key={caption.key} className="minfo__msg" data-testid="caption" aria-live="polite">
            {caption.text}
          </div>
        )}
      </div>

      {reward?.shown && (
        <RewardPopup
          key={reward.key}
          who={names[reward.player]}
          mine={reward.player === 0 && !human2}
          options={reward.options ?? SLEEP_REWARD}
          auto={reward.player === 1 && !human2}
          onClose={closeReward}
          title={reward.title}
          sub={reward.sub}
        />
      )}
      {lapPop?.shown && (
        <LapPopup
          key={`lap-${lapPop.key}`}
          who={names[lapPop.winner]}
          mine={lapPop.winner === 0 && !human2}
          pts={lapPop.pts}
          names={[names[0], names[1]]}
          nextLap={lapPop.nextLap}
          starter={names[lapPop.starter]}
          starterMe={lapPop.starter === 0 && !human2}
          auto={lapPop.winner === 1 && !human2}
          onClose={closeLap}
        />
      )}
      {pickPending && pickReady === game.turn && !remote && (game.current === 0 || human2) && (
        <RewardPopup
          key={`pick-${game.turn}`}
          who={names[game.current]}
          mine={game.current === 0 && !human2}
          options={SFX_PICK}
          title={human2 ? `${names[game.current]}: scegli il premio` : 'Scegli il premio'}
          sub={`${human2 ? 'Ha' : 'Hai'} chiuso il primo giro: tieni il Sonno o lo scambi con l'Inseguimento?`}
          onClose={(kind) => commit(game, { pos: 0, steps: -6, to: kind === 'chase' ? 1 : 0 })}
        />
      )}

      {phaseTitle && (
        <div key={phaseTitle.key} className={`phase-title phase-title--${phaseTitle.kind}`} data-testid="phase-title" role="status" aria-live="assertive">
          <span>{phaseTitle.kind === 'chaos' ? 'CAOS' : 'ORDINE'}</span>
          <small>{phaseTitle.kind === 'chaos' ? 'Disallinea il totem' : 'Ora si allinea tutto'}</small>
        </div>
      )}

      {coachStep && (
        <div className="coach" data-testid="coach" data-step={coachStep} role="status">
          <Face src={BOT_CHARS[3].src} size={46} />
          <p>{COACH_TEXT[coachStep]}</p>
          <div className="coach__btns">
            {coachStep === 'goal' ? (
              <MButton tone="gld" small onClick={finishTutorial} data-testid="coach-done">
                Ho capito
              </MButton>
            ) : (
              <button type="button" className="coach__skip" onClick={finishTutorial} data-testid="coach-skip">
                Salta
              </button>
            )}
          </div>
        </div>
      )}

      {dragHint && !intro && !game.over && !coachOn && (
        <div className="mdraghint" data-testid="drag-hint" aria-hidden>
          <span>⟵</span> Trascina per girare il totem <span>⟶</span>
        </div>
      )}

      {notice && (
        <Modal title={notice === 'Azione non possibile.' ? 'Azione non possibile' : 'Gruppo fermo'} onClose={() => setNotice(null)}>
          <p>{notice}</p>
          <MButton tone="pri" onClick={() => setNotice(null)}>Ok</MButton>
        </Modal>
      )}
      {help && <HelpModal n={n} onClose={() => setHelp(false)} />}
      {menu && (
        <Modal title="Partita" onClose={() => setMenu(false)}>
          <div style={{ display: 'grid', gap: 10 }}>
            <MButton tone="tea" onClick={() => (setMenu(false), setHelp(true))}>Come si gioca</MButton>
            <MButton onClick={() => setMenu(false)}>Torna alla partita</MButton>
            {!remote && <MButton onClick={() => (setMenu(false), onChange())} data-testid="incastro-change">Cambia avversario</MButton>}
            <MButton tone="pri" onClick={onHome} data-testid="leave">{remote ? 'Lascia la partita' : 'Esci'}</MButton>
          </div>
        </Modal>
      )}

      {((game.over && showEnd) || (remote && remote.forfeitWinner !== null)) && (
        <div className="mk-end" data-testid="incastro-end" role="dialog" aria-label="Fine partita">
          {(!puzzle || youWon) && (
            <div className="mk" role="img" aria-label="Makoka" data-testid="makoka">
              {'MAKOKA'.split('').map((l, i) => (
                <span key={i} style={{ ['--i' as string]: i }}>
                  {l}
                </span>
              ))}
            </div>
          )}
          <div className={`mk-end__who ${human2 ? '' : youWon ? 'win' : 'loss'}`} role="status" aria-live="polite">
            <Face src={faceSrc[endWinner === 1 ? 1 : 0]} size={60} />
            <div>
              {puzzle ? (
                <>
                  <b data-testid="winner">{puzzle.result?.solved ? `Risolto!${puzzle.practice ? '' : ` ${'★'.repeat(puzzle.result.stars)}${'☆'.repeat(3 - puzzle.result.stars)}`}` : 'Non ci sei riuscito'}</b>
                  <small data-testid="series-score">
                    {puzzle.result?.solved
                      ? `${puzzle.result.used} mosse (ne bastavano ${puzzle.moves})${puzzle.practice ? ' · allenamento: non viene salvato' : ''}`
                      : puzzle.practice
                        ? 'Allenamento: non viene salvato. Riprova!'
                        : 'Era il tentativo ufficiale di oggi. Ora puoi allenarti: non viene salvato.'}
                  </small>
                </>
              ) : series.done ? (
                <b data-testid="winner">
                  {series.fmt === 'single' ? (youWon ? 'Hai vinto!' : `Vince ${showWinner}!`) : series.wins[0] > series.wins[1] && !human2 ? `Hai vinto la serie ${series.wins[0]}–${series.wins[1]}!` : `${names[series.wins[0] > series.wins[1] ? 0 : 1]} vince la serie ${Math.max(...series.wins)}–${Math.min(...series.wins)}!`}
                </b>
              ) : (
                <b data-testid="winner">{youWon ? 'Partita tua!' : `Partita a ${showWinner}`}</b>
              )}
              {!puzzle && <small data-testid="series-score">
                {series.done ? (series.fmt === 'single' ? remote?.forfeitWinner != null ? (endWinner === 0 ? 'L’avversario ha lasciato la partita' : 'Hai lasciato la partita') : `${game.log.length} mosse` : 'Chi arriva a due partite vince la serie.') : (
                  <>
                    <strong className="mk-end__score">Serie {series.wins[0]}–{series.wins[1]}</strong>
                    {' · '}
                    {pie ? `Nella partita ${series.game + 1} prepara il totem ${names[series.game % 2]}.` : `La partita ${series.game + 1} la inizia ${names[endWinner === 0 ? 1 : 0]}.`}
                  </>
                )}
              </small>}
            </div>
          </div>
          <div className="mk-end__sigils">
            <div className="sigil">
              <button type="button" className="sigil__b" onClick={() => setReplay(true)} data-testid="replay-open" aria-label="Rivedi la partita">
                <MIcon name="replay" size={26} />
              </button>
              <span>Rivedi</span>
            </div>
            <div className="sigil">
              {puzzle ? (
                <button type="button" className="sigil__b big" onClick={youWon && !puzzle.practice ? puzzle.onShare : puzzle.onRetry} data-testid={youWon && !puzzle.practice ? 'puzzle-share' : 'puzzle-retry'} aria-label={youWon && !puzzle.practice ? 'Condividi' : 'Riprova'}>
                  <MIcon name={youWon && !puzzle.practice ? 'share' : 'rot'} size={36} />
                </button>
              ) : series.done ? (
                <button type="button" className="sigil__b big" onClick={onRestart} data-testid="rematch" aria-label="Rivincita" disabled={remote?.iAmReady}>
                  <MIcon name="rot" size={38} />
                </button>
              ) : (
                <button type="button" className="sigil__b big" onClick={onNext} data-testid="next-game" aria-label="Prossima partita" disabled={remote?.iAmReady}>
                  <MIcon name="rot" size={38} />
                </button>
              )}
              <span>{puzzle ? (youWon && !puzzle.practice ? 'Condividi' : 'Riprova') : remote?.iAmReady ? 'Attendo…' : series.done ? 'Rivincita' : 'Prossima'}</span>
            </div>
            {puzzle && (
              <div className="sigil">
                <button type="button" className="sigil__b" onClick={puzzle.onSolution} data-testid="puzzle-solution" aria-label="Vedi la soluzione">
                  <MIcon name="eye" size={26} />
                </button>
                <span>Soluzione</span>
              </div>
            )}
            <div className="sigil">
              <button type="button" className="sigil__b" onClick={onHome} data-testid="end-home" aria-label="Home">
                <MIcon name="home" size={26} />
              </button>
              <span>Home</span>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export function HelpModal({ n, onClose, onTutorial }: { n: number; onClose: () => void; onTutorial?: () => void }) {
  return <HowTo n={n} onClose={onClose} onTutorial={onTutorial} />;
}
