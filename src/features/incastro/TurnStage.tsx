import type { ComponentProps } from 'react';
import { CampStage } from '../../components/CampStage';
import { useTurntable } from './useTurntable';

/** La scena con la rotazione a dito: lo stato dell'angolo vive qui, così a ogni fotogramma si ridisegna solo la scena. */
export function TurnStage({ reduced, onFirstDrag, ...rest }: { reduced: boolean; onFirstDrag?: () => void } & Omit<ComponentProps<typeof CampStage>, 'yawDeg' | 'stage'>) {
  const turn = useTurntable(reduced, onFirstDrag);
  return <CampStage {...rest} yawDeg={turn.yaw} yawRef={turn.yawRef} stage={{ ...turn.bind, 'data-testid': 'totem-stage', 'data-yaw': Math.round(turn.yaw * 10) / 10, 'data-dragging': turn.dragging ? 'true' : 'false' } as never} />;
}
