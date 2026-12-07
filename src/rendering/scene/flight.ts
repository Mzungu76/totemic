/**
 * Volo (modalità in prova): la traiettoria della testa dell'uccello che scende, la stessa per il disegno della testa e per gli
 * effetti che la seguono. Tutto è calcolato dal tempo trascorso.
 *
 * - Aquila, «la picchiata»: sale veloce fuori dal totem (a destra), si ferma un attimo sopra la cima e scende in picchiata.
 * - Gufo, «il volo silenzioso»: un arco largo e lento (a sinistra), una planata morbida fino al posto scelto.
 */
export type Bird = 'eagle' | 'owl';

/** Durata del volo (ms), dal decollo a quando la testa è ferma al suo posto. */
export const FLIGHT_MS: Record<Bird, number> = { eagle: 1250, owl: 1900 };
/** Momento dell'atterraggio, in frazione della durata. */
export const LANDING: Record<Bird, number> = { eagle: 0.8, owl: 0.86 };
/** Quanto durano gli effetti in tutto (il volo più la coda dell'atterraggio). */
export const FLIGHT_FX_MS: Record<Bird, number> = { eagle: 2000, owl: 2900 };
/** Le teste in mezzo salgono mentre l'uccello è in aria: ritardo e durata (in frazione del volo). */
export const SLIDE: Record<Bird, { delay: number; dur: number }> = { eagle: { delay: 0.12, dur: 0.5 }, owl: { delay: 0.15, dur: 0.6 } };

export interface FlightPose {
  /** Posizione nella pila (frazionaria: 0 = base). */
  idx: number;
  /** Scostamento orizzontale, in larghezze di una testa (+ = destra). */
  x: number;
  /** Inclinazione (radianti, + = orario). */
  tilt: number;
  scale: number;
  /** 0 a terra, 1 in pieno volo. */
  air: number;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const outCubic = (t: number) => 1 - (1 - t) ** 3;
const inCubic = (t: number) => t * t * t;
const inOutSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

/** Posizione senza inclinazione (l'inclinazione viene dalla velocità orizzontale). */
function place(bird: Bird, from: number, to: number, top: number, u: number): { idx: number; x: number; scale: number; air: number } {
  if (bird === 'eagle') {
    const apex = top + 0.4;
    const side = 1;
    const reach = 1.0;
    if (u < 0.3) {
      const e = outCubic(u / 0.3);
      return { idx: from + (apex - from) * e, x: side * reach * e, scale: 1 + 0.1 * e, air: e };
    }
    if (u < 0.42) {
      const q = (u - 0.3) / 0.12;
      return { idx: apex + 0.07 * Math.sin(q * Math.PI), x: side * reach * (1 + 0.04 * Math.sin(q * Math.PI)), scale: 1.1, air: 1 };
    }
    if (u < LANDING.eagle) {
      const v = inCubic((u - 0.42) / (LANDING.eagle - 0.42));
      return { idx: apex + (to - apex) * v, x: side * reach * (1 - v), scale: 1.1 - 0.1 * v, air: 1 - v * v };
    }
    // atterraggio: si schiaccia un attimo e torna
    const q = clamp01((u - LANDING.eagle) / (1 - LANDING.eagle));
    return { idx: to, x: 0, scale: 1 - 0.07 * Math.sin(q * Math.PI) * (1 - q), air: 0 };
  }
  const side = -1;
  const L = LANDING.owl;
  if (u < L) {
    const s = inOutSine(u / L);
    const arc = Math.sin(Math.PI * s);
    const bob = 0.06 * Math.sin((u / L) * Math.PI * 6) * arc;
    return { idx: from + (to - from) * s + 0.5 * arc + bob, x: side * 1.0 * arc, scale: 1 + 0.06 * arc, air: arc };
  }
  const q = clamp01((u - L) / (1 - L));
  return { idx: to + 0.04 * Math.sin(q * Math.PI) * (1 - q), x: 0, scale: 1, air: 0 };
}

/** Dove sta l'uccello `ageMs` dopo il decollo; null a volo finito. `top` = indice della cima. */
export function flightPose(bird: Bird, from: number, to: number, top: number, ageMs: number): FlightPose | null {
  const D = FLIGHT_MS[bird];
  if (ageMs < 0 || ageMs >= D) return null;
  const u = ageMs / D;
  const p = place(bird, from, to, top, u);
  const q = place(bird, from, to, top, Math.min(1, u + 16 / D));
  // si piega verso dove va: verso destra = orario
  const vx = ((q.x - p.x) * D) / 16 / 1000;
  const lim = bird === 'eagle' ? 0.5 : 0.3;
  const tilt = Math.max(-lim, Math.min(lim, vx * (bird === 'eagle' ? 0.35 : 0.45)));
  return { ...p, tilt };
}
