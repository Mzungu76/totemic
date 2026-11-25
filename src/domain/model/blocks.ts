import type { AnimalId, BlockDefinition, BlockPalette } from './types';

/** Palette coerente con la direzione artistica: corallo, arancio, ocra, oro, turchese, petrolio. */
export const ANIMAL_PALETTES: Record<AnimalId, BlockPalette> = {
  eagle: { body: '#E8573F', accent: '#F6C445', trim: '#1F5F6B' },
  wolf: { body: '#2F8F9D', accent: '#F4E3C1', trim: '#E8573F' },
  bear: { body: '#9A5B34', accent: '#F39A2E', trim: '#2F8F9D' },
  owl: { body: '#D9A13B', accent: '#1F5F6B', trim: '#E8573F' },
  bison: { body: '#1F5F6B', accent: '#F39A2E', trim: '#F4E3C1' },
  puma: { body: '#F39A2E', accent: '#9A3B2A', trim: '#2F8F9D' },
};

export function makeBlockDefinition(animal: AnimalId): BlockDefinition {
  return { id: animal, animal, colorPalette: ANIMAL_PALETTES[animal], faceArtKey: animal };
}
