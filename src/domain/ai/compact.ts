/**
 * Rappresentazione compatta per AI e audit.
 *
 * Lo stato logico dipende solo dagli orientamenti (l'identità animale dei
 * blocchi non influisce sulle regole) e, per l'invariante locked ⇔ d = 0,
 * i collegamenti sono derivabili dagli orientamenti. Quindi ogni posizione è
 * un intero in base 6: code = Σ o[i]·6^i, con 6^6 = 46 656 stati possibili.
 * Lo stato vinto è unico: code = 0 (tutti gli orientamenti a 0).
 *
 * Riduzione di simmetrie: NON applicata. La base fissa a 0° rompe la simmetria
 * rotazionale e l'ordine dal basso verso l'alto rompe quella di riflessione,
 * quindi non esistono simmetrie matematicamente corrette da sfruttare.
 */
import { NUM_BLOCKS } from '../model/constants';
import type { GameState, RulesConfig } from '../model/types';
import { groupBounds, isAnchoredBounds, locksFromOrientations, runRotation } from '../rules/kernel';

export const NUM_STATES = 6 ** NUM_BLOCKS;
export const WIN_CODE = 0;

export function encode(o: readonly number[]): number {
  let c = 0;
  for (let i = NUM_BLOCKS - 1; i >= 0; i--) c = c * 6 + o[i];
  return c;
}

export function decode(code: number): number[] {
  const o = new Array<number>(NUM_BLOCKS);
  for (let i = 0; i < NUM_BLOCKS; i++) {
    o[i] = code % 6;
    code = Math.floor(code / 6);
  }
  return o;
}

export function stateCode(state: GameState): number {
  return encode(state.blocks.map((b) => b.orientation));
}

export function missingLinks(code: number): number {
  return locksFromOrientations(decode(code)).filter((l) => !l).length;
}

export interface Child {
  /** Posizione del blocco più basso del gruppo che si muove. */
  index: number;
  steps: number;
  child: number;
  newLocks: number;
  merges: number;
  groupSize: number;
}

export interface CompactRules {
  mustCreateLockPerMove: boolean;
  maxStepsPerMove: number;
  stopOnFirstLock?: boolean;
}

const cache = new Map<string, Map<number, Child[]>>();

function rulesKey(r: CompactRules): string {
  return `${r.mustCreateLockPerMove ? 1 : 0}:${r.maxStepsPerMove}:${r.stopOnFirstLock ? 1 : 0}`;
}

export function toCompactRules(r: RulesConfig): CompactRules {
  return {
    mustCreateLockPerMove: r.mustCreateLockPerMove,
    maxStepsPerMove: r.maxStepsPerMove,
    stopOnFirstLock: r.stopOnFirstLock,
  };
}

/**
 * Esiti distinti di tutte le mosse legali da `code` (uno per stato risultante,
 * con il numero minimo di scatti). Usa lo stesso kernel del motore: nessuna
 * regola duplicata. Risultati memorizzati per configurazione di regole.
 */
export function childrenOf(code: number, rules: CompactRules): Child[] {
  const key = rulesKey(rules);
  let table = cache.get(key);
  if (!table) {
    table = new Map();
    cache.set(key, table);
  }
  const hit = table.get(code);
  if (hit) return hit;
  const out: Child[] = [];
  if (code !== WIN_CODE) {
    const o = decode(code);
    const locked = locksFromOrientations(o);
    const seen = new Set<number>();
    let i = 0;
    while (i < NUM_BLOCKS) {
      const [lo, hi] = groupBounds(locked, i);
      if (!isAnchoredBounds(locked, lo)) {
        const r = runRotation(o, locked, lo, rules.maxStepsPerMove, rules.stopOnFirstLock ?? false);
        let created = 0;
        let merges = 0;
        for (const s of r.steps) {
          created += s.newLinks.length;
          if (!s.anchored) merges += s.newLinks.length;
          const c = encode(s.orientations);
          const valid = rules.mustCreateLockPerMove ? created > 0 : c !== code;
          if (valid && !seen.has(c)) {
            seen.add(c);
            out.push({ index: lo, steps: s.step, child: c, newLocks: created, merges, groupSize: hi - lo + 1 });
          }
        }
      }
      i = hi + 1;
    }
  }
  table.set(code, out);
  return out;
}

export function hasImmediateWin(code: number, rules: CompactRules): boolean {
  return childrenOf(code, rules).some((c) => c.child === WIN_CODE);
}

export function clearCompactCache(): void {
  cache.clear();
}
