/**
 * La partita. Disegna solo ciò che la stanza gli manda (RoomView): non conosce le identità degli altri.
 * Funziona allo stesso modo con bot locali e, in futuro, con una stanza online.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ANIMAL_IDS } from '../../domain/model/constants';
import { makeBlockDefinition } from '../../domain/model/blocks';
import { groupBounds } from '../../domain/rules/kernel';
import { legalFromView, rotationGains, roundsFor, type PublicEvent, type SAction } from '../../domain/secret/model';
import type { RoomView } from '../../online/protocol';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { Modal } from '../../components/Modal';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import type { SceneEffect } from '../../rendering/scene/CampScene';
import { stepDuration, systemPrefersReducedMotion } from '../../services/settings';
import { useOrbit } from '../game/useOrbit';
import { currentMatch, endMatch, loadSetup, startMatch } from './matchStore';
import { HeadImg, MButton, MIcon, MIconButton, SeatAvatar, animalName } from './ui';
import { useViews } from './useMatch';

export function MatchScreen() {
  const { go } = useApp();
  const match = currentMatch();
  if (!match) {
    return (
      <main className="mscreen" data-testid="match-empty" style={{ display: 'grid', placeItems: 'center', color: '#fff' }}>
        <div style={{ display: 'grid', gap: 12, textAlign: 'center' }}>
          <p>Nessuna partita in corso.</p>
          <MButton tone="pri" onClick={() => go('newmatch')}>
            Nuova partita
          </MButton>
        </div>
      </main>
    );
  }
  return <Match />;
}

/** Orientamenti «morbidi» per testa: durante una rotazione scorrono scatto dopo scatto. */
export function useTweenedAngles(order: number[], o: number[], stepMs: number): number[] {
  const target = useMemo(() => {
    const t = new Array<number>(6).fill(0);
    order.forEach((h, pos) => (t[h] = o[pos]));
    return t;
  }, [order, o]);
  const [angles, setAngles] = useState<number[]>(target);
  const cur = useRef<number[]>(target);
  const raf = useRef(0);
  useEffect(() => {
    cancelAnimationFrame(raf.current);
    const from = cur.current;
    const delta = target.map((t, h) => (((t - from[h]) % 6) + 6) % 6);
    const maxSteps = Math.max(...delta);
    if (stepMs === 0 || maxSteps < 0.01) {
      cur.current = target;
      setAngles(target);
      return;
    }
    const dur = Math.min(3000, maxSteps * stepMs);
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const next = from.map((f, h) => f + delta[h] * e);
      cur.current = k >= 1 ? target : next;
      setAngles(cur.current);
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, stepMs]);
  return angles;
}

function describe(e: PublicEvent, v: RoomView): string {
  const who = e.player >= 0 ? v.seats[e.player].name : '';
  const a = e.action;
  if (e.player < 0) return 'Fine dei round: inizia il finale, niente più accuse.';
  if (a.kind === 'rotate') {
    const sc = e.scored.map((s) => `${animalName(s.head)} +${s.points}`).join(' · ');
    return v.game.phase === 'final' && !e.scored.length ? `${who} gira un blocco` : `${who} ruota${sc ? ` · ${sc}` : ''}`;
  }
  if (a.kind === 'swap') return `${who} scambia due blocchi`;
  if (a.kind === 'bet') return `${who} ${who === 'Tu' ? 'hai' : 'ha'} puntato su una testa · vale ${Math.max(1, v.game.rules.freeRounds - v.game.betRound[e.player])}`;
  if (a.kind === 'accuseHead' && e.accusation) {
    const names = (e.accusation.eliminatedAll ?? []).map((p) => v.seats[p].name);
    return e.accusation.correct
      ? `${who} accusa il ${animalName(a.head)}: ${joinIt(names)} ${names.length > 1 ? 'erano' : 'era'} su quella testa ${names.length > 1 ? 'e sono fuori' : 'ed è fuori'}. La testa esce dal totem.`
      : `${who} accusa il ${animalName(a.head)}, ma nessuno ci aveva puntato: ${who} è fuori.`;
  }
    if (a.kind === 'accuse' && e.accusation) {
    const t = v.seats[a.target].name;
    return e.accusation.correct ? `${who} accusa ${t}: era il ${animalName(a.head)}. ${t} è fuori.` : `${who} accusa ${t}, ma sbaglia: ${who} è fuori.`;
  }
  return '';
}

type Sheet = null | 'accuse' | 'menu';

function Match() {
  const { go, back, settings } = useApp();
  const match = currentMatch()!;
  const { conn, humans } = match;
  const views = useViews(conn);
  const hot = humans.length > 1;

  const anyView = views.get(humans[0])!;
  const cur = anyView.game.current;
  const shownSeat = humans.includes(cur) ? cur : humans[0];
  const view = views.get(shownSeat)!;
  const game = view.game;
  const over = view.over;
  const myTurn = !over && humans.includes(cur) && game.alive[cur];
  const final = game.phase === 'final';

  const reduced = settings.reducedMotion ?? systemPrefersReducedMotion();
  const stepMs = stepDuration(settings);
  const moveStep = stepMs * 2.2; // rotazioni lente: si deve capire cosa si muove
  const angles = useTweenedAngles(game.order, game.o, reduced ? 0 : moveStep);
  const orbit = useOrbit(reduced, { yawDeg: 0, pitchDeg: 0 });

  // Stato dell'interfaccia legato al turno: cambiando turno (o stato di gioco) torna ai valori iniziali.
  interface Ui {
    key: string;
    sel: number | null;
    steps: number | null;
    sheet: 'accuse' | null;
    /** Scommessa: conferma in corso (puntare o accusare la testa scelta). */
    ask: 'bet' | 'accuse' | null;
  }
  const turnKey = `${cur}:${view.seq}`;
  const [uiRaw, setUi] = useState<Ui>({ key: '', sel: null, steps: null, sheet: null, ask: null });
  const ui: Ui = uiRaw.key === turnKey ? uiRaw : { key: turnKey, sel: null, steps: null, sheet: null, ask: null };
  const patch = (p: Partial<Ui>) => setUi({ ...ui, ...p, key: turnKey });
  const { sel, steps, ask } = ui;
  const bet = game.rules.mode === 'bet';
  const [menuOpen, setMenuOpen] = useState(false);
  const sheet: Sheet = menuOpen ? 'menu' : ui.sheet;
  const setSheet = (v: Sheet) => {
    setMenuOpen(v === 'menu');
    patch({ sheet: v === 'menu' ? ui.sheet : v });
  };
  const [ack, setAck] = useState('');
  const [peek, setPeek] = useState(false);
  const [caption, setCaption] = useState<{ text: string; key: number } | null>(null);
  const [floats, setFloats] = useState<Record<number, number>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [fx, setFx] = useState<SceneEffect[]>([]);
  const [boom, setBoom] = useState<number | null>(null);
  const seen = useRef(view.seq);

  // Eventi nuovi: didascalia, effetti sulle teste mosse, punti che salgono, esito delle accuse.
  useEffect(() => {
    if (view.seq === seen.current) return;
    const fresh = game.log.slice(seen.current >= 0 ? Math.max(0, game.log.length - (view.seq - seen.current)) : 0);
    seen.current = view.seq;
    const last = fresh.at(-1);
    if (!last) return;
    const text = describe(last, view);
    if (text) setCaption({ text, key: view.seq });
    const timers: ReturnType<typeof setTimeout>[] = [];
    const rot = [...fresh].reverse().find((e) => e.action.kind === 'rotate');
    const swap = [...fresh].reverse().find((e) => e.action.kind === 'swap');
    // le teste che girano: effetto subito; i punti esplodono quando la rotazione si ferma
    const moveMs = rot && rot.action.kind === 'rotate' && !reduced ? Math.min(3000, rot.action.steps * moveStep) : 0;
    const now: SceneEffect[] = [];
    if (rot && rot.action.kind === 'rotate') for (let pos = rot.action.pos; pos < 6; pos++) now.push({ id: `${view.seq}-m-${pos}`, pos, kind: 'moved' });
    if (swap && swap.action.kind === 'swap') for (const pos of [swap.action.pos, swap.action.pos + 1]) now.push({ id: `${view.seq}-s-${pos}`, pos, kind: 'swap' });
    setFx(now);
    const sc: Record<number, number> = {};
    for (const e of fresh) for (const sco of e.scored) sc[sco.head] = (sc[sco.head] ?? 0) + sco.points;
    timers.push(
      setTimeout(() => {
        setFloats(sc);
        setFx((prev) => [...prev, ...Object.entries(sc).map(([h, pts]) => ({ id: `${view.seq}-p-${h}`, pos: game.order.indexOf(Number(h)), kind: 'score' as const, points: pts }))]);
      }, moveMs),
      setTimeout(() => (setFloats({}), setFx([])), moveMs + 2600),
    );
    const acc = fresh.find((e) => e.accusation);
    if (acc?.accusation) {
      const dead = acc.accusation.eliminated;
      setBoom(view.reveal ? view.reveal[dead] : acc.action.kind === 'accuse' && acc.accusation.correct ? acc.action.head : null);
      timers.push(setTimeout(() => setBoom(null), 1400));
      if (humans.includes(acc.player)) setNotice(describe(acc, view));
    }
    return () => timers.forEach(clearTimeout);
  }, [view, game.log, game.order, humans, reduced, moveStep]);

  const legal = useMemo(() => (myTurn ? legalFromView(game) : []), [myTurn, game]);
  const act = useCallback(
    async (a: SAction) => {
      const r = await conn.act(shownSeat, a);
      if (!r.ok) setNotice('Azione non permessa. Riprova.');
      return r.ok;
    },
    [conn, shownSeat],
  );

  const handoff = hot && myTurn && ack !== `${view.seq}:${cur}`;

  const blocks: RenderBlock[] = useMemo(
    () => game.order.map((head, pos) => ({ def: makeBlockDefinition(ANIMAL_IDS[head]), angle: angles[head], stackIndex: pos })),
    [game.order, angles],
  );

  const canSwapAt = (pos: number) => legal.some((a) => a.kind === 'swap' && a.pos === pos);

  /** Posizione che ruota davvero scegliendo il blocco `pos` (nel finale è il più basso del suo gruppo). */
  const rotPosFor = (pos: number) => (final ? groupBounds(game.locked, pos)[0] : pos);
  /** Scatti ammessi scegliendo il blocco `pos`. */
  const stepsFor = (pos: number) => legal.filter((a) => a.kind === 'rotate' && a.pos === rotPosFor(pos)).map((a) => (a as { steps: number }).steps);
  const allowedSteps = sel === null ? [] : stepsFor(sel);
  const rotPos = sel === null ? null : rotPosFor(sel);

  const preview = useMemo(() => {
    if (rotPos === null || steps === null || final) return [] as { head: number; pts: number }[];
    return rotationGains(game, rotPos, steps)
      .map((pts, head) => ({ head, pts }))
      .filter((x) => x.pts > 0);
  }, [rotPos, steps, final, game]);

  /** Tocco su una testa: la sceglie; ogni tocco in più aumenta gli scatti (dopo l'ultimo si riparte da 1). */
  const onBlock = (pos: number) => {
    if (!myTurn) return;
    const list = stepsFor(pos);
    if (!list.length) return;
    setFx((prev) => [...prev.filter((e) => e.kind !== 'touch'), { id: `t-${Date.now()}`, pos, kind: 'touch' }]);
    if (sel === pos && steps !== null) patch({ steps: list[(list.indexOf(steps) + 1) % list.length] });
    else patch({ sel: pos, steps: list[0], ask: null });
  };

  const confirmRotate = async () => {
    if (rotPos === null || steps === null) return;
    const ok = await act({ kind: 'rotate', pos: rotPos, steps });
    if (ok) patch({ sel: null, steps: null });
  };

  // Mossa annunciata da un bot (se c'è): si vede quale blocco userà e quanti scatti.
  const intent = view.intent && !over && view.intent.seat !== shownSeat ? view.intent : null;
  const intentPos = intent && intent.action.kind === 'rotate' ? (final ? intent.action.pos : intent.action.pos) : intent && intent.action.kind === 'swap' ? intent.action.pos : null;
  const intentName = intent ? view.seats[intent.seat].name : '';

  const rounds = game.rules.freeRounds || roundsFor(game.players);
  const roundNo = Math.min(game.round + 1, rounds);
  const myHead = game.myHead;
  const out = new Set(game.revealed.filter((h) => h >= 0));
  const showMine = !hot || peek;
  const curName = view.seats[cur]?.name ?? '';
  const botThinking = !over && !myTurn && view.seats[cur]?.kind === 'bot';

  const restart = () => {
    const setup = loadSetup();
    startMatch(setup);
    go(setup.mode === 'bet' ? 'match' : 'deal');
  };

  const chips = Array.from({ length: game.order.length }, (_, pos) => pos).map((pos) => {
    const head = game.order[pos];
    return { pos, head, pts: game.points[head], mine: head === myHead && showMine, out: !bet && out.has(head), hot: floats[head], boom: boom === head };
  });

  return (
    <main className="mscreen" data-testid="match" data-phase={game.phase} data-over={over ? 'true' : 'false'} data-turn={cur} data-round={game.round} data-seq={view.seq}>
      <CampStage
        blocks={blocks}
        yawDeg={orbit.cam.yawDeg}
        onTurn={(d) => orbit.nudge(d * 60)}
        interactive={myTurn && !handoff && !sheet}
        onSelect={onBlock}
        selected={sel}
        locked={final ? game.locked : undefined}
        insetTop={96}
        insetBottom={0}
        effects={fx}
        haloPos={sel !== null && myTurn ? sel : intentPos}
        overlay={(api) => {
          const place = (pos: number, h = 150) => {
            const r = api.blockRect(pos);
            return { left: Math.min(api.width - 168, r.left + r.width + 30), top: Math.min(api.height - h, Math.max(92, r.top - 6)) };
          };
          const marks = chips.map((c) => {
            const r = api.blockRect(c.pos);
            return (
              <span key={`pts-${c.pos}`} className={`mpts ${c.mine ? 'me' : ''} ${c.out ? 'out' : ''} ${c.hot ? 'hot' : ''} ${c.boom ? 'boom' : ''}`} data-testid={`chip-${c.head}`} data-points={c.pts} data-mine={c.mine ? 'true' : 'false'} aria-label={`${animalName(c.head)}: ${c.pts} punti`} style={{ left: r.left + r.width + 4, top: r.top + r.height * 0.4 }}>
                {c.hot ? <span className="mfloat">+{c.hot}</span> : null}
                {c.pts}
              </span>
            );
          });
          const need = !final && !over ? Array.from({ length: game.order.length }, (_, pos) => {
            const r = api.blockRect(pos);
            const n = (6 - game.o[pos]) % 6;
            return (
              <span key={`need-${pos}`} className={`mneed ${n === 0 ? 'zero' : ''} ${sel === pos && steps === n ? 'match' : ''}`} data-testid={`need-${pos}`} data-need={n} aria-label={n === 0 ? 'Già rivolta al fuoco' : `${n} scatti per arrivare al fuoco`} style={{ left: Math.max(2, r.left - 26), top: r.top + r.height * 0.4, animationDelay: `${pos * -0.45}s` }}>
                {n === 0 ? '★' : n}
              </span>
            );
          }) : null;
          const body = (() => {
            if (sel !== null && myTurn && steps !== null) {
              const at = place(sel, final ? 130 : 214);
              return (
                <div className="mcount" data-testid="step-bubble" style={{ ...at, width: 160 }}>
                  <button type="button" className="mcount__badge" data-testid="step-badge" data-steps={steps} aria-label={`Scatti: ${steps}. Tocca per aumentare`} onClick={() => onBlock(sel)}>
                    <span>
                      {steps}
                      <small>{steps === 1 ? 'SCATTO' : 'SCATTI'}</small>
                    </span>
                  </button>
                  {bet && ask ? (
                    <>
                      <p className="mcount__tip" data-testid="ask-text">
                        {ask === 'bet'
                          ? `Punti sul ${animalName(game.order[sel])}? Vale ${Math.max(1, game.rules.freeRounds - game.round)}. Resta segreto.`
                          : `Accusi il ${animalName(game.order[sel])}? Se nessuno ci ha puntato esci tu.`}
                      </p>
                      <div className="mcount__row">
                        <MButton
                          tone={ask === 'bet' ? 'gld' : 'pri'}
                          small
                          onClick={() => void act(ask === 'bet' ? { kind: 'bet', head: game.order[sel] } : { kind: 'accuseHead', head: game.order[sel] })}
                          data-testid="ask-confirm"
                          style={{ minHeight: 34, padding: '0 14px' }}
                        >
                          {ask === 'bet' ? 'Punta' : 'Accusa'}
                        </MButton>
                        <MButton small onClick={() => patch({ ask: null })} data-testid="ask-cancel" aria-label="Indietro" style={{ minHeight: 34, padding: '0 10px' }}>
                          ×
                        </MButton>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="mcount__tip" data-testid="step-preview">
                        {final ? (steps === allowedSteps.at(-1) ? 'Chiude il collegamento.' : `Mancano ${allowedSteps.at(-1)! - steps} scatti.`) : preview.length ? `Si fermano al fuoco: ${preview.map((p) => `${animalName(p.head)} +${p.pts}`).join(', ')}` : 'Nessuna testa si ferma al fuoco.'}
                      </p>
                      <div className="mcount__row">
                        <MButton tone="gld" small onClick={() => void confirmRotate()} data-testid="rotate-confirm" style={{ minHeight: 34, padding: '0 14px' }}>
                          Ruota
                        </MButton>
                        <MButton small onClick={() => patch({ sel: null, steps: null })} data-testid="step-cancel" aria-label="Annulla" style={{ minHeight: 34, padding: '0 10px' }}>
                          ×
                        </MButton>
                      </div>
                      {!final && (
                        <div className="mcount__row">
                          {bet && legal.some((a) => a.kind === 'bet' && a.head === game.order[sel]) && (
                            <MButton small tone="tea" onClick={() => patch({ ask: 'bet' })} data-testid="act-bet" style={{ minHeight: 30, padding: '0 8px', fontSize: '.72rem' }}>
                              Punta
                            </MButton>
                          )}
                          {sel < game.order.length - 1 && canSwapAt(sel) && (
                            <MButton small onClick={() => void act({ kind: 'swap', pos: sel })} data-testid="act-swap-up" aria-label="Scambia con la testa sopra" style={{ minHeight: 30, padding: '0 8px', fontSize: '.72rem' }}>
                              ⇅ sopra
                            </MButton>
                          )}
                          {sel > 0 && canSwapAt(sel - 1) && (
                            <MButton small onClick={() => void act({ kind: 'swap', pos: sel - 1 })} data-testid="act-swap-down" aria-label="Scambia con la testa sotto" style={{ minHeight: 30, padding: '0 8px', fontSize: '.72rem' }}>
                              ⇅ sotto
                            </MButton>
                          )}
                          {bet
                            ? legal.some((a) => a.kind === 'accuseHead' && a.head === game.order[sel]) && (
                                <MButton small onClick={() => patch({ ask: 'accuse' })} data-testid="act-accuse" style={{ minHeight: 30, padding: '0 8px', fontSize: '.72rem' }}>
                                  Accusa
                                </MButton>
                              )
                            : legal.some((a) => a.kind === 'accuse') && (
                                <MButton small onClick={() => setSheet('accuse')} data-testid="act-accuse" style={{ minHeight: 30, padding: '0 8px', fontSize: '.72rem' }}>
                                  Accusa
                                </MButton>
                              )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            }
            if (intent && intent.action.kind === 'rotate' && intentPos !== null) {
              const at = place(intentPos, 110);
              return (
                <div className="mcount" data-testid="intent" style={{ ...at, width: 160 }}>
                  <CountBadge target={intent.action.steps} id={`${view.seq}-${intent.seat}`} />
                  <p className="mcount__tip">{`${intentName} ruota il ${animalName(game.order[intentPos])}…`}</p>
                </div>
              );
            }
            if (intent && intent.action.kind === 'swap' && intentPos !== null) {
              const at = place(intentPos, 80);
              return (
                <div className="mcount" data-testid="intent" style={{ ...at, width: 160 }}>
                  <p className="mcount__tip">{`${intentName} scambia due blocchi…`}</p>
                </div>
              );
            }
            return null;
          })();
          return (
            <>
              {marks}
              {need}
              {body}
            </>
          );
        }}
      />

      <div className="mtop">
        <MIconButton icon="home" label="Menu partita" onClick={() => setSheet('menu')} data-testid="match-menu-btn" />
        <span className={`mpill ${final ? 'final' : ''}`} data-testid="round-pill">
          {final ? 'Finale · +3 a chi chiude' : `Round ${roundNo}/${rounds}`}
          {!final && (
            <span className="mpips" aria-hidden>
              {Array.from({ length: rounds }, (_, i) => (
                <i key={i} className={i < roundNo ? 'on' : ''} />
              ))}
            </span>
          )}
        </span>
        {hot ? (
          <MIconButton
            icon="eye"
            label="Tieni premuto per vedere la tua testa"
            data-testid="peek"
            onPointerDown={() => setPeek(true)}
            onPointerUp={() => setPeek(false)}
            onPointerLeave={() => setPeek(false)}
            onPointerCancel={() => setPeek(false)}
          />
        ) : (
          <MIconButton icon="book" label="Regole" onClick={() => go('rules')} />
        )}
      </div>

      <div className="mturn" data-testid="turn-label">
        {over ? (
          <span>Partita finita</span>
        ) : (
          <>
            <SeatAvatar name={curName} seat={cur} size={26} />
            <span>
              {myTurn && !hot ? 'Tocca a te' : `Tocca a ${curName}`}
              {botThinking ? ' · pensa…' : ''}
              {!game.alive[shownSeat] ? ' · sei fuori' : ''}
            </span>
          </>
        )}
      </div>

      {intent && intent.action.kind === 'accuse' && (
        <div className="mcaption mcaption--alert" data-testid="intent" key={`a-${view.seq}`} style={{ animation: 'none', opacity: 1 }}>
          {intentName} sta per accusare {view.seats[intent.action.target].name}: è il {animalName(intent.action.head)}?
        </div>
      )}
      {intent && intent.action.kind === 'accuseHead' && (
        <div className="mcaption mcaption--alert" data-testid="intent" key={`a-${view.seq}`} style={{ animation: 'none', opacity: 1 }}>
          {intentName} sta per accusare il {animalName(intent.action.head)}: c'è qualcuno su quella testa?
        </div>
      )}
      {intent && intent.action.kind === 'bet' && (
        <div className="mcaption" data-testid="intent" key={`b-${view.seq}`} style={{ animation: 'none', opacity: 1 }}>
          {intentName} sta per puntare su una testa…
        </div>
      )}

      {bet && (
        <div className="mplayers" data-testid="players-strip">
          {view.seats.map((st, p) => (
            <div key={p} className={`mpl ${p === cur && !over ? 'cur' : ''} ${!st.alive ? 'out' : ''}`} data-testid={`pl-${p}`} data-bet={game.hasBet[p] ? 'true' : 'false'} data-alive={st.alive ? 'true' : 'false'} title={st.name}>
              <SeatAvatar name={st.name} seat={p} size={30} />
              {!st.alive ? <span className="mpl__tick dead">✕</span> : game.hasBet[p] ? <span className="mpl__tick bet">✓</span> : null}
            </div>
          ))}
        </div>
      )}

      {caption && !intent && (
        <div key={caption.key} className="mcaption" data-testid="caption" aria-live="polite">
          {caption.text}
        </div>
      )}

      {peek && (
        <div className="mpeek" data-testid="peek-card">
          {myHead >= 0 ? (
            <>
              {bet ? 'Hai puntato sul' : 'La tua testa:'} <b>{animalName(myHead)}</b>
            </>
          ) : (
            'Non hai ancora puntato'
          )}
        </div>
      )}

      {sheet === 'accuse' && <AccuseSheet view={view} onClose={() => setSheet(null)} onConfirm={(target, head) => void act({ kind: 'accuse', target, head }).then(() => setSheet(null))} />}
      {handoff && !over && (
        <div className="mhandoff" data-testid="handoff">
          <SeatAvatar name={curName} seat={cur} size={84} />
          <h2 className="mbig">
            Passa il telefono
            <br />a <b>{curName}</b>
          </h2>
          <MButton tone="gld" onClick={() => setAck(`${view.seq}:${cur}`)} data-testid="handoff-ready" style={{ width: 260 }}>
            Sono io
          </MButton>
        </div>
      )}

      {notice && (
        <Modal title="Accusa" onClose={() => setNotice(null)}>
          <p data-testid="notice">{notice}</p>
          <MButton tone="pri" onClick={() => setNotice(null)}>Ok</MButton>
        </Modal>
      )}

      {sheet === 'menu' && (
        <Modal title="Partita" onClose={() => setSheet(null)}>
          <div style={{ display: 'grid', gap: 10 }}>
            <MButton tone="tea" onClick={() => (setSheet(null), go('rules'))}>Regole</MButton>
            <MButton onClick={() => setSheet(null)}>Torna alla partita</MButton>
            <MButton tone="pri" onClick={() => (endMatch(), go('home'))} data-testid="leave">Abbandona</MButton>
          </div>
        </Modal>
      )}

      {over && (
        <div className="mend" data-testid="end" role="dialog" aria-label="Fine partita">
          <div className="mend__in">
            <MIcon name="crown" size={44} />
            <h2 className="mend__h" data-testid="winner">{view.winner === shownSeat && !hot ? 'Hai vinto!' : `Vince ${view.seats[view.winner].name}!`}</h2>
            <p className="mend__s">
              {bet
                ? `${view.winner === shownSeat && !hot ? 'Avevi' : 'Aveva'} puntato sul ${animalName(view.reveal![view.winner])} · vale ${Math.max(1, game.rules.freeRounds - game.betRound[view.winner])}.`
                : view.winner === shownSeat && !hot
                  ? 'La tua testa ha vinto.'
                  : 'Ecco chi era chi.'}
            </p>
            <div className="mrank">
              {[...view.seats.keys()]
                .sort((a, b) => (game.points[view.reveal![b]] ?? -1) - (game.points[view.reveal![a]] ?? -1))
                .map((p) => {
                  const head = view.reveal![p];
                  const mx = Math.max(1, ...game.points);
                  return (
                    <div key={p} className={`mrk ${p === view.winner ? 'win' : ''} ${!view.seats[p].alive ? 'out' : ''}`} data-testid={`rank-${p}`}>
                      <span className="mchip" style={{ width: 34, height: 34, boxShadow: 'none' }}>
                        {head >= 0 && (
                          <span className="mchip__img"><HeadImg head={head} width={30} /></span>
                        )}
                      </span>
                      <div>
                        <div style={{ lineHeight: 1 }}>
                          {view.seats[p].name} <span className="msub">· {head >= 0 ? animalName(head) : 'non ha puntato'}</span>
                        </div>
                        <div className="mbar"><i style={{ width: `${(100 * (game.points[head] ?? 0)) / mx}%` }} /></div>
                        {!view.seats[p].alive && <div className="msub red">eliminato</div>}
                      </div>
                      <b>{game.points[head] ?? 0}</b>
                    </div>
                  );
                })}
            </div>
            {!bet && view.reveal && ANIMAL_IDS.some((_, h) => !view.reveal!.includes(h)) && (
              <p className="msub" style={{ textAlign: 'center' }}>
                {joinIt(ANIMAL_IDS.map((_, h) => h).filter((h) => !view.reveal!.includes(h)).map(animalName))} non {ANIMAL_IDS.filter((_, h) => !view.reveal!.includes(h)).length > 1 ? 'erano' : 'era'} di nessuno.
              </p>
            )}
            <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
              <MButton tone="pri" onClick={restart} data-testid="rematch">Rivincita</MButton>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <MButton small onClick={() => (endMatch(), go('newmatch'))}>Cambia giocatori</MButton>
                <MButton small onClick={() => (endMatch(), back(), go('home'))}>Home</MButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

/** Per i bot: il numero degli scatti sale da 1 al valore scelto, come se qualcuno stesse toccando. */
export function CountBadge({ target, id }: { target: number; id: string }) {
  const [tick, setTick] = useState({ id, n: 1 });
  useEffect(() => {
    const t = setInterval(() => setTick((s) => (s.id === id ? { id, n: Math.min(target, s.n + 1) } : { id, n: 2 > target ? target : 2 })), 300);
    return () => clearInterval(t);
  }, [id, target]);
  const n = tick.id === id ? tick.n : 1;
  return (
    <span className="mcount__badge bot" data-testid="intent-badge" data-steps={n}>
      <span>
        {n}
        <small>{n === 1 ? 'SCATTO' : 'SCATTI'}</small>
      </span>
    </span>
  );
}

/** «Orso, Bisonte e Puma». */
function joinIt(items: string[]): string {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`;
}

function AccuseSheet({ view, onClose, onConfirm }: { view: RoomView; onClose: () => void; onConfirm: (target: number, head: number) => void }) {
  const g = view.game;
  const targets = view.seats.map((s, p) => ({ ...s, p })).filter((s) => s.p !== g.me && s.alive);
  const [target, setTarget] = useState<number | null>(null);
  const [head, setHead] = useState<number | null>(null);
  const ready = target !== null && head !== null;
  return (
    <div className="mdim mdim--sheet" onClick={onClose}>
      <div className="msheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Accusa" data-testid="accuse-sheet">
        <div className="mgrab" />
        <div className="msheet__head">
          <h2 className="mh1" style={{ textAlign: 'left' }}>Accusa</h2>
          <span className="msub">Usa tutto il turno</span>
        </div>
        <div className="mlbl">Chi accusi?</div>
        <div className="mwho" role="radiogroup" aria-label="Giocatore accusato">
          {targets.map((t) => (
            <button key={t.p} type="button" role="radio" aria-checked={t.p === target} className={t.p === target ? 'sel' : ''} onClick={() => setTarget(t.p)} data-testid={`accuse-who-${t.p}`}>
              <SeatAvatar name={t.name} seat={t.p} size={30} />
              {t.name}
            </button>
          ))}
        </div>
        <div className="mlbl">Quale testa è sua?</div>
        <div className="mheads" role="radiogroup" aria-label="Testa">
          {ANIMAL_IDS.map((_, h) => (
            <button key={h} type="button" role="radio" aria-checked={h === head} disabled={h === g.myHead} className={`${h === head ? 'sel' : ''} ${h === g.myHead ? 'me' : ''}`} onClick={() => setHead(h)} data-testid={`accuse-head-${h}`}>
              <span className="mp">{g.points[h]}</span>
              <HeadImg head={h} width={52} />
              {animalName(h)}
            </button>
          ))}
        </div>
        <div className="mwarn">
          <MIcon name="x" size={20} />
          <span>Se sbagli, sei eliminato tu. Se hai ragione, elimini {target !== null ? view.seats[target].name : 'il giocatore'}.</span>
        </div>
        <div className="msheet__row">
          <MButton small onClick={onClose}>Annulla</MButton>
          <MButton tone="pri" small disabled={!ready} onClick={() => ready && onConfirm(target!, head!)} data-testid="accuse-confirm">
            {ready ? `Accusa ${view.seats[target!].name}: è il ${animalName(head!)}` : 'Scegli giocatore e testa'}
          </MButton>
        </div>
      </div>
    </div>
  );
}
