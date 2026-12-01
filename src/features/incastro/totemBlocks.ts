/** I blocchi da disegnare, uno per animale: con la Paura un animale cambia posto, quindi orientamento e posizione seguono lui e non il posto. */
import { makeBlockDefinition } from '../../domain/model/blocks';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import { angrySet, effectOfAnimal, frightenedAt } from '../../domain/interlock/sleep';
import type { IState } from '../../domain/interlock/model';
import type { totemFor } from '../../domain/model/constants';

/**
 * Variante «Due giri»: la testa parte un po' desaturata e torna a colori normali al primo scatto OLTRE il Fuoco (avanzamento 7 o più).
 * Ferma davanti al Fuoco a fine primo giro (avanzamento 6) resta desaturata.
 */
function lapTone(state: Pick<IState, 'sleep' | 'o'>, pos: number): { lapPending?: boolean } {
  const laps = state.sleep?.laps;
  if (!laps) return {};
  const c = 6 * laps[pos] + state.o[pos];
  return c <= 6 ? { lapPending: true } : {};
}

/** `angles` e `posF` sono per animale (indice di partenza): gli orientamenti e le posizioni (anche frazionarie, durante lo scivolamento). */
export function totemBlocks(state: Pick<IState, 'sleep' | 'o'>, order: ReturnType<typeof totemFor>, angles: number[], posF: number[], angryOverride = -1, bright: readonly number[] | null = null): RenderBlock[] {
  const perm = state.sleep?.perm;
  const sleeper = state.sleep ? state.sleep.sleeper : -1;
  // la Rabbia dura finché l'avversario non ha finito la sua mossa: `angryOverride` tiene il volto arrabbiato anche dopo che lo stato l'ha già calmato
  const angrySetNow = angrySet(state);
  const angry = angrySetNow.length ? -1 : angryOverride;
  return order.map((id, a) => {
    const pos = perm ? perm.indexOf(a) : a;
    return { def: makeBlockDefinition(id), angle: angles[a], stackIndex: posF[a] ?? pos, asleep: pos === sleeper, angry: pos === angry || angrySetNow.includes(pos), frightened: !!frightenedAt(state, pos), effect: effectOfAnimal(state, pos), ...(bright ? { dim: !bright.includes(pos) } : {}), ...lapTone(state, pos) };
  });
}
