/**
 * «Spiriti del campo»: personaggi del gioco (non persone) che fanno compagnia nella classifica finché non ci sono abbastanza
 * giocatori veri. Guadagnano punti ogni giorno in modo deterministico: tutti vedono la stessa classifica e si azzera a ogni stagione.
 */
export interface Spirit {
  name: string;
  /** Punti medi al giorno. */
  pace: number;
  /** Volto: indice tra i volti dei giocatori, oppure un bot per nome. */
  face: number | `bot-${string}`;
}

export const SPIRITS: readonly Spirit[] = [
  { name: 'Nonno Luna Grigia', pace: 118, face: 'bot-nonno' },
  { name: 'Falco Notturno', pace: 96, face: 'bot-falco' },
  { name: 'Fiume Calmo', pace: 64, face: 'bot-fiume' },
  { name: 'Lepre Veloce', pace: 40, face: 'bot-lepre' },
  { name: 'Aquila Reale', pace: 108, face: 3 },
  { name: 'Orso Paziente', pace: 84, face: 5 },
  { name: 'Gufo Lunare', pace: 102, face: 7 },
  { name: 'Puma Silenzioso', pace: 90, face: 9 },
  { name: 'Lupo Grigio', pace: 76, face: 2 },
  { name: 'Bisonte Antico', pace: 70, face: 13 },
  { name: 'Volpe Rossa', pace: 58, face: 15 },
  { name: 'Cervo Gentile', pace: 52, face: 17 },
  { name: 'Corvo Sagace', pace: 88, face: 19 },
  { name: 'Tasso Tenace', pace: 46, face: 1 },
  { name: 'Alce Saggio', pace: 66, face: 4 },
  { name: 'Gazza Curiosa', pace: 34, face: 6 },
  { name: 'Castoro Operoso', pace: 56, face: 8 },
  { name: 'Salmone Rapido', pace: 72, face: 10 },
  { name: 'Cerbiatta Veloce', pace: 28, face: 12 },
  { name: 'Ermellino Furtivo', pace: 44, face: 14 },
];

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 2 ** 32;
};

/** Punti di uno spirito nella stagione `season` («AAAA-MM») fino al giorno `upToDay` incluso (1 = primo del mese). */
export function spiritPoints(s: Spirit, season: string, upToDay: number): number {
  let sum = 0;
  for (let d = 1; d <= upToDay; d++) sum += s.pace * (0.5 + hash(`${s.name}|${season}|${d}`));
  return Math.round(sum);
}
