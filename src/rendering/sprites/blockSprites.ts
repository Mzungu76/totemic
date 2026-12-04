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

/** Atlanti con gli occhi CHIUSI (variante Sonno), solo per gli animali che li hanno: scripts/art/buildSleepAtlas.py. Gli altri usano la sola desaturazione. */
function buildSleep(): Partial<Record<AnimalId, BlockAtlas>> {
  const out: Partial<Record<AnimalId, BlockAtlas>> = {};
  for (const animal of NAMES) {
    const href = FILES[`../../assets/art/${animal}-sleep-atlas.webp`];
    if (href) out[animal] = { href, tiles: SLOT_ANGLES.map((a) => a / 30) };
  }
  return out;
}
export const BLOCK_SLEEP_SPRITES = buildSleep();

/** Atlanti con la faccia ARRABBIATA (variante Rabbia: bocca aperta, zanne, sguardo feroce): scripts/art/buildSleepAtlas.py rage, docs/facce-arrabbiate.md. */
function buildRage(): Partial<Record<AnimalId, BlockAtlas>> {
  const out: Partial<Record<AnimalId, BlockAtlas>> = {};
  for (const animal of NAMES) {
    const href = FILES[`../../assets/art/${animal}-rage-atlas.webp`];
    if (href) out[animal] = { href, tiles: SLOT_ANGLES.map((a) => a / 30) };
  }
  return out;
}
export const BLOCK_RAGE_SPRITES = buildRage();

/** Atlanti con la faccia IMPAURITA (Paura: occhi sgranati, bocca aperta): scripts/art/buildSleepAtlas.py fear, art-src/fear/. */
function buildFear(): Partial<Record<AnimalId, BlockAtlas>> {
  const out: Partial<Record<AnimalId, BlockAtlas>> = {};
  for (const animal of NAMES) {
    const href = FILES[`../../assets/art/${animal}-fear-atlas.webp`];
    if (href) out[animal] = { href, tiles: SLOT_ANGLES.map((a) => a / 30) };
  }
  return out;
}
export const BLOCK_FEAR_SPRITES = buildFear();

/**
 * Battito di ciglia (solo vista frontale): src/assets/art/<animale>-blink-atlas.webp, 2 tessere affiancate
 * (0 = occhi socchiusi, 1 = occhi chiusi), uguali alla tessera frontale tranne gli occhi: scripts/art/importBlink.py.
 */
function buildBlink(): Partial<Record<AnimalId, string>> {
  const out: Partial<Record<AnimalId, string>> = {};
  for (const animal of NAMES) {
    const href = FILES[`../../assets/art/${animal}-blink-atlas.webp`];
    if (href) out[animal] = href;
  }
  return out;
}
export const BLOCK_BLINK_SPRITES = buildBlink();

/**
 * Pose degli animali vivi (solo vista frontale): src/assets/art/<animale>-pose-atlas.webp, 2 tessere affiancate uguali alla
 * tessera frontale tranne la parte che si muove: Aquila ali alzate/abbassate, Gufo ciuffi alzati/abbassati, Lupo, Puma e
 * Orso orecchio sinistro/destro piegato (scripts/art/importPose.py; ordine in POSE_TILES di scene/animalFx.ts).
 */
function buildPose(): Partial<Record<AnimalId, string>> {
  const out: Partial<Record<AnimalId, string>> = {};
  for (const animal of NAMES) {
    const href = FILES[`../../assets/art/${animal}-pose-atlas.webp`];
    if (href) out[animal] = href;
  }
  return out;
}
export const BLOCK_POSE_SPRITES = buildPose();

export const SPRITE_W = 469;
export const SPRITE_H = 320;
/** Altezza del disegno in unità del mondo: supera il passo dei blocchi, così il blocco sopra copre la sommità del sottostante. */
export const SPRITE_UNITS = SPRITE_H * 0.34;
/** Ascissa dell'asse del palo nell'immagine. */
export const SPRITE_CX = 234.5;

/** Tenda dell'accampamento: un atlante 3×2 (vista k = porta girata di k·60°), tessere 300×265. */
export const TENT_ATLAS = { href: FILES['../../assets/art/tent-atlas.webp'], cols: 3, rows: 2, tw: 300, th: 265 };

/**
 * Maschere «orecchie» (src/assets/art/ears/<atlante>.png, scripts/art/earMasks.py): per ogni atlante, i pixel della
 * fascia alta che non sono il palo (orecchie, corna, piume). Indice: url dell'atlante → url della maschera.
 */
const EAR_FILES = import.meta.glob('../../assets/art/ears/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const EAR_MASKS: Record<string, string> = Object.fromEntries(
  Object.entries(FILES).flatMap(([path, href]) => {
    const name = path.split('/').pop()!.replace(/\.webp$/, '');
    const mask = EAR_FILES[`../../assets/art/ears/${name}.png`];
    return mask ? [[href, mask]] : [];
  }),
);
