/**
 * Punteggio Elo per le partite classificate (serie al meglio di tre, un solo risultato per serie).
 * Parte da 1000; il fattore K è alto nelle prime 20 serie, così si trova presto il proprio livello, poi si stabilizza.
 */
export const START_RATING = 1000;
export const PROVISIONAL_GAMES = 20;
export const K_PROVISIONAL = 40;
export const K_SETTLED = 20;

export interface Rated {
  rating: number;
  games: number;
}

export const kFactor = (games: number): number => (games < PROVISIONAL_GAMES ? K_PROVISIONAL : K_SETTLED);

/** Probabilità attesa che `a` batta `b`. */
export const expectedScore = (a: number, b: number): number => 1 / (1 + 10 ** ((b - a) / 400));

/** Nuovi punteggi dopo una serie: `aWon` true se ha vinto a. Variazioni intere; chi vince guadagna almeno 1. */
export function applyResult(a: Rated, b: Rated, aWon: boolean): [Rated, Rated] {
  const ea = expectedScore(a.rating, b.rating);
  let da = Math.round(kFactor(a.games) * ((aWon ? 1 : 0) - ea));
  let db = Math.round(kFactor(b.games) * ((aWon ? 0 : 1) - (1 - ea)));
  if (aWon) {
    da = Math.max(1, da);
    db = Math.min(-1, db);
  } else {
    db = Math.max(1, db);
    da = Math.min(-1, da);
  }
  return [
    { rating: a.rating + da, games: a.games + 1 },
    { rating: b.rating + db, games: b.games + 1 },
  ];
}

export interface Title {
  name: string;
  min: number;
}
/** Titoli a tema, dal più basso al più alto. */
export const TITLES: readonly Title[] = [
  { name: 'Apprendista', min: 0 },
  { name: 'Sciamano', min: 1100 },
  { name: 'Gran Sciamano', min: 1400 },
  { name: 'Spirito del Totem', min: 1700 },
];

export function titleFor(rating: number): string {
  let t = TITLES[0].name;
  for (const x of TITLES) if (rating >= x.min) t = x.name;
  return t;
}

/** Punteggio non ancora affidabile: si mostra con «?» e non entra in classifica prima di 5 serie. */
export const isProvisional = (games: number): boolean => games < PROVISIONAL_GAMES;
export const MIN_GAMES_FOR_BOARD = 5;
