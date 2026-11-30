/**
 * Equilibrio delle partenze casuali nelle varianti senza effetti, con la prima mossa limitata a un solo scatto (regola del gioco):
 *   classico, caccia (la doppia che chiude, sempre), bis (seconda mossa dopo un allineamento, facoltativa, non chiude).
 * Uso: npx tsx scripts/lab/variantiStart.ts [altezza ...]
 */
import { isFinished, isValidStart, legalMoves, turnGroup, closingMove } from '../../src/domain/interlock/model';
import { locksFromOrientations } from '../../src/domain/rules/kernel';

const heights = process.argv.slice(2).map(Number);
if (!heights.length) heights.push(4, 5, 6);
type Kind = 'classico' | 'caccia' | 'bis';
const newLock = (a: number[], b: number[]) => {
  const la = locksFromOrientations(a), lb = locksFromOrientations(b);
  return lb.some((v, i) => v && !la[i]);
};

function solver(kind: Kind) {
  const memo = new Map<number, boolean>();
  const enc = (o: number[]) => o.reduce((c, v, i) => c + v * 6 ** i, 0);
  const win = (o: number[], first: boolean): boolean => {
    const k = enc(o) * 2 + (first ? 1 : 0);
    const hit = memo.get(k);
    if (hit !== undefined) return hit;
    let res = false;
    for (const m of legalMoves(o)) {
      if (first && m.steps > 1) continue;
      const q = turnGroup(o, m);
      if (isFinished(q)) { res = true; break; }
      if (kind === 'caccia' && closingMove(q)) { res = true; break; }
      if (kind === 'bis' && newLock(o, q)) {
        if (!win(q, false)) { res = true; break; } // facoltativa: ci si ferma
        for (const m2 of legalMoves(q)) {
          const r = turnGroup(q, m2);
          if (!isFinished(r) && !win(r, false)) { res = true; break; }
        }
        if (res) break;
        continue;
      }
      if (!win(q, false)) { res = true; break; }
    }
    memo.set(k, res);
    return res;
  };
  return (o: number[]) => win(o, true);
}
for (const n of heights) {
  for (const kind of ['classico', 'caccia', 'bis'] as Kind[]) {
    const w = solver(kind);
    let valid = 0, first = 0;
    const o = new Array(n).fill(0);
    for (let c = 0; c < 6 ** n; c++) {
      let x = c;
      for (let i = 0; i < n; i++) { o[i] = x % 6; x = Math.floor(x / 6); }
      if (!isValidStart(o)) continue;
      valid++;
      if (w(o.slice())) first++;
    }
    console.log(`${n} teste, ${kind}: chi inizia vince ${(100 * first / valid).toFixed(1)}% (${first}/${valid}); partenze vinte dal secondo: ${valid - first}`);
  }
}
