/**
 * Accampamento: il totem al centro, il fuoco sacro davanti, le tende attorno. Le frecce incise
 * sul terreno fanno girare tutto il paesaggio insieme al totem. Qui non c'è ancora una partita:
 * le regole del nuovo gioco (identità segrete) sono in definizione.
 */
import { useMemo, useState } from 'react';
import { ANIMAL_IDS } from '../../domain/model/constants';
import { makeBlockDefinition } from '../../domain/model/blocks';
import { useApp } from '../../app/AppContext';
import { IconButton } from '../../components/Button';
import { CampBackdrop } from '../../components/CampBackdrop';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import { systemPrefersReducedMotion } from '../../services/settings';
import { TotemStage } from '../game/TotemStage';

/** Inclinazione fissa della camera: è quella delle illustrazioni. */
const PITCH = 14;
/** Rotazione (scatti da 60°) con cui ogni testa si presenta all'inizio. */
const START_ANGLES = [0, 2, 4, 1, 5, 3];

export function CampScreen() {
  const { settings, go } = useApp();
  const [yaw, setYaw] = useState(0);
  const blocks: RenderBlock[] = useMemo(
    () => ANIMAL_IDS.map((id, pos) => ({ def: makeBlockDefinition(id), angle: START_ANGLES[pos], stackIndex: pos })),
    [],
  );
  return (
    <main className="scene" data-testid="camp-screen">
      <CampBackdrop time="night" yaw={yaw} />
      <div className="scene-stage">
        <TotemStage
          blocks={blocks}
          locks={[false, false, false, false, false, false]}
          selected={[]}
          selectable={[]}
          flashLinks={[]}
          fireLit={false}
          interactive={false}
          onSelect={() => undefined}
          showRuler={false}
          reducedMotion={settings.reducedMotion ?? systemPrefersReducedMotion()}
          home={{ yawDeg: 0, pitchDeg: PITCH }}
          onYaw={setYaw}
          scene={{ time: 'night', fireDistance: 140, groundRadius: 400 }}
        />
      </div>
      <div className="scene-hud">
        <IconButton icon="home" label="Home" onClick={() => go('home')} />
      </div>
    </main>
  );
}
