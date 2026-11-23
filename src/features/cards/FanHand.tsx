import { ANIMAL_IDS, ANIMAL_NAMES_IT } from '../../domain/model/constants';
import { ANIMAL_PALETTES } from '../../domain/model/blocks';
import { AnimalEmblem } from '../../rendering/art/AnimalEmblem';

export type FanStyle = 'wide' | 'tight' | 'split';

interface Props {
  cards: readonly number[];
  selection: readonly number[];
  dieHead: number | null;
  /** È il tuo turno: il ventaglio si alza. */
  active: boolean;
  dimUnusable: (head: number) => boolean;
  onTap: (index: number) => void;
  style: FanStyle;
  /** Le carte ondeggiano piano per invitare a sceglierne una (solo all'inizio). */
  nudge?: boolean;
}

/** Geometria del ventaglio: angolo per carta e spostamento orizzontale. */
export function fanGeometry(n: number, style: FanStyle) {
  const step = style === 'tight' ? Math.min(6.5, 34 / Math.max(1, n - 1)) : style === 'split' ? Math.min(9, 54 / Math.max(1, n - 1)) : Math.min(11, 70 / Math.max(1, n - 1));
  return { step };
}

/**
 * Mano a ventaglio tenuta «appena sotto lo schermo»: si vede solo la parte alta delle carte.
 * Le carte scelte si alzano e mostrano l'ordine (B = blocco da ruotare, 1… = scatti).
 */
export function FanHand({ cards, selection, dieHead, active, dimUnusable, onTap, style, nudge }: Props) {
  const n = cards.length;
  const mid = (n - 1) / 2;
  const { step } = fanGeometry(n, style);
  return (
    <div className={`fan fan--${style} ${active ? 'fan--active' : ''} ${nudge ? 'fan--nudge' : ''}`} data-testid="fan" role="group" aria-label="Carte in mano">
      <div className="fan__inner">
        {cards.map((h, i) => {
          const animal = ANIMAL_IDS[h];
          const pal = ANIMAL_PALETTES[animal];
          const sel = selection.indexOf(i);
          const a = (i - mid) * step;
          const dim = selection.length === 0 && dimUnusable(h);
          return (
            <button
              key={`${h}-${i}`}
              type="button"
              className={`fcard ${sel >= 0 ? 'fcard--sel' : ''} ${dim ? 'fcard--dim' : ''}`}
              style={{ ['--a' as string]: `${a}deg`, ['--cc' as string]: pal.body, ['--i' as string]: i, zIndex: i }}
              onClick={() => active && onTap(i)}
              aria-pressed={sel >= 0}
              aria-label={`Carta ${ANIMAL_NAMES_IT[animal]}`}
              data-testid={`card-${h}`}
            >
              <svg viewBox="0 0 100 100" aria-hidden>
                <AnimalEmblem animal={animal} ring={pal.trim} />
              </svg>
              <span className="fcard__name">{ANIMAL_NAMES_IT[animal]}</span>
              {sel >= 0 && <span className="fcard__order">{sel === 0 ? 'B' : sel}</span>}
              {dieHead === h && <span className="fcard__die" aria-hidden>🎲</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Retro di una carta: il mazzo da cui si pesca. */
export function CardBack({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 62 84" className={className} aria-hidden>
      <rect x={2} y={2} width={58} height={80} rx={9} fill="#2F8F9D" stroke="#1d130d" strokeWidth={3.4} />
      <rect x={9} y={9} width={44} height={66} rx={5} fill="none" stroke="#F4E3C1" strokeWidth={2.4} />
      <path d="M31 22 L44 42 L31 62 L18 42 Z" fill="#E8573F" stroke="#1d130d" strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M31 31 L38 42 L31 53 L24 42 Z" fill="#F6C445" stroke="#1d130d" strokeWidth={2} strokeLinejoin="round" />
    </svg>
  );
}
