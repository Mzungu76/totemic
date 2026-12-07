import { describe, expect, it } from 'vitest';
import { FLIGHT_MS, LANDING, flightPose, type Bird } from './flight';

describe('Volo: traiettoria dell’uccello', () => {
  for (const bird of ['eagle', 'owl'] as Bird[]) {
    it(`${bird}: parte dal suo posto, esce dal totem e si posa dove deve`, () => {
      const D = FLIGHT_MS[bird];
      const start = flightPose(bird, 4, 0, 4, 0)!;
      expect(start.idx).toBeCloseTo(4, 5);
      expect(start.x).toBeCloseTo(0, 5);
      // a metà volo è fuori dalla pila, dal suo lato (aquila a destra, gufo a sinistra)
      const mid = flightPose(bird, 4, 0, 4, D * LANDING[bird] * 0.45)!;
      expect(Math.abs(mid.x)).toBeGreaterThan(0.6);
      expect(Math.sign(mid.x)).toBe(bird === 'eagle' ? 1 : -1);
      // all'atterraggio è al suo posto, e lì resta
      for (const u of [LANDING[bird] + 0.001, 0.95]) {
        const p = flightPose(bird, 4, 0, 4, D * u)!;
        expect(p.x).toBeCloseTo(0, 5);
        expect(p.idx).toBeCloseTo(0, 1);
      }
      expect(flightPose(bird, 4, 0, 4, D)).toBeNull();
    });
  }
});
