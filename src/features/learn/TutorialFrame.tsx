/**
 * Lo schema comune delle schermate interattive di «Come si gioca»: immagine del gioco a tutto schermo (390×844), titolo e testo in alto,
 * i punti da toccare sopra l'immagine e, in basso, le scelte e «Indietro / Avanti». «Avanti» resta spento finché l'utente non ha fatto
 * quello che la scheda chiede (imparo giocando).
 */
import { type CSSProperties, type ReactNode } from 'react';
import { Go } from './TutorialGo';
import { neighbours, type ScreenId } from './tutorialOrder';

const CREAM = '#fbf1dc';
const INK = '#1d130d';
const GOLD = '#ffc94a';
const LILITA = "'Lilita One', sans-serif";

export type Choice = { label: string; onClick: () => void; tone?: 'on' | 'no' | ''; id?: string };
export type Callout = { x: number; y: number; w: number; text: ReactNode };

const box: CSSProperties = {
  position: 'absolute', boxSizing: 'border-box', padding: '6px 9px', borderRadius: 12, background: 'rgba(10,26,32,.9)', border: '1.5px solid rgba(255,236,200,.3)',
  fontSize: 12.5, lineHeight: 1.3, fontWeight: 800, textAlign: 'left', color: CREAM, boxShadow: '0 4px 12px rgba(0,0,0,.35)',
};

export function CalloutBox({ x, y, w, children, style }: { x: number; y: number; w: number; children: ReactNode; style?: CSSProperties }) {
  return <span style={{ ...box, left: x, top: y, width: w, ...style }}>{children}</span>;
}

/** Un punto da toccare sull'immagine, centrato in (x, y). Pulsa se è quello che si deve fare adesso. */
export function Spot({ x, y, w, h = w, label, onClick, pulse, stone, id, children }: { x: number; y: number; w: number; h?: number; label: string; onClick: () => void; pulse?: boolean; stone?: boolean; id?: string; children?: ReactNode }) {
  const st: CSSProperties = { position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, borderRadius: Math.min(w, h) / 2, boxSizing: 'border-box' };
  if (pulse) st.boxShadow = `0 0 0 3px ${GOLD}, 0 0 22px rgba(255,201,74,.9)`;
  if (stone) Object.assign(st, { background: '#2c3a52', border: `2px solid ${CREAM}`, color: CREAM, font: "900 16px 'Nunito', sans-serif", display: 'grid', placeItems: 'center' });
  return (
    <button type="button" className={`tut-go${pulse ? ' tut-go--spot' : ''}`} style={st} aria-label={label} data-spot={id ?? label} onClick={onClick}>
      {children}
    </button>
  );
}

const btnBase: CSSProperties = { minHeight: 54, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 18, textDecoration: 'none', textAlign: 'center' };
const back: CSSProperties = { ...btnBase, flex: 1, border: '1.5px solid rgba(255,236,200,.3)', background: 'rgba(10,26,32,.8)', color: CREAM, fontSize: 15, fontWeight: 900 };
const next: CSSProperties = { ...btnBase, flex: 1.4, border: `3px solid ${INK}`, background: GOLD, color: INK, font: `400 21px ${LILITA}`, boxShadow: `0 5px 0 ${INK}` };

export function Stepper({ on }: { on: 0 | 1 | 2 }) {
  const labs = ['1 · Apertura', '2 · Partita', '3 · Tre Lune'];
  return (
    <div role="list" aria-label="Fasi di gioco" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      {labs.map((l, i) => (
        <span key={l} style={{ display: 'contents' }}>
          <span role="listitem" aria-current={on === i ? 'step' : undefined} style={{ flex: 1, textAlign: 'center', padding: '7px 4px', borderRadius: 999, fontSize: 12, fontWeight: 900, whiteSpace: 'nowrap', background: on === i ? GOLD : 'rgba(10,26,32,.8)', color: on === i ? INK : 'rgba(251,241,220,.75)', border: on === i ? `2px solid ${INK}` : '1.5px solid rgba(255,236,200,.25)' }}>{l}</span>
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
  img?: string;
  /** luminosità dell'immagine (1 = piena) */
  dim?: number;
  task?: string;
  toast?: string;
  callouts?: Callout[];
  choices?: Choice[];
  /** `undefined`: niente «Indietro / Avanti» (per le schede in cui il passaggio è un'altra azione); altrimenti «Avanti» è acceso solo se true */
  canNext?: boolean;
  /** dove porta «Avanti» (di norma la schermata successiva) e come si chiama */
  nextTo?: ScreenId | '__start';
  nextLabel?: string;
  stepper?: 0 | 1 | 2;
  /** senza la barra in basso (c'è già, dipinta nell'immagine) */
  noBar?: boolean;
  children?: ReactNode;
  list?: ReactNode[];
};

export function Frame(p: FrameProps) {
  const { prev, next: nx } = neighbours(p.id);
  const showNav = p.canNext !== undefined;
  return (
    <div data-frame={p.id} style={{ position: 'relative', width: 390, height: 844, overflow: 'hidden', background: '#0b1b3d', color: CREAM, fontFamily: 'Nunito, sans-serif', fontWeight: 700 }}>
      {p.img && <img src={p.img} alt="" style={{ position: 'absolute', inset: 0, width: 390, height: 844, objectFit: 'cover', filter: p.dim ? `brightness(${p.dim})` : undefined }} />}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 310, background: 'linear-gradient(rgba(6,16,20,.94), rgba(6,16,20,.78) 60%, rgba(6,16,20,0))' }} />
      {!p.noBar && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 230, background: 'linear-gradient(rgba(6,16,20,0), rgba(6,16,20,.9) 30%, #061014 45%)' }} />}
      {p.callouts?.map((c, i) => <CalloutBox key={i} x={c.x} y={c.y} w={c.w}>{c.text}</CalloutBox>)}
      {p.children}
      <div style={{ position: 'absolute', left: 14, right: 14, top: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
        <Go to="__close" aria-label="Chiudi" style={{ width: 44, height: 44, flex: 'none', borderRadius: '50%', border: '1.5px solid rgba(255,236,200,.22)', background: 'rgba(10,26,32,.7)', color: CREAM, display: 'grid', placeItems: 'center' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </Go>
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.05, minWidth: 0 }}>
          <span style={{ fontSize: 10.5, fontWeight: 900, letterSpacing: 1.4, textTransform: 'uppercase', color: 'rgba(251,241,220,.8)' }}>{p.scheda}</span>
          <span style={{ font: `400 22px/1.1 ${LILITA}`, color: GOLD, textShadow: `0 2px 0 ${INK}` }}>{p.name}</span>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 16, right: 16, top: 72, display: 'flex', flexDirection: 'column', gap: 7 }}>
        {p.stepper !== undefined && <Stepper on={p.stepper} />}
        {p.title && <h2 style={{ margin: 0, font: `400 26px/1.05 ${LILITA}`, textShadow: `0 2px 0 ${INK}` }}>{p.title}</h2>}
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
        {p.task && <span data-testid="tf-task" style={{ alignSelf: 'flex-start', background: GOLD, color: INK, borderRadius: 999, padding: '4px 12px', font: "900 13px 'Nunito', sans-serif" }}>{p.task}</span>}
        {p.toast && <div role="status" data-testid="tf-toast" style={{ background: 'rgba(10,26,32,.92)', border: '1.5px solid rgba(123,216,143,.85)', borderRadius: 12, padding: '8px 10px', fontSize: 13.5, lineHeight: 1.35, fontWeight: 800 }}>{p.toast}</div>}
      </div>
      {!p.noBar && (
        <div style={{ position: 'absolute', left: 16, right: 16, bottom: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {p.choices && p.choices.length > 0 && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {p.choices.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  data-choice={c.id ?? c.label}
                  onClick={c.onClick}
                  style={{ padding: '10px 14px', borderRadius: 14, border: `2px solid ${c.tone === 'no' ? 'rgba(255,236,200,.4)' : INK}`, background: c.tone === 'on' ? '#7bd88f' : c.tone === 'no' ? 'rgba(10,26,32,.9)' : GOLD, color: c.tone === 'no' ? CREAM : INK, font: "900 15px 'Nunito', sans-serif", cursor: 'pointer', boxShadow: c.tone === 'no' ? 'none' : `0 3px 0 ${INK}` }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}
          {showNav && (
            <div style={{ display: 'flex', gap: 10, marginTop: 2 }}>
              <Go to={prev ?? 'Main'} style={back}>Indietro</Go>
              {p.canNext && (p.nextTo ?? nx) ? (
                <Go to={(p.nextTo ?? nx) as string} style={next}>{p.nextLabel ?? 'Avanti'}</Go>
              ) : (
                <button type="button" disabled aria-disabled="true" data-locked="true" style={{ ...next, opacity: 0.4, boxShadow: 'none', cursor: 'not-allowed' }}>{p.nextLabel ?? 'Avanti'}</button>
              )}
            </div>
          )}
        </div>
      )}
</div>
  );
}

export { LILITA, INK, GOLD, CREAM };
