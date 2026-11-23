/**
 * Parti intagliate staccate dalla maglia della testa (occhi, orecchie, corna, ali, coda),
 * nel sistema locale del blocco (vedi solids.ts). Raggio 48, altezza 72, faccia animale a z ≈ 41,6.
 * Becco, muso, arcate e guance sono invece rilievi della maglia (headMesh.ts).
 */
import type { AnimalId } from '../../domain/model/types';
import { HEAD_A, HEAD_H } from './headMesh';
import { beam, discZ, INK, pyramid, v, type Poly3 } from './solids';

const H = HEAD_H;
const A = HEAD_A;

const GOLD = '#F6C445';
const CREAM = '#F4E3C1';
const RED = '#E8573F';
const TEAL = '#2F8F9D';
const PETROL = '#1F5F6B';
const ORANGE = '#F39A2E';
const BROWN = '#9A5B34';
const Z = v(0, 0, 1);

function eyes(x: number, y: number, r: number, iris: string, pupil = r * 0.5, z = A + 1): Poly3[] {
  return [-1, 1].flatMap((s) => [...discZ(s * x, y, r, z, z + 2.5, iris, 8), ...discZ(s * x, y, pupil, z + 2.5, z + 4, INK, 8)]);
}

function tail(fill: string, len = 30, w = 14): Poly3[] {
  return beam(v(0, 22, -A + 2), v(0, 26, -A - len), w, w * 0.55, 8, 5, fill);
}

function ears(fill: string, size: number, inner?: string, x = 26, z = 6): Poly3[] {
  const out: Poly3[] = [];
  for (const s of [-1, 1]) {
    out.push(...pyramid([v(s * (x - 9), H - 2, z + 10), v(s * (x + 9), H - 2, z + 10), v(s * (x + 9), H - 2, z - 10), v(s * (x - 9), H - 2, z - 10)], v(s * (x + 1), H + size, z), fill));
    if (inner) out.push(...pyramid([v(s * (x - 4), H - 1, z + 6), v(s * (x + 4), H - 1, z + 6), v(s * (x + 4), H - 1, z - 4), v(s * (x - 4), H - 1, z - 4)], v(s * (x + 1), H + size * 0.55, z + 2), inner));
  }
  return out;
}

/** Ala spiegata: penne in un piano verticale che si aprono a ventaglio dalla spalla. */
function wing(count: number, len: number, w: number, colors: string[], from = 62, to = -48): Poly3[] {
  const out: Poly3[] = [];
  for (const s of [-1, 1]) {
    out.push(...beam(v(s * 40, 40, -2), v(s * 56, 56, -4), 16, 12, 9, 7, colors[0], Z));
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : i / (count - 1);
      const a = ((from + (to - from) * t) * Math.PI) / 180;
      const l = len * (1 - 0.18 * Math.abs(t - 0.35));
      const rx = s * 52;
      const ry = 52;
      out.push(...beam(v(rx, ry, -3 - i * 1.2), v(rx + s * l * Math.cos(a), ry + l * Math.sin(a), -3 - i * 1.2), w * (1 - 0.2 * t), w * 0.55, 4, 2.5, colors[i % colors.length], Z));
    }
  }
  return out;
}

function build(animal: AnimalId): Poly3[] {
  switch (animal) {
    case 'eagle':
      return [
        ...wing(7, 78, 17, [RED, GOLD, TEAL]),
        ...eyes(14, 50, 5.5, GOLD, 2.8),
        ...beam(v(0, H - 2, 12), v(0, H + 12, -6), 14, 6, 8, 5, RED),
        ...tail(RED, 36, 18),
      ];
    case 'wolf':
      return [...eyes(13, 46, 5, '#F6C445', 2.4), ...ears(TEAL, 24, CREAM), ...beam(v(0, 22, -A), v(0, 8, -A - 40), 18, 10, 10, 7, CREAM)];
    case 'bear':
      return [...eyes(14, 46, 4.5, '#2a160a', 2), ...ears(BROWN, 12, '#E9B98A', 28, 0), ...beam(v(0, 22, -A), v(0, 22, -A - 16), 18, 14, 14, 11, BROWN)];
    case 'owl':
      return [
        ...[-1, 1].flatMap((s) => [...discZ(s * 14, 46, 11.5, A, A + 5, CREAM, 10), ...discZ(s * 14, 46, 6.2, A + 5, A + 8, GOLD, 10), ...discZ(s * 14, 46, 2.8, A + 8, A + 10, INK, 8)]),
        ...ears(GOLD, 24, PETROL, 22, 4),
        ...[-1, 1].flatMap((s) => [
          ...beam(v(s * 42, 60, -2), v(s * 62, 20, -6), 22, 14, 6, 4, PETROL, Z),
          ...beam(v(s * 42, 54, -4), v(s * 56, 6, -10), 20, 12, 6, 4, RED, Z),
          ...beam(v(s * 42, 46, -6), v(s * 48, 0, -14), 18, 10, 6, 4, TEAL, Z),
        ]),
        ...tail(PETROL, 24, 14),
      ];
    case 'bison':
      return [
        ...eyes(15, 46, 4, INK, 2),
        ...[-1, 1].flatMap((s) => [
          ...beam(v(s * 36, 56, 12), v(s * 70, 58, 8), 14, 9, 14, 9, CREAM),
          ...beam(v(s * 70, 58, 8), v(s * 82, 86, 0), 9, 2.5, 9, 2.5, CREAM),
        ]),
        ...beam(v(0, H - 4, 20), v(0, H + 10, 0), 38, 28, 10, 8, '#16454b'),
        ...tail(PETROL, 28, 14),
      ];
    case 'puma':
      return [
        ...eyes(13, 46, 4.5, '#B9D36B', 2.2),
        ...ears(ORANGE, 17, RED, 24, 4),
        ...[-1, 1].flatMap((s) => [
          ...beam(v(s * 10, 28, A + 14), v(s * 40, 33, A + 6), 2.5, 1.6, 2.5, 1.6, INK),
          ...beam(v(s * 10, 24, A + 14), v(s * 40, 22, A + 6), 2.5, 1.6, 2.5, 1.6, INK),
        ]),
        ...beam(v(0, 18, -A), v(0, 12, -A - 34), 12, 9, 9, 7, BROWN),
        ...beam(v(0, 12, -A - 34), v(0, 36, -A - 52), 9, 7, 7, 5, BROWN),
      ];
  }
}

const cache = new Map<AnimalId, Poly3[]>();

export function animalParts(animal: AnimalId): Poly3[] {
  let p = cache.get(animal);
  if (!p) cache.set(animal, (p = build(animal)));
  return p;
}
