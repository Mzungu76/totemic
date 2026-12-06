/**
 * Partita di prova del laboratorio, sul totem vero: contro un bot del laboratorio o in due sullo stesso telefono, con l'analisi esatta
 * facoltativa (per ogni mossa: vince, perde o gira in tondo, e in quante mosse). Si può annullare.
 */
import { useEffect, useMemo, useState } from 'react';
import { makeBlockDefinition } from '../../domain/model/blocks';
import { totemFor } from '../../domain/model/constants';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import { NIcon, Segmented } from '../../components/night';
import { TurnStage } from '../incastro/TurnStage';
import { useTweenedAngles } from '../incastro/motion';
import { bitsOf, groupOf, isOver, wallsOf, labApply, labMoves, labStart, lockedOf, LAB_LEVELS, MAX_PLY, sameMove, type LabMove, type LabRules, type LabState } from '../../lab/engine';
import { labBot, labEval } from '../../lab/labClient';
import type { MoveEval } from '../../lab/lab.worker';
import { describeRules } from '../../lab/store';

const posName = (p: number, n: number) => (p === 0 ? 'alla base' : p === n - 1 ? 'in cima' : `${p + 1}ª dal basso`);

function moveText(m: LabMove, n: number, names: readonly string[]): string {
  if (m.k === 'turn') return `${names[m.pos]} gira di ${m.steps} ${m.steps === 1 ? 'scatto' : 'scatti'}`;
  if (m.k === 'sleep') return `Sonno su ${names[m.pos]}`;
  if (m.k === 'rage') return `Rabbia su ${names[m.pos]}`;
  if (m.k === 'multi') return comboText(m.zz, m.aa, names);
  return `${names[m.from]} si sposta ${posName(m.to, n)}`;
}

function comboText(zz: number, aa: number, names: readonly string[]): string {
  const part = (mask: number, what: string) => (mask ? `${what} su ${bitsOf(mask).map((i) => names[i]).join(' e ')}` : '');
  return [part(zz, 'Sonno'), part(aa, 'Rabbia')].filter(Boolean).join(', ');
}

const ANIMAL_IT: Record<string, string> = { bear: 'Orso', bison: 'Bisonte', wolf: 'Lupo', puma: 'Puma', owl: 'Gufo', eagle: 'Aquila' };

export function LabPlay({ rules, n, reduced, onClose }: { rules: LabRules; n: number; reduced: boolean; onClose: () => void }) {
  const order = useMemo(() => totemFor(n), [n]);
  const [opp, setOpp] = useState<number>(2);
  const [meFirst, setMeFirst] = useState(true);
  const [setup, setSetup] = useState(true);
  const [hist, setHist] = useState<LabState[]>(() => [labStart(rules, n, 0, Date.now())]);
  const [sel, setSel] = useState<number | null>(null);
  const [analysis, setAnalysis] = useState(false);
  const [evalRes, setEvalRes] = useState<{ of: LabState; moves: MoveEval[] | null } | null>(null);
  const s = hist[hist.length - 1];
  const me: 0 | 1 = meFirst ? 0 : 1;
  const two = opp < 0;
  const humanTurn = two || s.cur === me;
  const over = isOver(s);
  const walls = wallsOf(s);
  const an = s.aa ?? 0;
  const [combo, setCombo] = useState<{ of: LabState; zz: number; aa: number } | null>(null);
  const cz = combo && combo.of === s ? combo : { of: s, zz: 0, aa: 0 };
  const thinking = !setup && !over && !humanTurn;
  const names = s.perm.map((a) => ANIMAL_IT[order[a]] ?? order[a]);

  const newGame = () => {
    setHist([labStart(rules, n, 0, Date.now())]);
    setSel(null);
    setSetup(false);
  };
  const push = (m: LabMove) => {
    setHist((h) => [...h, labApply(rules, h[h.length - 1], m)]);
    setSel(null);
  };

  // il bot muove
  useEffect(() => {
    if (setup || over || humanTurn) return;
    let live = true;
    const t = window.setTimeout(() => {
      labBot(rules, n, s, opp)
        .then((m) => live && push(m))
        .catch((e) => console.error(e));
    }, 450);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, setup, over, humanTurn, opp]);

  // analisi esatta delle mosse di chi tocca
  useEffect(() => {
    if (!analysis || setup || over || !humanTurn) return;
    let live = true;
    labEval(rules, n, s)
      .then((ev) => live && setEvalRes({ of: s, moves: ev }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [analysis, s, setup, over, humanTurn, rules, n]);

  const evals = evalRes && evalRes.of === s ? evalRes.moves : null;
  const evalPending = analysis && humanTurn && !over && !(evalRes && evalRes.of === s);
  const moves = labMoves(rules, s);
  const angles = useTweenedAngles(s.perm, s.o, reduced ? 0 : 110);
  const blocks: RenderBlock[] = order.map((id, a) => {
    const pos = s.perm.indexOf(a);
    return { def: makeBlockDefinition(id), angle: angles[a], stackIndex: pos, asleep: ((walls >> pos) & 1) === 1, angry: ((an >> pos) & 1) === 1, ...(s.opening ? { opening: s.o[pos] === 0 } : {}) };
  });
  const locked = lockedOf(s.o, s.opening, walls);
  const lit = sel === null ? null : s.opening ? [sel] : (() => {
    const g = groupOf(s.o, sel, walls);
    return Array.from({ length: g.hi - g.lo + 1 }, (_, k) => g.lo + k);
  })();
  const selMoves =
    sel === null
      ? []
      : moves.filter((m) => (m.k === 'turn' ? (s.opening ? m.pos === sel : groupOf(s.o, sel, walls).lo === m.pos) : m.k === 'shift' ? m.from === sel : m.k === 'multi' ? false : m.pos === sel));
  const magicMoves = selMoves.filter((m) => m.k === 'sleep' || m.k === 'rage');
  // più Magie insieme: si compongono testa per testa, poi si giocano tutte in una mossa
  const multis = moves.filter((m): m is Extract<LabMove, { k: 'multi' }> => m.k === 'multi');
  const canAdd = (zz: number, aa: number) => multis.some((m) => (m.zz & zz) === zz && (m.aa & aa) === aa);
  const comboMove = multis.find((m) => m.zz === cz.zz && m.aa === cz.aa);
  const inCombo = sel !== null && (((cz.zz | cz.aa) >> sel) & 1) === 1;
  const evalOf = (m: LabMove) => evals?.find((e) => sameMove(e.move, m));
  const evalCls = (m: LabMove) => {
    const e = evalOf(m);
    return !e ? '' : e.value > 0 ? ' win' : e.value < 0 ? ' lose' : ' draw';
  };
  const evalTitle = (m: LabMove) => {
    const e = evalOf(m);
    return !e ? undefined : e.value > 0 ? `Vinci (in ${e.depth + 1} mosse)` : e.value < 0 ? `Perdi (in ${e.depth + 1} mosse)` : 'Si può girare in tondo per sempre';
  };
  const who = (p: 0 | 1) => (two ? `Giocatore ${p + 1}` : p === me ? 'Tu' : `Bot ${LAB_LEVELS[opp]}`);
  const status = over
    ? s.draw
      ? s.blocked
        ? 'Patta: totem bloccato, nessuno ha mosse'
        : `Patta: ${MAX_PLY} mosse senza vincitore`
      : `${two ? `Makoka! Vince il Giocatore ${s.winner + 1}` : s.winner === me ? 'Makoka! Hai vinto' : 'Ha vinto il bot'}${s.stuck ? ' (avversario senza mosse per la Rabbia)' : ''}`
    : thinking
      ? 'Il bot pensa…'
      : `Tocca a ${two ? `Giocatore ${s.cur + 1}` : s.cur === me ? 'te' : 'bot'}${s.opening ? ` · apertura: ${s.o.filter((v) => v === 0).length} teste sul Fuoco` : ''}${walls ? ` · dorme: ${bitsOf(walls).map((i) => names[i]).join(', ')}` : ''}${an ? ` · arrabbiato: ${bitsOf(an).map((i) => names[i]).join(', ')}` : ''}${s.skipped ? ' · turno saltato (nessuna mossa)' : ''}`;
  const undo = () => {
    setSel(null);
    setHist((h) => {
      if (h.length <= 1) return h;
      if (two) return h.slice(0, -1);
      // torna all'ultimo turno tuo
      let k = h.length - 1;
      do k--;
      while (k > 0 && h[k].cur !== me);
      return h.slice(0, k + 1);
    });
  };

  return (
    <main className="mscreen n-match lab-play" data-testid="lab-game" data-o={s.o.join(',')} data-over={over ? 'true' : 'false'} data-cur={s.cur}>
      <TurnStage reduced={reduced} blocks={blocks} interactive={humanTurn && !over && !setup} onSelect={(p) => setSel((cur) => (cur === p ? null : p))} selected={lit} locked={locked} insetTop={96} insetBottom={setup ? 330 : 250} center victory={s.winner !== -1} />
      <header className="n-mbar n-mbar--top lab-play__bar">
        <button type="button" className="n-round" aria-label="Torna al laboratorio" onClick={onClose}>
          <NIcon name="close" size={20} />
        </button>
        <div className="lab-play__st">
          <b data-testid="lab-status">{status}</b>
          <small className="n-muted">
            {rules.name} · {describeRules(rules)}
          </small>
        </div>
      </header>
      <section className="lab-panel n-glass" data-testid="lab-panel">
        {setup ? (
          <>
            <span className="n-lbl">Avversario</span>
            <Segmented id="lab-opp" label="Avversario" value={String(opp)} options={[...LAB_LEVELS.map((l, i) => [String(i), l] as [string, string]), ['-1', 'In due']]} onChange={(v) => setOpp(Number(v))} />
            {!two && (
              <>
                <span className="n-lbl">Chi inizia</span>
                <Segmented id="lab-first" label="Chi inizia" value={meFirst} options={[[true, 'Io'], [false, 'Il bot']]} onChange={setMeFirst} />
              </>
            )}
            <button type="button" className="n-cta n-cta--gold" onClick={newGame} data-testid="lab-start">
              Inizia
            </button>
          </>
        ) : over ? (
          <div className="lab-acts">
            <button type="button" className="n-cta n-cta--gold" onClick={newGame} data-testid="lab-again">
              Ancora
            </button>
            <button type="button" className="n-cta" onClick={() => setSetup(true)}>
              Cambia avversario
            </button>
            <button type="button" className="n-chip" onClick={undo} disabled={hist.length <= 1}>
              Annulla
            </button>
          </div>
        ) : (
          <>
            <p className="lab-last">{s.last ? `${who(s.cur === 0 ? 1 : 0)}: ${moveText(s.last, n, hist[hist.length - 2]?.perm.map((a) => ANIMAL_IT[order[a]] ?? order[a]) ?? names)}` : 'Tocca una testa per vedere le sue mosse.'}</p>
            {humanTurn && sel === null && s.last && <p className="n-muted">Tocca una testa per vedere le sue mosse.</p>}
            {humanTurn && sel !== null && (
              <div className="lab-moves" data-testid="lab-moves">
                {selMoves.length === 0 && <span className="n-muted">{names[sel]}: {((walls >> sel) & 1) === 1 ? 'dorme, non si muove.' : 'nessuna mossa (è allineata o bloccata).'}</span>}
                {magicMoves.length > 0 && <span className="n-lbl">Magie su {names[sel]}</span>}
                {magicMoves.length > 0 && (
                  <div className="lab-moves__row">
                    {magicMoves.map((m) => (
                      <button
                        key={JSON.stringify(m)}
                        type="button"
                        className={`lab-mv${evalCls(m)}`}
                        title={evalTitle(m)}
                        onClick={() => push(m)}
                        data-testid={`lab-${m.k}`}
                      >
                        {m.k === 'sleep' ? 'Sonno' : 'Rabbia'}
                      </button>
                    ))}
                    {multis.length > 0 && !inCombo && (
                      <>
                        {canAdd(cz.zz | (1 << sel), cz.aa) && (
                          <button type="button" className="lab-mv" onClick={() => setCombo({ of: s, zz: cz.zz | (1 << sel), aa: cz.aa })} data-testid="lab-add-sleep">
                            + Sonno
                          </button>
                        )}
                        {canAdd(cz.zz, cz.aa | (1 << sel)) && (
                          <button type="button" className="lab-mv" onClick={() => setCombo({ of: s, zz: cz.zz, aa: cz.aa | (1 << sel) })} data-testid="lab-add-rage">
                            + Rabbia
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
                {selMoves.some((m) => m.k === 'turn') && <span className="n-lbl">Gira</span>}
                <div className="lab-moves__row">
                  {selMoves
                    .filter((m) => m.k === 'turn')
                    .map((m) => (
                      <button key={`t${m.k === 'turn' ? m.steps : 0}`} type="button" className={`lab-mv${evalCls(m)}`} title={evalTitle(m)} onClick={() => push(m)} data-testid={`lab-turn-${m.k === 'turn' ? m.steps : 0}`}>
                        {m.k === 'turn' ? `${m.steps}×60°` : ''}
                      </button>
                    ))}
                </div>
                {selMoves.some((m) => m.k === 'shift') && <span className="n-lbl">Sposta {names[sel]}</span>}
                <div className="lab-moves__row">
                  {selMoves
                    .filter((m) => m.k === 'shift')
                    .map((m) =>
                      m.k === 'shift' ? (
                        <button key={`s${m.to}`} type="button" className={`lab-mv${evalCls(m)}`} title={evalTitle(m)} onClick={() => push(m)} data-testid={`lab-shift-${m.to}`}>
                          {m.to > m.from ? '↑' : '↓'} {posName(m.to, n)}
                        </button>
                      ) : null,
                    )}
                </div>
              </div>
            )}
            {humanTurn && (cz.zz | cz.aa) !== 0 && (
              <div className="lab-moves" data-testid="lab-combo">
                <span className="n-lbl">Magie insieme: {comboText(cz.zz, cz.aa, names)}</span>
                <div className="lab-moves__row">
                  <button type="button" className={`lab-mv${comboMove ? evalCls(comboMove) : ''}`} disabled={!comboMove} title={comboMove ? evalTitle(comboMove) : 'Servono almeno due Magie'} onClick={() => comboMove && push(comboMove)} data-testid="lab-combo-play">
                    Gioca insieme
                  </button>
                  <button type="button" className="n-chip" onClick={() => setCombo(null)} data-testid="lab-combo-clear">
                    Svuota
                  </button>
                </div>
              </div>
            )}
            <div className="lab-acts">
              <label className="lab-check">
                <input type="checkbox" checked={analysis} onChange={(e) => setAnalysis(e.target.checked)} data-testid="lab-analysis" /> Analisi
              </label>
              {rules.shift !== 'none' && rules.shiftLimit > 0 && (
                <span className="n-badge">
                  Spostamenti: {two ? `${rules.shiftLimit - s.shifts[0]} / ${rules.shiftLimit - s.shifts[1]}` : `tuoi ${rules.shiftLimit - s.shifts[me]}, bot ${rules.shiftLimit - s.shifts[me === 0 ? 1 : 0]}`}
                </span>
              )}
              {s.tok && (
                <span className="n-badge" data-testid="lab-tokens">
                  Magie: {two ? `${s.tok[0]} / ${s.tok[1]}` : `tue ${s.tok[me]}, bot ${s.tok[me === 0 ? 1 : 0]}`}
                </span>
              )}
              <button type="button" className="n-chip" onClick={undo} disabled={hist.length <= 1}>
                Annulla
              </button>
            </div>
            {analysis && humanTurn && (evalPending ? <small className="n-muted">Analisi in calcolo…</small> : evals === null && <small className="n-muted">Analisi non disponibile: troppe posizioni.</small>)}
          </>
        )}
      </section>
    </main>
  );
}
