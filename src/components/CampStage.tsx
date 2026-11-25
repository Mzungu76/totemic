/**
 * Contenitore che misura sé stesso e disegna l'accampamento (CampScene) a tutta altezza. Serve a tutte le
 * schermate del nuovo gioco: home, creazione, partita, regole, tutorial.
 */
import { useEffect, useMemo, useRef, useState, type HTMLAttributes } from 'react';
import { TOTEM_ORDER } from '../domain/model/constants';
import { makeBlockDefinition } from '../domain/model/blocks';
import { CampScene, type CampSceneProps } from '../rendering/scene/CampScene';
import type { RenderBlock } from '../rendering/components/TotemRenderer';

export function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 360, h: 640 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setSize({ w: r.width, h: r.height });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/** Totem di sei teste in posa, per gli sfondi delle schermate che non sono la partita. */
export const DISPLAY_BLOCKS: RenderBlock[] = TOTEM_ORDER.map((id, pos) => ({ def: makeBlockDefinition(id), angle: [0, 2, 4, 1, 5, 3][pos], stackIndex: pos }));

export function CampStage({ blocks, yawDeg = 0, stage, ...rest }: { blocks?: readonly RenderBlock[]; yawDeg?: number; /** Proprietà del contenitore (es. i gesti per girare il totem). */ stage?: HTMLAttributes<HTMLDivElement> } & Omit<CampSceneProps, 'blocks' | 'yawDeg' | 'width' | 'height'>) {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const b = useMemo(() => blocks ?? DISPLAY_BLOCKS, [blocks]);
  return (
    <div ref={ref} className="mstage" {...stage}>
      <CampScene blocks={b} yawDeg={yawDeg} width={size.w} height={size.h} {...rest} />
    </div>
  );
}
