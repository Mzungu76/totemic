/**
 * Genera il file iniziale del campo (`src/data/campo.json`): 20 spiriti con nome e carattere più 480 comparse deterministiche.
 * Serve una volta sola; dopo si modifica il JSON a mano o con `tools/editor-campo.html`.
 *   npx tsx scripts/generaCampo.ts
 */
import { writeFileSync } from 'node:fs';

interface P {
  id: string;
  name: string;
  pace: number;
  regularity: number;
  face: number | string;
}
type Spirit = Omit<P, 'id'>;

const NAMED: readonly Spirit[] = [
  { name: 'Nonno Luna Grigia', pace: 118, regularity: 0.9, face: 'bot-nonno' },
  { name: 'Falco Notturno', pace: 96, regularity: 0.9, face: 'bot-falco' },
  { name: 'Fiume Calmo', pace: 64, regularity: 0.9, face: 'bot-fiume' },
  { name: 'Lepre Veloce', pace: 40, regularity: 0.9, face: 'bot-lepre' },
  { name: 'Aquila Reale', pace: 108, regularity: 0.9, face: 3 },
  { name: 'Orso Paziente', pace: 84, regularity: 0.9, face: 5 },
  { name: 'Gufo Lunare', pace: 102, regularity: 0.9, face: 7 },
  { name: 'Puma Silenzioso', pace: 90, regularity: 0.9, face: 9 },
  { name: 'Lupo Grigio', pace: 76, regularity: 0.9, face: 2 },
  { name: 'Bisonte Antico', pace: 70, regularity: 0.9, face: 13 },
  { name: 'Volpe Rossa', pace: 58, regularity: 0.9, face: 15 },
  { name: 'Cervo Gentile', pace: 52, regularity: 0.9, face: 17 },
  { name: 'Corvo Sagace', pace: 88, regularity: 0.9, face: 19 },
  { name: 'Tasso Tenace', pace: 46, regularity: 0.9, face: 1 },
  { name: 'Alce Saggio', pace: 66, regularity: 0.9, face: 4 },
  { name: 'Gazza Curiosa', pace: 34, regularity: 0.9, face: 6 },
  { name: 'Castoro Operoso', pace: 56, regularity: 0.9, face: 8 },
  { name: 'Salmone Rapido', pace: 72, regularity: 0.9, face: 10 },
  { name: 'Cerbiatta Veloce', pace: 28, regularity: 0.9, face: 12 },
  { name: 'Ermellino Furtivo', pace: 44, regularity: 0.9, face: 14 },
];

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 2 ** 32;
};

const ANIMALS = ['Lupo', 'Orso', 'Aquila', 'Gufo', 'Puma', 'Bisonte', 'Volpe', 'Cervo', 'Corvo', 'Tasso', 'Alce', 'Gazza', 'Castoro', 'Salmone', 'Lince', 'Falco', 'Cinghiale', 'Camoscio', 'Airone', 'Tartaruga', 'Procione', 'Coyote', 'Ghiro', 'Martora', 'Civetta', 'Marmotta', 'Capriolo', 'Stambecco', 'Riccio', 'Scoiattolo'];
const TRAITS = ['Veloce', 'Paziente', 'Silenzioso', 'Saggio', 'Curioso', 'Tenace', 'Furtivo', 'Gentile', 'Antico', 'Lunare', 'Rosso', 'Grigio', 'Notturno', 'Sereno', 'Audace', 'Astuto', 'Fiero', 'Calmo', 'Ardente', 'Gelido', 'Vagabondo', 'Fedele', 'Selvatico', 'Dorato', 'Nebbioso', 'Errante', 'Pigro', 'Testardo', 'Lieve', 'Ombroso'];

/**
 * Il campo: 20 spiriti con nome e carattere, più 480 comparse generate in modo deterministico, quasi tutte principianti (il gioco è
 * nuovo) con qualche giocatore più assiduo. Tutti sono personaggi, non persone, e la classifica lo dichiara.
 */
function build(): Spirit[] {
  const out: Spirit[] = [...NAMED];
  const used = new Set(out.map((s) => s.name));
  for (let i = 0; out.length < 500 && i < 5000; i++) {
    const a = ANIMALS[Math.floor(hash(`a${i}`) * ANIMALS.length)];
    const base = hash(`s${i}`) < 0.7 ? `${a} ${TRAITS[Math.floor(hash(`t${i}`) * TRAITS.length)]}` : `${a} ${2 + Math.floor(hash(`n${i}`) * 98)}`;
    if (used.has(base)) continue;
    used.add(base);
    const u = hash(`p${i}`);
    out.push({
      name: base,
      // molti principianti con pochi punti, pochissimi assidui
      pace: Math.round(8 + 80 * u ** 2.4),
      regularity: Math.round((0.15 + 0.7 * hash(`r${i}`)) * 100) / 100,
      face: Math.floor(hash(`f${i}`) * 20),
    });
  }
  return out;
}

const players: P[] = build().map((p, i) => ({ id: `s${String(i + 1).padStart(3, '0')}`, ...p }));
const out = {
  version: 1,
  /** Etichetta mostrata accanto ai personaggi in classifica: sempre visibile, non può essere vuota. */
  label: 'spirito',
  /** Quanti posti ha la classifica. */
  boardSize: 500,
  /** Giocatori veri già iscritti (oltre a chi sta giocando): ognuno toglie un personaggio, dall'ultimo della lista. */
  realPlayers: 0,
  players,
};
// un personaggio per riga: il file resta leggibile e le differenze in git restano piccole
const body = players.map((p) => `  ${JSON.stringify(p)}`).join(',\n');
const { players: _omit, ...meta } = out;
void _omit;
const head = JSON.stringify(meta, null, 1).replace(/\n}$/, '');
writeFileSync(new URL('../src/data/campo.json', import.meta.url), `${head},\n "players": [\n${body}\n ]\n}\n`);
console.log(`scritti ${players.length} personaggi`);
