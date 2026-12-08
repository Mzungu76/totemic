/**
 * Uccelli in fila (08/12/2026): da dove vengono le patte? Classifica le posizioni patte per distanza aquila–gufo e mostra una partita
 * perfetta dalla partenza fino alla prima ripetizione. Uso: npx tsx scripts/lab/owlDraw.ts [teste] [magie]
 */
import { isOver, labApply, labMoves, labStart, type LabMove, type LabRules, type LabState } from '../../src/lab/engine';
import { codeOf, indexOf, perfectMove, solve } from '../../src/lab/solver';
import { mulberry } from '../../src/lab/stats';
import { VOLO_RULES } from '../../src/domain/interlock/voloBot';

const N = Number(process.argv[2] ?? 4);
const magic = Number(process.argv[3] ?? 0);
const r: LabRules = { ...VOLO_RULES, magic, birdOrder: true, id: 'order', name: 'Uccelli in fila' };
const start = labStart(r, N, 0);
const sol = solve(r, N, start, undefined, 20_000_000, 400_000_000)!;
const val = (s: LabState) => sol.value[indexOf(sol, codeOf(s, sol.lay))];

// tutte le posizioni raggiungibili
const seen = new Map<number, LabState>();
const q: LabState[] = [start];
seen.set(codeOf(start, sol.lay), start);
while (q.length) {
  const s = q.pop()!;
  for (const m of labMoves(r, s)) {
    const t = labApply(r, s, m);
    if (isOver(t) || t.blocked) continue;
    const c = codeOf(t, sol.lay);
    if (!seen.has(c)) { seen.set(c, t); q.push(t); }
  }
}
// per coppia (aquila, gufo): posizioni, patte, e patte in cui il gufo non ha nessun volo possibile
const tab = new Map<string, { all: number; draw: number; drawOwlStuck: number; drawNoBirdFly: number }>();
for (const s of seen.values()) {
  if (s.opening) continue;
  const e = s.perm.indexOf(N - 1), w = s.perm.indexOf(N - 2);
  const k = `aquila ${e + 1}ª, gufo ${w + 1}ª`;
  const row = tab.get(k) ?? { all: 0, draw: 0, drawOwlStuck: 0, drawNoBirdFly: 0 };
  row.all++;
  if (val(s) === 0) {
    row.draw++;
    const ms = labMoves(r, s);
    const owlFly = ms.some((m) => m.k === 'shift' && m.from === w);
    const anyFly = ms.some((m) => m.k === 'shift');
    if (!owlFly) row.drawOwlStuck++;
    if (!anyFly) row.drawNoBirdFly++;
  }
  tab.set(k, row);
}
console.log('posizioni dopo l’apertura (altezza dal basso, 1ª = sopra il Fuoco)');
for (const [k, v] of [...tab].sort()) console.log(k.padEnd(24), JSON.stringify(v));

// partita perfetta dalla partenza fino alla prima ripetizione
const show = (s: LabState) => `${s.o.join('')} [${s.perm.map((p) => (p === N - 1 ? 'A' : p === N - 2 ? 'G' : '·')).join('')}]`;
const mv = (s: LabState, m: LabMove) => m.k === 'shift' ? `${s.perm[m.from] === N - 1 ? 'aquila' : 'gufo'} ${m.from + 1}→${m.to + 1}` : m.k === 'turn' ? `gira ${m.pos + 1} di ${m.steps}` : JSON.stringify(m);
for (let seed = 1; seed <= 3; seed++) {
  const rand = mulberry(seed);
  let s = start;
  const rep = new Map<number, number>();
  const line: string[] = [];
  for (let p = 0; p < 80 && !isOver(s); p++) {
    const c = codeOf(s, sol.lay);
    if (rep.has(c)) { line.push(`… ripete la posizione del passo ${rep.get(c)}`); break; }
    rep.set(c, p);
    const m = perfectMove(r, sol, s, rand, (a, b) => labApply(r, a, b));
    line.push(`${p}. G${s.cur + 1} ${show(s)} v=${val(s)}  ${mv(s, m)}`);
    s = labApply(r, s, m);
  }
  console.log(`\npartita ${seed}:\n${line.join('\n')}`);
}
