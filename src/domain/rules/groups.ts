import { NUM_BLOCKS } from '../model/constants';
import type { GameState, LockState, RigidGroup } from '../model/types';

/**
 * Ricalcola i gruppi rigidi dai soli collegamenti: nessuna copia divergente.
 * Due blocchi consecutivi sono nello stesso gruppo se il collegamento tra loro
 * è permanente. Il gruppo che contiene la posizione 0 è ancorato se L0 è bloccato.
 */
export function deriveGroupsFrom(
  blockIdsBottomUp: readonly string[],
  locks: readonly LockState[],
): RigidGroup[] {
  const groups: RigidGroup[] = [];
  let start = 0;
  for (let i = 1; i <= NUM_BLOCKS; i++) {
    if (i === NUM_BLOCKS || !locks[i].locked) {
      const stackIndices = range(start, i - 1);
      groups.push({
        id: `g${start}-${i - 1}`,
        blockIds: stackIndices.map((k) => blockIdsBottomUp[k]),
        stackIndices,
        anchored: start === 0 && locks[0].locked,
      });
      start = i;
    }
  }
  return groups;
}

export function deriveRigidGroups(state: GameState): RigidGroup[] {
  return deriveGroupsFrom(
    state.blocks.map((b) => b.blockId),
    state.locks,
  );
}

export function isGroupAnchored(state: GameState, groupId: string): boolean {
  const g = deriveRigidGroups(state).find((x) => x.id === groupId);
  if (!g) throw new Error(`Gruppo sconosciuto: ${groupId}`);
  return g.anchored;
}

export function getGroupOfBlock(state: GameState, blockId: string): RigidGroup | undefined {
  return deriveRigidGroups(state).find((g) => g.blockIds.includes(blockId));
}

export function getMovableGroups(state: GameState): RigidGroup[] {
  return deriveRigidGroups(state).filter((g) => !g.anchored);
}

function range(a: number, b: number): number[] {
  const out: number[] = [];
  for (let i = a; i <= b; i++) out.push(i);
  return out;
}
