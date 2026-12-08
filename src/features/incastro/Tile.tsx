/** Una testa del totem disegnata dall'atlante, per le anteprime (Makoka del giorno). */
import type { CSSProperties } from 'react';
import { ANIMAL_IDS } from '../../domain/model/constants';
import { ATLAS_COLS, ATLAS_ROWS, BLOCK_RAGE_SPRITES, BLOCK_SLEEP_SPRITES, BLOCK_SPRITES, TILE_H, TILE_W } from '../../rendering/sprites/blockSprites';

type Animal = (typeof ANIMAL_IDS)[number];
/** Una vista (tessera) di una testa dall'atlante: 0 = di fronte, 3 = di profilo a destra, 9 = di profilo a sinistra. */
export function Tile({ animal, tile = 0, width = 128, style, look }: { animal: Animal; tile?: number; width?: number; style?: CSSProperties; look?: 'sleep' | 'rage' }) {
  const atlas = (look === 'sleep' ? BLOCK_SLEEP_SPRITES : look === 'rage' ? BLOCK_RAGE_SPRITES : BLOCK_SPRITES)[animal];
  const h = (width * TILE_H) / TILE_W;
  return (
    <span
      aria-hidden
      className="howto__tile"
      style={{ width, height: h * 0.78, backgroundImage: atlas ? `url(${atlas.href})` : undefined, backgroundSize: `${ATLAS_COLS * width}px ${ATLAS_ROWS * h}px`, backgroundPosition: `${-(tile % ATLAS_COLS) * width}px ${-Math.floor(tile / ATLAS_COLS) * h}px`, backgroundRepeat: 'no-repeat', ...style }}
    />
  );
}

