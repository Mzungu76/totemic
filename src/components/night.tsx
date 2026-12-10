/**
 * Componenti dello stile «notte al campo»: icone, barra in basso con GIOCA al centro, foglio che sale dal basso.
 */
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useApp } from '../app/AppContext';
import { useBackLayer } from '../app/useBackLayer';
import type { Route } from '../app/routes';
import { dateKeyOf } from '../domain/interlock/puzzle';
import { loadDays, officialSpent } from '../features/puzzle/puzzleStore';
import { useAccount } from '../services/account';

export type NIco = 'calendar' | 'trophy' | 'friends' | 'profile' | 'play' | 'close' | 'chev' | 'globe' | 'link' | 'target' | 'help' | 'share' | 'download' | 'pencil' | 'book' | 'chat' | 'menu' | 'undo' | 'spin' | 'wing';

const PATHS: Record<NIco, ReactNode> = {
  calendar: <path d="M3.5 6.5a1.5 1.5 0 0 1 1.5-1.5h14a1.5 1.5 0 0 1 1.5 1.5v12.5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5zM3.5 10h17M8.5 3v4M15.5 3v4" />,
  trophy: <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20.5h7M10 17h4" />,
  friends: (
    <>
      <circle cx="9" cy="8.5" r="3.5" />
      <circle cx="17" cy="9.5" r="2.8" />
      <path d="M3 20a6 6 0 0 1 12 0M15 14.5a5 5 0 0 1 6.5 4.8" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8.5" r="4" />
      <path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" />
    </>
  ),
  play: <path d="M8 5.5v13l10.5-6.5z" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  chev: <path d="M9 5l7 7-7 7" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
    </>
  ),
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.4 9.4a2.7 2.7 0 1 1 3.7 2.5c-.9.4-1.2 1-1.2 1.9M12 17v.1" />
    </>
  ),
  share: <path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />,
  download: <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14" />,
  pencil: <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />,
  chat: <path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4.5 3.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8 10h.01M12 10h.01M16 10h.01" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  undo: <path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />,
  spin: <path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" />,
  wing: <path d="M3.5 18.5C6 11 11 6.5 20.5 5c-.8 3.6-2.8 5.6-5.6 6.4 1.4.2 2.6 0 3.6-.6-1.2 2.8-3.8 4.4-6.8 4.6.9.5 1.9.7 2.9.6-2.9 2-7 3-11.1 2.5zM8 15.5l5-4.5" />,
  book: <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM13 4h5.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H13z" />,
};

export function NIcon({ name, size = 24, stroke = 2.4 }: { name: NIco; size?: number; stroke?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[name]}
    </svg>
  );
}

/** Vero se la Makoka del giorno di oggi non è ancora stata tentata (pallino rosso sulla voce «Del giorno»). */
export function useDailyPending(): boolean {
  return useMemo(() => !officialSpent(loadDays(), dateKeyOf()), []);
}

type Tab = 'puzzle' | 'board' | 'friends' | 'profile' | 'learn' | 'album';
type TabDef = { id: Tab; label: string; icon: NIco; route: Route; testid: string };
const TABS: TabDef[] =
  import.meta.env.VITE_PLAYTEST === '1'
    ? [
        { id: 'puzzle', label: 'Del giorno', icon: 'calendar', route: 'puzzle', testid: 'home-puzzle' },
        { id: 'learn', label: 'Impara', icon: 'book', route: 'learn', testid: 'home-learn' },
        { id: 'album', label: 'Album', icon: 'trophy', route: 'album', testid: 'home-album' },
        { id: 'profile', label: 'Profilo', icon: 'profile', route: 'profile', testid: 'home-profile' },
      ]
    : [
        { id: 'puzzle', label: 'Del giorno', icon: 'calendar', route: 'puzzle', testid: 'home-puzzle' },
        { id: 'board', label: 'Classifica', icon: 'trophy', route: 'board', testid: 'home-board' },
        { id: 'friends', label: 'Amici', icon: 'friends', route: 'friends', testid: 'home-friends' },
        { id: 'profile', label: 'Profilo', icon: 'profile', route: 'profile', testid: 'home-profile' },
      ];

/** Barra in basso: due voci, GIOCA al centro (rialzato), due voci. */
export function TabBar({ active, onPlay, profileDot = false }: { active?: Tab; onPlay: () => void; profileDot?: boolean }) {
  const { go } = useApp();
  const daily = useDailyPending();
  const invites = useAccount().me?.invites.length ?? 0;
  const item = (t: (typeof TABS)[number]) => (
    <button key={t.id} type="button" className="n-tab" aria-current={active === t.id ? 'page' : undefined} onClick={() => go(t.route)} data-testid={t.testid}>
      {((t.id === 'puzzle' && daily) || (t.id === 'profile' && profileDot) || (t.id === 'friends' && invites > 0)) && <i className="n-tab__dot" aria-hidden />}
      <NIcon name={t.icon} />
      <span>{t.label}</span>
    </button>
  );
  return (
    <nav className="n-tabbar n-glass n-glass--hi" aria-label="Sezioni">
      {item(TABS[0])}
      {item(TABS[1])}
      <span aria-hidden />
      {item(TABS[2])}
      {item(TABS[3])}
      <button type="button" className="n-play" onClick={onPlay} aria-label="Gioca" data-testid="play">
        <span className="n-play__ring" aria-hidden>
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <i key={k} style={{ transform: `rotate(${k * 60}deg)` }} />
          ))}
        </span>
        <span className="n-play__fire" aria-hidden>
          <PlayFire />
        </span>
        <span className="n-play__lbl">GIOCA</span>
      </button>
    </nav>
  );
}

/** Una lingua di fiamma: ancorata in basso, con la sua durata, il suo sfasamento e una delle 4 sequenze irregolari. */
interface Tongue { d: string; fill: string; opacity: number; seq: number; dur: number; delay: number }

function makeFire(W: number, H: number): Tongue[] {
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const layer = (n0: number, w: number, hmin: number, hmax: number, fill: string, opacity = 1): Tongue[] => {
    const n = Math.max(1, Math.round((n0 * W) / 68));
    return Array.from({ length: n }, (_, k) => {
      const x = ((k + 0.5) * W) / n + rnd(-4, 4);
      const h = (rnd(hmin, hmax) * H) / 68;
      const ww = w * rnd(0.8, 1.25);
      const sk = rnd(-5, 5);
      const d = `M${(x - ww / 2).toFixed(1)} ${H}Q${(x - ww / 2 - 1).toFixed(1)} ${(H - h * 0.55).toFixed(1)} ${(x + sk).toFixed(1)} ${(H - h).toFixed(1)}Q${(x + ww / 2 + 1).toFixed(1)} ${(H - h * 0.55).toFixed(1)} ${(x + ww / 2).toFixed(1)} ${H}Z`;
      return { d, fill, opacity, seq: Math.floor(rnd(0, 4)), dur: rnd(0.5, 1.35), delay: -rnd(0, 2) };
    });
  };
  return [...layer(4, 28, 34, 60, '#c42a14', 0.9), ...layer(5, 22, 24, 46, '#ff7a2a'), ...layer(4, 18, 15, 32, '#ffc94a'), ...layer(2, 13, 8, 18, '#fff6c8')];
}

/** Il fuoco dei pulsanti: sempre acceso, diverso a ogni apertura (si ferma con «riduci movimento»). W×H è lo spazio da riempire. */
export function Fire({ w = 68, h = 68 }: { w?: number; h?: number }) {
  const id = useId();
  const [tongues] = useState(() => makeFire(w, h));
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" preserveAspectRatio="none" focusable="false" aria-hidden>
      <defs>
        <radialGradient id={`${id}-g`} cx="50%" cy="100%" r="95%">
          <stop offset="0" stopColor="#fff0a0" />
          <stop offset=".35" stopColor="#ff9a2e" />
          <stop offset=".75" stopColor="#ef5b3f" />
          <stop offset="1" stopColor="#8f1f10" />
        </radialGradient>
      </defs>
      <rect width={w} height={h} fill={`url(#${id}-g)`} />
      {tongues.map((t, i) => (
        <path key={i} className={`n-tf n-tf${t.seq}`} d={t.d} fill={t.fill} opacity={t.opacity} style={{ animationDuration: `${t.dur.toFixed(2)}s`, animationDelay: `${t.delay.toFixed(2)}s` }} />
      ))}
    </svg>
  );
}

const PlayFire = () => <Fire />;

/** Foglio che sale dal basso, con il titolo e la X. Esc o un tocco fuori lo chiudono; il focus resta dentro. */
export function Sheet({ title, onClose, children, testid }: { title: string; onClose: () => void; children: ReactNode; testid?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useBackLayer(true, onClose); // il tasto indietro del telefono chiude il foglio
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const focusables = () => Array.from(el?.querySelectorAll<HTMLElement>('button, [href], input, select, [tabindex]:not([tabindex="-1"])') ?? []);
    focusables()[1]?.focus(); // la prima voce, non la X
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab') {
        const f = focusables();
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault();
          f[0].focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="n-sheet-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className="n-sheet n-glass n-glass--hi" role="dialog" aria-modal="true" aria-label={title} data-testid={testid}>
        <span className="n-sheet__grip" aria-hidden />
        <div className="n-sheet__head">
          <h2>{title}</h2>
          <button type="button" className="n-round" aria-label="Chiudi" onClick={onClose} data-testid={testid ? `${testid}-close` : undefined}>
            <NIcon name="close" size={18} stroke={2.8} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Voce grande di un foglio: icona colorata, titolo, una riga sotto, freccia. */
export function SheetOption({ icon, art, color, title, sub, onClick, testid, extra }: { icon?: NIco; art?: ReactNode; color: string; title: string; sub: string; onClick: () => void; testid?: string; extra?: ReactNode }) {
  return (
    <button type="button" className="n-opt" style={{ ['--opt' as string]: color }} onClick={onClick} data-testid={testid}>
      {art ? <span className="n-opt__art">{art}</span> : <span className="n-opt__ico">{icon && <NIcon name={icon} size={28} />}</span>}
      <span className="n-opt__txt">
        <b>{title}</b>
        <small>{sub}</small>
        {extra}
      </span>
      <span className="n-opt__go">
        <NIcon name="chev" size={20} stroke={2.6} />
      </span>
    </button>
  );
}

/** Scelta a segmenti (opzioni del Profilo). */
export function Segmented<T extends string | boolean | null>({ id, label, value, options, onChange }: { id: string; label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="n-seg" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={String(v)} type="button" role="radio" aria-checked={value === v} data-testid={`${id}-${String(v)}`} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** Margini di sicurezza dello schermo (notch, barra home) in px, letti dal CSS. */
export function useSafeInsets(): { top: number; bottom: number } {
  const [v, setV] = useState({ top: 0, bottom: 0 });
  useLayoutEffect(() => {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)';
    document.body.appendChild(probe);
    const read = () => {
      const cs = getComputedStyle(probe);
      const top = parseFloat(cs.paddingTop) || 0;
      const bottom = parseFloat(cs.paddingBottom) || 0;
      setV((p) => (p.top === top && p.bottom === bottom ? p : { top, bottom }));
    };
    read();
    window.addEventListener('resize', read);
    return () => {
      window.removeEventListener('resize', read);
      probe.remove();
    };
  }, []);
  return v;
}

/** Spazio occupato in basso dalla barra con GIOCA (barra 66 + margine 14 + GIOCA che sporge 26). */
export const TABBAR_SPACE = 106;
