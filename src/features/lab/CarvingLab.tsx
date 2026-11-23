/**
 * Laboratorio del totem intagliato (solo sviluppo o ?dev=1): mostra la torre nella scena
 * con orientamento e camera scelti da parametri nell'indirizzo:
 *   #/lab3d?o=2&yaw=0&pitch=14&time=night&mix=1&carved=0
 *   o      scatto 0-5 per tutti i blocchi (Totem completo); mix=1: orientamenti diversi
 *   carved 0 = versione precedente (prismi lisci), per confronto
 */
import { useMemo } from 'react';
import { ANIMAL_IDS } from '../../domain/model/constants';
import { makeBlockDefinition } from '../../domain/model/blocks';
import { CampBackdrop } from '../../components/CampBackdrop';
import { TotemRenderer, type RenderBlock } from '../../rendering/components/TotemRenderer';
import type { SceneTime } from '../../rendering/scene/worldScene';

function param(name: string, fallback: string): string {
  const q = window.location.hash.split('?')[1] ?? '';
  return new URLSearchParams(q).get(name) ?? fallback;
}

export function CarvingLab() {
  const o = Number(param('o', '0'));
  const yaw = Number(param('yaw', '0'));
  const pitch = Number(param('pitch', '14'));
  const time = param('time', 'night') as SceneTime;
  const mix = param('mix', '0') === '1';
  const carved = param('carved', '1') !== '0';
  const blocks: RenderBlock[] = useMemo(() => ANIMAL_IDS.map((a, i) => ({ def: makeBlockDefinition(a), angle: mix ? [0, 2, 5, 1, 3, 4][i] : o, stackIndex: i })), [o, mix]);
  return (
    <main className="scene" data-testid="carving-lab">
      <CampBackdrop time={time} />
      <div className="scene-stage" style={{ top: 8, bottom: 8 }}>
        <section className="totem-stage" style={{ flex: 1 }}>
          <TotemRenderer blocks={blocks} locks={[false, false, false, false, false, false]} view="free" camera={{ yawDeg: yaw, pitchDeg: pitch }} scene={{ time, carved, fireDistance: 140 }} showRuler={false} />
        </section>
      </div>
    </main>
  );
}
