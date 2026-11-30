/**
 * «Caos e Ordine con doppia mossa di chiusura»: il totem parte tutto a 0; in Caos si ruota una testa da sola (1..5 scatti,
 * mai di nuovo a 0, quindi orientamento crescente fino a 5); finito il Caos (nessuna testa a 0) si gioca il classico. In più,
 * nell'Ordine si possono giocare due mosse classiche di fila se la seconda chiude il totem.
 * Misura chi vince con gioco perfetto (primo o secondo) e quanto spesso la doppia mossa serve.
 * Uso: npx tsx scripts/lab/chaosDoppia.ts [altezza ...]
 */
import { isFinished, legalMoves, turnGroup } from '../../src/domain/interlock/model';

const heights = process.argv.slice(2).map(Number);
if (!heights.length) heights.push(3, 4, 5, 6);

function run(n: number, doppia: boolean) {
  const memo = new Map<string, boolean>();
  let doublesUsed = 0;
  let doublesDecisive = 0;
  const key = (o: number[], ord: boolean) => o.join('') + (ord ? 'o' : 'c');
  /** true = chi muove vince. */
  const win = (o: number[], ord: boolean): boolean => {
    const k = key(o, ord);
    const hit = memo.get(k);
    if (hit !== undefined) return hit;
    let res = false;
    if (!ord) {
      outer: for (let i = 0; i < n; i++) {
        for (let s = 1; s <= 5 - o[i]; s++) {
          const q = o.slice();
          q[i] += s;
          const nextOrd = q.every((v) => v !== 0);
          if (!win(q, nextOrd)) { res = true; break outer; }
        }
      }
    } else if (isFinished(o)) {
      res = false; // l'avversario ha chiuso
    } else {
      const ms = legalMoves(o);
      let single = false;
      for (const m of ms) {
        const q = turnGroup(o, m);
        if (isFinished(q) || !win(q, true)) { single = true; break; }
      }
      res = single;
      if (!single && doppia) {
        outer2: for (const m of ms) {
          const q = turnGroup(o, m);
          for (const m2 of legalMoves(q)) {
            if (isFinished(turnGroup(q, m2))) { res = true; doublesDecisive++; break outer2; }
          }
        }
      }
    }
    memo.set(k, res);
    return res;
  };
  const start = new Array(n).fill(0);
  const first = win(start, false);
  // quante posizioni dell'Ordine hanno una doppia vincente (e nessuna mossa semplice vincente)
  let ordStates = 0;
  let withDouble = 0;
  for (const [k, v] of memo) {
    if (!k.endsWith('o')) continue;
    ordStates++;
    void v;
  }
  void doublesUsed; void withDouble;
  return { first, ordStates, doublesDecisive };
}

for (const n of heights) {
  const a = run(n, false);
  const b = run(n, true);
  console.log(`${n} teste: classico → vince il ${a.first ? 'PRIMO' : 'SECONDO'} (stati Ordine ${a.ordStates}); con doppia mossa → vince il ${b.first ? 'PRIMO' : 'SECONDO'} (posizioni dove la doppia decide: ${b.doublesDecisive})`);
}
