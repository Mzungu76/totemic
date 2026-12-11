/**
 * «Nim a incastro»: due giocatori (o una persona contro un bot) girano a turno un gruppo di blocchi; chi allinea
 * tutto il totem fa Makoka e vince. Tutto è pubblico: niente segreti, quindi niente stanza/online per ora (la partita è locale).
 */
import { useBackLayer } from '../../app/useBackLayer';
import voloEagle from '../../assets/effects/volo-eagle.webp';
import voloOwl from '../../assets/effects/volo-owl.webp';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ANIMAL_NAMES_IT, totemFor, withArticle } from '../../domain/model/constants';
import { createRng } from '../../domain/model/rng';
import { locksFromOrientations } from '../../domain/rules/kernel';
import { applyMove, botMoveFor, groupFor, createGameFrom, movesFor, createGame, firstMoveSteps, HEIGHTS, isFinished, MAX_BLOCKS, maxStepsFor, turnGroup, type IMove, type IState } from '../../domain/interlock/model';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { MagicFx, type MagicShot } from '../../components/MagicFx';
import { Modal } from '../../components/Modal';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import type { SceneEffect } from '../../rendering/scene/CampScene';
import { FLIGHT_FX_MS, FLIGHT_MS, SLIDE, type Bird } from '../../rendering/scene/flight';
import { readJSON, writeJSON } from '../../services/localStorage';
import { stepDuration, systemPrefersReducedMotion } from '../../services/settings';
import { sfx } from '../../services/audio';
import { spinMs, useTweenedAngles, useTweenedPositions } from './motion';
import { totemBlocks } from './totemBlocks';
import { SpiritRing } from './SpiritRing';
import { SLIM_DIMS } from '../../rendering/geometry/hexPrism';
import { SPRITE_UNITS } from '../../rendering/sprites/blockSprites';
import { MButton, MIcon } from './ui';
import { Face, BOT_CHARS, GUEST, PLAYER_FACES, useProfile } from '../profile/profile';
import { Rulebook } from '../learn/Rulebook';
import { REACTIONS, type Level } from '../learn/levels';
import { dateKeyOf } from '../../domain/interlock/puzzle';
import { awardSeries } from '../progress/progressStore';
import { BOT_RATING } from '../../domain/progress/score';
import { vibrate } from '../../services/haptics';
import { BOT_DEPTH, TOKENS, animalAt, applySleepMove, canOrme, isOrmeMove, ormeFollowers, ormeResult, withOrme, groupAt, rotationFinishes, withRounds, inOpening, openingLeft, isSplitMove, sealedJoints, splitInfo, sleepMoves, canFear, canFearAnimal, fearMoves, canVolo, canVoloAnimal, voloMoves, canRage, canRageAnimal, canSleep, canSleepAnimal, angrySet, isBirdAt, whyCannotFly, whyCannotRotate, whyNoMagicOn, fireBlocked, sleepLocked, sleepMaxSteps, withSleep } from '../../domain/interlock/sleep';
import { requestSleepBotMove } from '../../services/sleepBotClient';
import { Replay } from './Replay';
import { LapPopup } from './RewardPopup';
import { useEffectHelp, type SeatInfo } from './Seats';
import { EFFECT_SRC } from '../../components/EffectIcon';
import { Bubble, Dots, FirstTimeCard, QUICK_MESSAGES, firstTimeSeen, MagicMedals, markFirstTime, PlayerBar, QuickMessages, type MagicKind } from './MatchHud';
import { NIcon, useSafeInsets } from '../../components/night';
import { TurnStage } from './TurnStage';
import { TESTER_BUILD } from '../../app/routes';
import { RuleChips } from '../online/OnlineScreen';
import { gameFromLog, newClientId, queueGame, flushGames, usePtSessions } from '../../playtest/games';
import { surveyAfterGame, surveyGate } from '../../playtest/surveyGate';
import { SurveyInvite } from '../../playtest/Survey';
import type { PtSession } from '../../playtest/localGame';
import { contextOf } from '../../playtest/surveys';
import { ReportDialog, type ReportTarget } from '../../playtest/Report';
import type { MatchConfig } from '../../online/protocol';
import { VOID_MOVES } from '../../online/protocol';

/** Avversario: 0–3 = bot (Facile…Maestro), 4 = un'altra persona sullo stesso telefono. */
const OPP_KEY = 'totem.incastro.opp.v1';
/** Una riga per ogni spirito del campo (Allenamento). */
const BOT_TAG = ['Muove svelta, sbaglia spesso.', 'Paziente, ma si distrae.', 'Vede lontano. Sbaglia poco.', 'Non sbaglia mai.'] as const;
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
function grpOf(state: Pick<IState, 'o' | 'sleep' | 'turn' | 'current' | 'over'>, pos: number): Grp | null {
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
  return { lo: g.lo, hi: g.hi, members: range(g.lo, g.hi), below: g.below, above: g.above, max: g.max, anchored: g.anchored };
}
/** Spezza: il pezzo che gira partendo dalla testa `pos` (lei e quelle incollate sopra), come gruppo per l'interfaccia. */
function splitGrp(state: IState, pos: number): Grp | null {
  const sp = splitInfo(state, pos);
  return sp ? { lo: sp.lo, hi: sp.hi, members: sp.members, below: 0, above: sp.above, max: sp.max, anchored: false } : null;
}
const maxFor = (state: IState, pos: number) => (state.sleep ? sleepMaxSteps(state, pos) : maxStepsFor(state, pos));
const applyAny = (state: IState, m: IMove) => (state.sleep ? applySleepMove(state, m) : applyMove(state, m));

/** Altezza del totem: 6 = intero; meno blocchi per partite più veloci. */
const TIME_KEY = 'totem.incastro.time.v2';
/** Ritmo scelto = secondi di riflessione per mossa; il tempo di partita di ciascuno si ricava dalla lunghezza tipica della partita. */
const TIME_OPTIONS: [number, string][] = [[0, 'Libero'], [6, 'Lampo'], [12, 'Rapido'], [25, 'Normale'], [45, 'Comodo']];
/** Mosse a testa in una partita completa (Tre Lune, spareggio compreso) per numero di teste: misurate con i bot, prudenti (circa il 90° percentile). */
const MOVES_PER_PLAYER: Record<number, number> = { 4: 24, 5: 30, 6: 34 };
/** Tempo di partita a testa (ms) per un ritmo (s/mossa), un'altezza e la modalità: arrotondato a 15 s, mai meno di 1 minuto. */
export const matchTimeMs = (secPerMove: number, heads: number, mode: Mode): number => {
  if (secPerMove <= 0) return 0;
  const moves = (MOVES_PER_PLAYER[Math.min(6, Math.max(4, heads))] ?? 30) * (mode === 'scintilla' ? 0.45 : 1);
  return Math.max(60, Math.round((moves * secPerMove) / 15) * 15) * 1000;
};
/** «il Gufo» → «al Gufo», «l'Aquila» → «all'Aquila». */
const al = (name: string) => withArticle(name).replace(/^il /, 'al ').replace(/^l'/, "all'");
/** Spazio in basso riservato alla tua barra e al pannello del turno (sopra la barra). */
const BAR_SPACE = 92;
const DOCK_SPACE = 24;
/** Durata degli effetti scenici di una Magia (come in home). */
const MAGIC_MS = 2600;
/** Partita guidata: lo spazio del fumetto di Luna Grigia sopra il totem. */
const COACH_SPACE = 84;
/** Telefono basso (iPhone SE…): barre e pannello più compatti. */
const SHORT_H = 700;
/** In orizzontale su un telefono: barre a sinistra, pannello a destra, il totem al centro con tutta l'altezza. */
const LANDSCAPE = '(orientation: landscape) and (max-height: 520px)';
function useViewportKind(): 'land' | 'short' | 'tall' {
  const read = () => (typeof window === 'undefined' ? 'tall' : window.matchMedia?.(LANDSCAPE).matches ? 'land' : window.innerHeight < SHORT_H ? 'short' : 'tall');
  const [kind, setKind] = useState<'land' | 'short' | 'tall'>(read);
  useEffect(() => {
    const on = () => setKind(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return kind;
}
const BOT_REPLY: Record<string, string> = { 'Ciao!': 'Ciao! Buona partita', 'Bella mossa!': 'Grazie!', 'Ben fatto': 'Grazie!', 'Uff…': 'Coraggio!', 'Ci penso': 'Fai con calma', 'Grazie!': 'Figurati', 'Rivincita?': 'Volentieri!' };
/** Online, partita finita senza Makoka: perché (0 = io). */
const stopText = (st: NonNullable<RemotePlay['stop']>, names: readonly string[]): string => {
  const who = st.quitter === 0 ? 'Hai' : `${names[1]} ha`;
  const what = st.reason === 'timeout' ? `${who} finito il tempo` : st.reason === 'resign' ? `${who} abbandonato` : st.quitter === 0 ? 'Sei stato assente troppo a lungo' : `${names[1]} non è tornato`;
  return st.void ? `${what} prima delle prime mosse: nessuno perde punti` : what;
};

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
/** Modalità: Tre Lune (la normale, al meglio di tre Lune, l'unica che vale per la classifica) o Scintilla (una Luna sola, allenamento). */
type Mode = 'lune' | 'scintilla';
const MODE_KEY = 'totem.incastro.mode.v2';
const NO_SESSIONS: PtSession[] = [];
/** Regole di una serie di allenamento: sessione del playtest (null = ufficiali) e regole di gioco. */
interface SeriesRules {
  session: number | null;
  config: MatchConfig;
}
/** Sessioni aperte del playtest per allenarsi con le loro regole (solo nell'app dei tester: nella build pubblica sparisce). */
const useTrainingSessions: () => PtSession[] = TESTER_BUILD ? usePtSessions : () => NO_SESSIONS;
/** Icone del Volo (aquila e gufo in volo). */
const VOLO_SRC = { eagle: voloEagle, owl: voloOwl } as const;
/** Regole della partita di allenamento: le ufficiali o «Orme» (in prova: la terza Magia, vedi `SleepState.orme`). */
const ORME_KEY = 'totem.incastro.orme.v1';
export const MODE_NAME: Record<Mode, string> = { lune: 'Tre Lune', scintilla: 'Scintilla' };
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

/** Solo per i test: posizione di partenza fissa (`totem.secretStart`, es. «0,0,0,4»): nei Tre giri un giro già oltre l'apertura. */
export function testStart(): number[] | null {
  try {
    const raw = window.localStorage.getItem('totem.secretStart');
    const o = raw ? raw.split(',').map(Number) : [];
    return o.length >= 3 && o.length <= 6 && o.every((v) => Number.isInteger(v) && v >= 0 && v < 6) && !o.every((v) => v === 0) ? o : null;
  } catch {
    return null;
  }
}

/** Solo per i test automatici degli effetti: `totem.secretClassic` = 1 avvia il gioco classico (totem dato o casuale) al posto dei Tre giri. */
function testClassic(): boolean {
  try {
    return window.localStorage.getItem('totem.secretClassic') === '1';
  } catch {
    return false;
  }
}

const steps = (n: number) => `${n} ${n === 1 ? 'scatto' : 'scatti'}`;


export function IncastroScreen() {
  const { go, back, settings } = useApp();
  const [opp, setOpp] = useState<number>(() => Math.min(4, Math.max(0, readJSON<number>(OPP_KEY, 1))));
  const [game, setGame] = useState<IState | null>(null);
  const [seed, setSeed] = useState(0);
  const [gameId, setGameId] = useState(0);
  const [height, setHeight] = useState<number>(() => {
    const h = readJSON<number>(HEIGHT_KEY, MAX_BLOCKS);
    return (HEIGHTS as readonly number[]).includes(h) ? h : MAX_BLOCKS;
  });
  const [mode, setMode] = useState<Mode>(() => (readJSON<string>(MODE_KEY, 'lune') === 'scintilla' ? 'scintilla' : 'lune'));
  /** Modalità della partita in corso (fissata quando si preme «Gioca»). */
  const seriesMode = useRef<Mode>('lune');
  /** Orme (in prova): scelta qui, fissata all'avvio della serie; non dà punti e non va nell'archivio del playtest. */
  const [orme, setOrme] = useState<boolean>(() => readJSON<boolean>(ORME_KEY, false) === true);
  const seriesOrme = useRef(false);
  const [series, setSeries] = useState<Series>(() => NEW_SERIES('single'));
  const [award, setAward] = useState<EndAward | null>(null);
  /** Ritmo (secondi per mossa, 0 = libero): scelto qui, fissato all'avvio della serie. */
  const [timeLimit, setTimeLimit] = useState<number>(() => {
    const t = readJSON<number>(TIME_KEY, 0);
    return TIME_OPTIONS.some(([v]) => v === t) ? t : 0;
  });
  /** Tempo di partita a testa della serie in corso (ms, 0 = libero). */
  const [seriesTime, setSeriesTime] = useState(0);
  /** Il gioco (Tre giri) si gioca da 4 a 6 teste: gli effetti valgono da 4 teste. */
  const gameHeight = Math.max(4, height);
  const [help, setHelp] = useState(false);
  const [menu, setMenu] = useState(false);
  const me = PLAYER_FACES[useProfile().face];
  const seriesStamp = useRef(0);
  // app dei tester: ci si allena anche con le regole di una sessione aperta (0 = regole ufficiali); la partita va nell'archivio del playtest
  const ptSessions = useTrainingSessions();
  const [ptSid, setPtSid] = useState(0);
  const ptSession = TESTER_BUILD ? ptSessions.find((x) => x.id === ptSid) : undefined;
  const effMode: Mode = ptSession ? ptSession.rules.mode : mode;
  const effHeight = ptSession ? ptSession.rules.height : gameHeight;
  /** Regole della serie in corso (fissate a «Gioca»); all'inizio quelle della partita guidata: Scintilla, 4 teste, regole ufficiali. */
  const [seriesRules, setSeriesRules] = useState<SeriesRules>({ session: null, config: { height: 4, mode: 'scintilla' } });
  const [recordable, setRecordable] = useState(false);
  /** Id della partita in corso per l'archivio del playtest (dall'inizio, così «Segnala» sa di quale partita si parla). */
  const [gameClient, setGameClient] = useState(() => (TESTER_BUILD ? newClientId() : ''));
  /** Il gioco classico (solo per i test automatici): a 3 teste senza effetti, da 4 teste con Sonno e Rabbia. */
  const mk = (g: IState): IState => (g.o.length > 3 ? withSleep(g, false, true, false, false) : g);

  const beginGame = (sr: Series, rules: SeriesRules = seriesRules) => {
    // eslint-disable-next-line react-hooks/purity -- `beginGame` gira nei gestori dei pulsanti, mai durante il render
    const s = testNumber('totem.secretSeed') ?? (Math.random() * 2 ** 32) >>> 0;
    setSeed(s);
    setGameId((n) => n + 1);
    const forced = testStart(); // (solo per i test: una partita già oltre l'apertura, da questa posizione)
    if (testClassic()) {
      // solo per i test automatici degli effetti: il gioco classico (totem dato, Sonno e Rabbia)
      setGame(mk(forced ? createGameFrom(forced, 1) : createGame(s, sr.loser ?? undefined, height, height > 3)));
      return;
    }
    // Tre Lune (al meglio di tre Lune) o Scintilla (una Luna sola): dal totem allineato con l'apertura, 3 gettoni a testa (Sonno o Rabbia) per la partita
    // dal 07/12/2026 il Volo fa parte del gioco ufficiale (`withRounds`)
    const rc = rules.config;
    const g0 = withRounds(createGame(s, sr.loser ?? undefined, forced ? forced.length : rc.height, false), seriesMode.current === 'scintilla' ? 1 : 2, rc.magie ?? TOKENS, rc.volo ?? true);
    const g = seriesOrme.current ? withOrme(g0) : g0;
    setRecordable(!forced && !seriesOrme.current);
    if (TESTER_BUILD) setGameClient(newClientId());
    setGame(forced ? { ...g, o: forced, turn: 2, sleep: { ...g.sleep!, open: forced.map(() => 1) } } : g);
  };
  /** Nuova serie (o partita singola). */
  const start = (nextOpp = opp) => {
    const sr = NEW_SERIES('single');
    seriesMode.current = effMode;
    const rules: SeriesRules = ptSession
      ? { session: ptSession.id, config: { height: ptSession.rules.height, mode: ptSession.rules.mode, ...(ptSession.rules.magie !== undefined ? { magie: ptSession.rules.magie } : {}), ...(ptSession.rules.volo === false ? { volo: false } : {}) } }
      : { session: null, config: { height: gameHeight, mode } };
    setSeriesRules(rules);
    seriesOrme.current = !ptSession && orme;
    writeJSON(ORME_KEY, orme);
    // eslint-disable-next-line react-hooks/purity -- `start` gira nei gestori dei pulsanti, mai durante il render
    seriesStamp.current = Date.now();
    setSeriesTime(timeLimit === 0 ? 0 : (testNumber('totem.secretTimeMs') ?? matchTimeMs(timeLimit, effHeight, effMode))); // (solo per i test: `totem.secretTimeMs`)
    writeJSON(TIME_KEY, timeLimit);
    setSeries(sr);
    setOpp(nextOpp);
    setAward(null);
    writeJSON(OPP_KEY, nextOpp);
    writeJSON(MODE_KEY, mode);
    writeJSON(HEIGHT_KEY, height);
    beginGame(sr, rules);
  };
  const nextGame = () => {
    const sr = { ...series, game: series.game + 1 };
    setSeries(sr);
    beginGame(sr);
  };
  // serie finita contro un bot: punti (non contro l'Ospite sullo stesso telefono)
  useEffect(() => {
    // punti e classifica solo nella modalità normale (Tre Lune); Scintilla e le partite di prova del classico sono allenamento
    if (!series.done || opp >= 4 || seriesMode.current !== 'lune' || seriesOrme.current || testClassic()) return;
    const a = awardSeries(`bot-${seriesStamp.current}`, { kind: 'bot', level: opp }, series.wins[0] > series.wins[1], true, dateKeyOf());
    // il risultato si legge nella scheda di fine partita (il messaggio a comparsa coprirebbe i pulsanti)
    if (a.points > 0 || a.delta !== 0) setAward({ ...a, label: 'Allenamento' });
  }, [series.done]); // eslint-disable-line react-hooks/exhaustive-deps
  const onGameOver = (winner: 0 | 1) =>
    setSeries((prev) => {
      const wins: [number, number] = [prev.wins[0], prev.wins[1]];
      wins[winner]++;
      return { ...prev, wins, loser: winner === 0 ? 1 : 0, done: prev.fmt === 'single' || wins[winner] >= 2 };
    });

  if (!game) {
    return (
      <main className="mscreen" data-testid="incastro-setup">
        <CampStage />
        <div className="mdim" style={{ background: 'rgba(4,12,16,.78)' }} />
        <div className="n-page n-train">
          <div className="n-page__in">
            <header className="n-phead">
              <button type="button" className="n-round" aria-label="Indietro" onClick={back} data-testid="incastro-back">
                <span style={{ display: 'flex', transform: 'scaleX(-1)' }}>
                  <NIcon name="chev" size={20} stroke={2.8} />
                </span>
              </button>
              <div>
                <h1 className="n-d">Allenamento</h1>
                <p className="n-muted">Contro gli spiriti del campo. Non conta in classifica.</p>
              </div>
              <button type="button" className="n-round" aria-label="Come si gioca" onClick={() => setHelp(true)} data-testid="incastro-help">
                <NIcon name="help" size={20} stroke={2.6} />
              </button>
            </header>

            {TESTER_BUILD && ptSessions.length > 0 && (
              <div className="n-seg" role="radiogroup" aria-label="Regole">
                {[{ id: 0, name: 'Regole ufficiali' }, ...ptSessions].map((x) => (
                  <button key={x.id} type="button" role="radio" aria-checked={x.id === (ptSession?.id ?? 0)} onClick={() => setPtSid(x.id)} data-testid={`train-rules-${x.id}`}>
                    {x.name}
                  </button>
                ))}
              </div>
            )}
            {ptSession && (
              <div className="n-search__chips" data-testid="train-session-rules">
                <RuleChips config={{ ...ptSession.rules, clockS: undefined, incS: undefined }} />
              </div>
            )}
            {!ptSession && (
            <div className="n-seg" role="radiogroup" aria-label="Modalità">
              {(['lune', 'scintilla'] as const).map((m) => (
                <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} data-testid={`mode-${m}`}>
                  {m === 'lune' ? (
                    <>
                      <i className="n-moon on" aria-hidden /> Tre Lune
                    </>
                  ) : (
                    'Scintilla · una Luna'
                  )}
                </button>
              ))}
            </div>
            )}

            <div className="n-bots" role="radiogroup" aria-label="Avversario">
              {BOT_CHARS.map((b, k) => (
                <button key={b.name} type="button" role="radio" aria-checked={opp === k} className="n-bot n-glass" onClick={() => setOpp(k)} data-testid={`opp-${k}`}>
                  <Face src={b.src} size={50} />
                  <span className="n-bot__txt">
                    <b className="n-d">{b.name}</b>
                    <small>{BOT_TAG[k]}</small>
                  </span>
                  <span className="n-bot__lvl" aria-label={`Bravura ${BOT_RATING[k]}, livello ${k + 1} su 4`}>
                    <b>{BOT_RATING[k].toLocaleString('it-IT')}</b>
                    <span className="n-bot__dots" aria-hidden>
                      {[0, 1, 2, 3].map((d) => (
                        <i key={d} className={d <= k ? 'on' : ''} />
                      ))}
                    </span>
                  </span>
                </button>
              ))}
            </div>

            <span className="n-lbl">Altri modi</span>
            <div className="n-more">
              <button type="button" className="n-more__card n-glass" onClick={() => go('learn')} data-testid="setup-learn">
                <Face src={BOT_CHARS[3].src} size={40} />
                <b className="n-d">Impara a livelli</b>
                <small>Con Luna Grigia</small>
              </button>
              <button type="button" role="radio" aria-checked={opp === 4} className="n-more__card n-glass" onClick={() => setOpp(4)} data-testid="opp-4">
                <span className="n-more__faces">
                  <Face src={me.src} size={36} />
                  <Face src={GUEST.src} size={36} />
                </span>
                <b className="n-d">In due</b>
                <small>Un telefono, a turno</small>
              </button>
            </div>

            <div className="n-opts n-glass">
              {!ptSession && <span className="n-lbl">Teste del totem</span>}
              {!ptSession && (
              <div className="n-seg" role="radiogroup" aria-label="Altezza del totem">
                {HEIGHTS.filter((h) => h >= (testClassic() ? 3 : 4)).map((h) => (
                  <button key={h} type="button" role="radio" aria-checked={(testClassic() ? height : gameHeight) === h} onClick={() => setHeight(h)} data-testid={`height-${h}`}>
                    {h} <small>{HEIGHT_LABEL[h]}</small>
                  </button>
                ))}
              </div>
              )}
              <span className="n-lbl">Orologio</span>
              <div className="n-seg n-seg--sm" role="radiogroup" aria-label="Orologio">
                {TIME_OPTIONS.map(([t, name]) => (
                  <button key={t} type="button" role="radio" aria-checked={timeLimit === t} onClick={() => setTimeLimit(t)} data-testid={`time-${t}`}>
                    {name}
                  </button>
                ))}
              </div>
              {!ptSession && <span className="n-lbl">Regole</span>}
              {!ptSession && (
                <div className="n-seg n-seg--sm" role="radiogroup" aria-label="Regole">
                  <button type="button" role="radio" aria-checked={!orme} onClick={() => setOrme(false)} data-testid="orme-off">
                    Ufficiali
                  </button>
                  <button type="button" role="radio" aria-checked={orme} onClick={() => setOrme(true)} data-testid="orme-on">
                    Orme <small>in prova</small>
                  </button>
                </div>
              )}
              {timeLimit > 0 && (
                <p className="n-set__hint" data-testid="time-hint">
                  <b data-testid="time-total">{clockText(matchTimeMs(timeLimit, effHeight, effMode))}</b> a testa per tutta la partita, come agli scacchi: scorre mentre scegli, si ferma quando muovi. Chi lo finisce perde.
                </p>
              )}
            </div>
            {!ptSession && orme && (
              <p className="n-set__hint n-train__rule" data-testid="orme-hint">
                <b>Orme</b> (in prova): una terza Magia, con le regole di Sonno e Rabbia. Un gruppo ruota come sempre, poi un’altra testa a scelta (anche lontana, anche un uccello) lo segue: si gira da sola dalla stessa parte, saltando gli allineamenti in mezzo. Riceve la Magia la testa che segue. Dopo le Orme l’avversario non può usare Magie per una mossa. Non dà punti.
              </p>
            )}
          </div>
        </div>
        <div className="n-train__go">
          <button type="button" className="n-cta" onClick={TESTER_BUILD ? () => void surveyGate().then((ok) => ok && start(opp)) : () => start(opp)} data-testid="incastro-start">
            <NIcon name="play" size={22} />
            {opp < 4 ? `GIOCA CONTRO ${BOT_CHARS[opp].name.split(' ')[0].toUpperCase()}` : 'GIOCA IN DUE'}
          </button>
        </div>
        {help && <HelpModal onClose={() => setHelp(false)} />}
      </main>
    );
  }
  // app dei tester: ogni partita (finita, persa per tempo o lasciata a metà) va nell'archivio del playtest
  const onRecord =
    TESTER_BUILD && recordable && !testClassic()
      ? (r: PlayRecord) => {
          const bot = opp < 4 ? (opp as 0 | 1 | 2 | 3) : undefined;
          const { session, config } = seriesRules;
          queueGame(
            gameFromLog(r.state, {
              clientId: gameClient,
              opponent: bot === undefined ? 'locale' : 'spirito',
              ...(bot !== undefined ? { bot, botLabel: BOT_CHARS[bot].name, botParams: { depth: BOT_DEPTH[bot] } } : {}),
              session,
              config,
              startedAt: r.startedAt,
              at: r.at,
              now: r.now,
              ...(r.flagged !== undefined ? { flagged: r.flagged } : {}),
            }),
          );
          // finita (non lasciata a metà): se è scattato un questionario la scheda di fine lo propone (non si apre di scatto)
          void flushGames().then(() => (r.state.over ? new Promise((ok) => setTimeout(ok, 1200)).then(() => surveyAfterGame(1)) : undefined));
        }
      : undefined;
  // playtest: prima di un'altra partita (rivincita, prossima, nuova) il questionario dovuto
  const gated = (fn: () => void) => (TESTER_BUILD ? void surveyGate().then((ok) => ok && fn()) : fn());
  const report: ReportTarget | undefined =
    TESTER_BUILD && recordable && !testClassic() ? { game: `c-${gameClient}`, context: contextOf({ session: seriesRules.session, opponent: opp < 4 ? 'spirito' : 'locale', bot: opp < 4 ? opp : null }) } : undefined;
  return <Play key={gameId} report={report} game0={game} seed={seed} opp={opp} series={series} onGameOver={onGameOver} onNext={() => gated(nextGame)} onRestart={() => gated(() => start(opp))} onChange={() => setGame(null)} onHome={() => go('home')} help={help} setHelp={setHelp} menu={menu} setMenu={setMenu} settings={settings} pie={false} limit={seriesTime} award={award} onRecord={onRecord} />;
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
  /** Tempo di partita a testa in millisecondi (0 o assente = libero). */
  limit?: number;
  /** Punti ed Elo di allenamento guadagnati con la serie (si mostrano nella scheda finale). */
  award?: EndAward | null;
  /** Una volta per partita: finita, persa per tempo o lasciata a metà (si esce, o si chiude la pagina) dopo almeno una mossa. */
  onRecord?: (r: PlayRecord) => void;
  /** App dei tester: «Segnala» nel menu, per questa partita. */
  report?: ReportTarget;
  /** «Come si gioca» a livelli: Luna Grigia guida la partita e a fine partita si sceglie se passare al livello dopo o rigiocare. */
  lesson?: LessonCtx;
}

export interface LessonCtx {
  level: Level;
  /** Vai al livello successivo (anche dopo una sconfitta). */
  onNext: () => void;
  /** Rigioca lo stesso livello. */
  onRetry: () => void;
  /** Torna all'elenco dei livelli. */
  onBack: () => void;
  /** Ultimo livello finito: una partita libera contro gli spiriti. */
  onFree: () => void;
}

/** La partita per chi la vuole registrare (app dei tester): stato del motore, ora di ogni mossa, inizio, chi ha finito il tempo. */
export interface PlayRecord {
  state: IState;
  at: number[];
  startedAt: number;
  now: number;
  flagged?: 0 | 1;
}

export interface PuzzleCtx {
  /** Mosse che bastano a chi gioca bene. */
  moves: number;
  /** Enigma con Magie: si deve vincere entro `moves` mosse, oltre l'enigma non è risolto. */
  strict?: boolean;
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
  /** L'avversario ha chiesto la rivincita (o la prossima partita). */
  oppReady: boolean;
  /**
   * Partita finita non con il Makoka: tempo finito, «Abbandona» o assenza. `quitter` = chi ha lasciato, `winner` = chi vince
   * (0 = io; null se la partita è annullata perché chi ha lasciato non aveva ancora fatto le prime mosse).
   */
  stop: { reason: 'timeout' | 'resign' | 'forfeit'; quitter: 0 | 1; winner: 0 | 1 | null; void: boolean } | null;
  /** Orologio della partita, tenuto dal server (ora locale): tempo rimasto [mio, dell'avversario], di chi scorre (−1 = fermo) e da quando. */
  clock: { bank: [number, number]; turn: -1 | 0 | 1; since: number } | null;
  /** «Abbandona» la partita. */
  resign: () => void;
  /** Messaggi rapidi attraverso il server: indice in QUICK_MESSAGES. */
  say: (i: number) => void;
  /** Ascolta i messaggi rapidi dell'avversario. */
  onSaid: (cb: (i: number) => void) => () => void;
  /** «Nuova sfida»: si lascia la stanza e si cerca un altro avversario. */
  onNew: () => void;
  /** «Aggiungi agli amici» a fine partita (se l'avversario ha un codice amico e non è già tra gli amici). */
  befriend?: { done: boolean; add: () => void };
}

/** Il risultato della serie per la scheda di fine partita: bravura (online) o allenamento (contro gli spiriti). */
export interface EndAward {
  points: number;
  delta: number;
  label: string;
  /** Bravura prima e dopo (online). */
  from?: number;
  to?: number;
}


export function Play({ game0, initial, seed, opp, series, onGameOver, onNext, onRestart, onChange, onHome, help, setHelp, menu, setMenu, settings, remote, puzzle, pie, limit = 0, award = null, onRecord, report, lesson }: PlayProps) {
  const [game, setGame] = useState<IState>(game0);
  const n = game0.o.length;
  /** Gli animali dalla base alla cima: l'aquila sta sempre in cima. */
  const order = useMemo(() => totemFor(n), [n]);
  const base0 = useMemo(() => range(0, n - 1), [n]);
  /** Nome dell'animale che sta in `pos` (con la Paura gli animali cambiano posto). */
  const nameAt = useCallback((g: Pick<IState, 'sleep'>, pos: number) => ANIMAL_NAMES_IT[order[animalAt(g, pos)]], [order]);
  const human2 = !remote && opp === 4;
  const profile = useProfile();
  const names = useMemo(() => (remote ? remote.names : human2 ? [profile.nick, GUEST.name] : [profile.nick, BOT_CHARS[Math.min(3, opp)].name]), [remote, human2, opp, profile.nick]);
  const faceSrc = useMemo(() => (remote ? remote.faces : [PLAYER_FACES[profile.face].src, human2 ? GUEST.src : BOT_CHARS[Math.min(3, opp)].src]), [remote, human2, opp, profile.face]);
  const [replay, setReplay] = useState(false);
  // partita guidata: le prime mosse sono spiegate da Luna Grigia
  const [tutDone, setTutDone] = useState(false);
  /** Carta d'inizio livello: sta sopra la partita per pochi secondi, poi si comincia. */
  const [splash, setSplash] = useState(!!lesson);
  const splashOn = !!lesson && splash;
  /** Fumetto che segue una cosa appena successa (la prima volta): cosa è successo e perché, con uno scoppio di scintille sulla testa. */
  const [react, setReact] = useState<{ key: number; text: string; pos: number } | null>(null);
  /** Il fumetto si può chiudere toccando Luna Grigia (non copre più il totem); col fumetto dopo si riapre da solo. */
  const [folded, setFolded] = useState<string | null>(null);
  /** Passi informativi della guida già letti («Ho capito»). */
  const [ack, setAck] = useState<string[]>([]);
  /** Un tocco fuori dalla guida non fa niente: il fumetto si riapre e dà una scossa (a destra o a sinistra, per far ripartire l'animazione). */
  const [nudge, setNudge] = useState(0);
  const nudgeGuide = () => {
    setFolded(null);
    setNudge((n) => n + 1);
  };
  const reactSeen = useRef(new Set<string>());
  const reactLen = useRef(0);
  const coachOn = !!lesson && !remote && !puzzle && !tutDone;
  const finishTutorial = () => setTutDone(true);
  const reduced = settings.reducedMotion ?? systemPrefersReducedMotion();
  const safe = useSafeInsets();
  const vk = useViewportKind();
  const stepMs = stepDuration(settings) * 2.2;
  /** Messaggi rapidi: il fumetto di chi ha scritto. */
  const [bubble, setBubble] = useState<{ who: 'me' | 'opp'; text: string; key: number } | null>(null);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout>[]>([]);
  /** La scheda «Prima volta» quando l'avversario usa una Magia su di te. */
  const [firstTime, setFirstTime] = useState<{ kind: MagicKind; who: string; animal: string } | null>(() => {
    // solo per i test: `totem.secretFirstTime` = «rage» o «sleep» mostra subito la scheda
    try {
      const k = window.localStorage.getItem('totem.secretFirstTime');
      return k === 'rage' || k === 'sleep' ? { kind: k, who: names[1], animal: 'Lupo' } : null;
    } catch {
      return null;
    }
  });
  /** Magia trascinata: su quale testa si trova il dito (null = fuori dal totem). */
  const [dragMagic, setDragMagic] = useState<{ k: MagicKind; pos: number | null } | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const blockRectRef = useRef<((pos: number) => { left: number; top: number; width: number; height: number }) | null>(null);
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
  const [infoInset, setInfoInset] = useState(150);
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
  type Ui = { turn: number; sel: number | null; steps: number | null; intent: IMove | null; tap: number | null; sleepPick: number | null; spKind?: 'sleep' | 'rage' | 'fear'; fearing?: boolean; fearHead?: number | null; fearTo?: number | null; /** Spezza: `sel` è la testa da cui si spezza */ split?: boolean; /** Magia toccata nella barra: la prossima testa toccata la riceve */ want?: MagicKind; /** Orme: il gruppo `sel` ruota di `steps` e si sceglie la testa che segue (`ormeBy`) */ orme?: boolean; ormeBy?: number | null; /** Orme trascinate su una testa prima di scegliere il gruppo: la testa che segue resta scelta */ ormeFirst?: boolean };
  const [uiRaw, setUi] = useState<Ui>({ turn: -1, sel: null, steps: null, intent: null, tap: null, sleepPick: null });
  const ui: Ui = uiRaw.turn === game.turn ? uiRaw : { turn: game.turn, sel: null, steps: null, intent: null, tap: null, sleepPick: null };
  const patch = (p: Partial<typeof ui>) => setUi({ ...ui, ...p, turn: game.turn });
  /** Paura: durante la scelta si vede subito l'anteprima del totem con la testa nel posto scelto (le altre scivolano); a conferma lo stato è già questo. */
  // (nel Volo niente anteprima: la testa non scivola in verticale, si illuminano l'uccello e il posto; alla conferma vola)
  const view: IState = useMemo(() => {
    // Orme: si vede subito il gruppo ruotato e, scelta, la testa che lo segue
    if (ui.orme && ui.sel !== null && ui.steps !== null) return { ...game, o: ormeResult(game, ui.sel, ui.steps, ui.ormeBy != null && ormeFollowers(game, ui.sel, ui.steps).includes(ui.ormeBy) ? ui.ormeBy : undefined) };
    if (!ui.fearing || ui.fearHead == null || ui.fearTo == null || game.sleep?.volo) return game;
    try {
      return applySleepMove(game, { pos: ui.fearHead, steps: game.sleep?.volo ? -4 : -2, to: ui.fearTo });
    } catch {
      return game;
    }
  }, [game, ui.fearing, ui.fearHead, ui.fearTo, ui.orme, ui.sel, ui.steps, ui.ormeBy]);
  /**
   * Rabbia scelta (non ancora confermata): dove va la testa. Si stacca di uno scatto solo se è allineata; altrimenti resta ferma.
   * Il totem mostra subito lo scatto come anteprima, la riga in basso lo dice a parole.
   */
  const rageO: number[] | null = useMemo(() => {
    if (ui.spKind !== 'rage' || ui.sleepPick === null || !game.sleep) return null;
    try {
      return applySleepMove(game, { pos: ui.sleepPick, steps: -1 }).o;
    } catch {
      return null;
    }
  }, [game, ui.spKind, ui.sleepPick]);
  const rageMoves = (pos: number): boolean => {
    try {
      return applySleepMove(game, { pos, steps: -1 }).o[pos] !== game.o[pos];
    } catch {
      return false;
    }
  };
  const [phase, setPhase] = useState<'drop' | 'spin' | 'done'>(reduced || puzzle ? 'done' : 'drop');
  const intro = phase !== 'done';
  // memorizzato: un array nuovo a ogni disegno farebbe ripartire l'animazione all'infinito (ridisegni continui, l'interfaccia non risponde più)
  const shown = useMemo(() => (phase === 'drop' ? view.o.map((x) => (x + 2) % 6) : closing ? view.o.map(() => 0) : rageO && view === game ? rageO : view.o), [phase, view, closing, rageO, game]);
  const permNow = view.sleep?.perm ?? base0;
  const angles = useTweenedAngles(permNow, shown, reduced ? 0 : stepMs);
  const posTarget = useMemo(() => base0.map((a) => permNow.indexOf(a)), [base0, permNow]);
  // Volo: le teste in mezzo salgono mentre l'uccello è in aria
  // (non durante l'anteprima della scelta: alla conferma il movimento riparte dalle posizioni di prima del volo)
  const voloLast = view === game ? game.log.at(-1)?.volo : undefined;
  const voloBird = voloLast ? (order[voloLast.animal] as Bird) : null;
  const slide = useMemo(() => {
    if (!voloLast || (voloBird !== 'eagle' && voloBird !== 'owl')) return null;
    const { from: vf, to: vt, animal } = voloLast;
    const before = posTarget.map((p, i) => (base0[i] === animal ? vf : p > vt && p <= vf ? p - 1 : p));
    return { delay: SLIDE[voloBird].delay * FLIGHT_MS[voloBird], dur: SLIDE[voloBird].dur * FLIGHT_MS[voloBird], from: before, key: game.turn };
  }, [voloLast, voloBird, posTarget, base0, game.turn]);
  const posF = useTweenedPositions(posTarget, reduced ? 0 : stepMs, slide);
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
  /** Makoka del giorno: l'enigma è finito (si avvisa una volta sola, qualunque sia la mossa che lo chiude). */
  const puzzleDone = useRef(false);
  /** Mix: chi chiude il primo giro vince il Sonno; il popup compare a rotazione finita e ferma il gioco finché non si chiude. */
  /** Tre giri: popup di fine giro (a rotazione finita); ferma il gioco finché non si chiude. */
  const [lapPop, setLapPop] = useState<{ key: number; winner: 0 | 1; pts: [number, number]; nextLap: number; starter: 0 | 1; shown: boolean; tok?: [number, number]; refill?: boolean } | null>(null);
  const closeLap = useCallback(() => setLapPop(null), []);
  const myTurn = !game.over && !botTurn && !intro && !lapPop && !splashOn && (!remote || game.current === 0);

  const [fx, setFx] = useState<SceneEffect[]>([]);
  // effetti scenici delle Magie, gli stessi della home (con «riduci animazioni» niente)
  const [shot, setShot] = useState<MagicShot | null>(null);
  const magicFx = (kind: 'sleep' | 'rage', pos: number, storm?: boolean) => {
    if (reduced) return;
    const s: MagicShot = { kind, pos, t0: performance.now(), dur: MAGIC_MS, storm };
    setShot(s);
    timers.current.push(setTimeout(() => setShot((p) => (p === s ? null : p)), MAGIC_MS));
  };
  const shake = useCallback((x: number, y: number) => {
    const el = mainRef.current?.querySelector<HTMLElement>('.mstage');
    if (el) el.style.transform = x || y ? `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` : '';
  }, []);
  const [caption, setCaption] = useState<{ text: string; key: number } | null>(null);
  // il gruppo che sta girando l'avversario (online o bot): si illumina d'azzurro per tutta la rotazione
  const [oppGlow, setOppGlow] = useState<{ lo: number; hi: number } | null>(null);
  const oppGlowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const vibRef = useRef(settings.vibration);
  useEffect(() => {
    vibRef.current = settings.vibration;
  }, [settings.vibration]);
  const [notice, setNotice] = useState<string | null>(null);
  const [resignAsk, setResignAsk] = useState(false);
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

  /** La prima volta che l'avversario usa una Magia su di te: una scheda la spiega (nei test solo se richiesta). */
  const firstRef = useRef<(kind: MagicKind, player: 0 | 1, animal: string) => void>(() => undefined);
  useEffect(() => {
    firstRef.current = (kind, player, animal) => {
      if (player !== 1 || human2 || puzzle) return;
      if (testNumber('totem.secretBotDelay') !== null && testNumber('totem.firstTime') === null) return;
      if (firstTimeSeen()[kind]) return;
      setFirstTime({ kind, who: names[1], animal });
    };
  });
  useEffect(() => () => bubbleTimer.current.forEach(clearTimeout), []);
  const say = (who: 'me' | 'opp', text: string) => {
    const key = Date.now();
    setBubble({ who, text, key });
    bubbleTimer.current.push(setTimeout(() => setBubble((b) => (b?.key === key ? null : b)), 2800));
  };
  const sendQuick = (text: string) => {
    say('me', text);
    if (remote) remote.say(QUICK_MESSAGES.indexOf(text as (typeof QUICK_MESSAGES)[number]));
    // contro gli spiriti del campo a volte rispondono (online i messaggi arriveranno dal server)
    if (!remote && !human2 && BOT_REPLY[text] && Math.random() < 0.6) bubbleTimer.current.push(setTimeout(() => say('opp', BOT_REPLY[text]), 1400));
  };

  /** Cosa succede dopo una mossa (didascalia, effetti, fine partita): uguale per le mosse locali e per quelle dal server. */
  const announce = useCallback(
    (state: IState | null, next: IState) => {
      if (state && next.log.at(-1)?.timeout) {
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
      } else if (state && next.log.at(-1)?.volo !== undefined) {
        // Volo: un uccello scende (sostituisce la rotazione)
        const ev = next.log.at(-1)!;
        const f = ev.volo!;
        const dest = f.to === 0 ? 'alla base' : `al posto ${f.to + 1}`;
        const skip = ev.skipped !== undefined ? ` ${names[ev.skipped]} non ha mosse e salta il turno.` : '';
        // si vola anche nel Sonno e nella Rabbia: finiscono con il volo, come con una rotazione
        const sl0 = state.sleep;
        const calm = sl0 && sl0.sleeper >= 0 ? ` ${withArticle(nameAt(state, sl0.sleeper)).replace(/^./, (c) => c.toUpperCase())} si risveglia.` : sl0 && (sl0.angry ?? -1) >= 0 ? ` ${withArticle(nameAt(state, sl0.angry!)).replace(/^./, (c) => c.toUpperCase())} si calma.` : '';
        setCaption({ text: `${names[ev.player]} fa volare ${withArticle(ANIMAL_NAMES_IT[order[f.animal]])} ${dest}: le teste in mezzo salgono di un posto.${calm}${skip}`, key: next.turn });
        setOppGlow(null);
        // la testa vola davvero (picchiata dell'aquila, planata del gufo); senza animazioni resta il tocco sul posto
        const bird = order[f.animal] as Bird;
        const flies = stepMs > 0 && (bird === 'eagle' || bird === 'owl');
        setFx([flies ? { id: `${next.turn}-volo`, pos: f.to, kind: 'fly', bird, from: f.from } : { id: `${next.turn}-volo`, pos: f.to, kind: 'touch' }]);
        if (fxTimer.current) clearTimeout(fxTimer.current);
        fxTimer.current = setTimeout(() => setFx([]), flies ? FLIGHT_FX_MS[bird] + 150 : 1600);
      } else if (state && next.log.at(-1)?.orme !== undefined) {
        // Orme: il gruppo ruota, poi una testa lo segue girandosi dalla stessa parte (al posto della mossa, costa una Magia)
        const ev = next.log.at(-1)!;
        const f = ev.orme!;
        const cap1 = (t: string) => t.replace(/^./, (c) => c.toUpperCase());
        const group = f.hi > f.lo ? ' (con i blocchi già allineati)' : '';
        const won = next.over || ev.lapWin !== undefined;
        const skip = ev.skipped !== undefined ? ` ${names[ev.skipped]} non ha mosse e salta il turno.` : '';
        setCaption({ text: `${names[ev.player]} usa le Orme: ruota ${withArticle(nameAt(state, f.lo))}${group} di ${steps(f.steps)} e ${withArticle(nameAt(state, f.by))} lo segue, girandosi dalla stessa parte.${won ? '' : ` ${cap1(names[next.current])} per questa mossa non può usare Magie.`}${skip}`, key: next.turn });
        firstRef.current('orme', ev.player, nameAt(state, f.by));
        const animMs = stepMs === 0 ? 0 : spinMs(Math.max(1, f.steps), stepMs) + 80;
        if (oppGlowTimer.current) clearTimeout(oppGlowTimer.current);
        if (ev.player === 1) {
          setOppGlow({ lo: f.lo, hi: f.hi });
          oppGlowTimer.current = setTimeout(() => setOppGlow(null), animMs + 450);
        } else setOppGlow(null);
        setLinger(null);
        setFx([{ id: `${next.turn}-orme`, pos: f.by, kind: 'touch' }]);
        if (fxTimer.current) clearTimeout(fxTimer.current);
        fxTimer.current = setTimeout(() => {
          if (next.over) vibrate('end', vibRef.current);
          setFx(won ? [{ id: `${next.turn}-end`, pos: 0, kind: 'fire' }] : []);
          fxTimer.current = setTimeout(() => setFx([]), next.over ? 4200 : 2600);
        }, Math.max(animMs, 1200));
        if (next.over) {
          onGameOver(next.winner as 0 | 1);
          timers.current.push(setTimeout(() => setCelebrate(true), animMs));
          timers.current.push(setTimeout(() => setShowEnd(true), animMs + Math.max(150, 3000 * k)));
        }
      } else if (state && next.over && next.log.at(-1)?.wakeWin) {
        // Sonno: tutto si allinea mentre un animale dorme, quindi il totem è completo solo al suo risveglio, all'inizio del turno di chi l'ha addormentato: vince lui
        const ev = next.log.at(-1)!;
        const winner = next.winner as 0 | 1;
        const sleepPos = state.sleep!.sleeper;
        setCaption({ text: `${names[ev.player]} allinea tutto, ma ${withArticle(nameAt(state, sleepPos))} dorme: al risveglio il totem è completo e vince ${names[winner]}.`, key: next.turn });
        setOppGlow(null);
        setStuck({ loser: ev.player, animal: animalAt(state, sleepPos), kind: 'wake' });
        const animMs = stepMs === 0 ? 0 : spinMs(ev.move.steps, stepMs) + 80;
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
        magicFx('rage', animal, true);
        if (fxTimer.current) clearTimeout(fxTimer.current);
        const hold = Math.max(300, 3400 * k); // il tempo di leggere perché la partita finisce
        const maxSteps = Math.max(...next.o.map((v) => (6 - v) % 6));
        const closeMs = stepMs === 0 ? 0 : spinMs(maxSteps, stepMs) + 80;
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
      } else if (state && next.log.at(-1)?.rage !== undefined) {
        // Rabbia: un animale si arrabbia (sostituisce la rotazione)
        const ev = next.log.at(-1)!;
        const who = names[ev.player];
        const skip = ev.skipped !== undefined ? ` ${names[ev.skipped]} non ha mosse e salta il turno.` : '';
        setCaption({ text: `${who} fa arrabbiare ${withArticle(nameAt(state, ev.rage!))}${ev.detached ? ': si sblocca di uno scatto' : ''}. Per questa mossa non può allinearsi con nessuno.${skip}`, key: next.turn });
        firstRef.current('rage', ev.player, nameAt(state, ev.rage!));
        setOppGlow(null);
        setFx([{ id: `${next.turn}-rage`, pos: ev.rage!, kind: 'touch' }]);
        magicFx('rage', ev.rage!);
        if (fxTimer.current) clearTimeout(fxTimer.current);
        fxTimer.current = setTimeout(() => setFx([]), 1200);
      } else if (state && next.log.at(-1)?.sleep !== undefined) {
        // Sonno: un animale si addormenta (sostituisce la rotazione)
        const ev = next.log.at(-1)!;
        const who = names[ev.player];
        const skip = ev.skipped !== undefined ? ` ${names[ev.skipped]} non ha mosse e salta il turno.` : '';
        setCaption({ text: `${who} addormenta ${withArticle(nameAt(state, ev.sleep!))}: non ruota e non si allinea.${skip}`, key: next.turn });
        firstRef.current('sleep', ev.player, nameAt(state, ev.sleep!));
        setOppGlow(null);
        setFx([{ id: `${next.turn}-sleep`, pos: ev.sleep!, kind: 'touch' }]);
        magicFx('sleep', ev.sleep!);
        if (fxTimer.current) clearTimeout(fxTimer.current);
        fxTimer.current = setTimeout(() => setFx([]), 1200);
        if (next.over) {
          onGameOver(next.winner as 0 | 1);
          timers.current.push(setTimeout(() => setCelebrate(true), 300));
          timers.current.push(setTimeout(() => setShowEnd(true), 300 + Math.max(150, 3000 * k)));
        }
      } else if (state && next.log.at(-1)?.split !== undefined) {
        // Spezza: il giunto sotto la testa si rompe (lampo e schegge subito), poi le teste girano; il giunto resta sigillato
        const ev = next.log.at(-1)!;
        const p0 = ev.split!;
        const sp = splitInfo(state, p0);
        const k0 = ev.move.to ?? 1;
        const who = names[ev.player];
        const head = withArticle(nameAt(state, p0));
        const under = p0 === 0 ? 'il Fuoco' : withArticle(nameAt(state, p0 - 1));
        const more = sp && sp.members.length > 1 ? ' con le teste sopra' : '';
        const glue = ev.gluedAbove ? ' e si allinea al blocco sopra' : '';
        const feudTxt = p0 === 0 ? `${head.replace(/^./, (c) => c.toUpperCase())} è in lite con il Fuoco` : `${under.replace(/^./, (c) => c.toUpperCase())} e ${head} sono in lite`;
        setCaption({ text: `${who} spezza tra ${under} e ${head}: ${head} ruota${more} di ${steps(k0)}${glue}. Il giunto è sigillato. ${feudTxt}: in questa mossa non si riallineano.`, key: next.turn });
        const animMs = stepMs === 0 ? 0 : spinMs(k0, stepMs) + 80;
        if (oppGlowTimer.current) clearTimeout(oppGlowTimer.current);
        if (ev.player === 1 && sp) {
          setOppGlow({ lo: sp.lo, hi: sp.hi });
          oppGlowTimer.current = setTimeout(() => setOppGlow(null), animMs + 450);
        } else setOppGlow(null);
        setLinger(null);
        vibrate('align', vibRef.current);
        setFx([{ id: `${next.turn}-break`, pos: p0, kind: 'break' }]);
        if (fxTimer.current) clearTimeout(fxTimer.current);
        fxTimer.current = setTimeout(() => {
          const eff: SceneEffect[] = ev.gluedAbove && sp ? [{ id: `${next.turn}-above`, pos: sp.hi, kind: 'glue' }] : [];
          setFx(eff);
          fxTimer.current = setTimeout(() => setFx([]), 2600);
        }, Math.max(animMs, 900));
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
        setCaption({ text: `${who} ruota ${withArticle(nameAt(state, g.lo))}${group} di ${steps(m.steps)}${glue}.${brokeTxt}${woke}${ev.skipped !== undefined ? ` ${names[ev.skipped]} non ha mosse e salta il turno.` : ''}`, key: next.turn });
        // nessun effetto sulla rotazione: solo quando due teste si allineano (onda di luce sul giunto) o la base si allinea al Fuoco
        const eff: SceneEffect[] = [];
        if (ev.gluedBelow) eff.push(g.lo === 0 ? { id: `${next.turn}-fire`, pos: 0, kind: 'fire' } : { id: `${next.turn}-below`, pos: g.lo - 1, kind: 'glue' });
        if (ev.gluedAbove) eff.push({ id: `${next.turn}-above`, pos: g.hi, kind: 'glue' });
        if ((next.over || ev.lapWin !== undefined) && !eff.some((e) => e.kind === 'fire')) eff.push({ id: `${next.turn}-end`, pos: 0, kind: 'fire' });
        // gli effetti partono quando le teste hanno finito di girare e sono davvero allineate
        const animMs = stepMs === 0 ? 0 : spinMs(m.steps, stepMs) + 80;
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
        setCaption((c) => ({ text: `${c && c.key === next.turn ? `${c.text} ` : ''}${names[lw.lapWin!]} completa il totem e vince la Luna ${nextLap - 1} (${pts[0]}–${pts[1]}). La Luna ${nextLap} la inizia ${names[next.current]}.${lw.lapRefill ? ' Spareggio: una Magia in più a testa (al massimo 3).' : ''}`, key: next.turn }));
        const animMs = stepMs === 0 ? 0 : spinMs(Math.max(1, lw.move.steps), stepMs) + 80;
        setLapPop({ key, winner: lw.lapWin!, pts, nextLap, starter: next.current, shown: false, tok: next.sleep.tok, refill: !!lw.lapRefill });
        timers.current.push(setTimeout(() => setLapPop((p) => (p?.key === key ? { ...p, shown: true } : p)), animMs + Math.max(400, 900 * k)));
      }
    },
    [names, onGameOver, k, order, stepMs, nameAt, n],
  );

  const commit = useCallback(
    (state: IState, m: IMove) => {
      const next = applyAny(state, m);
      announce(state, next);
      setGame(next);
    },
    [announce],
  );

  // partita online: gli stati arrivano dal server (le mie mosse tornano indietro come quelle dell'avversario)
  const gameRef = useRef(game);
  useEffect(() => {
    gameRef.current = game;
  }, [game]);
  const onSaid = remote?.onSaid;
  useEffect(() => {
    if (!onSaid) return;
    return onSaid((i) => {
      if (QUICK_MESSAGES[i]) say('opp', QUICK_MESSAGES[i]);
    });
  }, [onSaid]); // eslint-disable-line react-hooks/exhaustive-deps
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

  // Orologio come agli scacchi (solo partite locali): ognuno ha un tempo per tutta la partita, che scorre mentre sceglie
  // e si ferma quando muove; chi lo esaurisce perde. Contro un bot l'orologio del bot scorre ma non può far perdere lui.
  const limitMs = remote || puzzle ? 0 : limit;
  const clockPaused = intro || !!lapPop || game.over || closing || replay || limitMs === 0;
  const bankRef = useRef<[number, number]>([limitMs, limitMs]);
  const [bank, setBank] = useState<[number, number]>([limitMs, limitMs]);
  const [flagged, setFlagged] = useState<0 | 1 | null>(null);
  const [reporting, setReporting] = useState(false);
  // registrazione della partita (solo se qualcuno la chiede): ora di ogni mossa, poi una volta alla fine o all'uscita
  const [startedAt] = useState(() => Date.now());
  const rec = useRef({ at: [] as number[], sent: false, flagged: null as 0 | 1 | null });
  useEffect(() => {
    const r = rec.current;
    while (r.at.length < game.log.length) r.at.push(Date.now());
  }, [game.log.length]);
  const recordRef = useRef(onRecord);
  useEffect(() => {
    recordRef.current = onRecord;
  });
  const sendRecord = useCallback((state: IState) => {
    const r = rec.current;
    if (r.sent || !recordRef.current || !state.log.length) return;
    r.sent = true;
    recordRef.current({ state, at: [...r.at], startedAt, now: Date.now(), ...(r.flagged !== null ? { flagged: r.flagged } : {}) });
  }, [startedAt]);
  useEffect(() => {
    rec.current.flagged = flagged;
    if (game.over) sendRecord(game);
  }, [game, flagged, sendRecord]);
  useEffect(() => {
    if (!onRecord) return;
    const leave = () => sendRecord(gameRef.current);
    window.addEventListener('pagehide', leave);
    return () => {
      window.removeEventListener('pagehide', leave);
      leave(); // si esce dalla partita (cambio avversario, casa, rivincita): se non era finita è lasciata a metà
    };
  }, [onRecord ? 1 : 0, sendRecord]); // eslint-disable-line react-hooks/exhaustive-deps
  const flagRef = useRef<(loser: 0 | 1) => void>(() => undefined);
  useEffect(() => {
    flagRef.current = (loser) => {
      const cur = gameRef.current;
      if (cur.over) return;
      const winner: 0 | 1 = loser === 0 ? 1 : 0;
      const next: IState = { ...cur, over: true, winner };
      sfx('timeout');
      gameRef.current = next;
      setGame(next);
      setFlagged(loser);
      setOppGlow(null);
      setCaption({ text: `${names[loser]} ha finito il tempo: la partita è di ${names[winner]}.`, key: next.turn });
      onGameOver(winner);
      timers.current.push(setTimeout(() => setShowEnd(true), 600));
    };
  });
  useEffect(() => {
    if (clockPaused) return;
    let last = Date.now();
    let lastSec = -1;
    const id = setInterval(() => {
      const now = Date.now();
      const dt = now - last;
      last = now;
      const who = gameRef.current.current;
      const left = Math.max(0, bankRef.current[who] - dt);
      bankRef.current = who === 0 ? [left, bankRef.current[1]] : [bankRef.current[0], left];
      setBank(bankRef.current);
      if (left <= 0 && (who === 0 || human2)) {
        flagRef.current(who);
        return;
      }
      const sec = Math.ceil(left / 1000);
      if (sec <= 10 && sec !== lastSec && who === 0) sfx('tick');
      lastSec = sec;
    }, 200);
    return () => clearInterval(id);
  }, [clockPaused, human2]);

  // Online l'orologio lo tiene il server (chi lo finisce perde): qui lo si fa solo scorrere, dall'ultimo stato ricevuto
  const rclock = remote?.clock ?? null;
  const rRunning = !!rclock && rclock.turn >= 0 && !remote?.stop && !game.over;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const remoteLeft = (p: 0 | 1) => (rclock ? Math.max(0, rclock.bank[p] - (rclock.turn === p ? Math.max(0, nowMs - rclock.since) : 0)) : 0);
  // conto alla rovescia (ultimi dieci secondi) solo per il mio tempo
  const myTurnFrom = rclock && rclock.turn === 0 ? rclock.since : null;
  const myBank = rclock?.bank[0] ?? 0;
  useEffect(() => {
    if (!rRunning) return;
    let lastSec = -1;
    const id = setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (myTurnFrom === null) return;
      const sec = Math.ceil((myBank - Math.max(0, now - myTurnFrom)) / 1000);
      if (sec <= 10 && sec > 0 && sec !== lastSec) sfx('tick');
      lastSec = sec;
    }, 250);
    return () => clearInterval(id);
  }, [rRunning, myTurnFrom, myBank]);

  // Makoka del giorno: a partita finita si comunica l'esito; negli enigmi con effetti, finite le mosse senza vincere, l'enigma non è risolto
  useEffect(() => {
    if (!puzzle || puzzleDone.current) return;
    const used = game.log.filter((e) => e.player === 0).length;
    if (game.over) {
      puzzleDone.current = true;
      puzzle.onFinish(game.winner === 0, used);
      return;
    }
    if (puzzle.strict && game.current === 0 && used >= puzzle.moves) {
      puzzleDone.current = true;
      const g = game;
      timers.current.push(
        setTimeout(() => {
          puzzle.onFinish(false, used);
          setCaption({ text: `Mosse finite: in ${puzzle.moves} mosse il totem non è completo.`, key: g.turn });
          setGame({ ...g, over: true, winner: 1 });
        }, 0),
      );
      timers.current.push(setTimeout(() => setShowEnd(true), 700));
    }
  }, [game, puzzle]);

  // dopo un volo il bot aspetta che l'effetto finisca (il gufo si posa, gira la faccia e accende gli occhi)
  const lastVolo = game.log.at(-1)?.volo;
  const flyBird = lastVolo ? (order[lastVolo.animal] as Bird) : null;
  const flyWait = stepMs > 0 && (flyBird === 'eagle' || flyBird === 'owl') ? FLIGHT_FX_MS[flyBird] + 200 : 0;
  // il bot pensa, annuncia (blocco evidenziato, scatti che salgono), poi gira; con il Sonno la ricerca gira in un Web Worker (parte subito)
  useEffect(() => {
    if (!botTurn || intro || lapPop || splashOn) return;
    const moveSeed = (seed ^ Math.imul(game.turn + 1, 0x9e3779b1)) >>> 0;
    let cancelled = false;
    const searching = game.sleep ? requestSleepBotMove(game, opp, moveSeed, limitMs > 0 ? bankRef.current[game.current] : 0) : null;
    const t1 = setTimeout(async () => {
      let m: IMove;
      if (searching) m = await searching;
      else {
        const rng = createRng(moveSeed);
        m = botMoveFor(game, opp, () => rng.next());
      }
      if (cancelled) return;
      if (m.steps === -6) {
        // Speed con effetti: la scelta del premio non si mostra sul totem, si annuncia con il popup
        commit(game, m);
        return;
      }
      setUi({ turn: game.turn, sel: null, steps: null, intent: m, tap: null, sleepPick: null });
      timers.current.push(setTimeout(() => commit(game, m), base * 2.2));
    }, Math.max(base * 2.4, flyWait));
    return () => {
      cancelled = true;
      clearTimeout(t1);
    };
  }, [botTurn, intro, lapPop, splashOn, game, opp, seed, commit, base, flyWait, limitMs]);

  const sleeper = game.sleep ? game.sleep.sleeper : -1;
  const lockO = closing ? game.o.map(() => 0) : view.o;
  // in apertura non ci sono legami: le teste ruotano da sole (gli allineamenti diventano legami solo quando l'apertura finisce)
  const openNow = !!game.sleep && inOpening(game);
  const locked = openNow ? lockO.map(() => false) : game.sleep ? sleepLocked(lockO, sleeper) : locksFromOrientations(lockO);
  /** In apertura gli allineamenti sono solo provvisori: si vedono (runa tratteggiata) ma non legano le teste. */
  const provisional = openNow ? locksFromOrientations(lockO) : undefined;
  const sel = ui.sel;
  const info = sel === null ? null : ui.split ? splitGrp(game, sel) : grpOf(game, sel);
  const intentIsOrme = !!ui.intent && isOrmeMove(ui.intent);
  const intentIsSleep = !!ui.intent && ui.intent.steps <= 0 && !isSplitMove(ui.intent) && !intentIsOrme; // sonno o rabbia
  const intentInfo = ui.intent && !intentIsSleep ? (isSplitMove(ui.intent) ? splitGrp(game, ui.intent.pos) : grpOf(game, ui.intent.pos)) : null;
  /** Spezza e Sigilla: giunti sigillati (cartello di divieto accanto al giunto). */
  const sealed = game.sleep?.spezza ? sealedJoints(view) : undefined;
  const active = info ?? intentInfo;
  const tapPos = ui.tap ?? sel;
  /** Paura: i posti dove si può spostare l'animale toccato (e, scelto uno, solo quello). */
  // (nel Volo si illuminano l'uccello e il posto dove scenderà)
  const voloRules = !!game.sleep?.volo;
  const fearLit = useMemo(() => (!ui.fearing ? null : ui.fearHead == null ? [] : voloRules ? [ui.fearHead, ...(ui.fearTo != null ? [ui.fearTo] : [])] : [ui.fearTo ?? ui.fearHead]), [ui.fearing, ui.fearHead, ui.fearTo, voloRules]);
  /** Orme: le teste che possono seguire il gruppo scelto (con gli scatti scelti). */
  const ormeFol = ui.orme && sel !== null && ui.steps !== null ? ormeFollowers(game, sel, ui.steps) : [];
  const ormeLit = ui.orme && !active && ui.ormeBy != null ? [ui.ormeBy] : ui.orme && active ? [...active.members, ...(ui.ormeBy != null ? [ui.ormeBy] : ormeFol)] : intentIsOrme && active && ui.intent!.by !== undefined ? [...active.members, ui.intent!.by] : null;
  const lit: number[] | null = fearLit ?? ormeLit ?? (ui.sleepPick !== null ? [ui.sleepPick] : active ? active.members : intentIsSleep ? [ui.intent!.pos, ...(ui.intent!.to !== undefined && ui.intent!.to >= 0 ? [ui.intent!.to] : [])] : null);
  /** Un solo messaggio di stato alla volta (istruzione della Paura, rabbia, sonno): se c'è, non si mostra anche la didascalia dell'ultima mossa. */
  const angryIdx = game.sleep?.angry ?? -1;
  const statusKind: 'fear' | 'rage' | 'sleep' | null = intro || game.over ? null : myTurn && ui.fearing ? 'fear' : angryIdx >= 0 ? 'rage' : sleeper >= 0 ? 'sleep' : null;
  const blocks: RenderBlock[] = useMemo(() => totemBlocks(view, order, angles, posF, linger?.pos ?? -1, fearLit), [angles, posF, order, view, linger, fearLit]);
  /** Variante Sonno: l'opzione compare nel cerchio degli spiriti, se tocca a me e il sonno è ancora disponibile. */
  const sleepAvailable = !!game.sleep && myTurn && canSleep(game);
  /** La pietra «Zz» compare solo se quell'animale non è già stato addormentato in questa partita. */
  const sleepOffered = sleepAvailable && (ui.tap ?? sel) !== null && canSleepAnimal(game, (ui.tap ?? sel) as number);
  /** La pietra «Grr» compare accanto a «Zz» se la rabbia è ancora disponibile e quell'animale non ha già ricevuto un effetto. */
  const rageAvailable = !!game.sleep?.rage && myTurn && canRage(game);
  const rageOffered = rageAvailable && (ui.tap ?? sel) !== null && canRageAnimal(game, (ui.tap ?? sel) as number);
  /** Variante Paura: la pietra «Paura» compare se è ancora disponibile e quell'animale può essere spostato. */
  // Volo: la stessa scelta (testa → posto → conferma), ma solo aquila e gufo e solo verso il basso
  const isVolo = !!game.sleep?.volo;
  const canShiftAnimal = (g: IState, pos: number) => (isVolo ? canVoloAnimal(g, pos) : canFearAnimal(g, pos));
  const shiftMovesOf = (g: IState, pos: number) => (isVolo ? voloMoves(g, pos) : fearMoves(g, pos));
  const fearAvailable = myTurn && (isVolo ? canVolo(game) : !!game.sleep?.fear && canFear(game));
  const fearOffered = fearAvailable && tapPos !== null && canShiftAnimal(game, tapPos);
  /** Volo: adesso posso far scendere un uccello (sul cerchio dell’aquila e del gufo compare la loro icona). */
  const voloNow = isVolo && fearAvailable && voloMoves(game).length > 0;
  /** Orme (in prova): si possono giocare adesso, e con il gruppo e gli scatti scelti c'è almeno una testa che può seguire. */
  const isOrmeGame = !!game.sleep?.orme;
  const ormeAvailable = isOrmeGame && myTurn && canOrme(game);
  const ormeOk = ormeAvailable && sel !== null && ui.steps !== null && !ui.split && (ui.orme ? ormeFol.length > 0 : ormeFollowers(game, sel, ui.steps).length > 0);
  /** La testa che segue è valida per il gruppo e gli scatti scelti (si può confermare). */
  const ormeReady = !!ui.orme && ui.ormeBy != null && ormeFol.includes(ui.ormeBy);
  /** Una testa che può seguire un gruppo (non ha ancora ricevuto Magie in questa Luna). */
  const ormeCanFollow = (pos: number) => ormeAvailable && !game.sleep?.slept.includes(pos);

  const cap = (t: string) => t.replace(/^./, (c) => c.toUpperCase());
  const the = (pos: number) => withArticle(nameAt(game, pos));
  /** Perché questa testa (o il suo gruppo) non ruota adesso: il motivo vero, non uno generico. */
  const rotateNotice = (pos: number): string => {
    const why = whyCannotRotate(game, pos);
    switch (why.kind) {
      case 'anchored':
        return 'Questo gruppo è allineato al Fuoco: non si muove più.';
      case 'frightened':
        return `${cap(the(pos))} è impaurito: per tutta questa mossa non gira (e nemmeno il gruppo di cui fa parte).`;
      case 'openingDone':
        return `In apertura ogni testa ruota da sola e non può tornare al Fuoco: ${the(pos)} ha già fatto tutto il giro possibile. Muovi un’altra testa.`;
      case 'fire':
        return 'Il Fuoco si raggiunge per ultimo: l’unico scatto possibile porterebbe questo gruppo sul Fuoco, e non si può (a meno che chiuda il totem). Muovi un’altra testa.';
      case 'hot':
        return 'Queste due teste sono in lite: il giunto appena spezzato non si può richiudere in questa mossa. Gira un altro gruppo.';
      case 'rage':
        if (why.angry === pos) return `${cap(the(pos))} è arrabbiato: in questa mossa non può allinearsi con nessuno, nemmeno col Fuoco.`;
        if (why.inGroup) return `${cap(the(pos))} è nello stesso gruppo di ${the(why.angry)}, che è arrabbiato: in questa mossa il gruppo non può allinearsi con nessuno, nemmeno col Fuoco.`;
        return `${cap(the(pos))} non può ruotare: si allineerebbe con ${the(why.angry)}, che è arrabbiato. In questa mossa la Rabbia lo vieta: muovi un’altra testa.`;
      default:
        return `${cap(the(pos))} ora non ha nessuno scatto possibile: muovi un’altra testa.`;
    }
  };
  const flyNotice = (pos: number): string => {
    const why = whyCannotFly(game, pos);
    const n = nameAt(game, pos);
    switch (why.kind) {
      case 'notBird':
        return `${n} non vola: volano solo l’Aquila e il Gufo.`;
      case 'sleeper':
        return `${n} dorme: non può volare.`;
      case 'aligned':
        return `${n} è allineato (con una testa vicina o col Fuoco): un uccello vola solo se non lo è.`;
      case 'noSpot':
        return `${n} non ha dove volare: scende solo più in basso, e mai al posto dell’altro uccello.`;
      case 'rage':
        return `${n} non può volare: spostandosi allineerebbe ${the(why.angry)}, che è arrabbiato, e in questa mossa la Rabbia lo vieta.`;
      default:
        return `${n} ora non può volare.`;
    }
  };

  const onBlock = (pos: number) => {
    if (!myTurn) return;
    if (ui.orme && !ui.ormeFirst && sel !== null && ui.steps !== null) {
      // Orme: si tocca la testa che segue il gruppo (toccandola di nuovo si cambia idea)
      if (ormeFol.includes(pos)) patch({ ormeBy: ui.ormeBy === pos ? null : pos });
      else if (info?.members.includes(pos)) setNotice('Questa testa ruota già con il gruppo: tocca la testa che deve seguirlo.');
      else setNotice(`${withArticle(nameAt(game, pos)).replace(/^./, (c) => c.toUpperCase())} non può seguire: guarda già da quella parte, oppure ha già ricevuto una Magia in questa Luna.`);
      return;
    }
    if (gForced && lguide?.heads && !lguide.heads.includes(pos)) {
      nudgeGuide();
      return;
    }
    if (ui.fearing) {
      // Paura: prima si sceglie la testa (tutte in grigio, quella toccata si illumina), poi il posto dove metterla (si vede subito l'anteprima)
      if (ui.fearHead == null) {
        if (canShiftAnimal(game, pos)) patch({ fearHead: pos, fearTo: null });
        else if (isVolo) setNotice(flyNotice(pos));
        else setNotice(`${nameAt(game, pos)} non si può spostare: ha già ricevuto una Magia o non cambierebbe nulla.`);
        return;
      }
      if (isVolo) {
        // Volo: l'uccello resta al suo posto fino alla conferma; toccandolo si torna indietro di un passo
        if (pos === ui.fearHead) patch(ui.fearTo == null ? { fearHead: null } : { fearTo: null });
        else if (pos === ui.fearTo) return;
        else if (shiftMovesOf(game, ui.fearHead).some((m) => m.to === pos)) patch({ fearTo: pos });
        else if (pos > ui.fearHead) setNotice('Gli uccelli volano solo verso il basso: scegli un posto più in basso.');
        else if (isBirdAt(game, pos)) setNotice('Un uccello non può prendere il posto dell’altro uccello: scegli un altro posto.');
        else if (angrySet(game).length) setNotice('Da lì il volo non cambierebbe il totem, oppure allineerebbe la testa arrabbiata (la Rabbia lo vieta in questa mossa): scegli un altro posto.');
        else setNotice('Da lì il volo non cambierebbe il totem: scegli un altro posto.');
        return;
      }
      const shownHead = ui.fearTo ?? ui.fearHead;
      if (pos === shownHead) {
        if (ui.fearTo == null) patch({ fearHead: null }); // toccando di nuovo la testa scelta si torna alla scelta della testa
        return;
      }
      if (pos === ui.fearHead) patch({ fearTo: null }); // torna al posto di partenza
      else if (shiftMovesOf(game, ui.fearHead).some((m) => m.to === pos)) patch({ fearTo: pos });
      else setNotice('Da lì il totem resta uguale: scegli un altro posto.');
      return;
    }
    if (pos === sleeper) {
      setNotice(`${nameAt(game, pos)} dorme: non ruota e non conta per gli allineamenti.`);
      return;
    }
    const g = grpOf(game, pos);
    if (!g) return;
    if (game.sleep?.spezza && !inOpening(game) && (pos !== g.lo || g.anchored)) {
      // Spezza: toccando una testa a metà gruppo (o la base ferma sul Fuoco) girano lei e quelle sopra; il giunto sotto riceve il sigillo
      const sp = splitInfo(game, pos);
      if (sp && sp.max > 0) {
        setFx((prev) => [...prev.filter((e) => e.kind !== 'touch'), { id: `t-${Date.now()}`, pos, kind: 'touch' }]);
        if (sel !== pos || !ui.split) patch({ sel: pos, steps: 1, tap: pos, sleepPick: null, split: true });
        return;
      }
      if (game.sleep.seals?.includes(pos)) {
        if (g.anchored) {
          setNotice('Questo giunto è sigillato: qui non si può più spezzare, e il gruppo è fermo sul Fuoco.');
          return;
        }
        setNotice('Questo giunto è sigillato: qui non si spezza più. Gira tutto il gruppo dalla sua testa più bassa.');
      }
    }
    const max = g.anchored ? 0 : maxFor(game, pos);
    const hotJ = game.sleep?.hot;
    if (hotJ !== undefined && max === 0 && !g.anchored && (g.lo === hotJ || g.hi + 1 === hotJ)) {
      setNotice(rotateNotice(pos));
      return;
    }
    if (max === 0 && !((sleepAvailable && canSleepAnimal(game, pos)) || (rageAvailable && canRageAnimal(game, pos)) || (fearAvailable && canShiftAnimal(game, pos)))) {
      if (ui.want) patch({ want: undefined });
      setNotice(g.anchored ? 'Questo gruppo è allineato al Fuoco: non si muove più.' : rotateNotice(pos));
      return;
    }
    setFx((prev) => [...prev.filter((e) => e.kind !== 'touch'), { id: `t-${Date.now()}`, pos, kind: 'touch' }]);
    // un gruppo fermo (allineato al Fuoco) si può comunque addormentare: il cerchio mostra solo la pietra «Zz»
    const w = ui.want;
    const wantOk = w === 'sleep' ? sleepAvailable && canSleepAnimal(game, pos) : w === 'rage' ? rageAvailable && canRageAnimal(game, pos) : false;
    if (w && w !== 'orme' && wantOk) patch({ sel: g.lo, steps: null, tap: pos, sleepPick: pos, spKind: w, split: false, want: undefined });
    else if (sel !== g.lo || ui.tap !== pos || ui.split || w) patch({ sel: g.lo, steps: max > 0 ? Math.min(1, max) : null, tap: pos, sleepPick: null, split: false, want: undefined });
  };
  const pick = (st: number) => {
    if (gForced && lguide?.steps !== st) {
      nudgeGuide();
      return;
    }
    // (con le Orme in corso, cambiando gli scatti si sceglie di nuovo la testa che segue)
    patch({ steps: st, sleepPick: null, ...(ui.orme && !ui.ormeFirst ? { ormeBy: null } : {}) });
  };
  const cancel = () => patch({ sel: null, steps: null, tap: null, sleepPick: null, fearing: false, fearHead: null, fearTo: null, split: false, want: undefined, orme: false, ormeBy: null, ormeFirst: false });
  const startOrme = () => patch({ orme: true, ormeBy: null, ormeFirst: false, sleepPick: null, fearing: false });
  const confirmOrme = () => {
    if (sel === null || ui.steps === null) return;
    if (ui.ormeBy == null || !ormeReady) {
      setNotice(ui.ormeBy == null ? 'Tocca la testa che segue il gruppo: si girerà da sola dalla stessa parte.' : `${cap(the(ui.ormeBy))} non può seguire questo gruppo con questi scatti: guarderebbe già da quella parte, oppure ruota con il gruppo. Scegli altri scatti o un altro gruppo.`);
      return;
    }
    const m: IMove = { pos: sel, steps: -5, to: ui.steps, by: ui.ormeBy };
    patch({ sel: null, steps: null, tap: null, sleepPick: null, orme: false, ormeBy: null, ormeFirst: false });
    commit(game, m); // (le Orme si giocano solo contro i bot o in due sullo stesso telefono)
  };
  // con il Volo l'uccello toccato è già scelto: si sceglie subito dove scende
  const pickFear = () => patch({ steps: null, sleepPick: null, fearing: true, fearHead: isVolo && tapPos !== null && canShiftAnimal(game, tapPos) ? tapPos : null, fearTo: null });
  const confirmFear = () => {
    if (!ui.fearing) return;
    if (ui.fearHead == null) {
      setNotice(isVolo ? 'Tocca l’uccello che vola.' : 'Tocca la testa che deve scappare (sono tutte in grigio).');
      return;
    }
    if (ui.fearTo == null) {
      setNotice(isVolo ? 'Tocca il posto, più in basso, dove deve volare: lo vedrai subito.' : 'Tocca il posto dove vuoi metterla: la vedrai subito spostarsi.');
      return;
    }
    const m: IMove = { pos: ui.fearHead, steps: isVolo ? -4 : -2, to: ui.fearTo };
    patch({ sel: null, steps: null, tap: null, sleepPick: null, fearing: false, fearHead: null, fearTo: null });
    if (remote) remote.send(m); // online: anche la Paura passa dal server
    else commit(game, m);
  };
  const confirmSleep = () => {
    if (ui.sleepPick === null) return;
    const m: IMove = { pos: ui.sleepPick, steps: ui.spKind === 'rage' ? -1 : ui.spKind === 'fear' ? -2 : 0 };
    patch({ sel: null, steps: null, tap: null, sleepPick: null });
    if (remote) remote.send(m); // online: la mossa va al server, che la rimanda a entrambi
    else commit(game, m);
  };
  const confirm = () => (ui.orme ? confirmOrme() : ui.fearing ? confirmFear() : ui.sleepPick !== null ? confirmSleep() : rotate());
  const rotate = () => {
    if (sel === null || ui.steps === null) return;
    if (gForced && lguide?.steps !== ui.steps) {
      nudgeGuide();
      return;
    }
    const m: IMove = ui.split ? { pos: sel, steps: -3, to: ui.steps } : { pos: sel, steps: ui.steps };
    if (remote) {
      remote.send(m);
      patch({ sel: null, steps: null, split: false });
      return;
    }
    commit(game, m);
  };

  /** Il cerchio degli spiriti (e il pannello del turno) è aperto. */
  const ringShown = sel !== null && myTurn && !!info && !ui.fearing && (ui.steps !== null || ui.sleepPick !== null || (info.max === 0 && (sleepOffered || rageOffered || fearOffered)));
  /** Quali medaglioni stanno nella tua barra: il Sonno dove c'è (non nei Tre Lune senza Magie né in Spezza), la Rabbia dove c'è. */
  const showSleepMedal = !!game.sleep && !game.sleep.spezza && (!!game.sleep.tok || !game.sleep.rounds);
  const showRageMedal = !!game.sleep?.rage;
  const medalState = (k: MagicKind) => {
    if (k === 'orme') return { available: ormeAvailable, offered: ringShown && ormeOk, chosen: ringShown && !!ui.orme };
    const available = k === 'sleep' ? sleepAvailable : rageAvailable;
    const offered = ringShown && (k === 'sleep' ? sleepOffered : rageOffered);
    return { available, offered, chosen: offered && ui.sleepPick !== null && ui.spKind === k };
  };
  /** La testa sotto il dito (coordinate dello schermo), o null. */
  const headAt = (x: number, y: number): number | null => {
    const rectOf = blockRectRef.current;
    const box = mainRef.current?.getBoundingClientRect();
    if (!rectOf || !box) return null;
    const lx = x - box.left;
    const ly = y - box.top;
    let best: number | null = null;
    let bestD = Infinity;
    for (let pos = 0; pos < game.o.length; pos++) {
      const r = rectOf(pos);
      const bodyH = (SLIM_DIMS.height / SPRITE_UNITS) * r.height;
      const cy = r.top + r.height - bodyH / 2;
      if (lx < r.left + r.width * 0.05 || lx > r.left + r.width * 0.95) continue;
      const d = Math.abs(ly - cy);
      if (d < bodyH * 0.75 && d < bestD) {
        best = pos;
        bestD = d;
      }
    }
    return best;
  };
  const magicOk = (k: MagicKind, pos: number) => (k === 'sleep' ? sleepAvailable && canSleepAnimal(game, pos) : k === 'rage' ? rageAvailable && canRageAnimal(game, pos) : false);
  const magicWhyNot = (k: MagicKind): string => {
    const sl = game.sleep;
    const name = k === 'sleep' ? 'il Sonno' : k === 'rage' ? 'la Rabbia' : 'le Orme';
    if (opening) return 'Le Magie si usano dopo l’apertura, al posto di ruotare.';
    if (sl?.chased) return 'Dopo le Orme dell’avversario, per questa mossa niente Magie.';
    if (game.turn === 0) return 'Alla prima mossa non si usano le Magie.';
    if (sl && (sl.sleeper >= 0 || (sl.angry ?? -1) >= 0)) return 'Una testa dorme o è arrabbiata per questa mossa: non puoi usare un’altra Magia adesso.';
    if (sl?.tok && sl.tok[game.current] === 0) return 'Hai finito le Magie per questa partita.';
    if (sl && !sl.tok && (k === 'sleep' ? sl.used[game.current] : sl.rageUsed?.[game.current])) return `Hai già usato ${name} in questa partita.`;
    return `Ora non puoi usare ${name}.`;
  };
  const tapMedal = (k: MagicKind) => {
    if (gForced && lguide?.medal !== k) {
      nudgeGuide();
      return;
    }
    const m = medalState(k);
    if (k === 'orme') {
      if (!myTurn) return;
      if (ui.orme && ui.ormeFirst && sel === null) patch({ orme: false, ormeBy: null, ormeFirst: false });
      else if (m.chosen) confirmOrme();
      else if (m.offered) startOrme();
      else if (!m.available) setNotice(magicWhyNot(k));
      else if (sel !== null && ui.steps !== null) setNotice('Con questa rotazione basta ruotare, oppure nessuna testa può seguire: scegli altri scatti o un altro gruppo.');
      else setNotice('Orme: tocca il gruppo che ruota e scegli gli scatti, poi tocca le Orme e la testa che lo segue.');
      return;
    }
    if (m.offered) {
      if (m.chosen) confirmSleep();
      else patch({ sleepPick: ui.tap ?? sel, spKind: k, steps: null, fearing: false, fearTo: null });
      return;
    }
    if (!myTurn) return;
    if (!m.available) {
      setNotice(magicWhyNot(k));
      return;
    }
    patch({ sel: null, steps: null, tap: null, sleepPick: null, split: false, want: ui.want === k ? undefined : k });
  };
  const dropMedal = (k: MagicKind, at: { x: number; y: number }) => {
    setDragMagic(null);
    const pos = headAt(at.x, at.y);
    if (pos === null || !myTurn) return;
    if (k === 'orme') {
      // Orme trascinate sulla testa che segue: con il gruppo e gli scatti già scelti è pronta; altrimenti si sceglie dopo il gruppo
      if (!ormeAvailable) setNotice(magicWhyNot(k));
      else if (sel !== null && ui.steps !== null && !ui.split) {
        if (ormeFollowers(game, sel, ui.steps).includes(pos)) patch({ orme: true, ormeBy: pos, ormeFirst: false, sleepPick: null, fearing: false });
        else if (info?.members.includes(pos)) setNotice('Questa testa ruota già con il gruppo: porta le Orme sulla testa che deve seguirlo.');
        else setNotice(`${cap(the(pos))} non può seguire: guarda già da quella parte, oppure ha già ricevuto una Magia in questa Luna.`);
      } else if (ormeCanFollow(pos)) patch({ sel: null, steps: null, tap: null, sleepPick: null, split: false, want: undefined, fearing: false, orme: true, ormeBy: pos, ormeFirst: true });
      else setNotice(`${cap(the(pos))} ha già ricevuto una Magia in questa Luna: non può seguire.`);
      return;
    }
    if (gForced && (lguide?.medal !== k || (lguide.heads && !lguide.heads.includes(pos)))) {
      nudgeGuide();
      return;
    }
    if (!magicOk(k, pos)) {
      if (!(k === 'sleep' ? sleepAvailable : rageAvailable)) {
        setNotice(magicWhyNot(k));
        return;
      }
      const who = cap(the(pos));
      const name = k === 'sleep' ? 'il Sonno' : 'la Rabbia';
      const why = whyNoMagicOn(game, k, pos);
      setNotice(
        why === 'received'
          ? `${who} ha già ricevuto una Magia: ogni testa ne riceve una sola per partita.`
          : why === 'aligns'
            ? `${who} non può ricevere la Rabbia: girando di uno scatto si allineerebbe con una testa vicina o col Fuoco.`
            : why === 'pair'
              ? `${who} non può ricevere la Rabbia: la Rabbia gira due teste vicine insieme e con questa nessuna coppia può girare senza allinearsi con un’altra testa o col Fuoco.`
              : why === 'openingTurns'
                ? `${who} ha già fatto tutto il giro possibile in apertura: non si può staccare dal suo allineamento.`
                : `${who} ora non può ricevere ${name}.`,
      );
      return;
    }
    const m: IMove = { pos, steps: k === 'rage' ? -1 : 0 };
    patch({ sel: null, steps: null, tap: null, sleepPick: null, want: undefined });
    if (remote) remote.send(m);
    else commit(game, m);
  };
  const ormeDropOk = (pos: number) => (sel !== null && ui.steps !== null && !ui.split ? ormeFollowers(game, sel, ui.steps).includes(pos) : ormeCanFollow(pos));
  const ormeDragText = (pos: number | null) =>
    pos === null
      ? sel !== null && ui.steps !== null
        ? 'Portale sulla testa che segue il gruppo'
        : 'Portale sulla testa che seguirà: poi scegli il gruppo che ruota'
      : !ormeDropOk(pos)
        ? 'Questa testa ora non può seguire'
        : sel !== null && ui.steps !== null && !ui.split
          ? `Si gira come ${withArticle(nameAt(game, sel))} dopo ${ui.steps} scatt${ui.steps === 1 ? 'o' : 'i'}`
          : 'Poi tocca il gruppo che ruota e scegli gli scatti';
  const magicText = (k: MagicKind, pos: number | null = null) =>
    k === 'sleep'
      ? `Nel turno di ${names[1]} non ruota e non si allinea.`
      : pos === null
        ? `Si sblocca se è allineato, e nel turno di ${names[1]} non si allinea con nessuno.`
        : `${rageMoves(pos) ? 'Si sblocca di 1 scatto' : 'Resta ferma: la testa non è allineata'}. Nel turno di ${names[1]} non si allinea con nessuno.`;

  // una cosa nuova appena successa: allineamento, Volo, Magia, Luna, spareggio
  useEffect(() => {
    const n = game.log.length;
    if (!lesson || n <= reactLen.current) {
      reactLen.current = n;
      return;
    }
    reactLen.current = n;
    const e = game.log[n - 1];
    const mine = e.player === 0;
    let id: string | null = null;
    let text = '';
    if (e.lapRefill) [id, text] = ['tiebreak', REACTIONS.tiebreak];
    else if (e.lapWin !== undefined) [id, text] = e.lapWin === 0 ? ['luna-mine', REACTIONS.lunaMine] : ['luna-his', REACTIONS.lunaHis];
    else if (mine && e.move.steps === -4) [id, text] = ['volo', REACTIONS.volo];
    else if (mine && e.move.steps === 0) [id, text] = ['sleep', REACTIONS.sleep];
    else if (mine && e.move.steps === -1) [id, text] = ['rage', REACTIONS.rage];
    else if (e.gluedBelow || e.gluedAbove) [id, text] = ['align', REACTIONS.align];
    if (!id || reactSeen.current.has(id)) return;
    reactSeen.current.add(id);
    setReact({ key: n, text, pos: e.move.pos });
  }, [game.log, lesson]);
  useEffect(() => {
    if (!react) return;
    const t = setTimeout(() => setReact(null), 5200);
    return () => clearTimeout(t);
  }, [react]);
  const rx = coachOn && !game.over && !splashOn ? react : null;
  const myMoves = game.log.filter((e) => e.player === 0).length;
  // partita guidata sul regolamento dei Tre giri: apertura, allineamenti, effetti, obiettivo
  const opening = !!game.sleep?.open && inOpening(game);
  /** Apertura: quante teste devono ancora lasciare il Fuoco (contatore con i pallini). */
  const openLeft = opening ? openingLeft(game) : 0;
  /** Fine dell'apertura: un avviso breve (sparisce da solo, al più alla mossa dopo) dice che ora gli allineamenti legano e gli effetti sono sbloccati. */
  const [openWas, setOpenWas] = useState({ opening, endTurn: -1, mn: 0 });
  if (openWas.opening !== opening) setOpenWas({ opening, endTurn: opening ? -1 : game.turn, mn: myMoves });
  const openDone = !opening && openWas.endTurn === game.turn;
  // Guida di Luna Grigia: un copione per livello. Ogni passo si dice una volta sola; i passi «obbligati» bloccano il resto finché non si fa quello che insegnano.
  const lv = lesson?.level.n ?? 0;
  const mine = game.log.filter((e) => e.player === 0);
  const glueIdx = mine.findIndex((e) => e.gluedBelow || e.gluedAbove);
  const voloIdx = mine.findIndex((e) => e.move.steps === -4);
  const sleepIdx = mine.findIndex((e) => e.move.steps === 0);
  const rageIdx = mine.findIndex((e) => e.move.steps === -1);
  const lessonLive = coachOn && !intro && !splashOn && !game.over;
  const guideTurn = lessonLive && myTurn;
  const rots: IMove[] = guideTurn && lv === 1 ? (game.sleep ? sleepMoves(game) : movesFor(game)).filter((m) => m.steps > 0).sort((a, b) => a.steps - b.steps) : [];
  const glueMove = lv === 1 && !opening ? rots.find((m) => { const n = applyAny(game, m).log; const e = n[n.length - 1]; return !!e && (e.gluedBelow || e.gluedAbove); }) : undefined;
  const voloMove = guideTurn && lv === 2 && !opening ? voloMoves(game)[0] : undefined;
  const sleepMove = guideTurn && lv === 3 && sleepAvailable ? sleepMoves(game).find((m) => m.steps === 0) : undefined;
  const rageHead = guideTurn && lv === 3 && rageAvailable ? game.o.findIndex((_, p) => canRageAnimal(game, p)) : -1;
  type GId = 'open1' | 'open2' | 'align' | 'volo' | 'sleep' | 'rage' | 'lune' | 'goal';
  const seq: GId[] = lv === 1 ? ['open1', 'open2', 'align', 'goal'] : lv === 2 ? ['volo', 'goal'] : lv === 3 ? ['sleep', 'rage', 'goal'] : lv === 4 ? ['lune'] : [];
  const alignEnd = glueIdx >= 0 ? glueIdx + 1 : openWas.mn + 1;
  const rageEnd = rageIdx >= 0 ? rageIdx + 1 : sleepIdx + 4;
  const doneOf = (id: GId): boolean => {
    if (ack.includes(id)) return true;
    switch (id) {
      case 'open1': return myMoves >= 1;
      case 'open2': return myMoves >= 2 || !opening;
      case 'align': return glueIdx >= 0 || (!opening && !glueMove && myMoves > openWas.mn);
      case 'volo': return voloIdx >= 0;
      case 'sleep': return sleepIdx >= 0;
      case 'rage': return rageIdx >= 0 || (sleepIdx >= 0 && myMoves >= sleepIdx + 4);
      case 'lune': return myMoves >= 1;
      default: return myMoves > (lv === 1 ? alignEnd : lv === 2 ? voloIdx + 1 : rageEnd);
    }
  };
  const GTEXT: Record<GId, string> = {
    open1: 'Siamo in APERTURA: ogni testa guarda in 6 direzioni, come i lati di un esagono, e uno scatto la gira di una. Per ora si ruota una testa sola e non si allinea niente.',
    open2: 'Ancora APERTURA: ogni testa deve lasciare il Fuoco, una alla volta. Poi si gioca davvero.',
    align: 'L’apertura è finita! Due teste vicine che guardano dalla stessa parte si ALLINEANO: da lì ruotano insieme. Fai questa mossa e guarda la gemma.',
    volo: 'Nuovo: il Volo! Al posto di ruotare, l’Aquila o il Gufo volano verso il basso e le teste in mezzo salgono di un posto.',
    sleep: 'Nuova: la Magia del Sonno! Al posto di ruotare, addormenta una testa: non ruota e non conta per gli allineamenti.',
    rage: 'E la Rabbia: sblocca una testa allineata, che nel turno di lui non si può riallineare.',
    lune: 'Qui si gioca una partita intera: vince chi conquista 2 Lune su 3, e ogni Luna si chiude con un MAKOKA.',
    goal: 'Quando tutte le teste guardano il Fuoco è MAKOKA: chi fa l’ultima mossa che allinea il totem vince. Buona partita!',
  };
  interface LGuide {
    id: GId;
    text: string;
    /** L'azione da fare adesso (cambia col passo: tocca, scegli, conferma). */
    sub: string;
    /** Obbligato: il resto è bloccato finché non si fa questa azione. */
    forced: boolean;
    heads: number[] | null;
    steps: number | null;
    medal: MagicKind | null;
    pulse: number | null;
    stoneHl: number | 'zz' | 'rage' | null;
    confirmHl: boolean;
    voloHl: boolean;
    voloOkHl: boolean;
    medalHl: MagicKind | null;
  }
  const mkGuide = (id: GId, over: Partial<LGuide> = {}): LGuide => ({ id, text: GTEXT[id], sub: '', forced: false, heads: null, steps: null, medal: null, pulse: null, stoneHl: null, confirmHl: false, voloHl: false, voloOkHl: false, medalHl: null, ...over });
  const rotGuide = (id: GId, m: IMove): LGuide => {
    const picked = sel !== null && ui.steps !== null && !ui.split;
    const base = { forced: true, heads: [m.pos], steps: m.steps };
    if (!picked) return mkGuide(id, { ...base, sub: 'Tocca la testa che pulsa.', pulse: m.pos });
    if (ui.steps !== m.steps) return mkGuide(id, { ...base, sub: `Scegli ${m.steps} ${m.steps === 1 ? 'scatto' : 'scatti'} sul cerchio.`, stoneHl: m.steps });
    return mkGuide(id, { ...base, sub: 'Premi RUOTA per confermare.', confirmHl: true });
  };
  let lguide: LGuide | null = null;
  const curId = guideTurn ? seq.find((id) => !doneOf(id)) ?? null : null;
  if (curId === 'open1' && rots[0]) lguide = rotGuide('open1', rots.find((m) => m.steps === 1) ?? rots[0]);
  else if (curId === 'open2') lguide = mkGuide('open2', { pulse: rots[0]?.pos ?? null });
  else if (curId === 'align' && !opening) lguide = glueMove ? rotGuide('align', glueMove) : mkGuide('align');
  else if (curId === 'volo' && voloMove) {
    const v = voloMove;
    const base = { forced: true };
    if (ui.fearing && ui.fearHead === v.pos) {
      lguide = ui.fearTo == null
        ? mkGuide('volo', { ...base, heads: [v.to as number, v.pos], sub: 'Tocca il posto, più in basso, dove scende.', pulse: v.to as number })
        : mkGuide('volo', { ...base, heads: [v.to as number, v.pos], sub: 'Conferma il volo.', voloOkHl: true });
    } else if (tapPos === v.pos && ringShown) lguide = mkGuide('volo', { ...base, heads: [v.pos], sub: 'Tocca l’icona del Volo sopra la testa.', voloHl: true });
    else lguide = mkGuide('volo', { ...base, heads: [v.pos], sub: `Tocca ${the(v.pos)}: pulsa.`, pulse: v.pos });
  } else if (curId === 'sleep' && sleepMove) {
    const t = sleepMove.pos;
    const base = { forced: true, heads: [t], medal: 'sleep' as MagicKind };
    if (ringShown && sleepOffered) lguide = mkGuide('sleep', { ...base, sub: ui.sleepPick === null ? 'Tocca «Dormi» nel cerchio.' : 'Conferma il Sonno.', stoneHl: 'zz', confirmHl: ui.sleepPick !== null });
    else if (ui.want === 'sleep') lguide = mkGuide('sleep', { ...base, sub: 'Ora tocca la testa che pulsa.', pulse: t });
    else lguide = mkGuide('sleep', { ...base, sub: 'Trascina il medaglione del Sonno sulla testa che pulsa (o toccalo e poi tocca la testa).', pulse: t, medalHl: 'sleep' });
  } else if (curId === 'rage') {
    if (rageHead >= 0) {
      const base = { forced: true, heads: [rageHead], medal: 'rage' as MagicKind };
      if (ringShown && rageOffered) lguide = mkGuide('rage', { ...base, sub: ui.sleepPick === null ? 'Tocca «Rabbia» nel cerchio.' : 'Conferma la Rabbia.', stoneHl: 'rage', confirmHl: ui.sleepPick !== null });
      else if (ui.want === 'rage') lguide = mkGuide('rage', { ...base, sub: 'Ora tocca la testa che pulsa.', pulse: rageHead });
      else lguide = mkGuide('rage', { ...base, sub: 'Trascina il medaglione della Rabbia sulla testa che pulsa.', pulse: rageHead, medalHl: 'rage' });
    } else lguide = mkGuide('rage');
  } else if (curId === 'lune' || curId === 'goal') lguide = mkGuide(curId);
  const gForced = !!lguide?.forced;

  /** Online: partita finita senza Makoka (tempo, «Abbandona», assenza). */
  const stopped = remote?.stop ?? null;
  // il tasto indietro del telefono non esce a metà partita: apre il menu «Partita» (con «Torna alla partita» ed «Esci»)
  useBackLayer(!game.over && !stopped, () => (setMenu(true), true));
  const endWinner: 0 | 1 = stopped ? (stopped.winner ?? 1) : game.winner === 1 ? 1 : 0;
  const showWinner = game.over || (stopped && stopped.winner !== null) ? names[endWinner] : '';
  /** Sedie: Sonno di ciascuno. */
  const seatZz = (p: 0 | 1): 'used' | 'ready' | undefined => {
    const sl = game.sleep;
    if (!sl || sl.spezza || sl.rounds) return undefined; // nei Tre giri non ci sono effetti
    return sl.used[p] ? 'used' : 'ready';
  };
  const youWon = (game.over || (!!stopped && stopped.winner !== null)) && endWinner === 0 && !human2;
  const score = series.fmt === 'bo3' ? ` · ${series.wins[0]}–${series.wins[1]}` : '';

  const seatInfos: [SeatInfo, SeatInfo] = [
    { name: names[0], src: faceSrc[0], zz: seatZz(0), tk: game.sleep?.tok?.[0], lk: opening, rg: game.sleep?.rage && !game.sleep.tok ? (game.sleep.rageUsed![0] ? 'used' : 'ready') : undefined, fe: game.sleep?.fear ? (game.sleep.fearUsed![0] ? 'used' : 'ready') : undefined, sub: game.over ? (game.winner === 0 && !(stuck && !celebrate) ? 'ha fatto Makoka!' : '') : !intro && game.current === 0 ? 'tocca a te' : '' },
    {
      name: names[1],
      src: faceSrc[1],
      zz: seatZz(1),
      tk: game.sleep?.tok?.[1],
      lk: opening,
      rg: game.sleep?.rage && !game.sleep.tok ? (game.sleep.rageUsed![1] ? 'used' : 'ready') : undefined,
      fe: game.sleep?.fear ? (game.sleep.fearUsed![1] ? 'used' : 'ready') : undefined,
      sub: game.over ? (game.winner === 1 && !(stuck && !celebrate) ? 'ha fatto Makoka!' : '') : remote && !remote.oppConnected ? 'scollegato' : !intro && game.current === 1 ? (human2 ? 'tocca a te' : remote ? 'pensa…' : ui.intent ? 'ruota…' : 'pensa…') : human2 || remote ? '' : BOT_CHARS[opp].level,
    },
  ];
  const effHelp = useEffectHelp(seatInfos);
  const rounds = game.sleep?.rounds;
  const moonsOf = (p: 0 | 1) => (rounds && (rounds.target ?? 2) > 1 ? { won: rounds.pts[p], need: rounds.target ?? 2 } : null);
  const clockOf = (p: 0 | 1) => {
    if (rclock) {
      const ms = remoteLeft(p);
      return { ms, running: rRunning && rclock.turn === p && nowMs >= rclock.since, text: clockText(ms), label: `Tempo di ${names[p]}: ${clockText(ms)}` };
    }
    return limitMs > 0 && !intro ? { ms: bank[p], running: !game.over && !clockPaused && game.current === p, text: clockText(bank[p]), label: `Tempo di ${names[p]}: ${clockText(bank[p])}` } : null;
  };
  const roundText = puzzle ? (puzzle.practice ? 'Allenamento' : 'Makoka del giorno') : rounds ? (rounds.target === 1 ? 'Scintilla' : `Luna ${rounds.lap} di 3`) : series.fmt === 'bo3' ? `Partita ${series.game} di 3${score}` : 'Partita singola';
  const showTurn = !intro && !game.over && !stopped;
  /** Cosa sta facendo l'avversario (bot): «gira il Gufo di 2 scatti», «addormenta il Lupo»… */
  const intentText = (() => {
    const m = ui.intent;
    if (!m || game.current !== 1) return null;
    if (m.steps === 0) return `${names[1]} addormenta ${withArticle(nameAt(game, m.pos))}`;
    if (m.steps === -1) return `${names[1]} fa arrabbiare ${withArticle(nameAt(game, m.pos))}`;
    if (isOrmeMove(m) && m.by !== undefined) return `${names[1]} usa le Orme: ruota ${withArticle(nameAt(game, m.pos))} di ${steps(m.to ?? 1)} e ${withArticle(nameAt(game, m.by))} lo segue`;
    if (m.steps < 0) return null;
    const g = grpOf(game, m.pos);
    return `${names[1]} ruota ${withArticle(nameAt(game, g ? g.lo : m.pos))} di ${steps(m.steps)}`;
  })();
  /** Il pannello del turno con gli scatti scelti: dove si allinea la testa. */
  const stepLine = (() => {
    if (!info || ui.steps === null) return null;
    const st = ui.steps;
    const win = ui.split ? false : game.sleep ? rotationFinishes(game, info.lo, st) : isFinished(turnGroup(game.o, { pos: info.lo, steps: st }));
    if (win) return { cls: 'win', text: 'Chiude il totem!' };
    const below = !ui.split && st === info.below;
    const above = st === info.above;
    if (below && above) return { cls: 'both', text: '▼▲ Si allinea sopra e sotto' };
    if (below) return { cls: 'below', text: info.lo === 0 ? '▼ Si allinea al Fuoco' : `▼ Si allinea ${al(nameAt(game, info.lo - 1))} sotto` };
    if (above) return { cls: 'above', text: `▲ Si allinea ${al(nameAt(game, info.hi + 1))} sopra` };
    return { cls: 'free', text: '◇ Nessun allineamento' };
  })();
  const armedMagic: MagicKind | null = ringShown && ui.sleepPick !== null && (ui.spKind === 'sleep' || ui.spKind === 'rage') ? ui.spKind : null;

  if (replay) return <Replay initial={initial ?? game0} final={game} seats={[{ name: names[0], src: faceSrc[0] }, { name: names[1], src: faceSrc[1] }]} reduced={reduced} stepMs={stepMs || 240} onClose={() => setReplay(false)} />;

  // di chi è il turno: un'etichetta sulla barra accesa (niente scritte sopra il Fuoco)
  const turnTag = (
    <div className={`tbanner n-turn n-mbar__tag ${game.current === 0 ? 'me' : 'opp'}`} data-testid="turn-banner" data-who={game.current === 0 ? 'me' : 'opp'} role="status" aria-live="polite">
      {game.current === 1 && !human2 && <Dots />}
      {game.current === 0 ? (
        human2 ? `Tocca a ${names[0]}` : 'Tocca a te'
      ) : human2 ? (
        `Tocca a ${names[1]}`
      ) : (
        <>
          <span className="sr-only">Tocca a {names[1]}</span>
          <span aria-hidden>il suo turno</span>
        </>
      )}
    </div>
  );
  return (
    <main ref={mainRef} className={`mscreen n-match n-match--${vk}${(game.over && showEnd) || stopped ? ' n-match--end' : ''}${lapPop?.shown ? ' n-match--lap' : ''}`} data-who={showTurn ? (game.current === 0 ? 'me' : 'opp') : undefined} data-testid="incastro" data-turn={game.turn} data-over={game.over ? 'true' : 'false'} data-current={game.current} data-intro={intro ? 'true' : 'false'} data-o={game.o.join(',')} data-perm={game.sleep?.volo ? game.sleep.perm?.join(',') : undefined} data-g-stone={lguide?.stoneHl ?? undefined} data-g-confirm={lguide?.confirmHl ? '1' : undefined} data-g-volo={lguide?.voloHl ? '1' : undefined} data-g-volook={lguide?.voloOkHl ? '1' : undefined} data-g-medal={lguide?.medalHl ?? undefined}>
      <TurnStage
        reduced={reduced}
        onFirstDrag={onFirstDrag}
        blocks={blocks}
        interactive={myTurn}
        onSelect={onBlock}
        selected={lit}
        locked={locked}
        provisional={provisional}
        sealed={sealed}
        insetTop={vk === 'land' ? safe.top + 14 : (vk === 'short' ? safe.top + 106 : safe.top + 124) + (coachOn ? COACH_SPACE : 0)}
        insetBottom={vk === 'land' ? safe.bottom + 14 : vk === 'short' ? safe.bottom + 72 + 40 : safe.bottom + BAR_SPACE + DOCK_SPACE}
        center
        effects={fx}
        intro={phase === 'drop' ? k : 0}
        victory={game.over && celebrate}
        halo={ui.fearing ? null : info ? { lo: info.lo, hi: info.hi, tone: 'me' } : intentInfo ? { lo: intentInfo.lo, hi: intentInfo.hi, tone: 'opp' } : oppGlow ? { ...oppGlow, tone: 'opp' } : null}
        overlay={(api) => {
          blockRectRef.current = api.blockRect;
          let body = null;
          if (ui.fearing && myTurn) {
            // Paura: niente anello; in basso la pietra «Paura» (scegli la testa → scegli il posto → conferma) e «annulla»
            const phaseLabel = ui.fearHead == null ? (isVolo ? 'Uccello?' : 'Testa?') : ui.fearTo == null ? 'Dove?' : 'Conferma';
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
                fear={isVolo ? undefined : { chosen: true, ready: ui.fearHead != null && ui.fearTo != null, name: '', label: phaseLabel, onPick: () => undefined }}
              />
            );
            // Volo: scelto il posto, l'icona dell'uccello compare sopra la testa di destinazione; toccandola si conferma
            if (isVolo && ui.fearHead != null && ui.fearTo != null) {
              const r = api.blockRect(ui.fearTo);
              const d = Math.max(30, r.width * 0.34);
              const animal = order[animalAt(game, ui.fearHead)] as 'eagle' | 'owl';
              body = (
                <>
                  {body}
                  <button
                    key={`volo-ok-${ui.fearTo}`}
                    type="button"
                    className="volo-mark volo-mark--ok"
                    data-testid="volo-confirm"
                    data-animal={animal}
                    aria-label={`Conferma: ${withArticle(ANIMAL_NAMES_IT[animal])} vola qui`}
                    style={{ left: r.left + r.width / 2 - d / 2, top: r.top + r.height * 0.5 - d / 2, width: d, height: d }}
                    onClick={confirm}
                  >
                    <img src={VOLO_SRC[animal]} alt="" draggable={false} />
                  </button>
                </>
              );
            }
          } else if (sel !== null && myTurn && info && (ui.steps !== null || ui.sleepPick !== null || !!ui.fearing || (info.max === 0 && (sleepOffered || rageOffered || fearOffered)))) {
            const max = ui.split ? info.max : info.anchored ? 0 : maxFor(game, sel);
            // Spezza non completa mai il totem: le teste sotto restano come prima, quelle che girano lasciano la loro direzione
            const win = ui.split ? null : (range(1, max).find((st) => (game.sleep ? rotationFinishes(game, sel, st) : isFinished(turnGroup(game.o, { pos: sel, steps: st })))) ?? null);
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
                noDock={!ui.fearing && !(fearOffered && !isVolo)}
                sleep={sleepOffered ? { chosen: ui.sleepPick !== null && ui.spKind === 'sleep', name: withArticle(nameAt(game, (ui.tap ?? sel) as number)), onPick: () => (gForced && lguide?.medal !== 'sleep' ? nudgeGuide() : patch({ sleepPick: ui.tap ?? sel, spKind: 'sleep', steps: null, fearing: false, fearTo: null })) } : undefined}
                rage={rageOffered ? { chosen: ui.sleepPick !== null && ui.spKind === 'rage', name: withArticle(nameAt(game, (ui.tap ?? sel) as number)), onPick: () => (gForced && lguide?.medal !== 'rage' ? nudgeGuide() : patch({ sleepPick: ui.tap ?? sel, spKind: 'rage', steps: null, fearing: false, fearTo: null })) } : undefined}
                fear={fearOffered && !isVolo ? { chosen: !!ui.fearing, ready: !!ui.fearing && ui.fearTo != null, name: withArticle(nameAt(game, tapPos as number)), onPick: pickFear } : undefined}
              />
            );
            // Volo: se il cerchio è aperto sull'aquila o sul gufo e può scendere, sopra la sua testa compare l'icona; toccandola si sceglie dove
            if (voloNow && !ui.fearing && tapPos !== null && canVoloAnimal(game, tapPos)) {
              const birds = [tapPos];
              body = (
                <>
                  {body}
                  {birds.map((p) => {
                    const r = api.blockRect(p);
                    const d = Math.max(16, r.width * 0.2);
                    const animal = order[animalAt(game, p)];
                    return (
                      <button
                        key={`volo-${p}`}
                        type="button"
                        className="volo-mark"
                        data-testid={`volo-${p + 1}`}
                        data-animal={animal}
                        aria-label={`Fai volare ${withArticle(ANIMAL_NAMES_IT[animal])}`}
                        style={{ left: r.left + r.width / 2 - d / 2, top: r.top + r.height * 0.5, width: d, height: d }}
                        onClick={() => patch({ steps: null, sleepPick: null, fearing: true, fearHead: p, fearTo: null })}
                      >
                        <img src={VOLO_SRC[animal as 'eagle' | 'owl']} alt="" draggable={false} />
                      </button>
                    );
                  })}
                </>
              );
            }
          }
          let spot = null;
          if (lguide?.pulse != null) {
            const r = api.blockRect(lguide.pulse);
            const bodyH = (SLIM_DIMS.height / SPRITE_UNITS) * r.height;
            spot = <i className="coach__pulse" data-testid="coach-pulse" aria-hidden style={{ left: r.left + r.width * 0.08, top: r.top + r.height - bodyH, width: r.width * 0.84, height: bodyH }} />;
          }
          return (
            <>
              <MagicFx shot={shot} width={api.width} height={api.height} rect={api.blockRect} shake={shake} testId="match-magic" />
              {spot}
              {rx && rx.pos >= 0 && (
                <span key={rx.key} className="lburst" aria-hidden style={{ left: api.blockRect(rx.pos).left + api.blockRect(rx.pos).width / 2, top: api.blockRect(rx.pos).top + api.blockRect(rx.pos).height / 2 }}>
                  <i className="lburst__ring" />
                  {Array.from({ length: 10 }, (_, i) => (
                    <i key={i} className="lburst__s" style={{ ['--a' as string]: `${i * 36}deg`, ['--d' as string]: `${i % 2 ? 62 : 88}px` }} />
                  ))}
                </span>
              )}
              {body}
            </>
          );
        }}
      />

      <PlayerBar side="top" seat={seatInfos[1]} index={1} active={showTurn && game.current === 1} moons={moonsOf(1)} clock={clockOf(1)} online={remote ? remote.oppConnected : null} open={effHelp.open} tag={showTurn && game.current === 1 && !game.over ? turnTag : undefined} />
      <div className="n-mrow">
        <button type="button" className="n-round n-mrow__btn" aria-label="Menu partita" onClick={() => setMenu(true)} data-testid="match-menu-btn">
          <NIcon name="menu" size={19} />
        </button>
        <span className="n-mrow__mid">
        <span className="n-mrow__chip" data-testid="round-pill" aria-label={rounds && rounds.target !== 1 ? `Tre Lune · Luna ${rounds.lap} di 3 · ${rounds.pts[0]}–${rounds.pts[1]}` : undefined}>
          {rounds && rounds.target !== 1 && !puzzle ? (
            <>
              <b>Luna {rounds.lap}</b> di 3
            </>
          ) : (
            roundText
          )}
        </span>
            {!intro && opening && !game.over && (
          <div className="mopening n-mrow__open" data-testid="opening-hud" data-left={openLeft} role="status" aria-label={`Apertura: ${openLeft === 1 ? 'manca una testa' : `mancano ${openLeft} teste`}`}>
            <b>Apertura</b>
            <span className="sr-only">{openLeft === 1 ? 'manca 1 testa' : `mancano ${openLeft} teste`}</span>
            <span className="mopening__dots" aria-hidden>
              {game.o.map((_, pos) => (
                <i key={pos} className={game.sleep!.open![animalAt(game, pos)] === 0 ? '' : 'on'} />
              ))}
            </span>
          </div>
        )}

        {!intro && openDone && !opening && !game.over && (
          <div className="mopening mopening--done n-mrow__open" data-testid="opening-done" role="status">
            <b>Fine apertura</b>
            <span>{game.sleep?.tok ? 'ora gli allineamenti legano · Magie sbloccate' : 'ora gli allineamenti legano'}</span>
          </div>
        )}
        </span>
        {!puzzle && !human2 ? <QuickMessages onSend={sendQuick} /> : <span className="n-mrow__btn" aria-hidden />}
      </div>

      {/* tutti i messaggi in una fascia sotto la barra, sopra il totem: non coprono mai le teste */}
      <div className="minfo" ref={infoRef}>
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
      </div>

      {/* tu: la tua barra in basso, con i medaglioni delle Magie */}
      <div data-testid="turn-label" style={{ display: 'contents' }}>
        <span className="sr-only">
          {seatInfos[1].name} {seatInfos[1].sub}
        </span>
        <PlayerBar side="bottom" seat={seatInfos[0]} index={0} active={showTurn && game.current === 0} moons={moonsOf(0)} clock={clockOf(0)} open={effHelp.open} tag={showTurn && game.current === 0 && !game.over ? turnTag : undefined}>
          {(showSleepMedal || showRageMedal) && (
            <MagicMedals
              medals={{ ...(showSleepMedal ? { sleep: medalState('sleep') } : {}), ...(showRageMedal ? { rage: medalState('rage') } : {}), ...(isOrmeGame ? { orme: medalState('orme') } : {}) }}
              onTap={tapMedal}
              onDrag={(mk, at) => setDragMagic(at ? { k: mk, pos: headAt(at.x, at.y) } : null)}
              onDrop={dropMedal}
            />
          )}
        </PlayerBar>
      </div>

      {/* sopra la tua barra: di chi è il turno, la scelta degli scatti, la Magia trascinata */}
      <div className="n-dock" data-testid="turn-dock">
        {dragMagic ? (
          <div className="n-dock__magic n-glass" data-testid="magic-preview">
            <img src={EFFECT_SRC[dragMagic.k]} alt="" width={44} height={44} />
            <span>
              <b>{dragMagic.k === 'orme' ? (dragMagic.pos === null ? 'Orme' : `Orme: ${the(dragMagic.pos)} segue`) : dragMagic.pos === null ? (dragMagic.k === 'sleep' ? 'Sonno' : 'Rabbia') : `${dragMagic.k === 'sleep' ? 'Sonno' : 'Rabbia'} ${al(nameAt(game, dragMagic.pos))}`}</b>
              <small>{dragMagic.k === 'orme' ? ormeDragText(dragMagic.pos) : dragMagic.pos === null ? 'Portala su una testa' : magicOk(dragMagic.k, dragMagic.pos) ? magicText(dragMagic.k, dragMagic.pos) : 'Questa testa ora non può riceverla'}</small>
            </span>
            <em>{dragMagic.pos !== null && (dragMagic.k === 'orme' ? ormeDropOk(dragMagic.pos) : magicOk(dragMagic.k, dragMagic.pos)) ? `Lascia ${withArticle(nameAt(game, dragMagic.pos)).replace(/^il /, 'sul ').replace(/^l'/, "sull'")} per usarla · fuori per annullare` : 'Fuori dal totem per annullare'}</em>
          </div>
        ) : ringShown ? (
          <div className="n-dock__turn" data-testid="dock-choice">
            {ui.orme && ui.steps !== null && sel !== null ? (
              <span className="n-dock__line n-dock__line--magic" data-testid="orme-line">
                <b>Orme</b> ·{' '}
                {ui.ormeBy == null
                  ? `${withArticle(nameAt(game, sel)).replace(/^./, (c) => c.toUpperCase())} ruota di ${ui.steps}: tocca la testa che lo segue (si girerà da sola dalla stessa parte).`
                  : !ormeReady
                    ? `${cap(the(ui.ormeBy))} non può seguire ${withArticle(nameAt(game, sel))} con ${ui.steps} scatt${ui.steps === 1 ? 'o' : 'i'}: scegli altri scatti o un altro gruppo.`
                    : `${withArticle(nameAt(game, ui.ormeBy)).replace(/^./, (c) => c.toUpperCase())} segue ${withArticle(nameAt(game, sel))}${ormeResult(game, sel, ui.steps, ui.ormeBy).every((v) => v === 0) ? ': chiude il totem!' : `. Per una mossa ${names[1]} non potrà usare Magie.`}`}
              </span>
            ) : armedMagic ? (
              <>
                <span className="n-dock__line n-dock__line--magic">
                  <b>
                    {armedMagic === 'sleep' ? 'Sonno' : 'Rabbia'} {al(nameAt(game, (ui.sleepPick ?? 0) as number))}
                  </b>{' '}
                  · {magicText(armedMagic, ui.sleepPick)}
                </span>
              </>
            ) : ui.steps !== null ? (
              <>
                {stepLine && (
                  <span className={`n-dock__line n-dock__line--${stepLine.cls}`} data-testid="step-line">
                    {info && info.members.length > 1 && !ui.split ? 'Ruotano insieme · ' : ''}
                    {stepLine.text}
                  </span>
                )}
              </>
            ) : (
              <span className="n-dock__line">Gruppo fermo sul Fuoco: puoi usargli una Magia</span>
            )}
            <span className="n-dock__actions">
              <button type="button" className="n-round n-dock__cancel" aria-label="Annulla" onClick={cancel} data-testid="stone-0">
                <NIcon name="undo" size={24} />
              </button>
              {ormeOk && !ui.orme && !armedMagic && (
                <button type="button" className="n-round n-dock__orme" aria-label="Usa le Orme: poi scegli la testa che segue" onClick={startOrme} data-testid="orme-start">
                  <img src={EFFECT_SRC.orme} alt="" width={36} height={36} draggable={false} />
                </button>
              )}
              {(armedMagic || ui.steps !== null) && (
                <button type="button" className="n-cta n-cta--gold n-dock__go" onClick={confirm} data-testid="confirm-move" disabled={!!ui.orme && !ormeReady}>
                  {ui.orme ? (
                    'USA LE ORME'
                  ) : armedMagic ? (
                    `USA ${armedMagic === 'sleep' ? 'IL SONNO' : 'LA RABBIA'}`
                  ) : (
                    <>
                      <NIcon name="spin" size={22} stroke={3} /> RUOTA DI {ui.steps}
                    </>
                  )}
                </button>
              )}
            </span>
          </div>
        ) : showTurn ? (
          <div className="n-dock__wait">
        {!intro && !game.over && (game.sleep?.frightened?.length ?? 0) > 0 && (
          <div className="n-dock__status sleepstat festat" data-testid="fear-status-v2" role="status">
            <b>Paura</b>{' '}
            {game.sleep!.frightened!.map((f) => `${withArticle(nameAt(game, f.pos)).replace(/^./, (c) => c.toUpperCase())} è bloccat${nameAt(game, f.pos) === 'Aquila' ? 'a' : 'o'}: non ruota per questa mossa`).join('; ')}.
          </div>
        )}
        {statusKind === 'fear' && (
          <div className="n-dock__status sleepstat festat" data-testid="fear-status" role="status" data-phase={ui.fearHead == null ? 'head' : ui.fearTo == null ? 'dest' : 'ready'}>
            <b>{isVolo ? 'Volo' : 'Paura'}</b>{' '}
            {ui.fearHead == null
              ? isVolo
                ? 'Tocca l’Aquila o il Gufo: vola solo un uccello non allineato.'
                : 'Tocca la testa che deve scappare: sono tutte in grigio, quella scelta si illumina.'
              : ui.fearTo == null
                ? isVolo
                  ? `Tocca il posto, più in basso, dove far volare ${withArticle(nameAt(game, ui.fearHead))}: le teste in mezzo salgono di un posto.`
                  : `Tocca il posto dove mettere ${withArticle(nameAt(game, ui.fearHead))}: la vedrai subito spostarsi.`
                : isVolo
                  ? `${withArticle(nameAt(game, ui.fearHead)).replace(/^./, (c) => c.toUpperCase())} volerà al posto illuminato e le teste in mezzo saliranno. Tocca la sua icona sul posto per confermare, oppure un altro posto per cambiare.`
                  : `Anteprima: ${withArticle(nameAt(game, ui.fearHead))} è nel nuovo posto. Tocca «Conferma», oppure un altro posto per cambiare.`}
          </div>
        )}
        {statusKind === 'rage' && (
          <div className="n-dock__status sleepstat rgstat" data-testid="rage-status" role="status">
            <b>Grr</b> {withArticle(nameAt(game, angryIdx)).replace(/^./, (c) => c.toUpperCase())} è arrabbiato: in questa mossa non può allinearsi con nessuno.
          </div>
        )}
        {myTurn && ui.orme && ui.ormeFirst && sel === null && ui.ormeBy != null && (
          <div className="n-dock__status sleepstat" data-testid="orme-status" role="status">
            <b>Orme</b> {cap(the(ui.ormeBy))} seguirà: ora tocca il gruppo che ruota e scegli gli scatti. Tocca di nuovo le Orme per annullare.
          </div>
        )}
        {statusKind === 'sleep' && (
          <div className="n-dock__status sleepstat" data-testid="sleep-status" role="status">
            <b>Zz</b> {withArticle(nameAt(game, sleeper)).replace(/^./, (c) => c.toUpperCase())} dorme: non ruota e non si allinea.
          </div>
        )}
            {!intro && !statusKind && caption && !ui.intent && !game.over && game.log.at(-1)?.sleep === undefined && !game.sleep?.frightened?.length && (
              <div key={caption.key} className="sr-only" data-testid="caption" aria-live="polite">
                {caption.text}
              </div>
            )}
            {intentText && !caption && <span className="sr-only">{intentText}</span>}
            {(game.current === 0 || human2) && !game.over && (game.turn === 0 || ui.want) && !lguide && (
              <span className="n-dock__hint" data-testid={game.turn === 0 && !ui.intent ? 'first-rule' : undefined}>
                {ui.want ? `Tocca la testa che riceve ${ui.want === 'sleep' ? 'il Sonno' : 'la Rabbia'}` : game.sleep?.rounds ? 'Apertura: ruota una testa sola (1–5 scatti), mai sul Fuoco' : `Prima mossa: ${firstMoveText(n)}`}
              </span>
            )}
          </div>
        ) : null}
      </div>
      {bubble && <Bubble key={bubble.key} who={bubble.who} text={bubble.text} />}
      {effHelp.modal}
      {firstTime && (
        <FirstTimeCard
          kind={firstTime.kind}
          who={firstTime.who}
          animal={firstTime.animal}
          article={withArticle(firstTime.animal)}
          onClose={() => {
            markFirstTime(firstTime.kind);
            setFirstTime(null);
          }}
        />
      )}

      {lapPop?.shown && (
        <LapPopup
          key={`lap-${lapPop.key}`}
          who={names[lapPop.winner]}
          mine={lapPop.winner === 0 && !human2}
          pts={lapPop.pts}
          names={[names[0], names[1]]}
          faces={[faceSrc[0], faceSrc[1]]}
          nextLap={lapPop.nextLap}
          starter={names[lapPop.starter]}
          starterMe={lapPop.starter === 0 && !human2}
          tok={lapPop.tok}
          refill={lapPop.refill}
          auto={lapPop.winner === 1 && !human2}
          onClose={closeLap}
        />
      )}


      {(lguide || rx) && (() => {
        const coachKey = rx ? `rx-${rx.key}` : `${lguide!.id}:${lguide!.sub}`;
        const hushed = !!lesson && folded === coachKey;
        return (
          <div className={`coach${lesson ? ' coach--bubble' : ''}${rx ? ' coach--wow' : ''}${hushed ? ' coach--folded' : ''}${nudge ? ` coach--nudge${nudge % 2}` : ''}`} key={coachKey} data-testid={rx ? 'coach-wow' : 'coach'} data-step={rx ? 'wow' : lguide!.id} data-folded={hushed ? 'true' : 'false'} role="status">
            {lesson ? (
              <button type="button" className="coach__luna" aria-label={hushed ? 'Mostra il fumetto di Luna Grigia' : 'Nascondi il fumetto di Luna Grigia'} aria-expanded={!hushed} onClick={() => setFolded(hushed ? null : coachKey)} data-testid="coach-fold">
                <Face src={BOT_CHARS[3].src} size={46} />
              </button>
            ) : (
              <Face src={BOT_CHARS[3].src} size={46} />
            )}
            {!hushed && (
              <div className="coach__txt">
                <span className="coach__who">
                  <b>Luna Grigia{lesson ? ` · livello ${lesson.level.n} · ${opening ? 'Apertura' : 'Partita'}` : ''}</b>
                </span>
                <p>{rx ? rx.text : lguide!.text}</p>
                {!rx && lguide!.sub && (
                  <p className="coach__sub" data-testid="coach-sub">
                    {lguide!.sub}
                  </p>
                )}
              </div>
            )}
            {!rx && !hushed && (
              <div className="coach__btns">
                {!lguide!.forced && (
                  <button type="button" className="n-cta n-cta--gold coach__ok" onClick={() => setAck((a) => [...a, lguide!.id])} data-testid="coach-done">
                    Ho capito
                  </button>
                )}
                <button type="button" className="coach__skip" onClick={finishTutorial} data-testid="coach-skip">
                  Salta
                </button>
              </div>
            )}
          </div>
        );
      })()}

      {lesson && splashOn && !intro && !game.over && (
        <div className="lsplash" data-testid="lesson-splash" role="dialog" aria-label={`Livello ${lesson.level.n}: ${lesson.level.title}`}>
          <div className="lsplash__card">
            <span className="lburst lburst--big" aria-hidden>
              <i className="lburst__ring" />
              {Array.from({ length: 12 }, (_, i) => (
                <i key={i} className="lburst__s" style={{ ['--a' as string]: `${i * 30}deg`, ['--d' as string]: `${i % 2 ? 90 : 130}px` }} />
              ))}
            </span>
            <Face src={BOT_CHARS[3].src} size={64} />
            <small>Livello {lesson.level.n} di 4</small>
            <h2 className="n-d">{lesson.level.title}</h2>
            <p>{lesson.level.splash}</p>
            <button type="button" className="n-cta n-cta--gold" onClick={() => setSplash(false)} data-testid="lesson-splash-go">
              <NIcon name="play" size={22} />
              VIA!
            </button>
          </div>
        </div>
      )}

      {dragHint && !intro && !game.over && !coachOn && (
        <div className="mdraghint" data-testid="drag-hint" aria-hidden>
          <span>⟵</span> Trascina per ruotare il totem <span>⟶</span>
        </div>
      )}

      {notice && (
        <Modal title={notice === 'Azione non possibile.' ? 'Azione non possibile' : /Orme|segu/.test(notice) ? 'Orme' : 'Gruppo fermo'} onClose={() => setNotice(null)}>
          <p>{notice}</p>
          <MButton tone="pri" onClick={() => setNotice(null)}>Ok</MButton>
        </Modal>
      )}
      {help && <HelpModal onClose={() => setHelp(false)} />}
      {resignAsk && remote && (
        <Modal title="Abbandonare?" onClose={() => setResignAsk(false)}>
          <p data-testid="resign-text">
            {game.log.filter((e) => e.player === 0).length < VOID_MOVES
              ? 'Non hai ancora fatto le prime mosse: la partita viene annullata e nessuno perde punti. Gli abbandoni si contano: chi lascia spesso aspetta di più per trovare un avversario.'
              : `La partita va a ${names[1]}: per la classifica è una sconfitta.`}
          </p>
          <div style={{ display: 'grid', gap: 10 }}>
            <MButton tone="pri" onClick={() => (setResignAsk(false), remote.resign())} data-testid="resign-yes">Abbandona</MButton>
            <MButton onClick={() => setResignAsk(false)} data-testid="resign-no">Continua a giocare</MButton>
          </div>
        </Modal>
      )}
      {menu && (
        <Modal title="Partita" onClose={() => setMenu(false)}>
          {puzzle && !puzzle.practice && !puzzle.result && !game.over && <p data-testid="leave-warning">Se esci adesso il tentativo del giorno vale come fallito.</p>}
          {remote && !game.over && !stopped && <p data-testid="leave-warning">Se esci adesso lasci la partita: per la classifica vale come abbandono.</p>}
          <div style={{ display: 'grid', gap: 10 }}>
            <MButton tone="tea" onClick={() => (setMenu(false), setHelp(true))} data-testid="incastro-help">Come si gioca</MButton>
            <MButton onClick={() => setMenu(false)}>Torna alla partita</MButton>
            {!remote && <MButton onClick={() => (setMenu(false), onChange())} data-testid="incastro-change">Cambia avversario</MButton>}
            {remote && !game.over && !stopped && <MButton onClick={() => (setMenu(false), setResignAsk(true))} data-testid="resign">Abbandona</MButton>}
            {TESTER_BUILD && report && <MButton tone="tea" onClick={() => (setMenu(false), setReporting(true))} data-testid="report-open">Segnala</MButton>}
            <MButton tone="pri" onClick={onHome} data-testid="leave">{remote ? 'Lascia la partita' : 'Esci'}</MButton>
          </div>
        </Modal>
      )}

      {TESTER_BUILD && report && reporting && <ReportDialog target={report} move={game.log.length} onClose={() => setReporting(false)} />}
      {((game.over && showEnd) || stopped) && (
        <div className="n-end" data-testid="incastro-end" role="dialog" aria-label="Fine partita">
          <div className="n-end__top">
            {(!puzzle || youWon) && !stopped?.void && (
              <div className="mk" role="img" aria-label="Makoka" data-testid="makoka">
                {'MAKOKA'.split('').map((l, i) => (
                  <span key={i} style={{ ['--i' as string]: i }}>
                    {l}
                  </span>
                ))}
              </div>
            )}
            <b className={`n-end__winner ${human2 ? '' : youWon ? 'win' : 'loss'}`} data-testid="winner" role="status" aria-live="polite">
              {puzzle
                ? puzzle.result?.solved
                  ? `Risolto!${puzzle.practice ? '' : ` ${'★'.repeat(puzzle.result.stars)}${'☆'.repeat(3 - puzzle.result.stars)}`}`
                  : 'Non ci sei riuscito'
                : stopped?.void
                  ? 'Partita annullata'
                  : series.done
                  ? series.fmt === 'single'
                    ? youWon
                      ? 'Hai vinto!'
                      : `Vince ${showWinner}!`
                    : series.wins[0] > series.wins[1] && !human2
                      ? `Hai vinto la serie ${series.wins[0]}–${series.wins[1]}!`
                      : `${names[series.wins[0] > series.wins[1] ? 0 : 1]} vince la serie ${Math.max(...series.wins)}–${Math.min(...series.wins)}!`
                  : youWon
                    ? 'Partita tua!'
                    : `Partita a ${showWinner}`}
            </b>
            <small className="n-end__sub" data-testid="series-score">
              {puzzle
                ? puzzle.result?.solved
                  ? `${puzzle.result.used} mosse (ne bastavano ${puzzle.moves})${puzzle.practice ? ' · allenamento: non viene salvato' : ''}`
                  : puzzle.practice
                    ? 'Allenamento: non viene salvato. Riprova!'
                    : 'Era il tentativo ufficiale di oggi. Ora puoi allenarti: non viene salvato.'
                : series.done
                  ? series.fmt === 'single'
                    ? stopped
                      ? stopText(stopped, names)
                      : flagged !== null
                        ? `${names[flagged]} ha finito il tempo`
                        : `${game.log.length} mosse`
                    : 'Chi arriva a due partite vince la serie.'
                  : (
                    <>
                      <strong className="mk-end__score">Serie {series.wins[0]}–{series.wins[1]}</strong>
                      {' · '}
                      {pie ? `Nella partita ${series.game + 1} prepara il totem ${names[series.game % 2]}.` : `La partita ${series.game + 1} la inizia ${names[endWinner === 0 ? 1 : 0]}.`}
                    </>
                  )}
            </small>
          </div>
          <div className="n-end__sheet n-glass">
            {lesson ? (
              <LessonEnd lesson={lesson} won={youWon} bot={names[1]} face={faceSrc[1]} onReplay={() => setReplay(true)} />
            ) : (
              <>
            {!puzzle && !human2 && (
              <div className="n-end__opp">
                <span className="n-mbar__face">
                  <Face src={faceSrc[1]} size={40} />
                  {remote && <i className={`n-mbar__dot${remote.oppConnected ? '' : ' off'}`} />}
                </span>
                <span>
                  <b data-testid="end-opp-state">{remote ? (!remote.oppConnected ? `${names[1]} si è scollegato` : remote.oppReady ? (series.done ? `${names[1]} vuole la rivincita` : `${names[1]} è pronto`) : remote.iAmReady ? `Aspetto ${names[1]}…` : `${names[1]} è ancora qui`) : series.done ? `Ancora una con ${names[1]}?` : `Si continua con ${names[1]}`}</b>
                  <small>{series.done ? 'Stesse regole · nuovo sorteggio' : 'La serie non è finita'}</small>
                </span>
                {remote && (remote.iAmReady || remote.oppReady) && <Dots />}
              </div>
            )}
            {award && (
              <div className="n-end__award" data-testid="end-award">
                <span>{award.label}</span>
                {award.from !== undefined && award.to !== undefined && (
                  <span className="n-end__rating">
                    <s>{award.from.toLocaleString('it-IT')}</s> <b className="n-d">{award.to.toLocaleString('it-IT')}</b>
                  </span>
                )}
                <b className={award.delta >= 0 ? 'up' : 'down'}>
                  {award.delta >= 0 ? '+' : ''}
                  {award.delta}
                </b>
                {award.points > 0 && <span className="n-chip">+{award.points} esperienza</span>}
              </div>
            )}
            {TESTER_BUILD && <SurveyInvite />}
            {puzzle ? (
              <button type="button" className="n-cta" onClick={youWon && !puzzle.practice ? puzzle.onShare : puzzle.onRetry} data-testid={youWon && !puzzle.practice ? 'puzzle-share' : 'puzzle-retry'}>
                <MIcon name={youWon && !puzzle.practice ? 'share' : 'rot'} size={26} />
                {youWon && !puzzle.practice ? 'CONDIVIDI' : 'RIPROVA'}
              </button>
            ) : series.done ? (
              <button type="button" className="n-cta" onClick={onRestart} data-testid="rematch" aria-label="Rivincita" disabled={remote?.iAmReady}>
                <MIcon name="rot" size={26} />
                {remote?.iAmReady ? 'IN ATTESA…' : 'RIVINCITA'}
              </button>
            ) : (
              <button type="button" className="n-cta" onClick={onNext} data-testid="next-game" aria-label="Prossima partita" disabled={remote?.iAmReady}>
                <MIcon name="rot" size={26} />
                {remote?.iAmReady ? 'IN ATTESA…' : 'PROSSIMA PARTITA'}
              </button>
            )}
            <div className="n-end__row">
              {remote && series.done && (
                <button type="button" className="n-btn" onClick={remote.onNew} data-testid="end-new" aria-label="Nuova sfida">
                  <MIcon name="rot" size={20} /> Nuova sfida
                </button>
              )}
              {remote?.befriend && series.done && (
                <button type="button" className="n-btn" onClick={remote.befriend.add} disabled={remote.befriend.done} data-testid="end-befriend" aria-label={remote.befriend.done ? 'Amici' : 'Aggiungi agli amici'}>
                  <NIcon name="friends" size={20} /> {remote.befriend.done ? 'Amici!' : 'Amico'}
                </button>
              )}
              <button type="button" className="n-btn" onClick={() => setReplay(true)} data-testid="replay-open" aria-label="Rivedi la partita">
                <MIcon name="replay" size={20} /> Rivedi
              </button>
              {puzzle && (
                <button type="button" className="n-btn" onClick={puzzle.onSolution} data-testid="puzzle-solution" aria-label="Vedi la soluzione">
                  <MIcon name="eye" size={20} /> Soluzione
                </button>
              )}
              <button type="button" className="n-btn" onClick={onHome} data-testid="end-home" aria-label="Home">
                <MIcon name="home" size={20} /> Home
              </button>
            </div>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

/** «Come si gioca» dentro una partita: il regolamento completo. */
export function HelpModal({ onClose }: { onClose: () => void }) {
  return <Rulebook onClose={onClose} />;
}

/** Fine partita di un livello di «Come si gioca»: cosa si è imparato e il passo dopo. */
function LessonEnd({ lesson, won, bot, face, onReplay }: { lesson: LessonCtx; won: boolean; bot: string; face: string; onReplay: () => void }) {
  const { level } = lesson;
  const last = level.n === 4;
  return (
    <>
      <div className="n-end__opp" data-testid="lesson-end" data-won={won ? 'true' : 'false'}>
        <span className="n-mbar__face">
          <Face src={face} size={40} />
        </span>
        <span>
          <b>{won ? (last ? 'Sei uno sciamano!' : `Livello ${level.n} completato`) : `Stavolta ha vinto ${bot.split(' ')[0]}`}</b>
          <small>{won ? level.won : 'Non è un problema: succede. Ti serve ancora un po’ di pratica, oppure puoi andare avanti.'}</small>
        </span>
      </div>
      {won && last ? (
        <button type="button" className="n-cta" onClick={lesson.onFree} data-testid="lesson-free">
          <MIcon name="rot" size={26} />
          GIOCA UNA PARTITA LIBERA
        </button>
      ) : won ? (
        <button type="button" className="n-cta" onClick={lesson.onNext} data-testid="lesson-next">
          <MIcon name="rot" size={26} />
          {level.next!.toUpperCase()}
        </button>
      ) : (
        <button type="button" className="n-cta" onClick={lesson.onRetry} data-testid="lesson-retry">
          <MIcon name="rot" size={26} />
          RIPROVA IL LIVELLO {level.n}
        </button>
      )}
      <div className="n-end__row">
        {won && !last && (
          <button type="button" className="n-btn" onClick={lesson.onRetry} data-testid="lesson-again">
            <MIcon name="rot" size={20} /> Rigioca il livello {level.n}
          </button>
        )}
        {!won && !last && (
          <button type="button" className="n-btn" onClick={lesson.onNext} data-testid="lesson-skip">
            <NIcon name="chev" size={18} /> Passa al livello {level.n + 1} lo stesso
          </button>
        )}
        <button type="button" className="n-btn" onClick={onReplay} data-testid="replay-open" aria-label="Rivedi la partita">
          <MIcon name="replay" size={20} /> Rivedi
        </button>
        <button type="button" className="n-btn" onClick={lesson.onBack} data-testid="lesson-levels">
          <MIcon name="home" size={20} /> Livelli
        </button>
      </div>
    </>
  );
}
