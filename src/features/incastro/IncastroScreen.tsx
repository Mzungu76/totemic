/**
 * «Nim a incastro»: due giocatori (o una persona contro un bot) girano a turno un gruppo di blocchi; chi allinea
 * tutto il totem fa Makoka e vince. Tutto è pubblico: niente segreti, quindi niente stanza/online per ora (la partita è locale).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ANIMAL_NAMES_IT, totemFor, withArticle } from '../../domain/model/constants';
import { createRng } from '../../domain/model/rng';
import { locksFromOrientations } from '../../domain/rules/kernel';
import { applyMove, botMoveFor, balancedStart, startFavorsFirst, createGameFrom, movesFor, createGame, firstMoveSteps, groupInfo, HEIGHTS, isFinished, MAX_BLOCKS, maxStepsFor, turnGroup, type IMove, type IState } from '../../domain/interlock/model';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { Modal } from '../../components/Modal';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import type { SceneEffect } from '../../rendering/scene/CampScene';
import { readJSON, writeJSON } from '../../services/localStorage';
import { stepDuration, systemPrefersReducedMotion } from '../../services/settings';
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
import { animalAt, applySleepMove, angrySet, canCancelFear, canFear, canFearAnimal, fearMoves, canRage, canRageAnimal, canSleep, canSleepAnimal, fireBlocked, inOpening, openingLeft, openTurns, sleepStartingPlayerWins, sleepGroupInfo, sleepLocked, sleepMaxSteps, withSleep } from '../../domain/interlock/sleep';
import { createTournamentGame } from '../../domain/interlock/opening';
import { requestSleepBotMove } from '../../services/sleepBotClient';
import { Replay } from './Replay';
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
function grpOf(state: Pick<IState, 'o' | 'sleep' | 'turn' | 'current' | 'over'>, pos: number): Grp | null {
  if (state.sleep && inOpening(state)) {
    // apertura della variante da torneo: ogni testa gira da sola (niente gruppi incollati)
    const o = state.o;
    const below = pos > 0 ? (o[pos - 1] - o[pos] + 6) % 6 : (6 - o[0]) % 6;
    const above = pos < o.length - 1 ? (o[pos + 1] - o[pos] + 6) % 6 : Infinity;
    return { lo: pos, hi: pos, members: [pos], below, above, max: sleepMaxSteps(state, pos), anchored: false };
  }
  if (state.sleep) {
    const g = sleepGroupInfo(state.o, state.sleep.sleeper, pos);
    return g ? { lo: g.lo, hi: g.hi, members: g.members, below: g.below, above: g.above, max: g.max, anchored: g.anchored } : null;
  }
  const g = groupInfo(state.o, pos);
  return { lo: g.lo, hi: g.hi, members: range(g.lo, g.hi), below: g.below, above: g.above, max: g.max, anchored: g.anchored };
}
const maxFor = (state: IState, pos: number) => (state.sleep ? sleepMaxSteps(state, pos) : maxStepsFor(state, pos));
const applyAny = (state: IState, m: IMove) => (state.sleep ? applySleepMove(state, m) : applyMove(state, m));
const allZero = (o: readonly number[]) => o.every((x) => x === 0);

/** Altezza del totem: 6 = intero; meno blocchi per partite più veloci. */
const HEIGHT_KEY = 'totem.incastro.height.v1';
const DRAG_KEY = 'totem.incastro.dragHint.v1';
const HEIGHT_LABEL: Record<number, string> = { 3: 'lampo', 4: 'veloce', 5: 'media', 6: 'completo' };
const firstMoveText = (n: number) => (firstMoveSteps(n) === 1 ? 'un solo scatto' : `al massimo ${firstMoveSteps(n)} scatti`);

/** Formato: meglio di tre partite (chi ne vince due) oppure partita singola. */
type Fmt = 'bo3' | 'single';
const FMT_KEY = 'totem.incastro.fmt.v1';
const PIE_KEY = 'totem.incastro.pie.v1';
/** Variante di prova «Il Fuoco per ultimo» (non dà punti, niente regola della torta). */
const FIRE_LAST_KEY = 'totem.incastro.fireLast.v1';
/** Variante di prova scelta alla creazione: 'normal' | 'fire' (Il Fuoco per ultimo) | 'rage' (la Rabbia). */
const VARIANT_KEY = 'totem.incastro.variant.v1';
type Variant = 'normal' | 'fire' | 'rage' | 'fear' | 'tournament' | 'tournament2';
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

const steps = (n: number) => `${n} ${n === 1 ? 'scatto' : 'scatti'}`;

export function IncastroScreen() {
  const { go, back, settings, toast } = useApp();
  // «Prova con una partita guidata»: parte subito, contro Lepre Veloce, con un totem da 3 blocchi
  const [boot] = useState(peekTutorialRequest);
  useEffect(() => {
    clearTutorialRequest();
  }, []);
  const [bootSeed] = useState(() => (Math.random() * 2 ** 32) >>> 0);
  const [opp, setOpp] = useState<number>(() => (boot ? 0 : Math.min(4, Math.max(0, readJSON<number>(OPP_KEY, 1)))));
  const [game, setGame] = useState<IState | null>(() => (boot ? withSleep(createGame(bootSeed, undefined, 3, true)) : null));
  const [seed, setSeed] = useState(() => (boot ? bootSeed : 0));
  const [gameId, setGameId] = useState(boot ? 1 : 0);
  const [height, setHeight] = useState<number>(() => {
    if (boot) return 3;
    const h = readJSON<number>(HEIGHT_KEY, MAX_BLOCKS);
    return (HEIGHTS as readonly number[]).includes(h) ? h : MAX_BLOCKS;
  });
  const [fmt, setFmt] = useState<Fmt>(() => (boot || readJSON<string>(FMT_KEY, 'bo3') === 'single' ? 'single' : 'bo3'));
  const [series, setSeries] = useState<Series>(() => NEW_SERIES(boot ? 'single' : 'bo3'));
  const [pieChoice, setPie] = useState<boolean>(() => !boot && readJSON<boolean>(PIE_KEY, false) === true);
  const [variant, setVariant] = useState<Variant>(() => {
    if (boot) return 'normal';
    const v = readJSON<string>(VARIANT_KEY, '');
    if (v === 'fire' || v === 'rage' || v === 'fear' || v === 'normal' || v === 'tournament' || v === 'tournament2') return v;
    return readJSON<boolean>(FIRE_LAST_KEY, false) === true ? 'fire' : 'normal';
  });
  const fireLast = variant === 'fire';
  /** Le due varianti da torneo: partenza allineata, Caos e Ordine, 4–6 teste. */
  const tournament = variant === 'tournament' || variant === 'tournament2';
  /** La regola della torta usa le tabelle del gioco base: con le varianti di prova si tira a sorte. */
  const pie = pieChoice && variant === 'normal';
  /** Variante della serie in corso (fissata quando si preme «Gioca»). */
  const seriesVariant = useRef<Variant>('normal');
  /** Regola della torta: totem da preparare (chi prepara) o da scegliere (chi sceglie chi inizia). */
  const [pre, setPre] = useState<{ o: number[]; preparer: 0 | 1; stage: 'prep' | 'choose' } | null>(null);
  const [help, setHelp] = useState(false);
  const [menu, setMenu] = useState(false);
  const seriesStamp = useRef(0);
  const profile = useProfile();
  const pieNames = [profile.nick, opp < 4 ? BOT_CHARS[opp].name : GUEST.name];
  const pieFaces = [PLAYER_FACES[profile.face].src, opp < 4 ? BOT_CHARS[opp].src : GUEST.src];
  const botBase = testNumber('totem.secretBotDelay') ?? 1000;
  /** Il Sonno fa parte del gioco base; «Il Fuoco per ultimo» e «la Rabbia» sono varianti di prova. */
  const mk = (g: IState): IState => withSleep(g, seriesVariant.current === 'fire', seriesVariant.current === 'rage', seriesVariant.current === 'fear');

  // il bot che deve scegliere chi inizia ci pensa un po', poi sceglie (i livelli bassi sbagliano più spesso)
  useEffect(() => {
    if (!pre || pre.stage !== 'choose' || opp >= 4 || pre.preparer !== 0) return;
    const rng = createRng((seed ^ 0x9e3779b1) >>> 0);
    const good = startFavorsFirst(pre.o, true) ?? sleepStartingPlayerWins(pre.o); // con il Sonno gli esiti sono diversi dal Classico (tabella: nessun calcolo)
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
    if (seriesVariant.current === 'tournament' || seriesVariant.current === 'tournament2') {
      // variante da torneo: nessun totem casuale e nessuna torta; il totem parte allineato al Fuoco e si apre giocando
      setPre(null);
      setGame(createTournamentGame(Math.max(4, height), (sr.loser ?? s % 2) as 0 | 1, seriesVariant.current === 'tournament2'));
    } else if (pie) {
      // chi prepara il totem alterna a ogni partita: la prima la prepara il giocatore (posto 0)
      const preparer = ((sr.game - 1) % 2) as 0 | 1;
      const botPrepares = opp < 4 && preparer === 1;
      setGame(null);
      setPre({ o: balancedStart(s, height, true), preparer, stage: botPrepares ? 'choose' : 'prep' });
    } else {
      setPre(null);
      const forced = seriesVariant.current !== 'normal' ? testStart() : null;
      setGame(mk(forced ? createGameFrom(forced, 1) : createGame(s, sr.loser ?? undefined, height, true)));
    }
  };
  /** Nuova serie (o partita singola). */
  const start = (nextOpp = opp) => {
    const sr = NEW_SERIES(fmt);
    seriesStamp.current = Date.now();
    seriesVariant.current = variant;
    setSeries(sr);
    setOpp(nextOpp);
    writeJSON(OPP_KEY, nextOpp);
    writeJSON(FMT_KEY, fmt);
    writeJSON(HEIGHT_KEY, height);
    writeJSON(PIE_KEY, pieChoice);
    writeJSON(VARIANT_KEY, variant);
    beginGame(sr);
  };
  const nextGame = () => {
    const sr = { ...series, game: series.game + 1 };
    setSeries(sr);
    beginGame(sr);
  };
  // serie finita contro un bot: punti (non contro l'Ospite sullo stesso telefono)
  useEffect(() => {
    if (!series.done || opp >= 4 || boot || seriesVariant.current !== 'normal') return; // le varianti di prova non danno punti
    const a = awardSeries(`bot-${seriesStamp.current}`, { kind: 'bot', level: opp }, series.wins[0] > series.wins[1], series.fmt === 'bo3', dateKeyOf());
    if (a.points > 0 || a.delta !== 0) toast(awardMessage(a.points, a.delta));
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
              {variant === 'tournament' ? 'Variante da torneo · il totem parte allineato al Fuoco.' : variant === 'tournament2' ? 'Versione torneo 2 · il totem parte allineato al Fuoco.' : `Totem casuale · prima mossa: ${firstMoveText(height)}.`}
            </p>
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
              {HEIGHTS.filter((h) => !tournament || h >= 4).map((h) => (
                <button key={h} type="button" role="radio" aria-checked={height === h} className={`mtoken mmode ${height === h ? 'on' : ''}`} onClick={() => setHeight(h)} data-testid={`height-${h}`} style={{ width: 'auto', flex: 1, borderRadius: 16 }}>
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
            <div className="mlbl" style={{ margin: 0 }}>Regole</div>
            <div style={{ display: 'grid', gap: 8 }} role="radiogroup" aria-label="Regole">
              {([['normal', 'Normali', 'firelast-off'], ['fire', 'Il Fuoco per ultimo', 'firelast-on'], ['rage', 'Con la Rabbia', 'rage-on'], ['fear', 'Sonno, Rabbia e Paura', 'fear-on'], ['tournament', 'Variante da torneo', 'tournament-on'], ['tournament2', 'Versione torneo 2', 'tournament2-on']] as const).map(([v, name, tid]) => (
                <button key={name} type="button" role="radio" aria-checked={variant === v} className={`mtoken wide ${variant === v ? 'on' : ''}`} onClick={() => (setVariant(v), (v === 'tournament' || v === 'tournament2') && height < 4 && setHeight(4))} data-testid={tid}>
                  {name}
                </button>
              ))}
            </div>
            {fireLast && (
              <p className="msub" style={{ margin: 0, textAlign: 'center' }} data-testid="firelast-hint">
                Variante di prova: la base non può fermarsi sul Fuoco finché le altre teste non sono tutte allineate. L'ultima mossa gira tutto il totem verso il Fuoco. Non dà punti.
              </p>
            )}
            {variant === 'fear' && (
              <p className="msub" style={{ margin: 0, textAlign: 'center' }} data-testid="fear-hint">
                Variante di prova: oltre a sonno e rabbia, una volta a testa puoi far scappare una testa al posto di girare: la sposti in verticale dove vuoi, mantenendo la sua faccia; le altre scivolano di conseguenza. Può rompere e creare allineamenti. Ogni animale riceve un solo effetto per partita. Non dà punti.
              </p>
            )}
            {variant === 'tournament' && (
              <p className="msub" style={{ margin: 0, textAlign: 'center' }} data-testid="tournament-hint">
                Variante da torneo: nessun totem casuale e niente regola della torta. Il totem parte tutto allineato al Fuoco e si gioca in due fasi. CAOS: a turno si ruota una testa da sola (da 1 a 5 scatti) senza oltrepassare il Fuoco, anche per allinearla a un'altra; il Makoka è possibile solo quando tutte le teste hanno lasciato il Fuoco. ORDINE: poi si gioca con le regole normali, con le teste allineate incollate. Sonno, Rabbia e Paura valgono in entrambe le fasi (mai alla prima mossa). Non dà punti.
              </p>
            )}
            {variant === 'tournament2' && (
              <p className="msub" style={{ margin: 0, textAlign: 'center' }} data-testid="tournament2-hint">
                Versione torneo 2: come la variante da torneo (prima il Caos, poi l'Ordine, nessun totem casuale) con gli effetti rinnovati. Effetti contemporanei: puoi giocare un effetto anche se ce n'è già uno in corso (la tua mossa mette fine al precedente). Rabbia di gruppo: se la testa è incollata si arrabbia tutto il gruppo. Paura: la testa scelta spaventa le vicine, che all'inizio del tuo prossimo turno si allineano a lei, a meno che l'avversario non giochi la sua Paura per toglierla. Un solo effetto per animale. Non dà punti.
              </p>
            )}
            {variant === 'rage' && (
              <p className="msub" style={{ margin: 0, textAlign: 'center' }} data-testid="rage-hint">
                Variante di prova: oltre al sonno, una volta a testa puoi far arrabbiare un animale al posto di girare. Se è allineato (con una testa o con il Fuoco) si stacca di uno scatto (non si può farlo arrabbiare se, ruotando di uno scatto, si allineerebbe con una testa o con il Fuoco); durante la mossa dell'avversario non può allinearsi con nessuno. Ogni animale riceve un solo effetto (sonno o rabbia) per partita. Non dà punti.
              </p>
            )}
            {variant === 'normal' && (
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
            <p className="msub" style={{ margin: 0, textAlign: 'center' }} data-testid="sleep-hint">
              Una volta a testa puoi addormentare un animale al posto di girare (ogni animale una sola volta per partita): per la mossa dell'avversario è come se non ci fosse.
            </p>
            <MButton tone="pri" onClick={() => start(opp)} data-testid="incastro-start" style={{ fontSize: '1.2rem' }}>
              Gioca
            </MButton>
          </div>
        </div>
        {help && <HelpModal n={height} onClose={() => setHelp(false)} />}
      </main>
    );
  }
  return <Play key={gameId} game0={game} seed={seed} opp={opp} series={series} onGameOver={onGameOver} onNext={nextGame} onRestart={() => start(opp)} onChange={() => setGame(null)} onHome={() => go('home')} help={help} setHelp={setHelp} menu={menu} setMenu={setMenu} settings={settings} pie={pie} />;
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


export function Play({ game0, initial, seed, opp, series, onGameOver, onNext, onRestart, onChange, onHome, help, setHelp, menu, setMenu, settings, remote, puzzle, pie }: PlayProps) {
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
  const [stuck, setStuck] = useState<{ loser: 0 | 1; animal: number; kind?: 'stall' | 'wake' | 'fear' } | null>(null);
  const [closing, setClosing] = useState(false);
  /** Variante da torneo: turno in cui il Caos (l'apertura) è appena finito (si dice che da ora le teste allineate restano incollate). */
  const [openEnd, setOpenEnd] = useState<number | null>(null);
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
  const [linger, setLinger] = useState<{ pos: number; key: number } | null>(null);
  // interfaccia legata al turno: cambiando turno si azzera
  /** `tap`: l'animale toccato (può non essere la base del gruppo); `sleepPick`: animale pronto a essere addormentato (da confermare). */
  type Ui = { turn: number; sel: number | null; steps: number | null; intent: IMove | null; tap: number | null; sleepPick: number | null; spKind?: 'sleep' | 'rage' | 'fear'; fearing?: boolean; fearHead?: number | null; fearTo?: number | null };
  const [uiRaw, setUi] = useState<Ui>({ turn: -1, sel: null, steps: null, intent: null, tap: null, sleepPick: null });
  const ui: Ui = uiRaw.turn === game.turn ? uiRaw : { turn: game.turn, sel: null, steps: null, intent: null, tap: null, sleepPick: null };
  const patch = (p: Partial<typeof ui>) => setUi({ ...ui, ...p, turn: game.turn });
  /** Paura: durante la scelta si vede subito l'anteprima del totem con la testa nel posto scelto (le altre scivolano); a conferma lo stato è già questo. */
  const view: IState = useMemo(() => {
    if (!ui.fearing || ui.fearHead == null || ui.fearTo == null) return game;
    try {
      return applySleepMove(game, { pos: ui.fearHead, steps: -2, to: ui.fearTo });
    } catch {
      return game;
    }
  }, [game, ui.fearing, ui.fearHead, ui.fearTo]);
  const [phase, setPhase] = useState<'drop' | 'spin' | 'done'>(reduced || puzzle ? 'done' : 'drop');
  const intro = phase !== 'done';
  const shown = phase === 'drop' ? view.o.map((x) => (x + 2) % 6) : closing ? view.o.map(() => 0) : view.o;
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
  const myTurn = !game.over && !botTurn && !intro && (!remote || game.current === 0);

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
      if (state && inOpening(state) && !inOpening(next) && !next.over) setOpenEnd(next.turn);
      /** Versione torneo 2: la Paura scatta all'inizio del turno di chi l'ha giocata (la nota si aggiunge alla didascalia della mossa che precede). */
      const trigNote = (): string => {
        const t = next.log.at(-1)?.fearTrigger;
        if (!t) return '';
        const list = t.changed.map((j) => withArticle(nameAt(next, j))).join(' e ');
        return t.changed.length ? ` Scatta la Paura di ${names[t.owner]}: ${list} si allinea${t.changed.length > 1 ? 'no' : ''} a ${withArticle(nameAt(next, t.pos))}.` : ` Scatta la Paura di ${names[t.owner]}, ma nessuna testa cambia.`;
      };
      const trigFx = (): SceneEffect[] => {
        const t = next.log.at(-1)?.fearTrigger;
        return t ? t.changed.map((j) => ({ id: `${next.turn}-pt${j}`, pos: Math.min(j, t.pos), kind: 'glue' as const })) : [];
      };
      if (state && next.over && next.log.at(-1)?.fearTrigger?.win) {
        // Paura: scattando, le teste vicine completano il totem: vince chi l'ha giocata
        const ev = next.log.at(-1)!;
        const t = ev.fearTrigger!;
        const winner = next.winner as 0 | 1;
        setCaption({ text: `${names[ev.player]} ha giocato la sua mossa.${trigNote()} Il totem è completo: vince ${names[winner]}.`, key: next.turn });
        setOppGlow(null);
        setStuck({ loser: winner === 0 ? 1 : 0, animal: animalAt(next, t.pos), kind: 'fear' });
        const animMs = stepMs === 0 ? 0 : Math.min(3000, Math.max(0, ev.move.steps) * stepMs) + 80;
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
      } else if (state && next.log.at(-1)?.paura !== undefined) {
        // Paura (versione 2): si spaventa una testa oppure si toglie la paura dell'avversario
        const ev = next.log.at(-1)!;
        const pa = ev.paura!;
        const who = names[ev.player];
        const skip = ev.skipped !== undefined ? ` ${names[ev.skipped]} non ha mosse e salta il turno.` : '';
        setCaption({
          text:
            pa.kind === 'on'
              ? `${who} spaventa ${withArticle(nameAt(state, pa.pos))}: all’inizio del suo prossimo turno le teste vicine si allineeranno a lei, se ${names[ev.player === 0 ? 1 : 0]} non la toglie.${trigNote()}${skip}`
              : `${who} toglie la paura di ${withArticle(nameAt(state, pa.pos))}: nessuna testa si allinea.${trigNote()}${skip}`,
          key: next.turn,
        });
        setOppGlow(null);
        setFx([{ id: `${next.turn}-fear`, pos: pa.pos, kind: 'touch' }, ...trigFx()]);
        if (fxTimer.current) clearTimeout(fxTimer.current);
        fxTimer.current = setTimeout(() => setFx([]), 1800);
      } else if (state && next.log.at(-1)?.fear !== undefined) {
        // Paura: una testa scappa in verticale (sostituisce la rotazione)
        const ev = next.log.at(-1)!;
        const f = ev.fear!;
        const top = n - 1;
        const dest = f.to === top ? 'in cima' : f.to === 0 ? 'alla base' : `al posto ${f.to + 1}`;
        const skip = ev.skipped !== undefined ? ` ${names[ev.skipped]} non ha mosse e salta il turno.` : '';
        setCaption({ text: `${names[ev.player]} fa scappare ${withArticle(ANIMAL_NAMES_IT[order[f.animal]])}: ${f.to > f.from ? 'sale' : 'scende'} ${dest} e gli altri scivolano.${skip}`, key: next.turn });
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
      } else if (state && next.log.at(-1)?.rage !== undefined) {
        // Rabbia: un animale si arrabbia (sostituisce la rotazione)
        const ev = next.log.at(-1)!;
        const who = names[ev.player];
        const skip = ev.skipped !== undefined ? ` ${names[ev.skipped]} non ha mosse e salta il turno.` : '';
        const grp = next.sleep?.angryAll;
        const grpTxt = grp && grp.length > 1 ? ` e il suo gruppo (${grp.filter((j) => j !== ev.rage).map((j) => withArticle(nameAt(state, j))).join(' e ')})` : '';
        setCaption({ text: `${who} fa arrabbiare ${withArticle(nameAt(state, ev.rage!))}${grpTxt}${ev.detached ? ': si stacca di uno scatto' : ''}. Per questa mossa ${grp && grp.length > 1 ? 'non possono' : 'non può'} allinearsi con nessuno.${trigNote()}${skip}`, key: next.turn });
        setOppGlow(null);
        setFx([{ id: `${next.turn}-rage`, pos: ev.rage!, kind: 'touch' }]);
        if (fxTimer.current) clearTimeout(fxTimer.current);
        fxTimer.current = setTimeout(() => setFx([]), 1200);
      } else if (state && next.log.at(-1)?.sleep !== undefined) {
        // Sonno: un animale si addormenta (sostituisce la rotazione)
        const ev = next.log.at(-1)!;
        const who = names[ev.player];
        const skip = ev.skipped !== undefined ? ` ${names[ev.skipped]} non ha mosse e salta il turno.` : '';
        setCaption({ text: `${who} addormenta ${withArticle(nameAt(state, ev.sleep!))}: non gira e non si allinea.${trigNote()}${skip}`, key: next.turn });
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
        setCaption({ text: `${who} gira ${withArticle(nameAt(state, g.lo))}${group} di ${steps(m.steps)}${glue}.${brokeTxt}${woke}${trigNote()}${ev.skipped !== undefined ? ` ${names[ev.skipped]} non ha mosse e salta il turno.` : ''}`, key: next.turn });
        // nessun effetto sulla rotazione: solo quando due teste si allineano (onda di luce sul giunto) o la base si allinea al Fuoco
        const eff: SceneEffect[] = [...trigFx()];
        if (ev.gluedBelow) eff.push(g.lo === 0 ? { id: `${next.turn}-fire`, pos: 0, kind: 'fire' } : { id: `${next.turn}-below`, pos: g.lo - 1, kind: 'glue' });
        if (ev.gluedAbove) eff.push({ id: `${next.turn}-above`, pos: g.hi, kind: 'glue' });
        if (next.over && !eff.some((e) => e.kind === 'fire')) eff.push({ id: `${next.turn}-end`, pos: 0, kind: 'fire' });
        // gli effetti partono quando le teste hanno finito di girare e sono davvero allineate
        const animMs = stepMs === 0 ? 0 : Math.min(3000, m.steps * stepMs) + 80;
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
    },
    [names, onGameOver, puzzle, k, order, stepMs, nameAt, n],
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

  // il bot pensa, annuncia (blocco evidenziato, scatti che salgono), poi gira; con il Sonno la ricerca gira in un Web Worker (parte subito)
  useEffect(() => {
    if (!botTurn || intro) return;
    const moveSeed = (seed ^ Math.imul(game.turn + 1, 0x9e3779b1)) >>> 0;
    let cancelled = false;
    const searching = game.sleep ? requestSleepBotMove(game, opp, moveSeed) : null;
    const t1 = setTimeout(async () => {
      let m: IMove;
      if (searching) m = await searching;
      else {
        const rng = createRng(moveSeed);
        m = botMoveFor(game, opp, () => rng.next());
      }
      if (cancelled) return;
      setUi({ turn: game.turn, sel: null, steps: null, intent: m, tap: null, sleepPick: null });
      timers.current.push(setTimeout(() => commit(game, m), base * 2.2));
    }, base * 2.4);
    return () => {
      cancelled = true;
      clearTimeout(t1);
    };
  }, [botTurn, intro, game, opp, seed, commit, base]);

  const sleeper = game.sleep ? game.sleep.sleeper : -1;
  const lockO = closing ? game.o.map(() => 0) : view.o;
  const opening = inOpening(game);
  // in apertura non ci sono legami: le teste ruotano da sole (gli allineamenti diventano legami solo quando l'apertura finisce)
  const locked = opening ? lockO.map(() => false) : game.sleep ? sleepLocked(lockO, sleeper) : locksFromOrientations(lockO);
  const sel = ui.sel;
  const info = sel === null ? null : grpOf(game, sel);
  const intentIsSleep = !!ui.intent && ui.intent.steps <= 0; // sonno o rabbia
  const intentInfo = ui.intent && !intentIsSleep ? grpOf(game, ui.intent.pos) : null;
  const active = info ?? intentInfo;
  const tapPos = ui.tap ?? sel;
  /** Paura: i posti dove si può spostare l'animale toccato (e, scelto uno, solo quello). */
  const fearLit = ui.fearing ? (ui.fearHead == null ? [] : [ui.fearTo ?? ui.fearHead]) : null;
  const lit: number[] | null = fearLit ?? (ui.sleepPick !== null ? [ui.sleepPick] : active ? active.members : intentIsSleep ? [ui.intent!.pos, ...(ui.intent!.to !== undefined ? [ui.intent!.to] : [])] : null);
  const angryIdx = game.sleep?.angry ?? -1;
  /** Un solo messaggio di stato alla volta (istruzione della Paura, rabbia, sonno): se c'è, non si mostra anche la didascalia dell'ultima mossa. */
  const statusKind: 'fear' | 'rage' | 'sleep' | null = intro || game.over ? null : myTurn && ui.fearing ? 'fear' : angryIdx >= 0 ? 'rage' : sleeper >= 0 ? 'sleep' : null;
  const blocks: RenderBlock[] = useMemo(() => totemBlocks(view, order, angles, posF, linger?.pos ?? -1, ui.fearing ? (ui.fearHead == null ? [] : [ui.fearTo ?? ui.fearHead]) : null), [angles, posF, order, view, linger, ui.fearing, ui.fearHead, ui.fearTo]);
  /** Variante Sonno: l'opzione compare nel cerchio degli spiriti, se tocca a me e il sonno è ancora disponibile. */
  const sleepAvailable = !!game.sleep && myTurn && canSleep(game);
  /** La pietra «Zz» compare solo se quell'animale non è già stato addormentato in questa partita. */
  const sleepOffered = sleepAvailable && (ui.tap ?? sel) !== null && canSleepAnimal(game, (ui.tap ?? sel) as number);
  /** Variante Rabbia: la pietra «Grr» compare accanto a «Zz» se la rabbia è ancora disponibile e quell'animale non ha già ricevuto un effetto. */
  const rageAvailable = !!game.sleep?.rage && myTurn && canRage(game);
  const rageOffered = rageAvailable && (ui.tap ?? sel) !== null && canRageAnimal(game, (ui.tap ?? sel) as number);
  /** Variante Paura: la pietra «Paura» compare se è ancora disponibile e quell'animale può essere spostato. */
  const fearAvailable = !!game.sleep?.fear && myTurn && canFear(game);
  const fearOffered = fearAvailable && tapPos !== null && canFearAnimal(game, tapPos);

  const onBlock = (pos: number) => {
    if (!myTurn) return;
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
    const g = grpOf(game, pos);
    if (!g) return;
    const max = g.anchored ? 0 : maxFor(game, pos);
    if (max === 0 && !((sleepAvailable && canSleepAnimal(game, pos)) || (rageAvailable && canRageAnimal(game, pos)) || (fearAvailable && canFearAnimal(game, pos)))) {
      setNotice(
        opening && openTurns(game, pos) >= 6
          ? 'Questa testa ha già fatto il giro intero: si è fermata sul Fuoco e non si muove più.'
          : !g.anchored && angryIdx === pos
          ? `${withArticle(nameAt(game, pos)).replace(/^./, (c) => c.toUpperCase())} è arrabbiato: in questa mossa non può allinearsi con nessuno, nemmeno col Fuoco.`
          : !g.anchored && fireBlocked(game, pos)
            ? 'Il Fuoco per ultimo: la base raggiunge il Fuoco solo con la mossa che fa Makoka.'
            : 'Questo gruppo è allineato al Fuoco: non si muove più.',
      );
      return;
    }
    setFx((prev) => [...prev.filter((e) => e.kind !== 'touch'), { id: `t-${Date.now()}`, pos, kind: 'touch' }]);
    // un gruppo fermo (allineato al Fuoco) si può comunque addormentare: il cerchio mostra solo la pietra «Zz»
    if (sel !== g.lo || ui.tap !== pos) patch({ sel: g.lo, steps: max > 0 ? Math.min(1, max) : null, tap: pos, sleepPick: null });
  };
  const pick = (st: number) => patch({ steps: st, sleepPick: null });
  const cancel = () => patch({ sel: null, steps: null, tap: null, sleepPick: null, fearing: false, fearHead: null, fearTo: null });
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
  const cancelFear = () => {
    const fp = game.sleep?.fearPending;
    if (fp && canCancelFear(game)) commit(game, { pos: fp.pos, steps: -3 });
  };
  const confirm = () => (ui.fearing ? confirmFear() : ui.sleepPick !== null ? confirmSleep() : rotate());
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
    goal: 'Allinea tutte le teste e fai MAKOKA! Una volta puoi anche addormentare un animale: tocca una testa e poi la pietra Zz. Buona partita.',
  };

  const endWinner: 0 | 1 = remote?.forfeitWinner ?? (game.winner === 1 ? 1 : 0);
  const showWinner = game.over || remote?.forfeitWinner != null ? names[endWinner] : '';
  const youWon = (game.over || remote?.forfeitWinner != null) && endWinner === 0 && !human2;
  const score = series.fmt === 'bo3' ? ` · ${series.wins[0]}–${series.wins[1]}` : '';

  if (replay) return <Replay initial={initial ?? game0} final={game} seats={[{ name: names[0], src: faceSrc[0] }, { name: names[1], src: faceSrc[1] }]} reduced={reduced} stepMs={stepMs || 240} onClose={() => setReplay(false)} />;

  return (
    <main className="mscreen" data-testid="incastro" data-turn={game.turn} data-over={game.over ? 'true' : 'false'} data-current={game.current} data-intro={intro ? 'true' : 'false'} data-o={game.o.join(',')}>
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
        halo={ui.fearing ? null : info ? { lo: info.lo, hi: info.hi, tone: 'me' } : intentInfo ? { lo: intentInfo.lo, hi: intentInfo.hi, tone: 'opp' } : oppGlow ? { ...oppGlow, tone: 'opp' } : null}
        overlay={(api) => {
          let body = null;
          if (ui.fearing && myTurn) {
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
          } else if (sel !== null && myTurn && info && (ui.steps !== null || ui.sleepPick !== null || !!ui.fearing || (info.max === 0 && (sleepOffered || rageOffered || fearOffered)))) {
            const max = info.anchored ? 0 : maxFor(game, sel);
            const win = opening ? null :
              range(1, max).find((st) => (game.sleep ? allZero(game.o.map((x, i) => (info.members.includes(i) ? (x + st) % 6 : x))) : isFinished(turnGroup(game.o, { pos: sel, steps: st })))) ?? null;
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
                fear={
                  fearOffered
                    ? game.sleep?.v2
                      ? { v2: true, chosen: ui.sleepPick !== null && ui.spKind === 'fear', ready: ui.sleepPick !== null && ui.spKind === 'fear', name: withArticle(nameAt(game, tapPos as number)), onPick: () => patch({ sleepPick: tapPos, spKind: 'fear', steps: null, fearing: false, fearTo: null }) }
                      : { chosen: !!ui.fearing, ready: !!ui.fearing && ui.fearTo != null, name: withArticle(nameAt(game, tapPos as number)), onPick: pickFear }
                    : undefined
                }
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
          {puzzle ? (puzzle.practice ? 'Allenamento' : 'Makoka del giorno') : series.fmt === 'bo3' ? `Partita ${series.game} di 3${score}` : 'Partita singola'}
          {game.sleep?.open && !puzzle && !game.over && !intro && <span data-testid="phase-pill"> · {opening ? 'Caos' : 'Ordine'}</span>}
        </span>
        <MIconButton icon="help" label="Come si gioca" onClick={() => setHelp(true)} data-testid="incastro-help" />
      </div>

      {/* tutti i messaggi in una fascia sotto la barra, sopra il totem: non coprono mai le teste */}
      <div className="minfo" ref={infoRef}>
        <div data-testid="turn-label">
          <Seats
            v2={!!game.sleep?.v2}
            active={intro ? null : game.current}
            seats={[
              { name: names[0], src: faceSrc[0], zz: game.sleep ? (game.sleep.used[0] ? 'used' : 'ready') : undefined, rg: game.sleep?.rage ? (game.sleep.rageUsed![0] ? 'used' : 'ready') : undefined, fe: game.sleep?.fear ? (game.sleep.fearUsed![0] ? 'used' : 'ready') : undefined, sub: game.over ? (game.winner === 0 && !(stuck && !celebrate) ? 'ha fatto Makoka!' : '') : !intro && game.current === 0 ? 'tocca a te' : '' },
              {
                name: names[1],
                src: faceSrc[1],
                zz: game.sleep ? (game.sleep.used[1] ? 'used' : 'ready') : undefined,
                rg: game.sleep?.rage ? (game.sleep.rageUsed![1] ? 'used' : 'ready') : undefined,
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
        {intro && <div className="minfo__msg">Si prepara il totem…</div>}
        {!intro && !game.over && game.sleep?.fireLast && sel !== null && myTurn && fireBlocked(game, sel) && (
          <div className="minfo__msg" data-testid="firelast-note" role="status">
            Il Fuoco per ultimo: la base non può fermarsi sul Fuoco finché le altre teste non sono allineate.
          </div>
        )}
        {stuck && !showEnd && (
          <div className="stuckcard" data-testid="stuck-banner" role="status" aria-live="assertive">
            {stuck.kind === 'fear' ? (
              <>
                <b>Scatta la Paura!</b>
                <span>
                  {names[stuck.loser === 0 ? 1 : 0]} aveva spaventato {withArticle(ANIMAL_NAMES_IT[order[stuck.animal]])}: le teste vicine si allineano e il totem è completo.
                </span>
                <small>Vince chi ha fatto paura.</small>
              </>
            ) : stuck.kind === 'wake' ? (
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
        {!intro && !game.over && game.sleep?.fearPending && (
          <div className="sleepstat festat" data-testid="fear-pending" role="status">
            <b>Paura</b> {names[game.sleep.fearPending.owner]} ha spaventato {withArticle(nameAt(game, game.sleep.fearPending.pos))}: all’inizio del suo prossimo turno le teste vicine si allineeranno a lei.
            {myTurn && canCancelFear(game) && (
              <>
                {' '}
                Puoi toglierla con la tua Paura.{' '}
                <MButton tone="pri" small onClick={cancelFear} data-testid="fear-cancel">
                  Togli la paura
                </MButton>
              </>
            )}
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
            <b>Grr</b>{' '}
            {angrySet(game).length > 1
              ? `${angrySet(game).map((j) => withArticle(nameAt(game, j))).join(', ').replace(/^./, (c) => c.toUpperCase())} sono arrabbiati: in questa mossa non possono allinearsi con nessuno.`
              : `${withArticle(nameAt(game, angryIdx)).replace(/^./, (c) => c.toUpperCase())} è arrabbiato: in questa mossa non può allinearsi con nessuno.`}
          </div>
        )}
        {statusKind === 'sleep' && (
          <div className="sleepstat" data-testid="sleep-status" role="status">
            <b>Zz</b> {withArticle(nameAt(game, sleeper)).replace(/^./, (c) => c.toUpperCase())} dorme: non gira e non si allinea.
          </div>
        )}
        {!intro && !game.over && opening && (
          <div className="minfo__msg" data-testid="opening-banner" role="status">
            <b>Caos</b> · {openingLeft(game) === 1 ? 'manca 1 testa' : `mancano ${openingLeft(game)} teste`} da staccare dal Fuoco. Ogni testa ruota da sola e non può oltrepassare il Fuoco.
          </div>
        )}
        {!intro && !game.over && openEnd !== null && openEnd === game.turn && !opening && (
          <div className="minfo__msg" data-testid="opening-end" role="status">
            <b>Inizia l'Ordine</b> · il Caos è finito: da ora le teste allineate restano incollate e vince chi allinea tutto il totem.
          </div>
        )}
        {!intro && game.turn === 0 && !game.over && !ui.intent && !game.sleep?.open && (
          <div className="minfo__msg" data-testid="first-rule">
            Prima mossa della partita: {firstMoveText(n)}.
          </div>
        )}
        {!intro && !statusKind && caption && !ui.intent && !game.over && game.log.at(-1)?.sleep === undefined && !game.sleep?.fearPending && (
          <div key={caption.key} className="minfo__msg" data-testid="caption" aria-live="polite">
            {caption.text}
          </div>
        )}
      </div>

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
        <Modal title="Gruppo fermo" onClose={() => setNotice(null)}>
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
