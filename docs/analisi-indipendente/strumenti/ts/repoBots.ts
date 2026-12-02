// Bot del repository (botSleepMove, livelli 0-3) contro l'agente perfetto (oracolo C++) e tra loro; errori misurati con l'oracolo.
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { createGameFrom, type IMove, type IState } from '../../../../src/domain/interlock/model';
import { applySleepMove, botSleepMove, inOpening, sleepMoves, withRounds } from '../../../../src/domain/interlock/sleep';
import { createRng } from '../../../../src/domain/model/rng';

const [n, target, games, seed, ...pairs] = process.argv.slice(2);
const N = Number(n), T = Number(target);
const proc = spawn(new URL('../oracle', import.meta.url).pathname, [n, target]);
const rl = createInterface({ input: proc.stdout });
const waiters: ((s: string) => void)[] = [];
rl.on('line', (l) => waiters.shift()?.(l));
const ask = (q: string) => new Promise<string>((res) => { waiters.push(res); proc.stdin.write(q + '\n'); });
const canon = (s: IState) => {
  const sl = s.sleep!; const c = s.current, d = c === 0 ? 1 : 0;
  const inv = (sl.used[c] ? 1 : 0) | (sl.rageUsed![c] ? 2 : 0) | (sl.fearUsed![c] ? 4 : 0) | (sl.used[d] ? 8 : 0) | (sl.rageUsed![d] ? 16 : 0) | (sl.fearUsed![d] ? 32 : 0);
  return [s.o.length, s.o.join(''), inOpening(s) ? 1 : 0, sl.sleeper, sl.angry ?? -1, inv, sl.slept.reduce((m, p) => m | (1 << p), 0), s.turn === 0 ? 1 : 0, sl.rounds!.pts[c], sl.rounds!.pts[d], sl.rounds!.target ?? 2].join(' ');
};
const key = (m: IMove) => `${m.steps > 0 ? 0 : m.steps === 0 ? 1 : m.steps === -1 ? 2 : 3},${m.pos},${m.steps},${m.to ?? -1}`;

async function main() {
  await new Promise<void>((res) => waiters.push(() => res()));
  for (const pair of pairs) {
    const [a, b] = pair.split(':'); // livello 0..3 oppure "P" (perfetto)
    const rng = createRng(Number(seed));
    const st = { winsA: 0, startWins: 0, err: [0, 0], winPos: [0, 0], ms: [0, 0] };
    for (let g = 0; g < Number(games); g++) {
      const aFirst = g % 2 === 0;
      let s = withRounds(createGameFrom(Array(N).fill(1), 0), T);
      if (process.env.NOFX) s = { ...s, sleep: { ...s.sleep!, used: [true, true], rageUsed: [true, true], fearUsed: [true, true] } };
      const who = (cur: 0 | 1) => ((cur === 0) === aFirst ? 0 : 1); // 0 = A
      let guard = 0;
      while (!s.over && guard++ < 3000) {
        const w = who(s.current);
        const spec = w === 0 ? a : b;
        const ans = (await ask(canon(s))).split(' ');
        const win = ans[0] === '1';
        const info = new Map(ans.slice(1).map((x) => { const [k, ww, p] = x.split(':'); return [k, { w: ww === '1', p: Number(p) }] as const; }));
        let m: IMove;
        const t0 = Date.now();
        if (spec === 'P') {
          const all = sleepMoves(s);
          const wins = all.filter((x) => info.get(key(x))!.w);
          if (wins.length) m = wins[Math.floor(rng.next() * wins.length)];
          else { const best = Math.max(...all.map((x) => info.get(key(x))!.p)); const sl = all.filter((x) => info.get(key(x))!.p === best); m = sl[Math.floor(rng.next() * sl.length)]; }
        } else m = botSleepMove(s, Number(spec), () => rng.next());
        st.ms[w] += Date.now() - t0;
        if (win) { st.winPos[w]++; if (!info.get(key(m))!.w) st.err[w]++; }
        s = applySleepMove(s, m);
      }
      const wa = who(s.winner as 0 | 1) === 0;
      if (wa) st.winsA++;
      if (wa === aFirst) st.startWins++;
    }
    const G = Number(games);
    const name = (x: string) => (x === 'P' ? 'Perfetto' : ['Facile', 'Medio', 'Difficile', 'Maestro'][Number(x)]);
    console.log(`${name(a)} vs ${name(b)} n=${N} t=${T}: A ${st.winsA}/${G} = ${(st.winsA / G).toFixed(3)} | chi inizia vince ${(st.startWins / G).toFixed(3)} | errori A ${(100 * st.err[0] / Math.max(1, st.winPos[0])).toFixed(1)}% su ${st.winPos[0]} posizioni vinte, B ${(100 * st.err[1] / Math.max(1, st.winPos[1])).toFixed(1)}% su ${st.winPos[1]} | ms/partita A ${(st.ms[0] / G).toFixed(0)} B ${(st.ms[1] / G).toFixed(0)}`);
  }
  proc.kill();
}
main();
