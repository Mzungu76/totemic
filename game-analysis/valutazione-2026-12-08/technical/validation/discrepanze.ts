// Prove mirate di comportamenti del motore dell'app che il regolamento non descrive (o descrive diversamente).
import { createGameFrom, type IState } from '../../../../src/domain/interlock/model';
import { applySleepMove, sleepMoves, voloMoves, withRounds } from '../../../../src/domain/interlock/sleep';
const after = (o: number[]): IState => { const g = withRounds(createGameFrom(o.map(() => 0), 0), 1); return { ...g, o, turn: 10, sleep: { ...g.sleep!, open: o.map(() => 1) } }; };
// 1. Gufo (pos. 2) e Aquila (pos. 3) guardano uguale; l'avversario addormenta l'Aquila. Per il regolamento la testa che dorme «non vale per
//    gli allineamenti», quindi il Gufo non sarebbe allineato e potrebbe volare. Il motore?
let s = after([1, 2, 3, 3]);
s = applySleepMove(s, { pos: 3, steps: 0 });
console.log('1. Aquila addormentata, Gufo uguale a lei: voli del Gufo =', voloMoves(s, 2).length, '| rotazioni del Gufo =', sleepMoves(s).filter((m) => m.steps > 0 && m.pos === 2).map((m) => m.steps).join(','));
// 2. Sonno sulla base allineata al Fuoco: il gruppo sopra, prima fermo, torna libero?
let t = after([0, 0, 0, 4]);
console.log('2a. prima: gruppi mobili', sleepMoves(t).filter((m) => m.steps > 0).map((m) => `${m.pos}+${m.steps}`).join(' '));
t = applySleepMove(t, { pos: 0, steps: 0 });
console.log('2b. Lupo (base, 4 teste) addormentato: rotazioni possibili', sleepMoves(t).filter((m) => m.steps > 0).map((m) => `${m.pos}+${m.steps}`).join(' '));
// 3. Sonno su una testa a metà: il gruppo SOTTO di lei non si ferma più su di lei (nessun limite dall'alto)
let u = after([1, 3, 3, 5]);
u = applySleepMove(u, { pos: 2, steps: 0 });
console.log('3. Gufo (pos. 2) addormentato: rotazioni del Puma (pos. 1) =', sleepMoves(u).filter((m) => m.steps > 0 && m.pos === 1).map((m) => m.steps).join(','));
