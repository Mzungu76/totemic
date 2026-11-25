/**
 * Accampamento: il totem al centro di un paesaggio in prospettiva che gira tutto insieme a lui
 * (frecce incise a terra). Qui non c'è ancora una partita: le regole del nuovo gioco
 * (identità segrete) sono in definizione.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ANIMAL_IDS } from '../../domain/model/constants';
import { makeBlockDefinition } from '../../domain/model/blocks';
import { useApp } from '../../app/AppContext';
import { IconButton } from '../../components/Button';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import { CAMP_STEP_DEG, CampScene, type SceneEffect } from '../../rendering/scene/CampScene';
import { systemPrefersReducedMotion } from '../../services/settings';
import { useOrbit } from '../incastro/useOrbit';

/** Rotazione (scatti da 60°) con cui ogni testa si presenta all'inizio. */
const START_ANGLES = [0, 2, 4, 1, 5, 3];

export function CampScreen() {
  const { settings, go } = useApp();
  const reduced = settings.reducedMotion ?? systemPrefersReducedMotion();
  const orbit = useOrbit(reduced, { yawDeg: 0, pitchDeg: 0 });
  const stageRef = useRef<HTMLElement>(null);
  const [size, setSize] = useState({ w: 360, h: 640 });
  useEffect(() => {
    const el = stageRef.current;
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
  const { nudge } = orbit;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') nudge(-CAMP_STEP_DEG);
      else if (e.key === 'ArrowRight') nudge(CAMP_STEP_DEG);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nudge]);

  // banco di prova degli effetti magici
  const [fx, setFx] = useState<SceneEffect[]>([]);
  const [win, setWin] = useState(false);
  const [ambient, setAmbient] = useState(false);
  const play = (kind: 'glue' | 'fire') => {
    setFx([{ id: `${Date.now()}-${kind}`, pos: kind === 'glue' ? 1 : 0, kind }]);
    window.setTimeout(() => setFx([]), 2600);
  };
  const blocks: RenderBlock[] = useMemo(
    () => ANIMAL_IDS.map((id, pos) => ({ def: makeBlockDefinition(id), angle: START_ANGLES[pos], stackIndex: pos })),
    [],
  );
  return (
    <main className="scene" data-testid="camp-screen">
      <section ref={stageRef} className="camp-stage" data-testid="totem-stage" data-yaw={orbit.cam.yawDeg.toFixed(1)} data-pitch="0">
        <CampScene blocks={blocks} yawDeg={orbit.cam.yawDeg} width={size.w} height={size.h} onTurn={(d) => nudge(d * CAMP_STEP_DEG)} effects={fx} victory={win} ambient={ambient} />
      </section>
      <div style={{ position: 'absolute', left: 8, right: 8, bottom: 8, zIndex: 7000, display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }} data-testid="fx-bench">
        <button type="button" onClick={() => play('glue')} data-testid="bench-glue">Incastro</button>
        <button type="button" onClick={() => play('fire')} data-testid="bench-fire">Fuoco</button>
        <button type="button" onClick={() => setWin((v) => !v)} data-testid="bench-win">Vittoria</button>
        <button type="button" onClick={() => setAmbient((v) => !v)} data-testid="bench-ambient">Home</button>
      </div>
      <div className="scene-hud">
        <IconButton icon="home" label="Home" onClick={() => go('home')} />
      </div>
    </main>
  );
}
