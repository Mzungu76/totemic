import { describe, expect, it } from 'vitest';
import { CAMERA_PRESETS } from './cameraPresets';
import { frontmostFace, prismGeometry, visibleFaceIndices, BLOCK_HEIGHT, BLOCK_RADIUS } from './hexPrism';
import { cameraBasis, horizontalDir, project } from './projections';

describe('geometria del prisma e coerenza delle viste', () => {
  it('nella vista Fronte un blocco con orientamento 0 mostra l’emblema (faccia 0) frontalmente', () => {
    expect(frontmostFace(CAMERA_PRESETS.front, 0)).toBe(0);
    // Tre facce laterali visibili: frontale e le due adiacenti (volume del prisma).
    expect(visibleFaceIndices(CAMERA_PRESETS.front, 0).sort()).toEqual([0, 1, 5]);
  });
  it('dopo k scatti orari la faccia frontale è quella che prima era a −k·60°', () => {
    for (let k = 0; k < 6; k++) {
      expect(frontmostFace(CAMERA_PRESETS.front, k)).toBe((6 - k) % 6);
    }
  });
  it('la vista Retro mostra la faccia opposta a quella della vista Fronte', () => {
    for (let o = 0; o < 6; o++) {
      expect(frontmostFace(CAMERA_PRESETS.back, o)).toBe((frontmostFace(CAMERA_PRESETS.front, o) + 3) % 6);
    }
  });
  it('rotazione oraria: dalla vista Fronte la faccia dell’emblema si sposta verso sinistra e quindi è visibile nella vista Sinistra', () => {
    // Orientamento 1 (60° orari): la faccia 0 punta a 60°, lato sinistro di chi guarda.
    const leftFaces = visibleFaceIndices(CAMERA_PRESETS.left, 1);
    const rightFaces = visibleFaceIndices(CAMERA_PRESETS.right, 1);
    expect(leftFaces).toContain(0);
    expect(rightFaces).not.toContain(0);
    const basis = cameraBasis(CAMERA_PRESETS.front);
    expect(project(horizontalDir(60), basis).x).toBeLessThan(0);
  });
  it('l’asse verticale resta verticale in tutte le viste laterali e assonometrica', () => {
    for (const view of ['front', 'back', 'left', 'right', 'iso'] as const) {
      const basis = cameraBasis(CAMERA_PRESETS[view]);
      const a = project({ x: 0, y: 0, z: 0 }, basis);
      const b = project({ x: 0, y: 100, z: 0 }, basis);
      expect(Math.abs(a.x - b.x)).toBeLessThan(1e-9);
    }
  });
  it('le facce sono quadrilateri reali di un prisma esagonale (6 vertici del cappello)', () => {
    const g = prismGeometry(CAMERA_PRESETS.iso, 0.5, 0, BLOCK_HEIGHT, BLOCK_RADIUS);
    expect(g.cap.points).toHaveLength(6);
    expect(g.faces.every((f) => f.points.length === 4)).toBe(true);
    expect(g.cap.visible).toBe(true);
  });
});
