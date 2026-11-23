/**
 * Parti intagliate sporgenti di ogni animale, nel sistema locale del blocco (vedi solids.ts).
 * Il blocco ha raggio 100 e altezza 64; la faccia dell'animale (faccia 0) sta a z = 86,6.
 * Tutte le sporgenze seguono la direzione del volto: ruotando il blocco si legge subito
 * quale dei sei scatti è, anche senza guardare l'emblema.
 */
import type { AnimalId } from '../../domain/model/types';
import { beam, discZ, INK, pyramid, v, type Poly3 } from './solids';

export const BLOCK_H = 64;
export const FACE_Z = 86.6;
const H = BLOCK_H;
const A = FACE_Z;

const GOLD = '#F6C445';
const CREAM = '#F4E3C1';
const RED = '#E8573F';
const TEAL = '#2F8F9D';
const PETROL = '#1F5F6B';
const ORANGE = '#F39A2E';
const BROWN = '#9A5B34';

function tail(fill: string, len = 40, w = 18): Poly3[] {
  return beam(v(0, 26, -90), v(0, 32, -90 - len), w, w * 0.55, 10, 6, fill);
}

function ears(fill: string, size = 22, inner?: string): Poly3[] {
  const out: Poly3[] = [];
  for (const s of [-1, 1]) {
    out.push(...pyramid([v(s * 26, H - 2, 70), v(s * 44, H - 2, 62), v(s * 44, H - 2, 44), v(s * 26, H - 2, 52)], v(s * 38, H + size, 54), fill));
    if (inner) out.push(...pyramid([v(s * 30, H - 2, 64), v(s * 38, H - 2, 60), v(s * 38, H - 2, 50), v(s * 30, H - 2, 54)], v(s * 36, H + size * 0.6, 56), inner));
  }
  return out;
}

const Z = v(0, 0, 1);
const X = v(1, 0, 0);
const BROW = '#33200f';

/** Arcate sopracciliari in rilievo sopra gli occhi (sporgono di ~10). */
function brows(y = 47, inner = 12, outer = 42, drop = 10): Poly3[] {
  return [-1, 1].flatMap((s) => beam(v(s * outer, y, A + 5), v(s * inner, y - drop, A + 5), 10, 7, 10, 8, BROW, Z));
}

/** Ali spiegate di lato come pannelli verticali, con penne a ventaglio. */
function eagleWings(): Poly3[] {
  const out: Poly3[] = [];
  const colors = [RED, TEAL, GOLD, RED, TEAL, GOLD];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const tipX = 92 + 46 + i * 8;
      const tipY = 24 + i * 9;
      out.push(...beam(v(s * 92, 26 + i * 3, -6 - i * 2), v(s * tipX, tipY, -10 - i * 7), 20 - i, 11, 7, 4, colors[i], Z));
    }
  }
  return out;
}

function build(animal: AnimalId): Poly3[] {
  switch (animal) {
    case 'eagle':
      return [
        ...eagleWings(),
        ...brows(),
        ...pyramid([v(-13, 42, A), v(13, 42, A), v(13, 14, A), v(-13, 14, A)], v(0, 8, A + 56), GOLD),
        ...beam(v(0, H - 4, 30), v(0, H + 10, 4), 18, 8, 10, 6, RED),
        ...tail(RED, 46, 22),
      ];
    case 'wolf':
      return [
        ...pyramid([v(-15, 36, A), v(15, 36, A), v(15, 12, A), v(-15, 12, A)], v(0, 16, A + 44), CREAM),
        ...pyramid([v(-5, 22, A + 36), v(5, 22, A + 36), v(5, 14, A + 36), v(-5, 14, A + 36)], v(0, 16, A + 48), INK),
        ...brows(46, 14, 40, 9),
        ...ears(TEAL, 26, CREAM),
        ...beam(v(0, 22, -90), v(0, 8, -150), 22, 12, 12, 8, CREAM),
      ];
    case 'bear':
      return [
        ...beam(v(0, 26, A), v(0, 23, A + 28), 36, 26, 28, 20, '#E9B98A'),
        ...beam(v(0, 30, A + 26), v(0, 29, A + 34), 14, 12, 9, 7, INK),
        ...ears(BROWN, 12, '#E9B98A').map((p) => p),
        ...beam(v(0, 22, -90), v(0, 22, -112), 22, 18, 18, 14, BROWN),
      ];
    case 'owl':
      return [
        ...brows(54, 8, 44, 12),
        ...discZ(-24, 36, 15, A, A + 9, CREAM),
        ...discZ(24, 36, 15, A, A + 9, CREAM),
        ...discZ(-24, 36, 6, A + 9, A + 11, INK),
        ...discZ(24, 36, 6, A + 9, A + 11, INK),
        ...pyramid([v(-7, 34, A), v(7, 34, A), v(7, 20, A), v(-7, 20, A)], v(0, 16, A + 28), GOLD),
        ...ears(GOLD, 30, PETROL),
        ...[-1, 1].flatMap((s) => [
          ...beam(v(s * 94, 56, -4), v(s * 108, 8, -30), 30, 18, 8, 5, PETROL, X),
          ...beam(v(s * 92, 52, -18), v(s * 100, 6, -46), 26, 14, 8, 5, RED, X),
        ]),
        ...tail(PETROL, 30, 16),
      ];
    case 'bison':
      return [
        ...brows(44, 10, 44, 6),
        ...beam(v(0, 22, A), v(0, 18, A + 24), 42, 34, 30, 24, '#3E7F86'),
        ...discZ(-8, 18, 3.4, A + 24, A + 26, INK, 6),
        ...discZ(8, 18, 3.4, A + 24, A + 26, INK, 6),
        ...[-1, 1].flatMap((s) => [
          ...beam(v(s * 46, 50, 64), v(s * 84, 54, 54), 14, 10, 14, 10, CREAM),
          ...beam(v(s * 84, 54, 54), v(s * 96, 80, 40), 10, 3, 10, 3, CREAM),
        ]),
        ...beam(v(0, H - 6, 48), v(0, H + 8, 26), 40, 30, 12, 8, '#16454b'),
        ...tail(PETROL, 38, 18),
      ];
    case 'puma':
      return [
        ...pyramid([v(-11, 34, A), v(11, 34, A), v(11, 16, A), v(-11, 16, A)], v(0, 18, A + 30), CREAM),
        ...pyramid([v(-4, 22, A + 24), v(4, 22, A + 24), v(4, 17, A + 24), v(-4, 17, A + 24)], v(0, 18, A + 33), RED),
        ...brows(46, 14, 40, 8),
        ...ears(ORANGE, 18, RED),
        ...[-1, 1].flatMap((s) => [
          ...beam(v(s * 12, 26, A + 4), v(s * 46, 32, A + 14), 3, 2, 3, 2, INK),
          ...beam(v(s * 12, 22, A + 4), v(s * 44, 22, A + 14), 3, 2, 3, 2, INK),
        ]),
        ...beam(v(0, 20, -90), v(0, 14, -140), 16, 12, 12, 9, BROWN),
        ...beam(v(0, 14, -140), v(0, 42, -166), 12, 9, 9, 7, BROWN),
      ];
  }
}

const cache = new Map<AnimalId, Poly3[]>();

export function animalParts(animal: AnimalId): Poly3[] {
  let p = cache.get(animal);
  if (!p) cache.set(animal, (p = build(animal)));
  return p;
}
