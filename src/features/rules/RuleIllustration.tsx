import { useEffect, useMemo, useState } from 'react';
import { createGameFromOrientations, simulateMove, type GameState, type Player, type ViewId } from '../../domain';
import { TotemRenderer, type RenderBlock } from '../../rendering/components/TotemRenderer';

const DUMMY: Player[] = [
  { id: 'a', name: 'A', type: 'human', avatarKey: 'sun', color: '#E8573F' },
  { id: 'b', name: 'B', type: 'human', avatarKey: 'moon', color: '#2F8F9D' },
];

export function exampleGame(orientations: number[], stopOnFirstLock = false): GameState {
  return createGameFromOrientations({ orientations, players: DUMMY, rulesConfig: { mustCreateLockPerMove: true, maxStepsPerMove: 30, stopOnFirstLock, maxMovesSafety: 200 } });
}

function toBlocks(g: GameState, angles?: number[]): RenderBlock[] {
  return g.blocks.map((b, i) => ({ def: g.blockDefs.find((d) => d.id === b.blockId)!, angle: angles ? angles[i] : b.orientation, stackIndex: b.stackIndex }));
}

/** Illustrazione statica generata dal motore e dal renderer reali. */
export function StaticTotem({ orientations, selected, view = 'front', lit, label }: { orientations: number[]; selected?: number[]; view?: ViewId; lit?: boolean; label: string }) {
  const g = useMemo(() => exampleGame(orientations), [orientations]);
  return (
    <figure className="rule-fig">
      <TotemRenderer blocks={toBlocks(g)} locks={g.locks.map((l) => l.locked)} view={view} selected={selected} fireLit={lit} showRuler title={label} />
      <figcaption>{label}</figcaption>
    </figure>
  );
}

/**
 * Esempio animato di una mossa: riproduce in ciclo la traccia scatto per scatto
 * calcolata dal motore (stessa animazione del gioco).
 */
export function AnimatedMove({ orientations, blockIndex, steps, label }: { orientations: number[]; blockIndex: number; steps: number; label: string }) {
  const g = useMemo(() => exampleGame(orientations), [orientations]);
  const sim = useMemo(() => simulateMove(g, { selectedBlockId: g.blocks[blockIndex].blockId, steps }), [g, blockIndex, steps]);
  const total = sim.trace.length;
  const [reduced] = useState(() => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [frame, setFrame] = useState(() => (reduced ? total * 100 : 0)); // in centesimi di scatto
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => setFrame((f) => (f >= total * 100 + 160 ? -80 : f + 4)), 30);
    return () => clearInterval(id);
  }, [total, reduced]);
  const clamped = Math.max(0, Math.min(total * 100, frame));
  const k = Math.min(total - 1, Math.floor(clamped / 100));
  const t = clamped >= total * 100 ? 1 : (clamped % 100) / 100;
  const from = k === 0 ? g.blocks.map((b) => b.orientation) : sim.trace[k - 1].orientationsAfter;
  const angles = from.map((o, i) => (sim.trace[k].movedStackIndices.includes(i) ? o + t : o));
  const locks = g.locks.map((l) => l.locked);
  for (let s = 0; s < (t >= 1 ? k + 1 : k); s++) sim.trace[s].newLinks.forEach((l) => (locks[l] = true));
  const moving = sim.trace[k].movedStackIndices;
  return (
    <figure className="rule-fig">
      <TotemRenderer blocks={toBlocks(g, angles)} locks={locks} view="front" selected={moving} fireLit={sim.victory && clamped >= total * 100} showRuler title={label} />
      <figcaption>
        {label} — scatto {Math.min(total, k + 1)} di {total}
      </figcaption>
    </figure>
  );
}
