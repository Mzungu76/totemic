/**
 * «Nim a incastro»: due giocatori (o una persona contro un bot) girano a turno un gruppo di blocchi; chi incolla
 * l'ultimo collegamento vince. Tutto è pubblico: niente segreti, quindi niente stanza/online per ora (la partita è locale).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ANIMAL_IDS } from '../../domain/model/constants';
import { makeBlockDefinition } from '../../domain/model/blocks';
import { createRng } from '../../domain/model/rng';
import { locksFromOrientations } from '../../domain/rules/kernel';
import { applyMove, BOT_NAMES, botMoveFor, createGame, groupInfo, isFinished, maxStepsFor, turnGroup, type IMove, type IState } from '../../domain/interlock/model';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { Modal } from '../../components/Modal';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import type { SceneActor, SceneEffect } from '../../rendering/scene/CampScene';
import { readJSON, writeJSON } from '../../services/localStorage';
import { stepDuration, systemPrefersReducedMotion } from '../../services/settings';
import { useOrbit } from '../game/useOrbit';
import { CountBadge, useTweenedAngles } from '../secret/MatchScreen';
import { animalName, MButton, MIcon, MIconButton, SeatAvatar } from '../secret/ui';
import { PlayerTag, ShamanFigure, shamanBox } from './Shaman';

/** Avversario: 0–3 = bot (Facile…Maestro), 4 = un'altra persona sullo stesso telefono. */
const OPP_KEY = 'totem.incastro.opp.v1';
const OPPONENTS = [
  { name: 'Facile', hint: 'Guarda 1 mossa avanti' },
  { name: 'Medio', hint: 'Guarda 3 mosse avanti' },
  { name: 'Difficile', hint: 'Guarda 5 mosse avanti' },
  { name: 'Maestro', hint: 'Non sbaglia mai' },
  { name: 'Due persone', hint: 'Si passa il telefono' },
] as const;
const BASE = Array.from({ length: 6 }, (_, i) => i);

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
  const [fmt, setFmt] = useState<Fmt>(() => (readJSON<string>(FMT_KEY, 'bo3') === 'single' ? 'single' : 'bo3'));
  const [series, setSeries] = useState<Series>(() => NEW_SERIES('bo3'));
  const [help, setHelp] = useState(false);
  const [menu, setMenu] = useState(false);

  const beginGame = (sr: Series) => {
    const s = testNumber('totem.secretSeed') ?? (Math.random() * 2 ** 32) >>> 0;
    setSeed(s);
    setGameId((n) => n + 1);
    setGame(createGame(s, sr.loser ?? undefined));
  };
  /** Nuova serie (o partita singola). */
  const start = (nextOpp = opp) => {
    const sr = NEW_SERIES(fmt);
    setSeries(sr);
    setOpp(nextOpp);
    writeJSON(OPP_KEY, nextOpp);
    writeJSON(FMT_KEY, fmt);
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
              Totem casuale · la prima mossa è di un solo scatto.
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
        {help && <HelpModal onClose={() => setHelp(false)} />}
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

function Play({ game0, seed, opp, series, onGameOver, onNext, onRestart, onChange, onHome, help, setHelp, menu, setMenu, settings }: PlayProps) {
  const [game, setGame] = useState<IState>(game0);
  const human2 = opp === 4;
  const names = useMemo(() => (human2 ? ['Giocatore 1', 'Giocatore 2'] : ['Tu', BOT_NAMES[opp]]), [human2, opp]);
  const reduced = settings.reducedMotion ?? systemPrefersReducedMotion();
  const stepMs = stepDuration(settings) * 2.2;
  const angles = useTweenedAngles(BASE, game.o, reduced ? 0 : stepMs);
  const orbit = useOrbit(reduced, { yawDeg: 0, pitchDeg: 0 });
  const botTurn = !game.over && !human2 && game.current === 1 ? true : false;
  const myTurn = !game.over && !botTurn;

  // interfaccia legata al turno: cambiando turno si azzera
  const [uiRaw, setUi] = useState<{ turn: number; sel: number | null; steps: number | null; intent: IMove | null }>({ turn: -1, sel: null, steps: null, intent: null });
  const ui = uiRaw.turn === game.turn ? uiRaw : { turn: game.turn, sel: null, steps: null, intent: null };
  const patch = (p: Partial<typeof ui>) => setUi({ ...ui, ...p, turn: game.turn });
  const [fx, setFx] = useState<SceneEffect[]>([]);
  /** Ultimo allineamento: quale sciamano lo ha fatto e quando (per la luce sullo sciamano). */
  const [flash, setFlash] = useState<{ player: 0 | 1; id: number }>({ player: 0, id: 0 });
  const [caption, setCaption] = useState<{ text: string; key: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const fxTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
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
      setCaption({ text: `${who} gira il ${animalName(g.lo)}${group} di ${steps(m.steps)}${glue}.`, key: next.turn });
      // niente effetti sulla rotazione: solo quando una testa si allinea (sulle due teste che si incollano e sullo sciamano)
      const eff: SceneEffect[] = [];
      if (ev.gluedBelow) [g.lo, g.lo - 1].filter((p) => p >= 0).forEach((p) => eff.push({ id: `${next.turn}-b-${p}`, pos: p, kind: 'align' }));
      if (ev.gluedAbove) [g.hi, g.hi + 1].forEach((p) => eff.push({ id: `${next.turn}-a-${p}`, pos: p, kind: 'align' }));
      setFx(eff);
      if (eff.length) setFlash({ player: ev.player, id: next.turn });
      if (fxTimer.current) clearTimeout(fxTimer.current);
      fxTimer.current = setTimeout(() => setFx([]), 2600);
      if (next.over) onGameOver(next.winner as 0 | 1);
      setGame(next);
    },
    [names, onGameOver],
  );

  // il bot pensa, annuncia (blocco evidenziato, scatti che salgono), poi gira
  useEffect(() => {
    if (!botTurn) return;
    const base = testNumber('totem.secretBotDelay') ?? 1000;
    const rng = createRng((seed ^ Math.imul(game.turn + 1, 0x9e3779b1)) >>> 0);
    const t1 = setTimeout(() => {
      const m = botMoveFor(game, opp, () => rng.next());
      setUi({ turn: game.turn, sel: null, steps: null, intent: m });
      timers.current.push(setTimeout(() => commit(game, m), base * 2.2));
    }, base * 2.4);
    return () => clearTimeout(t1);
  }, [botTurn, game, opp, seed, commit]);

  const locked = locksFromOrientations(game.o);
  const sel = ui.sel;
  const info = sel === null ? null : groupInfo(game.o, sel);
  const intentInfo = ui.intent ? groupInfo(game.o, ui.intent.pos) : null;
  const blocks: RenderBlock[] = useMemo(() => ANIMAL_IDS.map((id, i) => ({ def: makeBlockDefinition(id), angle: angles[i], stackIndex: i })), [angles]);

  const onBlock = (pos: number) => {
    if (!myTurn) return;
    const g = groupInfo(game.o, pos);
    if (g.anchored || g.max === 0) {
      setNotice('Questo gruppo è incollato al Fuoco: non si muove più.');
      return;
    }
    const max = maxStepsFor(game, pos);
    if (sel === g.lo && ui.steps !== null) patch({ steps: (ui.steps % max) + 1 });
    else patch({ sel: g.lo, steps: 1 });
  };
  const rotate = () => {
    if (sel === null || ui.steps === null) return;
    commit(game, { pos: sel, steps: ui.steps });
  };

  // due sciamani nel campo, ai lati del totem (dietro, in diagonale: si vedono di tre quarti), che guardano il totem
  const actors: SceneActor[] = [0, 1].map((p) => {
    const th = ((p === 0 ? 240 : 120) * Math.PI) / 180;
    const box = shamanBox(p === 0 ? 'a' : 'b');
    return {
      id: `shaman-${p}`,
      x: 178 * Math.sin(th),
      z: 178 * Math.cos(th),
      ...box,
      render: (view) => <ShamanFigure look={p === 0 ? 'a' : 'b'} casting={!game.over && game.current === p} pos={view.pos} flash={flash.player === p ? flash.id + 1 : 0} testId={`shaman-${p}`} />,
    };
  });

  const showWinner = game.over ? names[game.winner as 0 | 1] : '';
  const youWon = game.over && game.winner === 0 && !human2;

  return (
    <main className="mscreen" data-testid="incastro" data-turn={game.turn} data-over={game.over ? 'true' : 'false'} data-current={game.current}>
      <CampStage
        blocks={blocks}
        yawDeg={orbit.cam.yawDeg}
        onTurn={(d) => orbit.nudge(d * 60)}
        interactive={myTurn}
        onSelect={onBlock}
        selected={sel}
        locked={locked}
        insetTop={96}
        insetBottom={0}
        effects={fx}
        haloPos={sel ?? intentInfo?.lo ?? null}
        actors={actors}
        overlay={(api) => {
          const place = (pos: number, h = 150) => {
            const r = api.blockRect(pos);
            return { left: Math.min(api.width - 168, r.left + r.width + 30), top: Math.min(api.height - h, Math.max(92, r.top - 6)) };
          };
          const numbers = game.over
            ? null
            : BASE.map((i) => {
                const r = api.blockRect(i);
                const below = locked[i] ? null : ((i === 0 ? 0 : game.o[i - 1]) - game.o[i] + 6) % 6;
                const above = i < 5 && !locked[i + 1] ? (game.o[i + 1] - game.o[i] + 6) % 6 : null;
                return (
                  <span key={`n-${i}`}>
                    {below !== null && below > 0 && (
                      <span className={`mneed blue ${info && sel === i && ui.steps === below ? 'match' : ''}`} data-testid={`below-${i}`} data-n={below} aria-label={`${below} scatti per incollarsi al blocco sotto`} style={{ left: Math.max(2, r.left - 26), top: r.top + r.height * 0.4, animationDelay: `${i * -0.45}s` }}>
                        <Tip dir="down" />
                        {below}
                      </span>
                    )}
                    {above !== null && above > 0 && (
                      <span className={`mneed ${info && info.hi === i && ui.steps === above ? 'match' : ''}`} data-testid={`above-${i}`} data-n={above} aria-label={`${above} scatti per incollarsi al blocco sopra`} style={{ left: r.left + r.width + 4, top: r.top + r.height * 0.4, animationDelay: `${i * -0.45 + 0.7}s` }}>
                        <Tip dir="up" />
                        {above}
                      </span>
                    )}
                  </span>
                );
              });
          let body = null;
          if (sel !== null && myTurn && ui.steps !== null && info) {
            const at = place(sel, 160);
            const s = ui.steps;
            const done = isFinished(turnGroup(game.o, { pos: sel, steps: s }));
            const max = maxStepsFor(game, sel);
            const tip = game.turn === 0
              ? `Prima mossa: un solo scatto. ${s === info.below ? 'Si incolla al blocco sotto.' : s === info.above ? 'Si incolla al blocco sopra.' : ''}`.trim()
              : done
              ? 'Chiude il totem: vinci!'
              : s === info.below && s === info.above
                ? 'Si incolla sopra e sotto.'
                : s === info.below
                  ? 'Si incolla al blocco sotto.'
                  : s === info.above
                    ? 'Si incolla al blocco sopra.'
                    : `Mancano ${info.below - s} al sotto${info.above === Infinity ? '' : `, ${info.above - s} al sopra`}.`;
            body = (
              <div className="mcount" data-testid="step-bubble" style={{ ...at, width: 160 }}>
                <button type="button" className="mcount__badge" data-testid="step-badge" data-steps={s} data-max={max} aria-label={`Scatti: ${s}. Tocca per aumentare`} onClick={() => onBlock(sel)}>
                  <span>
                    {s}
                    <small>{s === 1 ? 'SCATTO' : 'SCATTI'}</small>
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
                <p className="mcount__tip">{`${names[1]} gira il ${animalName(intentInfo.lo)}…`}</p>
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
          {series.fmt === 'bo3' ? `Partita ${series.game} di 3` : `Nim a incastro · mossa ${game.turn + 1}`}
        </span>
        <MIconButton icon="book" label="Come si gioca" onClick={() => setHelp(true)} data-testid="incastro-help" />
      </div>

      <div className="mturn" data-testid="turn-label">
        {game.over ? (
          <span>Partita finita</span>
        ) : (
          <>
            <SeatAvatar name={names[game.current]} seat={game.current} size={26} />
            <span>
              {myTurn && !human2 ? 'Tocca a te' : `Tocca a ${names[game.current]}`}
              {botTurn && !ui.intent ? ' · pensa…' : ''}
            </span>
          </>
        )}
      </div>

      {[0, 1].map((p) => (
        <PlayerTag key={p} look={p === 0 ? 'a' : 'b'} name={names[p]} casting={!game.over && game.current === p} wins={series.wins[p]} needed={series.fmt === 'bo3' ? 2 : null} testId={`tag-${p}`} />
      ))}

      {game.turn === 0 && !game.over && !ui.intent && (
        <div className="mcaption" data-testid="first-rule" style={{ animation: 'none', opacity: 1 }}>
          Prima mossa della partita: un solo scatto.
        </div>
      )}
      {caption && !ui.intent && (
        <div key={caption.key} className="mcaption" data-testid="caption" aria-live="polite">
          {caption.text}
        </div>
      )}

      {notice && (
        <Modal title="Gruppo fermo" onClose={() => setNotice(null)}>
          <p>{notice}</p>
          <MButton tone="pri" onClick={() => setNotice(null)}>Ok</MButton>
        </Modal>
      )}
      {help && <HelpModal onClose={() => setHelp(false)} />}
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

      {game.over && (
        <div className="mend" data-testid="incastro-end" role="dialog" aria-label="Fine partita">
          <div className="mend__in">
            <MIcon name="crown" size={44} />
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

/** Punta attaccata al numero, con un lampo di energia dentro: verso l'alto = blocco sopra (giallo), verso il basso = blocco sotto (azzurro). */
function Tip({ dir }: { dir: 'up' | 'down' }) {
  return (
    <svg className={`mneed__tip ${dir}`} viewBox="0 0 24 40" aria-hidden>
      <path d="M2 38 C 5 26 9 12 12 2 C 15 12 19 26 22 38 Z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <path className="mneed__zig" d="M12 35 L8 27 L15 22 L9 15 L13 9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function HelpModal({ onClose }: { onClose: () => void }) {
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
          <b>Il limite.</b> Ti fermi appena la testa si allinea con quella del vicino, sopra o sotto. I due numeri accanto a ogni blocco dicono quanti scatti mancano: l'azzurro (a sinistra) per il blocco sotto, il giallo (a destra) per il blocco sopra. La punta del numero indica dove guarda: verso l'alto il blocco sopra, verso il basso il blocco sotto. Il massimo è il più piccolo dei due.
        </p>
        <p>
          <b>La prima mossa.</b> Chi inizia gira di <b>un solo scatto</b>. Serve a togliere il vantaggio di chi apre: senza questa regola, da un totem casuale chi inizia vincerebbe quasi sempre con gioco perfetto (86%), con questa regola il 53%.
        </p>
        <p>
          <b>Strategia.</b> Girare un blocco lo avvicina contemporaneamente a entrambi i vicini: chiudere un collegamento cambia i numeri degli altri. Non c'è una formula: conta guardare avanti.
        </p>
        <p>
          <b>Meglio di tre.</b> Vince la serie chi vince due partite. Chi perde una partita inizia la successiva. Ogni partita ha un totem nuovo. I puntini sotto gli sciamani contano le partite vinte.
        </p>
        <h3 style={{ margin: '6px 0 0' }}>Setup manuale (gioco da tavolo)</h3>
        <ol data-testid="incastro-setup-rules" style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 4 }}>
          <li>Impila i sei blocchi in un ordine qualsiasi sopra il Fuoco.</li>
          <li>Per ogni blocco, dalla base alla cima, tira un dado: il numero dice di quanti scatti, in senso orario, la testa è girata rispetto al Fuoco. Il 6 vale 0: la testa guarda il Fuoco.</li>
          <li>Se la base guarda il Fuoco, ritira il suo dado.</li>
          <li>Conta i blocchi che guardano nella stessa direzione di quello sotto: sono già incollati. Se sono più di due, ritira tutto il totem.</li>
          <li>Tirate una moneta per decidere chi inizia. La prima mossa è di un solo scatto.</li>
        </ol>
        <MButton tone="pri" onClick={onClose} data-testid="incastro-help-close">Ho capito</MButton>
      </div>
    </Modal>
  );
}
