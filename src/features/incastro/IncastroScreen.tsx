/**
 * «Nim a incastro»: due giocatori (o una persona contro un bot) girano a turno un gruppo di blocchi; chi incolla
 * l'ultimo collegamento vince. Tutto è pubblico: niente segreti, quindi niente stanza/online per ora (la partita è locale).
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { ANIMAL_NAMES_IT, totemFor } from '../../domain/model/constants';
import { makeBlockDefinition } from '../../domain/model/blocks';
import { createRng } from '../../domain/model/rng';
import { locksFromOrientations } from '../../domain/rules/kernel';
import { applyMove, BOT_NAMES, botMoveFor, createGame, firstMoveSteps, groupInfo, HEIGHTS, isFinished, MAX_BLOCKS, maxStepsFor, turnGroup, type IMove, type IState } from '../../domain/interlock/model';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { Modal } from '../../components/Modal';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import type { SceneEffect } from '../../rendering/scene/CampScene';
import { readJSON, writeJSON } from '../../services/localStorage';
import { stepDuration, systemPrefersReducedMotion } from '../../services/settings';
import { useTurntable } from './useTurntable';
import { CountBadge, useTweenedAngles } from './motion';
import { SLIM_DIMS } from '../../rendering/geometry/hexPrism';
import { SPRITE_UNITS } from '../../rendering/sprites/blockSprites';
import { MButton, MIcon, MIconButton, SeatAvatar } from './ui';

/** Avversario: 0–3 = bot (Facile…Maestro), 4 = un'altra persona sullo stesso telefono. */
const OPP_KEY = 'totem.incastro.opp.v1';
const OPPONENTS = [
  { name: 'Facile', hint: 'Guarda 1 mossa avanti' },
  { name: 'Medio', hint: 'Guarda 3 mosse avanti' },
  { name: 'Difficile', hint: 'Guarda 5 mosse avanti' },
  { name: 'Maestro', hint: 'Non sbaglia mai' },
  { name: 'Due persone', hint: 'Si passa il telefono' },
] as const;
const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, k) => lo + k);

/** Altezza del totem: 6 = intero; meno blocchi per partite più veloci. */
const HEIGHT_KEY = 'totem.incastro.height.v1';
const DRAG_KEY = 'totem.incastro.dragHint.v1';
const HEIGHT_LABEL: Record<number, string> = { 3: 'lampo', 4: 'veloce', 5: 'media', 6: 'completo' };
const firstMoveText = (n: number) => (firstMoveSteps(n) === 1 ? 'un solo scatto' : `al massimo ${firstMoveSteps(n)} scatti`);

/** Formato: meglio di tre partite (chi ne vince due) oppure partita singola. */
type Fmt = 'bo3' | 'single';
const FMT_KEY = 'totem.incastro.fmt.v1';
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
  const [fmt, setFmt] = useState<Fmt>(() => (readJSON<string>(FMT_KEY, 'bo3') === 'single' ? 'single' : 'bo3'));
  const [series, setSeries] = useState<Series>(() => NEW_SERIES('bo3'));
  const [help, setHelp] = useState(false);
  const [menu, setMenu] = useState(false);

  const beginGame = (sr: Series) => {
    const s = testNumber('totem.secretSeed') ?? (Math.random() * 2 ** 32) >>> 0;
    setSeed(s);
    setGameId((n) => n + 1);
    setGame(createGame(s, sr.loser ?? undefined, height));
  };
  /** Nuova serie (o partita singola). */
  const start = (nextOpp = opp) => {
    const sr = NEW_SERIES(fmt);
    setSeries(sr);
    setOpp(nextOpp);
    writeJSON(OPP_KEY, nextOpp);
    writeJSON(FMT_KEY, fmt);
    writeJSON(HEIGHT_KEY, height);
    beginGame(sr);
  };
  const nextGame = () => {
    const sr = { ...series, game: series.game + 1 };
    setSeries(sr);
    beginGame(sr);
  };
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
        <div className="mdim" style={{ background: 'rgba(7,14,26,.55)' }} />
        <div className="mtop">
          <MIconButton icon="back" label="Indietro" onClick={back} data-testid="incastro-back" />
          <span className="mpill">Nim a incastro</span>
          <MIconButton icon="book" label="Come si gioca" onClick={() => setHelp(true)} data-testid="incastro-help" />
        </div>
        <div className="mscroll" style={{ zIndex: 10 }}>
          <div className="mpanel mcol" style={{ padding: '14px 12px' }}>
            <h1 className="mh1">Chi vince il totem?</h1>
            <p className="msub" style={{ textAlign: 'center', margin: 0 }}>
              Giri un gruppo di blocchi. Chi incolla l'ultimo collegamento vince.
              <br />
              Totem casuale · prima mossa: {firstMoveText(height)}.
            </p>
            <div className="mlbl" style={{ margin: 0 }}>Avversario</div>
            <div style={{ display: 'grid', gap: 8 }} role="radiogroup" aria-label="Avversario">
              {OPPONENTS.map((o, k) => (
                <button key={o.name} type="button" role="radio" aria-checked={opp === k} className={`mtoken wide mmode ${opp === k ? 'on' : ''}`} onClick={() => setOpp(k)} data-testid={`opp-${k}`} style={{ borderRadius: 16 }}>
                  <b>{o.name}</b>
                  <small>{o.hint}</small>
                </button>
              ))}
            </div>
            <div className="mlbl" style={{ margin: 0 }}>Altezza del totem</div>
            <div className="mtokens" role="radiogroup" aria-label="Altezza del totem">
              {HEIGHTS.map((h) => (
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
            <MButton tone="pri" onClick={() => start(opp)} data-testid="incastro-start" style={{ fontSize: '1.2rem' }}>
              Gioca
            </MButton>
          </div>
        </div>
        {help && <HelpModal n={height} onClose={() => setHelp(false)} />}
      </main>
    );
  }
  return <Play key={gameId} game0={game} seed={seed} opp={opp} series={series} onGameOver={onGameOver} onNext={nextGame} onRestart={() => start(opp)} onChange={() => setGame(null)} onHome={() => go('home')} help={help} setHelp={setHelp} menu={menu} setMenu={setMenu} settings={settings} />;
}

interface PlayProps {
  game0: IState;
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
}


/** La scena con la rotazione a dito: lo stato dell'angolo vive qui, così a ogni fotogramma si ridisegna solo la scena. */
function TurnStage({ reduced, onFirstDrag, ...rest }: { reduced: boolean; onFirstDrag: () => void } & Omit<ComponentProps<typeof CampStage>, 'yawDeg' | 'stage'>) {
  const turn = useTurntable(reduced, onFirstDrag);
  return <CampStage {...rest} yawDeg={turn.yaw} yawRef={turn.yawRef} stage={{ ...turn.bind, 'data-testid': 'totem-stage', 'data-yaw': Math.round(turn.yaw * 10) / 10, 'data-dragging': turn.dragging ? 'true' : 'false' } as never} />;
}

function Play({ game0, seed, opp, series, onGameOver, onNext, onRestart, onChange, onHome, help, setHelp, menu, setMenu, settings }: PlayProps) {
  const [game, setGame] = useState<IState>(game0);
  const n = game0.o.length;
  /** Gli animali dalla base alla cima: l'aquila sta sempre in cima. */
  const order = useMemo(() => totemFor(n), [n]);
  const nameAt = (pos: number) => ANIMAL_NAMES_IT[order[pos]];
  const base0 = useMemo(() => range(0, n - 1), [n]);
  const human2 = opp === 4;
  const names = useMemo(() => (human2 ? ['Giocatore 1', 'Giocatore 2'] : ['Tu', BOT_NAMES[opp]]), [human2, opp]);
  const reduced = settings.reducedMotion ?? systemPrefersReducedMotion();
  const stepMs = stepDuration(settings) * 2.2;
  /** Unità di tempo (ms) e scala delle animazioni: nei test si riducono. */
  const base = testNumber('totem.secretBotDelay') ?? 1000;
  const k = reduced ? 0.02 : Math.max(0.04, base / 1000);

  // preparazione del totem: i blocchi cadono uno dopo l'altro (girati a caso), poi si mettono nella posizione di partenza
  const [phase, setPhase] = useState<'drop' | 'spin' | 'done'>(reduced ? 'done' : 'drop');
  const intro = phase !== 'done';
  const shown = phase === 'drop' ? game.o.map((x) => (x + 2) % 6) : game.o;
  const angles = useTweenedAngles(base0, shown, reduced ? 0 : stepMs);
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
  const botTurn = !game.over && !human2 && game.current === 1 ? true : false;
  const myTurn = !game.over && !botTurn && !intro;

  // interfaccia legata al turno: cambiando turno si azzera
  const [uiRaw, setUi] = useState<{ turn: number; sel: number | null; steps: number | null; intent: IMove | null }>({ turn: -1, sel: null, steps: null, intent: null });
  const ui = uiRaw.turn === game.turn ? uiRaw : { turn: game.turn, sel: null, steps: null, intent: null };
  const patch = (p: Partial<typeof ui>) => setUi({ ...ui, ...p, turn: game.turn });
  const [fx, setFx] = useState<SceneEffect[]>([]);
  const [caption, setCaption] = useState<{ text: string; key: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  /** Fine partita: prima l'animazione di vittoria, poi compare il risultato. */
  const [showEnd, setShowEnd] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const fxTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (reduced) return;
    const t1 = setTimeout(() => setPhase('spin'), 1900 * k);
    const t2 = setTimeout(() => setPhase('done'), 1900 * k + 1250);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [reduced, k]);
  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      if (fxTimer.current) clearTimeout(fxTimer.current);
    },
    [],
  );

  const commit = useCallback(
    (state: IState, m: IMove) => {
      const next = applyMove(state, m);
      const ev = next.log.at(-1)!;
      const g = groupInfo(state.o, m.pos);
      const who = names[ev.player];
      const glue = ev.gluedBelow && ev.gluedAbove ? ' e si incolla sopra e sotto' : ev.gluedBelow ? ' e si incolla al blocco sotto' : ev.gluedAbove ? ' e si incolla al blocco sopra' : '';
      const group = g.hi > g.lo ? ' (con i blocchi incollati)' : '';
      setCaption({ text: `${who} gira il ${ANIMAL_NAMES_IT[order[g.lo]]}${group} di ${steps(m.steps)}${glue}.`, key: next.turn });
      // nessun effetto sulla rotazione: solo quando due teste si incollano (onda di luce sul giunto) o la base si incolla al Fuoco
      const eff: SceneEffect[] = [];
      if (ev.gluedBelow) eff.push(g.lo === 0 ? { id: `${next.turn}-fire`, pos: 0, kind: 'fire' } : { id: `${next.turn}-below`, pos: g.lo - 1, kind: 'glue' });
      if (ev.gluedAbove) eff.push({ id: `${next.turn}-above`, pos: g.hi, kind: 'glue' });
      if (next.over && !eff.some((e) => e.kind === 'fire')) eff.push({ id: `${next.turn}-end`, pos: 0, kind: 'fire' });
      setFx(eff);
      if (fxTimer.current) clearTimeout(fxTimer.current);
      fxTimer.current = setTimeout(() => setFx([]), next.over ? 4200 : 2600);
      if (next.over) {
        onGameOver(next.winner as 0 | 1);
        timers.current.push(setTimeout(() => setShowEnd(true), Math.max(150, 3000 * k)));
      }
      setGame(next);
    },
    [names, onGameOver, k, order],
  );

  // il bot pensa, annuncia (blocco evidenziato, scatti che salgono), poi gira
  useEffect(() => {
    if (!botTurn || intro) return;
    const rng = createRng((seed ^ Math.imul(game.turn + 1, 0x9e3779b1)) >>> 0);
    const t1 = setTimeout(() => {
      const m = botMoveFor(game, opp, () => rng.next());
      setUi({ turn: game.turn, sel: null, steps: null, intent: m });
      timers.current.push(setTimeout(() => commit(game, m), base * 2.2));
    }, base * 2.4);
    return () => clearTimeout(t1);
  }, [botTurn, intro, game, opp, seed, commit, base]);

  const locked = locksFromOrientations(game.o);
  const sel = ui.sel;
  const info = sel === null ? null : groupInfo(game.o, sel);
  const intentInfo = ui.intent ? groupInfo(game.o, ui.intent.pos) : null;
  const active = info ?? intentInfo;
  const blocks: RenderBlock[] = useMemo(() => order.map((id, i) => ({ def: makeBlockDefinition(id), angle: angles[i], stackIndex: i })), [angles, order]);

  const onBlock = (pos: number) => {
    if (!myTurn) return;
    const g = groupInfo(game.o, pos);
    if (g.anchored || g.max === 0) {
      setNotice('Questo gruppo è incollato al Fuoco: non si muove più.');
      return;
    }
    const max = maxStepsFor(game, pos);
    setFx((prev) => [...prev.filter((e) => e.kind !== 'touch'), { id: `t-${Date.now()}`, pos, kind: 'touch' }]);
    if (sel === g.lo && ui.steps !== null) patch({ steps: (ui.steps % max) + 1 });
    else patch({ sel: g.lo, steps: 1 });
  };
  const rotate = () => {
    if (sel === null || ui.steps === null) return;
    commit(game, { pos: sel, steps: ui.steps });
  };

  const showWinner = game.over ? names[game.winner as 0 | 1] : '';
  const youWon = game.over && game.winner === 0 && !human2;
  const score = series.fmt === 'bo3' ? ` · ${series.wins[0]}–${series.wins[1]}` : '';

  return (
    <main className="mscreen" data-testid="incastro" data-turn={game.turn} data-over={game.over ? 'true' : 'false'} data-current={game.current} data-intro={intro ? 'true' : 'false'}>
      <TurnStage
        reduced={reduced}
        onFirstDrag={onFirstDrag}
        blocks={blocks}
        interactive={myTurn}
        onSelect={onBlock}
        selected={active ? range(active.lo, active.hi) : null}
        locked={locked}
        insetTop={146}
        insetBottom={0}
        effects={fx}
        intro={phase === 'drop' ? k : 0}
        victory={game.over}
        haloPos={active ? active.lo : null}
        overlay={(api) => {
          const place = (pos: number, h = 150) => {
            const r = api.blockRect(pos);
            return { left: Math.min(api.width - 168, r.left + r.width + 30), top: Math.min(api.height - h, Math.max(150, r.top - 6)) };
          };
          // i numeri stanno sul giunto a cui si riferiscono: in alto a destra (giallo) verso il blocco SOPRA, in basso a sinistra (azzurro) verso il blocco SOTTO
          const numbers = game.over || intro
            ? null
            : base0.map((i) => {
                const r = api.blockRect(i);
                const bodyH = (SLIM_DIMS.height / SPRITE_UNITS) * r.height;
                const bottom = r.top + r.height;
                const below = locked[i] ? null : ((i === 0 ? 0 : game.o[i - 1]) - game.o[i] + 6) % 6;
                const above = i < n - 1 && !locked[i + 1] ? (game.o[i + 1] - game.o[i] + 6) % 6 : null;
                return (
                  <span key={`n-${i}`}>
                    {below !== null && below > 0 && (
                      <span className={`mneed blue ${info && sel === i && ui.steps === below ? 'match' : ''}`} data-testid={`below-${i}`} data-n={below} aria-label={`${below} scatti per incollarsi al blocco sotto`} style={{ left: Math.max(2, r.left - 22), top: bottom - bodyH * 0.2 - 9, animationDelay: `${i * -0.45}s` }}>
                        {below}
                      </span>
                    )}
                    {above !== null && above > 0 && (
                      <span className={`mneed ${info && info.hi === i && ui.steps === above ? 'match' : ''}`} data-testid={`above-${i}`} data-n={above} aria-label={`${above} scatti per incollarsi al blocco sopra`} style={{ left: r.left + r.width + 6, top: bottom - bodyH + bodyH * 0.2 - 9, animationDelay: `${i * -0.45 + 0.7}s` }}>
                        {above}
                      </span>
                    )}
                  </span>
                );
              });
          let body = null;
          if (sel !== null && myTurn && ui.steps !== null && info) {
            const at = place(sel, 160);
            const st = ui.steps;
            const done = isFinished(turnGroup(game.o, { pos: sel, steps: st }));
            const max = maxStepsFor(game, sel);
            const glueTxt = st === info.below && st === info.above ? 'Si incolla sopra e sotto.' : st === info.below ? 'Si incolla al blocco sotto.' : st === info.above ? 'Si incolla al blocco sopra.' : '';
            const tip = done ? 'Chiude il totem: vinci!' : game.turn === 0 ? `Prima mossa: ${firstMoveText(n)}. ${glueTxt}`.trim() : glueTxt || `Mancano ${info.below - st} al sotto${info.above === Infinity ? '' : `, ${info.above - st} al sopra`}.`;
            body = (
              <div className="mcount" data-testid="step-bubble" style={{ ...at, width: 160 }}>
                <button type="button" className="mcount__badge" data-testid="step-badge" data-steps={st} data-max={max} aria-label={`Scatti: ${st}. Tocca per aumentare`} onClick={() => onBlock(sel)}>
                  <span>
                    {st}
                    <small>{st === 1 ? 'SCATTO' : 'SCATTI'}</small>
                  </span>
                </button>
                <p className="mcount__tip" data-testid="step-preview">
                  {tip}
                </p>
                <div className="mcount__row">
                  <MButton tone="gld" small onClick={rotate} data-testid="rotate-confirm" style={{ minHeight: 34, padding: '0 14px' }}>
                    Gira
                  </MButton>
                  <MButton small onClick={() => patch({ sel: null, steps: null })} data-testid="step-cancel" aria-label="Annulla" style={{ minHeight: 34, padding: '0 10px' }}>
                    ×
                  </MButton>
                </div>
              </div>
            );
          } else if (ui.intent && intentInfo) {
            const at = place(intentInfo.lo, 110);
            body = (
              <div className="mcount" data-testid="intent" style={{ ...at, width: 160 }}>
                <CountBadge target={ui.intent.steps} id={`${game.turn}`} />
                <p className="mcount__tip">{`${names[1]} gira il ${nameAt(intentInfo.lo)}…`}</p>
              </div>
            );
          }
          return (
            <>
              {numbers}
              {body}
            </>
          );
        }}
      />

      <div className="mtop">
        <MIconButton icon="home" label="Menu partita" onClick={() => setMenu(true)} data-testid="match-menu-btn" />
        <span className="mpill" data-testid="round-pill">
          {series.fmt === 'bo3' ? `Partita ${series.game} di 3${score}` : 'Partita singola'}
        </span>
        <MIconButton icon="book" label="Come si gioca" onClick={() => setHelp(true)} data-testid="incastro-help" />
      </div>

      {/* tutti i messaggi in una fascia sotto la barra, sopra il totem: non coprono mai le teste */}
      <div className="minfo">
        <div className="minfo__turn" data-testid="turn-label">
          {intro ? (
            <span>Si prepara il totem…</span>
          ) : game.over ? (
            <span>{youWon ? 'Hai incollato l’ultimo collegamento!' : `${showWinner} ha incollato l’ultimo collegamento`}</span>
          ) : (
            <>
              <SeatAvatar name={names[game.current]} seat={game.current} size={24} />
              <span>
                {game.current === 0 && !human2 ? 'Tocca a te' : `Tocca a ${names[game.current]}`}
                {botTurn && !ui.intent ? ' · pensa…' : ''}
              </span>
            </>
          )}
        </div>
        {!intro && game.turn === 0 && !game.over && !ui.intent && (
          <div className="minfo__msg" data-testid="first-rule">
            Prima mossa della partita: {firstMoveText(n)}.
          </div>
        )}
        {!intro && caption && !ui.intent && !game.over && (
          <div key={caption.key} className="minfo__msg" data-testid="caption" aria-live="polite">
            {caption.text}
          </div>
        )}
      </div>

      {dragHint && !intro && !game.over && (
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
            <MButton onClick={() => (setMenu(false), onChange())} data-testid="incastro-change">Cambia avversario</MButton>
            <MButton tone="pri" onClick={onHome} data-testid="leave">Esci</MButton>
          </div>
        </Modal>
      )}

      {game.over && showEnd && (
        <div className="mend mend--in" data-testid="incastro-end" role="dialog" aria-label="Fine partita">
          <div className="mend__in">
            <span className="mend__crown">
              <MIcon name="crown" size={52} />
            </span>
            {series.done ? (
              <>
                <h2 className="mend__h" data-testid="winner">
                  {series.fmt === 'single' ? (youWon ? 'Hai vinto!' : `Vince ${showWinner}!`) : series.wins[0] > series.wins[1] && !human2 ? `Hai vinto la serie ${series.wins[0]}–${series.wins[1]}!` : `${names[series.wins[0] > series.wins[1] ? 0 : 1]} vince la serie ${Math.max(...series.wins)}–${Math.min(...series.wins)}!`}
                </h2>
                <p className="mend__s">{series.fmt === 'single' ? (youWon ? "Hai incollato l'ultimo collegamento." : "Ha incollato l'ultimo collegamento.") : 'Chi arriva a due partite vince la serie.'}</p>
              </>
            ) : (
              <>
                <h2 className="mend__h" data-testid="winner">{youWon ? 'Partita tua!' : `Partita a ${showWinner}`}</h2>
                <p className="mend__s" data-testid="series-score">
                  Serie {series.wins[0]}–{series.wins[1]}. La partita {series.game + 1} la inizia {names[game.winner === 0 ? 1 : 0]}.
                </p>
              </>
            )}
            <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
              {series.done ? (
                <MButton tone="pri" onClick={onRestart} data-testid="rematch">Rivincita</MButton>
              ) : (
                <MButton tone="pri" onClick={onNext} data-testid="next-game">Prossima partita</MButton>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <MButton small onClick={onChange}>Cambia avversario</MButton>
                <MButton small onClick={onHome}>Home</MButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

/** Con gioco perfetto, quanti punti percentuali di partenze vince chi inizia con la regola della prima mossa, per altezza. */
const FIRST_WINS: Record<number, number> = { 3: 46, 4: 49, 5: 51, 6: 53 };
/** Blocchi già incollati ammessi in partenza: nessuno con 3 blocchi, al più uno con 4, al più due con 5 e 6. */
const GLUED_OK: Record<number, number> = { 3: 0, 4: 1, 5: 2, 6: 2 };

function HelpModal({ n, onClose }: { n: number; onClose: () => void }) {
  return (
    <Modal title="Come si gioca" onClose={onClose}>
      <div style={{ display: 'grid', gap: 8, textAlign: 'left' }} data-testid="incastro-rules">
        <p>
          <b>Chi incolla l'ultimo collegamento vince.</b> Due blocchi vicini che guardano nella stessa direzione si incollano per sempre. La base si incolla quando guarda il Fuoco.
        </p>
        <p>
          <b>La mossa.</b> Tocca un blocco: gira lui, con quelli già incollati a lui, in senso orario. Ogni tocco in più aggiunge uno scatto. I blocchi sopra e sotto restano fermi.
        </p>
        <p>
          <b>Il limite.</b> Ti fermi appena la testa si allinea con quella del vicino, sopra o sotto. I due numeri accanto a ogni blocco dicono quanti scatti mancano, e stanno sul giunto a cui si riferiscono: in basso a sinistra, in azzurro, per il blocco sotto; in alto a destra, in giallo, per il blocco sopra. Il massimo è il più piccolo dei due.
        </p>
        <p>
          <b>Guardare il totem.</b> Trascina il dito a destra o a sinistra per girare il paesaggio: il totem segue il dito e, rilasciando, si ferma su una faccia. Con la tastiera usa le frecce.
        </p>
        <p>
          <b>L'altezza.</b> Il totem può avere 3, 4, 5 o 6 blocchi, con l'aquila sempre in cima. Con meno blocchi la partita è più breve: 3 è una partita lampo, 6 è il totem intero.
        </p>
        <p>
          <b>La prima mossa.</b> Chi inizia gira {firstMoveText(n)}. Serve a togliere il vantaggio di chi apre: senza questa regola, da un totem casuale chi inizia vincerebbe quasi sempre con gioco perfetto (83–86%), con questa regola circa il {FIRST_WINS[n]}%.
        </p>
        <p>
          <b>Strategia.</b> Girare un blocco lo avvicina contemporaneamente a entrambi i vicini: chiudere un collegamento cambia i numeri degli altri. Non c'è una formula: conta guardare avanti.
        </p>
        <p>
          <b>Meglio di tre.</b> Vince la serie chi vince due partite. Chi perde una partita inizia la successiva. Ogni partita ha un totem nuovo. In alto vedi il punteggio della serie.
        </p>
        <h3 style={{ margin: '6px 0 0' }}>Setup manuale (gioco da tavolo)</h3>
        <ol data-testid="incastro-setup-rules" style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 4 }}>
          <li>Impila {n} blocchi sopra il Fuoco: l'aquila in cima, gli altri in un ordine qualsiasi.</li>
          <li>Per ogni blocco, dalla base alla cima, tira un dado ({n} dadi in tutto): il numero dice di quanti scatti, in senso orario, la testa è girata rispetto al Fuoco. Il 6 vale 0: la testa guarda il Fuoco.</li>
          <li>Se la base guarda il Fuoco, ritira il suo dado.</li>
          <li>Conta i blocchi che guardano nella stessa direzione di quello sotto: sono già incollati. {GLUED_OK[n] === 0 ? 'Se ce n\'è anche solo uno, ritira tutto il totem.' : `Se sono più di ${GLUED_OK[n] === 1 ? 'uno' : 'due'}, ritira tutto il totem.`}</li>
          <li>Tirate una moneta per decidere chi inizia. La prima mossa è di {firstMoveText(n)}.</li>
        </ol>
        <MButton tone="pri" onClick={onClose} data-testid="incastro-help-close">Ho capito</MButton>
      </div>
    </Modal>
  );
}
