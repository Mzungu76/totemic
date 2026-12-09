/**
 * Scrive `src/domain/interlock/voloQuietMoves.ts` dalle uscite di `quietMoves` (righe «blocco c k a b»): per ogni altezza le voci
 * (blocco · 6^n + c) · 512 + k · 64 + a · 8 + b, in ordine crescente, come Uint32 little-endian in base64.
 * Uso: npx tsx scripts/solver/makeQuietMoves.ts <teste>:<file>[,<file>…] …
 */
import { readFileSync, writeFileSync } from 'node:fs';

const out: string[] = [];
let count = '';
for (const arg of process.argv.slice(2)) {
  const [nStr, files] = arg.split(':');
  const n = Number(nStr);
  const entries: number[] = [];
  for (const f of files.split(','))
    for (const l of readFileSync(f, 'utf8').trim().split('\n').filter(Boolean)) {
      const [block, c, k, a, b] = l.split(' ').map(Number);
      entries.push((block * 6 ** n + c) * 512 + k * 64 + a * 8 + b);
    }
  entries.sort((x, y) => x - y);
  const buf = Buffer.alloc(entries.length * 4);
  entries.forEach((e, i) => buf.writeUInt32LE(e, i * 4));
  out.push(`  ${n}: '${buf.toString('base64')}',`);
  count += ` ${n} teste: ${entries.length} posizioni.`;
}
writeFileSync('src/domain/interlock/voloQuietMoves.ts', `/**
 * Generato da \`scripts/solver/makeQuietMoves.ts\`: non modificare a mano. Mossa vincente (Magia o volo) delle posizioni quiete vinte in cui
 * nessuna rotazione vince, calcolata col motore della valutazione del 08/12/2026 (\`scripts/solver/quietMoves.cpp\`, 09/12/2026). Stessi
 * blocchi di \`voloQuietTables.ts\`.${count}
 */
export const QUIET_MOVES: Record<number, string> = {
${out.join('\n')}
};
`);
