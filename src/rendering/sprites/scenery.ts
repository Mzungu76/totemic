/** Sprite del paesaggio (alberi, cespugli, sassi, erba, fiori, nuvole, strisce di montagne e foresta). */
import sizes from '../../assets/art/scenery/index.json';

const FILES = import.meta.glob('../../assets/art/scenery/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export interface SceneryImage {
  href: string;
  /** Dimensioni originali in pixel. */
  w: number;
  h: number;
}

export function scenery(name: string): SceneryImage {
  const [w, h] = (sizes as Record<string, number[]>)[name];
  return { href: FILES[`../../assets/art/scenery/${name}.webp`], w, h };
}

export function allSceneryUrls(): string[] {
  return Object.values(FILES);
}
