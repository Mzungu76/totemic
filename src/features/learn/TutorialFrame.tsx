/**
 * Lo schema comune delle schermate di «Come si gioca» (390×844): in alto l'intestazione e il testo su un pannello pieno, al centro
 * il «palco» con il totem (la partita vera o la scena), in basso le scelte e «Indietro / Avanti». Il testo non copre mai il totem:
 * ogni zona ha il suo spazio. «Avanti» resta spento finché l'utente non ha fatto quello che la scheda chiede (imparo giocando).
 */
import { type CSSProperties, type ReactNode } from 'react';
import { Go } from './TutorialGo';
import { neighbours, type ScreenId } from './tutorialOrder';

export const CREAM = '#fbf1dc';
export const INK = '#1d130d';
export const GOLD = '#ffc94a';
export const LILITA = "'Lilita One', sans-serif";
const PANEL = '#061014';
const LINE = 'rgba(255,236,200,.16)';

export type Choice = { label: string; onClick: () => void; tone?: 'on' | 'no' | ''; id?: string };

const btnBase: CSSProperties = { minHeight: 54, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 18, textDecoration: 'none', textAlign: 'center' };
const back: CSSProperties = { ...btnBase, flex: 1, border: '1.5px solid rgba(255,236,200,.3)', background: 'rgba(10,26,32,.8)', color: CREAM, fontSize: 15, fontWeight: 900 };
const next: CSSProperties = { ...btnBase, flex: 1.4, border: `3px solid ${INK}`, background: GOLD, color: INK, font: `400 21px ${LILITA}`, boxShadow: `0 5px 0 ${INK}` };

export function Stepper({ on }: { on: 0 | 1 | 2 }) {
  const labs = ['1 · Apertura', '2 · Partita', '3 · Tre Lune'];
  return (
    <div role="list" aria-label="Fasi di gioco" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      {labs.map((l, i) => (
        <span key={l} style={{ display: 'contents' }}>
          <span role="listitem" aria-current={on === i ? 'step' : undefined} style={{ flex: 1, textAlign: 'center', padding: '5px 4px', borderRadius: 999, fontSize: 12, fontWeight: 900, whiteSpace: 'nowrap', background: on === i ? GOLD : 'rgba(10,26,32,.8)', color: on === i ? INK : 'rgba(251,241,220,.75)', border: on === i ? `2px solid ${INK}` : '1.5px solid rgba(255,236,200,.25)' }}>{l}</span>
          {i < 2 && <span aria-hidden="true" style={{ color: 'rgba(251,241,220,.45)', fontSize: 12 }}>›</span>}
        </span>
      ))}
    </div>
  );
}

export type FrameProps = {
  id: ScreenId;
  scheda: string;
  name: string;
  title: string;
  body?: ReactNode;
  list?: ReactNode[];
  /** Che cosa fare adesso (pillola dorata). */
  task?: string;
  /** Che cosa è successo (riquadro verde); occupa lo stesso posto di `task`. */
  toast?: string;
  /** Il palco: la partita vera, la scena o un disegno. */
  stage: ReactNode;
  /** Pannello del testo a altezza fissa (per le schermate con la partita vera: il totem non si sposta quando cambia il messaggio). */
  fixed?: boolean;
  choices?: Choice[];
  /** «Rivedi»: rimette la scena com'era (accanto al messaggio, così il totem non si sposta). */
  onRetry?: () => void;
  /** `undefined`: niente «Indietro / Avanti»; altrimenti «Avanti» è acceso solo se true */
  canNext?: boolean;
  nextTo?: ScreenId | '__start';
  nextLabel?: string;
  stepper?: 0 | 1 | 2;
};

export function Frame(p: FrameProps) {
  const { prev, next: nx } = neighbours(p.id);
  const showNav = p.canNext !== undefined;
  return (
    <div data-frame={p.id} style={{ position: 'relative', width: 390, height: 844, overflow: 'hidden', display: 'flex', flexDirection: 'column', background: PANEL, color: CREAM, fontFamily: 'Nunito, sans-serif', fontWeight: 700 }}>
      <header style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 10, padding: '8px 14px 4px' }}>
        <Go to="__close" aria-label="Chiudi" style={{ width: 44, height: 44, flex: 'none', borderRadius: '50%', border: '1.5px solid rgba(255,236,200,.22)', background: 'rgba(10,26,32,.7)', color: CREAM, display: 'grid', placeItems: 'center' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </Go>
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.05, minWidth: 0 }}>
          <span style={{ fontSize: 10.5, fontWeight: 900, letterSpacing: 1.4, textTransform: 'uppercase', color: 'rgba(251,241,220,.8)' }}>{p.scheda}</span>
          <span style={{ font: `400 22px/1.1 ${LILITA}`, color: GOLD }}>{p.name}</span>
        </div>
      </header>
      <div style={{ flex: 'none', boxSizing: 'border-box', padding: '4px 16px 10px', display: 'flex', flexDirection: 'column', gap: 6, borderBottom: `1px solid ${LINE}`, ...(p.fixed ? { height: 208 } : {}) }}>
        {p.stepper !== undefined && <Stepper on={p.stepper} />}
        {p.title && <h2 style={{ margin: 0, font: `400 25px/1.05 ${LILITA}` }}>{p.title}</h2>}
        {p.body && <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.38, color: 'rgba(251,241,220,.95)' }}>{p.body}</p>}
        {p.list && (
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {p.list.map((li, i) => (
              <li key={i} style={{ fontSize: 13.5, lineHeight: 1.35, paddingLeft: 20, position: 'relative', color: 'rgba(251,241,220,.95)' }}>
                <span aria-hidden="true" style={{ position: 'absolute', left: 3, top: 6, width: 8, height: 8, background: GOLD, transform: 'rotate(45deg)', border: `1.5px solid ${INK}` }} />
                {li}
              </li>
            ))}
          </ul>
        )}
        {(p.task || p.toast || p.fixed) && (
          <div style={{ marginTop: 'auto', minHeight: 52, display: 'flex', alignItems: 'flex-end', gap: 8 }}>
            {p.toast ? (
              <div role="status" data-testid="tf-toast" style={{ flex: 1, background: 'rgba(20,56,36,.9)', border: '1.5px solid rgba(123,216,143,.85)', borderRadius: 12, padding: '6px 10px', fontSize: 13, lineHeight: 1.3, fontWeight: 800 }}>{p.toast}</div>
            ) : p.task ? (
              <span data-testid="tf-task" style={{ display: 'inline-block', background: GOLD, color: INK, borderRadius: 14, padding: '5px 12px', font: "900 13px/1.25 'Nunito', sans-serif" }}>{p.task}</span>
            ) : null}
            {p.onRetry && p.toast && (
              <button type="button" data-choice="rivedi" onClick={p.onRetry} style={{ flex: 'none', minWidth: 64, minHeight: 44, borderRadius: 12, border: '1.5px solid rgba(255,236,200,.4)', background: 'rgba(10,26,32,.9)', color: CREAM, font: "900 13px 'Nunito', sans-serif", cursor: 'pointer' }}>Rivedi</button>
            )}
          </div>
        )}
      </div>
      <div className="tut-stage" style={{ flex: 1, minHeight: 0, position: 'relative', overflow: 'hidden', background: '#0b1b3d' }}>{p.stage}</div>
      <footer style={{ flex: 'none', padding: '10px 16px 16px', display: 'flex', flexDirection: 'column', gap: 8, background: PANEL, borderTop: `1px solid ${LINE}` }}>
        {p.choices && p.choices.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {p.choices.map((c) => (
              <button
                key={c.label}
                type="button"
                data-choice={c.id ?? c.label}
                onClick={c.onClick}
                style={{ flex: 1, minHeight: 48, padding: '8px 14px', borderRadius: 14, border: `2px solid ${c.tone === 'no' ? 'rgba(255,236,200,.4)' : INK}`, background: c.tone === 'on' ? '#7bd88f' : c.tone === 'no' ? 'rgba(10,26,32,.9)' : GOLD, color: c.tone === 'no' ? CREAM : INK, font: "900 15px 'Nunito', sans-serif", cursor: 'pointer', boxShadow: c.tone === 'no' ? 'none' : `0 3px 0 ${INK}` }}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
        {showNav && (
          <div style={{ display: 'flex', gap: 10 }}>
            <Go to={prev ?? 'Main'} style={back}>Indietro</Go>
            {p.canNext && (p.nextTo ?? nx) ? (
              <Go to={(p.nextTo ?? nx) as string} style={next}>{p.nextLabel ?? 'Avanti'}</Go>
            ) : (
              <button type="button" disabled aria-disabled="true" data-locked="true" style={{ ...next, opacity: 0.4, boxShadow: 'none', cursor: 'not-allowed' }}>{p.nextLabel ?? 'Avanti'}</button>
            )}
          </div>
        )}
      </footer>
    </div>
  );
}
