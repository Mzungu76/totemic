import type { ViewId } from '../../domain/model/views';

/**
 * Preset di camera ortografici. Convenzione angolare (vista dall'alto):
 * 0° = fronte (verso l'osservatore della vista Fronte e verso il Fuoco Sacro),
 * gli angoli crescono in senso ORARIO come la rotazione dei blocchi.
 * yaw = posizione angolare della camera attorno al totem.
 * pitch = inclinazione verso il basso: >0 mostra la faccia superiore.
 * Nessun roll: l'asse verticale del totem resta sempre perfettamente verticale.
 */
export interface Camera {
  yawDeg: number;
  pitchDeg: number;
}

export const CAMERA_PRESETS: Record<ViewId, Camera> = {
  front: { yawDeg: 0, pitchDeg: 14 },
  back: { yawDeg: 180, pitchDeg: 14 },
  // La camera "Sinistra" sta alla sinistra di chi guarda il fronte: 90° in senso orario.
  left: { yawDeg: 90, pitchDeg: 14 },
  right: { yawDeg: -90, pitchDeg: 14 },
  top: { yawDeg: 0, pitchDeg: 90 },
  iso: { yawDeg: -38, pitchDeg: 28 },
};

export const PITCH_MIN = 3;
export const PITCH_MAX = 80;

export function clampPitch(p: number): number {
  return Math.max(PITCH_MIN, Math.min(PITCH_MAX, p));
}

/** Porta l'angolo in (−180, 180]. */
export function wrapYaw(y: number): number {
  const m = ((((y + 180) % 360) + 360) % 360) - 180;
  return m === -180 ? 180 : m;
}

/** Differenza angolare più breve da `from` a `to`. */
export function shortestYawDelta(from: number, to: number): number {
  return wrapYaw(to - from);
}
