/**
 * Costanti del modello di gioco TOTEM.
 *
 * Il totem ha sei blocchi a prisma esagonale. Ogni blocco ha sei facce laterali,
 * quindi sei orientamenti possibili, in scatti di 60° in senso orario.
 */
export const NUM_BLOCKS = 6;
export const NUM_ORIENTATIONS = 6;
export const STEP_DEGREES = 60;
/** Orientamento del Fuoco Sacro sulla base: è il riferimento 0°. */
export const BASE_ORIENTATION = 0;
/**
 * Massimo di scatti in una mossa: un blocco si allinea al più dopo 5 scatti
 * (6 scatti sarebbero un giro completo) e non si può ruotare oltre l'allineamento.
 */
export const MAX_STEPS_PER_MOVE = 5;
export const MIN_STEPS_PER_MOVE = 1;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
/**
 * Numero di collegamenti: L0 = Fuoco Sacro ↔ blocco 1, Li = blocco i ↔ blocco i+1.
 * Con sei blocchi i collegamenti sono sei.
 */
export const NUM_LINKS = NUM_BLOCKS;

export const ANIMAL_IDS = ['eagle', 'wolf', 'bear', 'owl', 'bison', 'puma'] as const;

/** Il totem del gioco, dalla base alla cima, dal più feroce al meno feroce: il gufo sta sempre in cima (l'Inseguimento va dal basso verso l'alto: ognuno insegue solo chi gli sta sopra). */
export const TOTEM_ORDER = ['bear', 'bison', 'wolf', 'puma', 'eagle', 'owl'] as const;

/** Il totem di `n` blocchi (3–6): gli ultimi `n` dell'ordine, quindi il gufo resta sempre in cima. */
export const totemFor = (n: number): readonly (typeof TOTEM_ORDER)[number][] => TOTEM_ORDER.slice(TOTEM_ORDER.length - n);

export const ANIMAL_NAMES_IT: Record<(typeof ANIMAL_IDS)[number], string> = {
  eagle: 'Aquila',
  wolf: 'Lupo',
  bear: 'Orso',
  owl: 'Gufo',
  bison: 'Bisonte',
  puma: 'Puma',
};

/** Il nome con l'articolo: «l'Aquila», «l'Orso», «il Gufo», «il Lupo». */
export const withArticle = (name: string): string => (/^[AEIOU]/.test(name) ? `l'${name}` : `il ${name}`);
