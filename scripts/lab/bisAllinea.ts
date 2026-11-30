/**
 * «Mossa bis»: se la tua mossa crea un allineamento (e non chiude il totem) hai una seconda mossa; la seconda NON può chiudere il totem
 * e il turno finisce comunque (anche se allinea). La seconda è facoltativa (`opz`) oppure obbligatoria se esiste una mossa non chiudente (`obb`).
 * Misura chi vince con gioco perfetto: da totem casuale (tutte le partenze valide) e dal Caos.
 * Uso: npx tsx scripts/lab/bisAllinea.ts [altezza ...]
 */
import { isFinished, isValidStart, legalMoves, turnGroup } from '../../src/domain/interlock/model';
import { locksFromOrientations } from '../../src/domain/rules/kernel';

const heights = process.argv.slice(2).map(Number);
if (!heights.length) heights.push(3, 4, 5);
type Kind = 'classico' | 'opz' | 'obb';

const newLock = (a: number[], b: number[]) => {
  const la = locksFromOrientations(a), lb = locksFromOrientations(b);
  return lb.some((v, i) => v && !la[i]);
};

function solver(kind: Kind) {
  const memo = new Map<number, boolean>();
  const enc = (o: number[]) => o.reduce((c, v, i) => c + v * 6 ** i, 0);
  const win = (o: number[]): boolean => {
    const k = enc(o);
    const hit = memo.get(k);
    if (hit !== undefined) return hit;
    let res = false;
    for (const m of legalMoves(o)) {
      const q = turnGroup(o, m);
      if (isFinished(q)) { res = true; break; }
      if (kind === 'classico' || !newLock(o, q)) {
        if (!win(q)) { res = true; break; }
        continue;
      }
      // mossa bis: la seconda non può chiudere; il turno finisce comunque
      const seconds = legalMoves(q).map((m2) => turnGroup(q, m2)).filter((r) => !isFinished(r));
      if (kind === 'opz' && !win(q)) { res = true; break; }
      if (seconds.length) { if (seconds.some((r) => !win(r))) { res = true; break; } }
      else if (!win(q)) { res = true; break; } // nessuna seconda possibile: il turno passa
    }
    memo.set(k, res);
    return res;
  };
  return win;
}
function caosFirstWins(n: number, kind: Kind) {
  const w = solver(kind);
  const memo = new Map<string, boolean>();
  const win = (o: number[], ord: boolean): boolean => {
    if (ord) return w(o);
    const k = o.join('');
    const hit = memo.get(k);
    if (hit !== undefined) return hit;
    let res = false;
    outer: for (let i = 0; i < n; i++) for (let s = 1; s <= 5 - o[i]; s++) {
      const q = o.slice(); q[i] += s;
      if (!win(q, q.every((v) => v !== 0))) { res = true; break outer; }
    }
    memo.set(k, res);
    return res;
  };
  return win(new Array(n).fill(0), false);
}
for (const n of heights) {
  for (const kind of ['classico', 'opz', 'obb'] as Kind[]) {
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
    console.log(`${n} teste, ${kind}: da totem casuale chi inizia vince ${(100 * first / valid).toFixed(1)}% (${first}/${valid}); dal Caos vince il ${caosFirstWins(n, kind) ? 'PRIMO' : 'SECONDO'}`);
  }
}
