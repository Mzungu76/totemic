/** Sprite illustrati delle teste (atlante per animale) e delle tende. Per aggiungerne: scripts/art/*.py. */
import type { AnimalId } from '../../domain/model/types';

const FILES = import.meta.glob('../../assets/art/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

/**
 * Per animale c'è UN atlante (src/assets/art/<animale>-atlas.webp, 4×3 tessere da 30°, tessera = angolo/30,
 * vedi scripts/art/buildAtlas.py). Una sola immagine che non viene mai sostituita: cambiare vista significa
 * spostare la finestra sull'atlante, senza ridecodificare nulla (così non sfarfalla).
 *
 * Ogni «slot» è una mezza faccia di gioco (30°). Gli scatti a riposo sono gli slot pari. I fogli originali danno
 * a 120° e 240° un profilo puro (≈90°/270°), che non deve essere una posizione di arrivo: i profili non si usano
 * mai e tra 60° e 150° (e tra 210° e 300°) la vista sfuma direttamente. A riposo ogni testa mostra
 * 0°, 60°, 150°, 180°, 210°, 300°, tutte diverse a ogni tocco.
 */
const SLOT_ANGLES = [0, 30, 60, 60, 150, 150, 180, 210, 210, 300, 300, 330];
const NAMES: AnimalId[] = ['eagle', 'wolf', 'bear', 'owl', 'bison', 'puma'];

export interface BlockAtlas {
  href: string;
  /** Per ogni slot, l'indice della tessera nell'atlante. */
  tiles: number[];
}

export const ATLAS_COLS = 4;
export const ATLAS_ROWS = 3;
export const TILE_W = 352;
export const TILE_H = 240;

function build(): Partial<Record<AnimalId, BlockAtlas>> {
  const out: Partial<Record<AnimalId, BlockAtlas>> = {};
  for (const animal of NAMES) {
    const href = FILES[`../../assets/art/${animal}-atlas.webp`];
    if (href) out[animal] = { href, tiles: SLOT_ANGLES.map((a) => a / 30) };
  }
  return out;
}

export const BLOCK_SPRITES = build();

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
