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
function useTweenedAngles(order: number[], o: number[], stepMs: number): number[] {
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
    const dur = Math.min(1400, maxSteps * stepMs);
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
  if (a.kind === 'close') return `${who} piazza il segnalino: inizia il finale, niente più accuse`;
  if (a.kind === 'accuse' && e.accusation) {
    const t = v.seats[a.target].name;
    return e.accusation.correct ? `${who} accusa ${t}: era il ${animalName(a.head)}. ${t} è fuori.` : `${who} accusa ${t}, ma sbaglia: ${who} è fuori.`;
  }
  return '';
}

type Sheet = null | 'accuse' | 'close' | 'menu';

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
  const angles = useTweenedAngles(game.order, game.o, reduced ? 0 : stepMs);
  const orbit = useOrbit(reduced, { yawDeg: 0, pitchDeg: 0 });

  // Stato dell'interfaccia legato al turno: cambiando turno (o stato di gioco) torna ai valori iniziali.
  interface Ui {
    key: string;
    sel: number | null;
    steps: number | null;
    mode: 'rotate' | 'swap';
    sheet: 'accuse' | 'close' | null;
  }
  const turnKey = `${cur}:${view.seq}`;
  const [uiRaw, setUi] = useState<Ui>({ key: '', sel: null, steps: null, mode: 'rotate', sheet: null });
  const ui: Ui = uiRaw.key === turnKey ? uiRaw : { key: turnKey, sel: null, steps: null, mode: 'rotate', sheet: null };
  const patch = (p: Partial<Ui>) => setUi({ ...ui, ...p, key: turnKey });
  const { sel, steps, mode } = ui;
  const setSel = (v: number | null | ((s: number | null) => number | null)) => patch({ sel: typeof v === 'function' ? v(sel) : v, steps: null });
  const setSteps = (v: number | null) => patch({ steps: v });
  const setMode = (v: 'rotate' | 'swap' | ((m: 'rotate' | 'swap') => 'rotate' | 'swap')) => patch({ mode: typeof v === 'function' ? v(mode) : v });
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
  const seen = useRef(view.seq);

  // Eventi nuovi: didascalia, punti che salgono, esito delle accuse.
  useEffect(() => {
    if (view.seq === seen.current) return;
    const fresh = game.log.slice(seen.current >= 0 ? Math.max(0, game.log.length - (view.seq - seen.current)) : 0);
    seen.current = view.seq;
    const last = fresh.at(-1);
    if (!last) return;
    const text = describe(last, view);
    if (text) setCaption({ text, key: view.seq });
    const sc: Record<number, number> = {};
    for (const e of fresh) for (const s of e.scored) sc[s.head] = (sc[s.head] ?? 0) + s.points;
    setFloats(sc);
    const acc = fresh.find((e) => e.accusation);
    if (acc && acc.accusation && humans.includes(acc.player)) setNotice(describe(acc, view));
    const t = setTimeout(() => setFloats({}), 1800);
    return () => clearTimeout(t);
  }, [view, game.log, humans]);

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

  const swapMarks = useMemo(() => (myTurn && mode === 'swap' ? legal.filter((a) => a.kind === 'swap').map((a) => (a as { pos: number }).pos) : []), [legal, mode, myTurn]);
  const canSwap = legal.some((a) => a.kind === 'swap');
  const canAccuse = legal.some((a) => a.kind === 'accuse');
  const canClose = legal.some((a) => a.kind === 'close');

  /** Scatti ammessi per il blocco scelto. */
  const allowedSteps = useMemo(() => {
    if (sel === null) return [] as number[];
    const pos = final ? groupBounds(game.locked, sel)[0] : sel;
    return legal.filter((a) => a.kind === 'rotate' && a.pos === pos).map((a) => (a as { steps: number }).steps);
  }, [sel, final, game.locked, legal]);
  const rotPos = sel === null ? null : final ? groupBounds(game.locked, sel)[0] : sel;

  const preview = useMemo(() => {
    if (rotPos === null || steps === null || final) return [] as { head: number; pts: number }[];
    return rotationGains(game, rotPos, steps)
      .map((pts, head) => ({ head, pts }))
      .filter((x) => x.pts > 0);
  }, [rotPos, steps, final, game]);

  const onBlock = (pos: number) => {
    if (!myTurn || mode !== 'rotate') return;
    setSel((s) => (s === pos ? null : pos));
  };

  const confirmRotate = async () => {
    if (rotPos === null || steps === null) return;
    const ok = await act({ kind: 'rotate', pos: rotPos, steps });
    if (ok) patch({ sel: null, steps: null });
  };

  const rounds = game.rules.freeRounds || roundsFor(game.players);
  const roundNo = Math.min(game.round + 1, rounds);
  const myHead = game.myHead;
  const out = new Set(game.revealed.filter((h) => h >= 0));
  const showMine = !hot || peek;
  const curName = view.seats[cur]?.name ?? '';
  const botThinking = !over && !myTurn && view.seats[cur]?.kind === 'bot';

  const restart = () => {
    startMatch(loadSetup());
    go('deal');
  };

  const chips = [5, 4, 3, 2, 1, 0].map((pos) => {
    const head = game.order[pos];
    return { pos, head, pts: game.points[head], mine: head === myHead && showMine, out: out.has(head), hot: floats[head] };
  });

  return (
    <main className="mscreen" data-testid="match" data-phase={game.phase} data-over={over ? 'true' : 'false'} data-turn={cur} data-round={game.round} data-seq={view.seq}>
      <CampStage
        blocks={blocks}
        yawDeg={orbit.cam.yawDeg}
        onTurn={(d) => orbit.nudge(d * 60)}
        interactive={myTurn && !handoff && !sheet && !(mode === 'swap')}
        onSelect={onBlock}
        selected={sel}
        locked={final ? game.locked : undefined}
        swapMarks={swapMarks}
        onSwapPick={(pos) => void act({ kind: 'swap', pos })}
        insetTop={150}
        insetBottom={96}
        overlay={(api) =>
          sel !== null && myTurn ? (
            <div className="mbubble" data-testid="step-bubble" style={{ position: 'absolute', left: Math.min(api.width - 150, api.blockRect(sel).left + api.blockRect(sel).width + 4), top: Math.max(130, api.blockRect(sel).top - 8), width: 142, pointerEvents: 'auto', zIndex: 40 }}>
              <div className="mbubble__t">{final ? 'GIRA FINO A…' : `RUOTA IL ${animalName(game.order[sel]).toUpperCase()} DI…`}</div>
              <div className="msteps" role="group" aria-label="Scatti">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" className={n === steps ? 'on' : ''} disabled={!allowedSteps.includes(n)} onClick={() => setSteps(n)} data-testid={`step-${n}`}>
                    {n}
                  </button>
                ))}
              </div>
              {steps !== null && (
                <p className="mbubble__p" data-testid="step-preview">
                  {final ? (steps === allowedSteps.at(-1) ? 'Chiude il collegamento.' : `Mancano ${allowedSteps.at(-1)! - steps} scatti.`) : preview.length ? (
                    <>
                      Si fermano al fuoco: {preview.map((p) => `${animalName(p.head)} +${p.pts}`).join(', ')}
                    </>
                  ) : (
                    'Nessuna testa si ferma al fuoco.'
                  )}
                </p>
              )}
              <MButton tone="gld" small disabled={steps === null} onClick={() => void confirmRotate()} data-testid="rotate-confirm" style={{ width: '100%', marginTop: 6 }}>
                Ruota
              </MButton>
            </div>
          ) : null
        }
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

      <div className="mscore" data-testid="scorestrip">
        {chips.map((c) => (
          <div key={c.head} className={`mchip ${c.mine ? 'me' : ''} ${c.out ? 'out' : ''} ${c.hot ? 'hot' : ''}`} data-testid={`chip-${c.head}`} data-points={c.pts} data-mine={c.mine ? 'true' : 'false'}>
            {c.hot ? <span className="mfloat">+{c.hot}</span> : null}
            <span className="mchip__img">
              <HeadImg head={c.head} width={34} />
            </span>
            <span className="mpt">{c.pts}</span>
          </div>
        ))}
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

      {caption && (
        <div key={caption.key} className="mcaption" data-testid="caption" aria-live="polite">
          {caption.text}
        </div>
      )}

      {!over && (
        <div className="mdock" data-testid="dock">
          {final ? (
            <>
              <button type="button" className="mact on wide" disabled={!myTurn} onClick={() => setSel((s) => s ?? (legal.find((a) => a.kind === 'rotate') as { pos: number } | undefined)?.pos ?? null)} data-testid="act-turn">
                <MIcon name="rot" size={24} />
                Gira il blocco
              </button>
              <button type="button" className="mact dis" disabled aria-label="Accuse chiuse">
                <MIcon name="lock" size={22} />
                Accuse off
              </button>
            </>
          ) : (
            <>
              <button type="button" className={`mact ${mode === 'rotate' && myTurn ? 'on' : ''}`} disabled={!myTurn} onClick={() => setMode('rotate')} data-testid="act-rotate">
                <MIcon name="rot" size={24} />
                Ruota
              </button>
              <button type="button" className={`mact ${mode === 'swap' ? 'on' : ''}`} disabled={!myTurn || !canSwap} onClick={() => (setSel(null), setMode((m) => (m === 'swap' ? 'rotate' : 'swap')))} data-testid="act-swap">
                <MIcon name="swap" size={24} />
                Scambia
              </button>
              <button type="button" className="mact" disabled={!myTurn || !canAccuse} onClick={() => setSheet('accuse')} data-testid="act-accuse">
                <MIcon name="acc" size={24} />
                Accusa
              </button>
              <button type="button" className="mact" disabled={!myTurn || !canClose} onClick={() => setSheet('close')} data-testid="act-close">
                <MIcon name="flag" size={24} />
                Chiudi
              </button>
            </>
          )}
        </div>
      )}

      {peek && (
        <div className="mpeek" data-testid="peek-card">
          La tua testa: <b>{animalName(myHead)}</b>
        </div>
      )}

      {sheet === 'accuse' && <AccuseSheet view={view} onClose={() => setSheet(null)} onConfirm={(target, head) => void act({ kind: 'accuse', target, head }).then(() => setSheet(null))} />}
      {sheet === 'close' && (
        <div className="mdim mdim--sheet" onClick={() => setSheet(null)}>
          <div className="msheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Piazza il segnalino" data-testid="close-sheet">
            <div className="mgrab" />
            <h2 className="mh1" style={{ textAlign: 'left' }}>Piazzare il segnalino?</h2>
            <p className="mp">Inizia il finale: i blocchi allineati si bloccano, niente più punti per il fuoco, niente accuse né scambi. Chi chiude il totem prende +3.</p>
            <div className="msheet__row">
              <MButton small onClick={() => setSheet(null)}>Annulla</MButton>
              <MButton tone="pri" small onClick={() => void act({ kind: 'close' }).then(() => setSheet(null))} data-testid="close-confirm">
                Piazza il segnalino
              </MButton>
            </div>
          </div>
        </div>
      )}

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
            <p className="mend__s">{view.winner === shownSeat && !hot ? 'La tua testa ha vinto.' : 'Ecco chi era chi.'}</p>
            <div className="mrank">
              {[...view.seats.keys()]
                .sort((a, b) => game.points[view.reveal![b]] - game.points[view.reveal![a]])
                .map((p) => {
                  const head = view.reveal![p];
                  const mx = Math.max(1, ...game.points);
                  return (
                    <div key={p} className={`mrk ${p === view.winner ? 'win' : ''} ${!view.seats[p].alive ? 'out' : ''}`} data-testid={`rank-${p}`}>
                      <span className="mchip" style={{ width: 34, height: 34, boxShadow: 'none' }}>
                        <span className="mchip__img"><HeadImg head={head} width={30} /></span>
                      </span>
                      <div>
                        <div style={{ lineHeight: 1 }}>
                          {view.seats[p].name} <span className="msub">· {animalName(head)}</span>
                        </div>
                        <div className="mbar"><i style={{ width: `${(100 * game.points[head]) / mx}%` }} /></div>
                        {!view.seats[p].alive && <div className="msub red">eliminato</div>}
                      </div>
                      <b>{game.points[head]}</b>
                    </div>
                  );
                })}
            </div>
            {view.reveal && ANIMAL_IDS.some((_, h) => !view.reveal!.includes(h)) && (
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
