/** Una testa del totem disegnata dall'atlante, per le anteprime (Makoka del giorno). */
import type { CSSProperties } from 'react';
import { ANIMAL_IDS } from '../../domain/model/constants';
import { ATLAS_COLS, ATLAS_ROWS, BLOCK_RAGE_SPRITES, BLOCK_SLEEP_SPRITES, BLOCK_SPRITES, TILE_H, TILE_W } from '../../rendering/sprites/blockSprites';

type Animal = (typeof ANIMAL_IDS)[number];
/** Una vista (tessera) di una testa dall'atlante: 0 = di fronte, 3 = di profilo a destra, 9 = di profilo a sinistra. */
export function Tile({ animal, tile = 0, width = 128, style, look, fullHeight = false }: { animal: Animal; tile?: number; width?: number; style?: CSSProperties; look?: 'sleep' | 'rage'; fullHeight?: boolean }) {
  const atlas = (look === 'sleep' ? BLOCK_SLEEP_SPRITES : look === 'rage' ? BLOCK_RAGE_SPRITES : BLOCK_SPRITES)[animal];
  const h = (width * TILE_H) / TILE_W;
  return (
    <span
      aria-hidden
      className="howto__tile"
      style={{ width, height: fullHeight ? h : h * 0.78, backgroundImage: atlas ? `url(${atlas.href})` : undefined, backgroundSize: `${ATLAS_COLS * width}px ${ATLAS_ROWS * h}px`, backgroundPosition: `${-(tile % ATLAS_COLS) * width}px ${-Math.floor(tile / ATLAS_COLS) * h}px`, backgroundRepeat: 'no-repeat', ...style }}
    />
  );
}


/** Tessera mostrata dal gioco a riposo (yaw 0) per l'orientamento 0..5 di una testa: [0,10,7,6,5,2]. */
const TILE_OF_ORIENTATION = [0, 10, 7, 6, 5, 2];
/** Passo tra due blocchi, in frazione dell'altezza della tessera (come in gioco: 90 su 108.8 unità). */
const STACK_PITCH = 90 / 108.8;

/**
 * Il totem in miniatura, impilato come in gioco: ogni testa intera, la più alta davanti e
 * sovrapposta alla sommità di quella sotto. `heads` va dalla base alla cima.
 */
export function TotemPreview({ heads, width = 80, className }: { heads: { animal: Animal; o: number }[]; width?: number; className?: string }) {
  const h = (width * TILE_H) / TILE_W;
  const pitch = h * STACK_PITCH;
  const total = h + (heads.length - 1) * pitch;
  return (
    <div aria-hidden className={className} style={{ position: 'relative', width, height: total }}>
      {heads.map((hd, i) => (
        <Tile key={i} animal={hd.animal} tile={TILE_OF_ORIENTATION[((hd.o % 6) + 6) % 6]} width={width} fullHeight style={{ position: 'absolute', left: 0, bottom: i * pitch, zIndex: i + 1 }} />
      ))}
    </div>
  );
}
