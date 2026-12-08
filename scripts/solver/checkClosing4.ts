/**
 * Verifica della tabella dei totem che chiudono l'apertura (calcolata col motore C++ della valutazione) contro il solutore esatto
 * dell'app a 4 teste, con 3 Magie a testa: per ognuno dei 625 totem, chi muove dopo la chiusura vince?
 * Uso: npx tsx scripts/solver/checkClosing4.ts <file della tabella a 4 teste>
 */
import { readFileSync } from 'node:fs';
import { labStart, type LabState } from '../../src/lab/engine';
import { codeOf, indexOf, solve } from '../../src/lab/solver';
import { VOLO_RULES } from '../../src/domain/interlock/voloBot';

const rows = readFileSync(process.argv[2], 'utf8').trim().split('\n').map((l) => l.split(' '));
const bits = rows.find((r) => r[0] === '3' && r[1] === '3')![2];
const r = VOLO_RULES;
const sol = solve(r, 4, labStart(r, 4, 0), undefined, 20_000_000, 400_000_000)!;
let same = 0, diff = 0, missing = 0;
for (let c = 0; c < 625; c++) {
  const o = [0, 1, 2, 3].map((i) => 1 + (Math.floor(c / 5 ** i) % 5));
  const s: LabState = { ...labStart(r, 4, 0), o, opening: false, cur: 0 };
  const i = indexOf(sol, codeOf(s, sol.lay));
  if (i < 0) { missing++; continue; }
  if ((sol.value[i] === 1) === (bits[c] === '1')) same++; else diff++;
}
console.log({ same, diff, missing });
