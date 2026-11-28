/** I blocchi da disegnare, uno per animale: con la Paura un animale cambia posto, quindi orientamento e posizione seguono lui e non il posto. */
import { makeBlockDefinition } from '../../domain/model/blocks';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import { effectOfAnimal } from '../../domain/interlock/sleep';
import type { IState } from '../../domain/interlock/model';
import type { totemFor } from '../../domain/model/constants';

/** `angles` e `posF` sono per animale (indice di partenza): gli orientamenti e le posizioni (anche frazionarie, durante lo scivolamento). */
export function totemBlocks(state: Pick<IState, 'sleep'>, order: ReturnType<typeof totemFor>, angles: number[], posF: number[]): RenderBlock[] {
  const perm = state.sleep?.perm;
  const sleeper = state.sleep ? state.sleep.sleeper : -1;
  const angry = state.sleep?.angry ?? -1;
  return order.map((id, a) => {
    const pos = perm ? perm.indexOf(a) : a;
    return { def: makeBlockDefinition(id), angle: angles[a], stackIndex: posF[a] ?? pos, asleep: pos === sleeper, angry: pos === angry, effect: effectOfAnimal(state, pos) };
  });
}
