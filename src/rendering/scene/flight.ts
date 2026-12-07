/**
 * Volo (modalità in prova): la traiettoria della testa dell'uccello che scende, la stessa per il disegno della testa e per gli
 * effetti che la seguono. Tutto è calcolato dal tempo trascorso.
 *
 * - Aquila, «la picchiata»: sale veloce fuori dal totem (a destra), si ferma un attimo sopra la cima e scende in picchiata.
 * - Gufo, «il volo silenzioso»: al decollo scende il buio, gira la faccia verso chi guarda (se mostrava la schiena o un fianco) e gli
 *   si accendono gli occhi; fa un arco largo e lento (a sinistra) fino al posto scelto; posato, gli occhi si spengono, torna girato
 *   com'era e la luce ritorna piano.
 * Tutti e due al decollo girano la faccia verso chi guarda e la tengono così per tutto il volo; in volo la testa pende in avanti, verso
 * il posto dove atterrerà, e si raddrizza mentre si posa; posati, tornano girati com'erano.
 */
export type Bird = 'eagle' | 'owl';

/** Durata del volo (ms), dal decollo a quando la testa è ferma al suo posto. */
export const FLIGHT_MS: Record<Bird, number> = { eagle: 1450, owl: 2700 };
/** Aquila: la picchiata dura 1250 ms (si posa a 1000 ms), poi torna girata com'era. */
const EAGLE_AIR_MS = 1250;
const EAGLE_LAND_U = 0.8;
/** Momento dell'atterraggio, in frazione della durata. */
export const LANDING: Record<Bird, number> = { eagle: (EAGLE_AIR_MS * EAGLE_LAND_U) / 1450, owl: 1650 / 2700 };
/** Quanto durano gli effetti in tutto (il volo più la coda dell'atterraggio). */
export const FLIGHT_FX_MS: Record<Bird, number> = { eagle: 2000, owl: 2800 };
/** Le teste in mezzo salgono mentre l'uccello è in aria: ritardo e durata (in frazione del volo). */
export const SLIDE: Record<Bird, { delay: number; dur: number }> = { eagle: { delay: 0.1, dur: 0.43 }, owl: { delay: 0.1, dur: 0.4 } };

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
  /** Quanto ha girato la faccia verso chi guarda (0 = orientamento di partenza, 1 = di fronte). */
  face: number;
}

/** Aquila (ms dal decollo): gira la faccia verso chi guarda al decollo e torna com'era dopo essersi posata. */
const EAGLE_FACE = { faceIn: [0, 250], faceOut: [1080, 1400] } as const;
/** Quanto pende in avanti, verso il posto d'arrivo (radianti: circa 25°). */
const LEAN = 0.44;

/** Gufo (ms dal decollo): buio e faccia verso chi guarda al decollo, occhi accesi in volo, spenti dopo essersi posato, poi torna com'era. */
export const OWL_EYES = { faceIn: [0, 350], glowIn: [150, 450], blink: [1000, 1120], glowOut: [1800, 2050], faceOut: [1950, 2300], nightIn: [0, 400], nightOut: [1800, 2650] } as const;
const ramp = (t: number, [a, b]: readonly [number, number]) => clamp01((t - a) / (b - a));
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Quanto brillano gli occhi del gufo (0..1) e quanto sono aperti (1 = aperti, 0 = chiusi in un battito). */
export function owlEyes(ageMs: number): { glow: number; open: number } {
  const glow = smooth(ramp(ageMs, OWL_EYES.glowIn)) * (1 - smooth(ramp(ageMs, OWL_EYES.glowOut)));
  const b = ramp(ageMs, OWL_EYES.blink);
  return { glow, open: b > 0 && b < 1 ? Math.abs(Math.cos(b * Math.PI)) : 1 };
}
/** Buio del volo del gufo (0..1): scende al decollo e se ne va piano quando è di nuovo al suo posto. */
export const owlNight = (ageMs: number): number => smooth(ramp(ageMs, OWL_EYES.nightIn)) * (1 - smooth(ramp(ageMs, OWL_EYES.nightOut)));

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
    if (u < EAGLE_LAND_U) {
      const v = inCubic((u - 0.42) / (EAGLE_LAND_U - 0.42));
      return { idx: apex + (to - apex) * v, x: side * reach * (1 - v), scale: 1.1 - 0.1 * v, air: 1 - v * v };
    }
    // atterraggio: si schiaccia un attimo e torna
    const q = clamp01((u - EAGLE_LAND_U) / (1 - EAGLE_LAND_U));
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
  const q = clamp01(((u - L) * FLIGHT_MS.owl) / 350);
  return { idx: to + 0.04 * Math.sin(q * Math.PI) * (1 - q), x: 0, scale: 1, air: 0 };
}

/** Dove sta l'uccello `ageMs` dopo il decollo; null a volo finito. `top` = indice della cima. */
export function flightPose(bird: Bird, from: number, to: number, top: number, ageMs: number): FlightPose | null {
  const D = FLIGHT_MS[bird];
  if (ageMs < 0 || ageMs >= D) return null;
  // l'aquila ha la sua picchiata (1250 ms), il gufo la sua planata dentro la durata intera
  const u = bird === 'eagle' ? Math.min(1, ageMs / EAGLE_AIR_MS) : ageMs / D;
  const p = place(bird, from, to, top, u);
  // pende in avanti verso il posto d'arrivo (l'aquila sale a destra e pende a sinistra, il gufo il contrario) per tutto il volo:
  // si piega appena si stacca e si raddrizza mentre si posa
  const landMs = LANDING[bird] * D;
  const uf = ageMs / landMs;
  const lean = smooth(clamp01(uf / 0.15)) * smooth(clamp01((1 - uf) / 0.14));
  const tilt = (bird === 'eagle' ? -1 : 1) * LEAN * lean;
  const ft = bird === 'eagle' ? EAGLE_FACE : OWL_EYES;
  const face = smooth(ramp(ageMs, ft.faceIn)) * (1 - smooth(ramp(ageMs, ft.faceOut)));
  return { ...p, tilt, face };
}

/**
 * Occhi del gufo nelle viste in cui si vedono (tessera dell'atlante → occhi): centro in frazioni della tessera (x da sinistra, y
 * dall'alto) e quanto è largo e alto rispetto a un occhio visto di fronte (l'occhio lontano, di tre quarti, è schiacciato).
 */
export const OWL_EYE_TILES: Record<number, readonly (readonly [number, number, number, number])[]> = {
  0: [
    [0.403, 0.42, 1, 1],
    [0.6, 0.419, 1, 1],
  ],
  1: [
    [0.504, 0.408, 1, 1],
    [0.661, 0.396, 0.5, 0.9],
  ],
  11: [
    [0.307, 0.392, 0.45, 0.85],
    [0.456, 0.402, 0.95, 1],
  ],
};

/** Un occhio da accendere (coordinate del mondo), con quanto pesa la vista da cui viene (le viste si sfumano mentre gira). */
export interface EyeSpot {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
  w: number;
}
