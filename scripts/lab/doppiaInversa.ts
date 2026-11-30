/**
 * «Doppia mossa al contrario»: in ogni turno si può giocare una mossa oppure due mosse classiche di fila, ma la doppia NON può chiudere il totem
 * (ne' la prima ne' la seconda): per vincere serve una mossa singola. Misura chi vince con gioco perfetto.
 *   - da totem casuale (tutte le partenze valide) e dal Caos (partenza allineata, una testa per volta, mai di nuovo a 0).
 * Uso: npx tsx scripts/lab/doppiaInversa.ts [altezza ...]
 */
import { isFinished, isValidStart, legalMoves, turnGroup } from '../../src/domain/interlock/model';

const heights = process.argv.slice(2).map(Number);
if (!heights.length) heights.push(3, 4, 5);

function solver(doppia: boolean) {
  const memo = new Map<number, boolean>();
  const enc = (o: number[]) => o.reduce((c, v, i) => c + v * 6 ** i, 0);
  /** true = chi muove vince (Ordine). */
  const win = (o: number[]): boolean => {
    const k = enc(o);
    const hit = memo.get(k);
    if (hit !== undefined) return hit;
    let res = false;
    const ms = legalMoves(o);
    for (const m of ms) {
      const q = turnGroup(o, m);
      if (isFinished(q) || !win(q)) { res = true; break; }
      if (doppia) {
        for (const m2 of legalMoves(q)) {
          const r = turnGroup(q, m2);
          if (isFinished(r)) continue; // la doppia non può chiudere
          if (!win(r)) { res = true; break; }
        }
        if (res) break;
      }
    }
    memo.set(k, res);
    return res;
  };
  return win;
}
function caos(n: number, doppia: boolean) {
  // (n: altezza)
  const w = solver(doppia);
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
  for (const doppia of [false, true]) {
    const w = solver(doppia);
    let valid = 0, firstWins = 0;
    const o = new Array(n).fill(0);
    const total = 6 ** n;
    for (let c = 0; c < total; c++) {
      let x = c;
      for (let i = 0; i < n; i++) { o[i] = x % 6; x = Math.floor(x / 6); }
      if (!isValidStart(o)) continue;
      valid++;
      if (w(o.slice())) firstWins++;
    }
    console.log(`${n} teste, ${doppia ? 'con doppia vietata per chiudere' : 'classico'}: da totem casuale chi inizia vince ${(100 * firstWins / valid).toFixed(1)}% (${valid} partenze); dal Caos vince il ${caos(n, doppia) ? 'PRIMO' : 'SECONDO'}`);
  }
}
