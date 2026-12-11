/**
 * La partita in stile notte (mockup M08–M11): l'avversario in alto, tu in basso, in mezzo il totem.
 * - `PlayerBar`: volto, nome, Lune vinte, Magie rimaste (gemme), orologio; si illumina di chi è il turno (oro = tu, azzurro = avversario).
 * - `MagicMedals`: i medaglioni Sonno e Rabbia nella tua barra: si trascinano su una testa (o si toccano dopo aver scelto la testa). Le Orme
 *   (modalità in prova) non si trascinano: si toccano dopo aver scelto il gruppo e gli scatti, poi si tocca la testa che segue.
 * - `TurnDock`: sopra la tua barra; di chi è il turno, la scelta degli scatti con «GIRA DI N», i messaggi rapidi mentre gioca l'altro.
 * - `QuickMessages` e `Bubble`: frasi brevi da mandare all'avversario.
 * - `FirstTimeCard`: la prima volta che l'avversario usa una Magia su di te, una scheda spiega cosa succede (una volta sola).
 */
import { useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { EFFECT_LABEL, EFFECT_SRC } from '../../components/EffectIcon';
import { NIcon } from '../../components/night';
import { Face } from '../profile/profile';
import { QUICK_MESSAGES } from '../../online/protocol';
import { SeatChips, type SeatInfo } from './Seats';

/** Le Magie della tua barra: Sonno, Rabbia e, nella modalità in prova, le Orme. */
export type MagicKind = 'sleep' | 'rage' | 'orme';

export interface BarClock {
  ms: number;
  running: boolean;
  text: string;
  label: string;
}

/** Barra di un giocatore (in alto l'avversario, in basso tu). */
export function PlayerBar({
  side,
  seat,
  index,
  active,
  moons,
  clock,
  online,
  open,
  children,
  tag,
}: {
  side: 'top' | 'bottom';
  seat: SeatInfo;
  index: 0 | 1;
  active: boolean;
  /** Lune vinte su quelle che servono (solo nei Tre Lune). */
  moons?: { won: number; need: number } | null;
  clock?: BarClock | null;
  /** Online: pallino verde se l'avversario è collegato. */
  online?: boolean | null;
  open: (kind: 'sleep' | 'rage' | 'fear' | 'tok', seat: number) => () => void;
  children?: ReactNode;
  /** Etichetta della barra accesa («Tocca a te»). */
  tag?: ReactNode;
}) {
  const me = side === 'bottom';
  return (
    <div className={`n-mbar n-mbar--${side}${active ? ' on' : ''}`} data-seat={index} data-active={active ? 'true' : 'false'}>
      {me && tag}
      <span className="n-mbar__face">
        <Face src={seat.src} size={me ? 46 : 42} />
        {online != null && <i className={`n-mbar__dot${online ? '' : ' off'}`} aria-label={online ? 'collegato' : 'scollegato'} />}
      </span>
      <span className="n-mbar__who">
        <span className="n-mbar__name">
          <b>{seat.name}</b>
          {seat.sub && <small className={tag ? 'sr-only' : undefined}>{seat.sub}</small>}
        </span>
        <span className="n-mbar__row">
          {moons && (
            <span className="n-moons" role="img" aria-label={`Lune vinte: ${moons.won} su ${moons.need}`} data-testid={`moons-${index}`} data-won={moons.won}>
              {Array.from({ length: moons.need }, (_, m) => (
                <i key={m} className={`n-moon${m < moons.won ? ' on' : ''}`} />
              ))}
            </span>
          )}
          {!me && <SeatChips s={seat} i={index} open={open} gems />}
        </span>
      </span>
      {!me && tag}
      {me && (
        <span className="n-mbar__magic">
          {children}
          <SeatChips s={seat} i={index} open={open} gems />
        </span>
      )}
      {clock && (
        <span
          className={`n-clock${me ? ' me' : ' opp'}${clock.running ? ' run' : ''}${clock.ms <= 30_000 ? ' low' : ''}`}
          data-testid={`clock-${index}`}
          data-who={me ? 'me' : 'opp'}
          data-ms={Math.round(clock.ms)}
          data-running={clock.running ? 'true' : 'false'}
          role="timer"
          aria-label={clock.label}
        >
          {clock.text}
        </span>
      )}
    </div>
  );
}

export interface MedalState {
  /** Ancora disponibile (in questa partita e in questo turno). */
  available: boolean;
  /** Offerta per la testa scelta: il medaglione diventa la pietra che la usa. */
  offered: boolean;
  chosen: boolean;
}

/**
 * I medaglioni delle Magie: si trascinano su una testa (rilasciati sopra, la Magia si usa) oppure, scelta una testa, si toccano
 * (primo tocco: si prepara; secondo tocco o «USA»: si usa).
 */
export function MagicMedals({
  medals,
  onTap,
  onDrag,
  onDrop,
}: {
  medals: Partial<Record<MagicKind, MedalState>>;
  onTap: (k: MagicKind) => void;
  /** Durante il trascinamento: posizione del dito (null = finito). */
  onDrag: (k: MagicKind, at: { x: number; y: number } | null) => void;
  onDrop: (k: MagicKind, at: { x: number; y: number }) => void;
}) {
  const [drag, setDrag] = useState<{ k: MagicKind; x: number; y: number } | null>(null);
  const start = useRef<{ k: MagicKind; x: number; y: number; id: number; moved: boolean } | null>(null);
  const suppress = useRef(false);
  const down = (k: MagicKind) => (e: RPointerEvent<HTMLButtonElement>) => {
    if (!medals[k]?.available || k === 'orme') return; // le Orme non si trascinano: servono un gruppo, gli scatti e la testa che segue
    start.current = { k, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* alcuni browser di test non la supportano */
    }
  };
  const move = (e: RPointerEvent<HTMLButtonElement>) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    if (!s.moved && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 10) return;
    s.moved = true;
    setDrag({ k: s.k, x: e.clientX, y: e.clientY });
    onDrag(s.k, { x: e.clientX, y: e.clientY });
  };
  const up = (e: RPointerEvent<HTMLButtonElement>) => {
    const s = start.current;
    start.current = null;
    if (!s || s.id !== e.pointerId) return;
    if (s.moved) {
      suppress.current = true; // il click che segue il rilascio non conta
      setDrag(null);
      onDrag(s.k, null);
      onDrop(s.k, { x: e.clientX, y: e.clientY });
    }
  };
  const cancel = () => {
    const s = start.current;
    start.current = null;
    if (s?.moved) {
      setDrag(null);
      onDrag(s.k, null);
    }
  };
  return (
    <>
      {(['sleep', 'rage', 'orme'] as const).map((k) => {
        const m = medals[k];
        if (!m) return null;
        const testid = m.offered ? (k === 'sleep' ? 'stone-zz' : k === 'rage' ? 'stone-rage' : 'stone-orme') : `medal-${k}`;
        return (
          <button
            key={k}
            type="button"
            className={`n-medal${m.available ? '' : ' off'}${m.offered ? ' offered' : ''}${m.chosen ? ' chosen' : ''}`}
            data-testid={testid}
            aria-pressed={m.offered ? m.chosen : undefined}
            aria-label={m.chosen ? `Conferma: usa ${k === 'orme' ? 'le Orme' : EFFECT_LABEL[k]}` : !m.available ? `${EFFECT_LABEL[k]}: non disponibile ora` : k === 'orme' ? (m.offered ? 'Orme: poi tocca la testa che segue' : 'Orme: prima scegli il gruppo e gli scatti') : `${EFFECT_LABEL[k]}: trascinala su una testa`}
            onPointerDown={down(k)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={cancel}
            onClick={() => {
              if (suppress.current) {
                suppress.current = false;
                return;
              }
              onTap(k);
            }}
            style={drag?.k === k ? { opacity: 0.35 } : undefined}
          >
            <img src={EFFECT_SRC[k]} alt="" draggable={false} />
            <span className="sr-only">{m.chosen ? 'Conferma' : k === 'sleep' ? 'Dormi' : k === 'rage' ? 'Rabbia' : 'Orme'}</span>
          </button>
        );
      })}
      {drag &&
        createPortal(
          <img className="n-medal-ghost" src={EFFECT_SRC[drag.k]} alt="" draggable={false} style={{ left: drag.x, top: drag.y }} />,
          document.body,
        )}
    </>
  );
}

/** I punti di sospensione che pulsano («sta pensando»). */
export function Dots() {
  return (
    <span className="n-dots" aria-hidden>
      <i />
      <i />
      <i />
    </span>
  );
}

export { QUICK_MESSAGES };
/** Le tre frasi offerte direttamente mentre gioca l'avversario. */
export const QUICK_DOCK = ['Ben fatto', 'Uff…', 'Ci penso'];

/** Il pulsante in alto a destra: apre l'elenco delle frasi rapide. */
export function QuickMessages({ onSend, disabled }: { onSend: (text: string) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="n-round n-mrow__btn" aria-label="Messaggi rapidi" aria-expanded={open} onClick={() => setOpen((o) => !o)} disabled={disabled} data-testid="quick-btn">
        <NIcon name="chat" size={19} />
      </button>
      {open && (
        <>
          <button type="button" className="n-quick-bg" aria-label="Chiudi i messaggi" onClick={() => setOpen(false)} />
          <div className="n-quick n-glass" role="menu" aria-label="Messaggi rapidi" data-testid="quick-menu">
            {QUICK_MESSAGES.map((t, i) => (
              <button
                key={t}
                type="button"
                role="menuitem"
                className="n-chip"
                data-testid={`quick-${i}`}
                onClick={() => {
                  setOpen(false);
                  onSend(t);
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}

/** Il fumetto con la frase rapida, accanto alla barra di chi l'ha mandata. */
export function Bubble({ who, text }: { who: 'me' | 'opp'; text: string }) {
  return (
    <div className={`n-bubble n-bubble--${who} n-glass`} role="status" data-testid={`bubble-${who}`}>
      {text}
    </div>
  );
}

const FIRST_KEY = 'makoka.firstMagic.v1';
/** Le Magie già spiegate (la scheda «Prima volta» si vede una volta sola per ciascuna). */
export function firstTimeSeen(): Record<string, boolean> {
  try {
    return JSON.parse(window.localStorage.getItem(FIRST_KEY) ?? '{}') as Record<string, boolean>;
  } catch {
    return {};
  }
}
export function markFirstTime(kind: MagicKind) {
  try {
    window.localStorage.setItem(FIRST_KEY, JSON.stringify({ ...firstTimeSeen(), [kind]: true }));
  } catch {
    /* senza archiviazione si rivede */
  }
}

/** «il Lupo» → «sul Lupo», «l'Aquila» → «sull'Aquila». */
const sul = (withArt: string) => withArt.replace(/^il /, 'sul ').replace(/^l'/, "sull'");

/** M11: la prima volta che l'avversario usa una Magia su di te. */
export function FirstTimeCard({ kind, who, animal, article, onClose }: { kind: MagicKind; who: string; animal: string; article: string; onClose: () => void }) {
  const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => ok.current?.focus(), []);
  const Cap = article.replace(/^./, (c) => c.toUpperCase());
  return (
    <div className="n-first-bg" role="dialog" aria-modal="true" aria-label={`Prima volta: ${EFFECT_LABEL[kind]}`} data-testid="first-time" data-kind={kind}>
      <div className="n-first n-glass">
        <span className="n-first__lbl">
          <img src={EFFECT_SRC[kind]} alt="" width={34} height={34} />
          Prima volta · {EFFECT_LABEL[kind]}
        </span>
        <div className={`n-first__tile n-first__tile--${kind}`}>
          <img src={EFFECT_SRC[kind]} alt="" width={84} height={84} />
          <span>
            <b>{kind === 'rage' ? `${Cap} si arrabbia` : kind === 'orme' ? `${Cap} segue le orme` : `${Cap} dorme`}</b>
            <small>{kind === 'rage' ? 'e per un turno nessuno lo riallinea' : kind === 'orme' ? 'si gira come il gruppo appena ruotato' : 'non ruota e non si allinea'}</small>
          </span>
        </div>
        {kind === 'rage' ? (
          <p>
            {who} ha usato la Rabbia {sul(article)}. In questo turno <b>nessuna rotazione può allinearlo</b>.
          </p>
        ) : kind === 'orme' ? (
          <p>
            {who} ha usato le Orme: ha ruotato un gruppo e {article} <b>si è girato da solo dalla stessa parte</b>, saltando gli allineamenti in mezzo. In questo turno <b>non puoi usare Magie</b>.
          </p>
        ) : (
          <p>
            {who} ha addormentato {article}. In questo turno <b>non ruota e non conta per gli allineamenti</b>: si sveglia al turno di {who}.
          </p>
        )}
        <small className="n-first__muted">{kind === 'rage' ? `Se non hai mosse valide, la Luna va a ${who}.` : kind === 'orme' ? `${Cap} ha ricevuto una Magia: in questa Luna non ne riceve altre.` : `Se allinei tutto mentre ${animal} dorme, il totem è completo solo al suo risveglio.`}</small>
        <button ref={ok} type="button" className="n-cta n-cta--gold" onClick={onClose} data-testid="first-time-ok">
          HO CAPITO
        </button>
        <small className="n-first__muted">Te lo diciamo una volta sola</small>
      </div>
    </div>
  );
}
