import { ANIMAL_IDS, ANIMAL_NAMES_IT } from '../../domain/model/constants';
import { ANIMAL_PALETTES } from '../../domain/model/blocks';
import { AnimalEmblem } from '../../rendering/art/AnimalEmblem';

/** Carta-testa: emblema dell'animale su fondo crema con bordo del colore del blocco. */
export function CardView({
  head,
  order,
  selected,
  dim,
  die,
  onClick,
  small,
  label,
}: {
  head: number;
  /** Posizione nella selezione (1 = blocco da muovere). */
  order?: number;
  selected?: boolean;
  dim?: boolean;
  die?: boolean;
  onClick?: () => void;
  small?: boolean;
  label?: string;
}) {
  const animal = ANIMAL_IDS[head];
  const pal = ANIMAL_PALETTES[animal];
  const name = ANIMAL_NAMES_IT[animal];
  const cls = ['hcard', selected ? 'hcard--sel' : '', dim ? 'hcard--dim' : '', small ? 'hcard--small' : '', onClick ? 'hcard--btn' : ''].join(' ');
  const inner = (
    <>
      <svg viewBox="0 0 100 100" aria-hidden>
        <AnimalEmblem animal={animal} ring={pal.trim} />
      </svg>
      <span className="hcard__name">{name}</span>
      {order !== undefined && <span className="hcard__order">{order === 1 ? 'B' : order - 1}</span>}
      {die && <span className="hcard__die" aria-hidden>🎲</span>}
    </>
  );
  const style = { ['--cc' as string]: pal.body };
  return onClick ? (
    <button type="button" className={cls} style={style} onClick={onClick} aria-pressed={selected} aria-label={label ?? `Carta ${name}`} data-testid={`card-${head}`}>
      {inner}
    </button>
  ) : (
    <div className={cls} style={style} role="img" aria-label={label ?? `Carta ${name}`}>
      {inner}
    </div>
  );
}
