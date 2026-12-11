/** I blocchi da disegnare, uno per animale: con la Paura un animale cambia posto, quindi orientamento e posizione seguono lui e non il posto. */
import { makeBlockDefinition } from '../../domain/model/blocks';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import { angrySet, effectOfAnimal, feuds, frightenedAt, inOpening } from '../../domain/interlock/sleep';
import type { IState } from '../../domain/interlock/model';
import type { totemFor } from '../../domain/model/constants';

/** `angles` e `posF` sono per animale (indice di partenza): gli orientamenti e le posizioni (anche frazionarie, durante lo scivolamento). */
export function totemBlocks(state: Pick<IState, 'sleep' | 'o' | 'over'>, order: ReturnType<typeof totemFor>, angles: number[], posF: number[], angryOverride = -1, bright: readonly number[] | null = null): RenderBlock[] {
  const perm = state.sleep?.perm;
  const sleeper = state.sleep ? state.sleep.sleeper : -1;
  // la Rabbia dura finché l'avversario non ha finito la sua mossa: `angryOverride` tiene il volto arrabbiato anche dopo che lo stato l'ha già calmato
  const angrySetNow = angrySet(state);
  const angry = angrySetNow.length ? -1 : angryOverride;
  // Spezza e Sigilla: le teste ai lati del giunto appena spezzato sono in lite (facce arrabbiate, stesso colore)
  const feudOf = new Map<number, string>();
  for (const f of feuds(state)) for (const h of f.heads) feudOf.set(h, f.color);
  // apertura: le teste che non hanno ancora lasciato il Fuoco restano spente (open[animale] = 0)
  const opening = inOpening(state) ? state.sleep!.open! : null;
  return order.map((id, a) => {
    const pos = perm ? perm.indexOf(a) : a;
    const feud = feudOf.get(pos);
    return { def: makeBlockDefinition(id), angle: angles[a], stackIndex: posF[a] ?? pos, asleep: pos === sleeper, angry: pos === angry || angrySetNow.includes(pos) || !!feud, ...(feud ? { feud } : {}), frightened: !!frightenedAt(state, pos), effect: effectOfAnimal(state, pos), ...(state.sleep?.jumped?.includes(a) ? { jumped: true } : {}), ...(bright ? { dim: !bright.includes(pos) } : {}), ...(opening ? { opening: opening[a] === 0 } : {}) };
  });
}
