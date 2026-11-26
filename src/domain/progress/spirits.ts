/**
 * «Spiriti del campo»: personaggi del gioco (non persone) che fanno compagnia nella classifica finché non ci sono abbastanza
 * giocatori veri. Guadagnano punti ogni giorno in modo deterministico: tutti vedono la stessa classifica e si azzera a ogni stagione.
 */
export interface Spirit {
  name: string;
  /** Punti medi nei giorni in cui gioca. */
  pace: number;
  /** Quanto spesso gioca: probabilità di giocare in un giorno (0–1). */
  regularity: number;
  /** Volto: indice tra i volti dei giocatori, oppure un bot per nome. */
  face: number | `bot-${string}`;
}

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
export const SPIRITS: readonly Spirit[] = build();

/** Punti di uno spirito nella stagione `season` («AAAA-MM») fino al giorno `upToDay` incluso (1 = primo del mese). */
export function spiritPoints(s: Spirit, season: string, upToDay: number): number {
  let sum = 0;
  for (let d = 1; d <= upToDay; d++) {
    if (hash(`${s.name}|${season}|${d}|g`) >= s.regularity) continue;
    sum += s.pace * (0.5 + hash(`${s.name}|${season}|${d}`));
  }
  return Math.round(sum);
}
