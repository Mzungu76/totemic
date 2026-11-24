/**
 * Sprite illustrati delle teste: per ogni animale 6 immagini, una per ogni angolo di 60° (indice k = k·60°).
 * Si aggiungono mettendo `<animale>-<angolo>.webp` in src/assets/art (vedi scripts/art/processSheet.py).
 */
import type { AnimalId } from '../../domain/model/types';

const FILES = import.meta.glob('../../assets/art/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const ANGLES_6 = [0, 60, 120, 180, 240, 300];
/**
 * Con 12 viste: ogni «slot» è una mezza faccia di gioco (30°). Gli scatti a riposo sono gli slot pari
 * (0, 2, 4, …). Ai riposi di 120° e 240° i fogli originali danno un profilo puro (≈90°/270°), che non
 * deve essere una posizione di arrivo: lì si usano le viste di tre quarti da dietro (150°, 210°).
 * I profili (90°, 270°) restano solo come vista di passaggio.
 */
const ANGLES_12 = [0, 30, 60, 90, 150, 150, 180, 210, 210, 270, 300, 330];
const NAMES: Record<string, AnimalId> = { eagle: 'eagle', wolf: 'wolf', bear: 'bear', owl: 'owl', bison: 'bison', puma: 'puma' };

function build(): Partial<Record<AnimalId, string[]>> {
  const out: Partial<Record<AnimalId, string[]>> = {};
  for (const [name, animal] of Object.entries(NAMES)) {
    // Se ci sono le viste intermedie, si ruota a passi di 30°; altrimenti a passi di 60°.
    for (const angles of [ANGLES_12, ANGLES_6]) {
      const list = angles.map((a) => FILES[`../../assets/art/${name}-${a}.webp`]);
      if (angles === ANGLES_12 && !list.every(Boolean)) continue;
      if (list.every(Boolean)) {
        out[animal] = list;
        break;
      }
    }
  }
  return out;
}

export const BLOCK_SPRITES = build();

/**
 * Passo del piatto rotante in scena: il piatto si ferma su tutte le viste che TUTTI gli animali hanno
 * (30° se ogni animale ha 12 viste, altrimenti 60°), così a riposo nessun blocco è una sfumatura.
 */
export const TURNTABLE_STEP_DEG = (() => {
  const counts = (Object.keys(NAMES) as AnimalId[]).map((a) => BLOCK_SPRITES[a]?.length ?? 6);
  return 360 / Math.min(...counts);
})();
export const SPRITE_W = 469;
export const SPRITE_H = 320;
/** Altezza del disegno in unità del mondo: supera il passo dei blocchi, così il blocco sopra copre la sommità del sottostante. */
export const SPRITE_UNITS = SPRITE_H * 0.34;
/** Ascissa dell'asse del palo nell'immagine. */
export const SPRITE_CX = 234.5;

/** Tenda dell'accampamento: 6 viste (porta girata verso destra di k·60°). Dimensioni del disegno in pixel. */
export const TENT_SPRITES: string[] = [0, 60, 120, 180, 240, 300].map((a) => FILES[`../../assets/art/tent-${a}.webp`]);
export const TENT_W = 481;
export const TENT_H = 425;
