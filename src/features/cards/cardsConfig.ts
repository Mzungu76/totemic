import { DEFAULT_CARD_RULES, createCardGame, type CardRules, type CState } from '../../domain/cards/model';
import { createRng } from '../../domain/model/rng';
import { readJSON, readRaw, removeKey, writeJSON } from '../../services/localStorage';

/** Impostazioni del prototipo «carte e dado» (si possono provare le varianti misurate nel simulatore). */
export interface CardsConfig {
  /** Avversari bot (1-3). */
  opponents: number;
  level: 1 | 2 | 3 | 4 | 5;
  die: 'off' | 'turn' | 'round';
  swap: boolean;
  handSize: number;
  taxKind: 'any' | 'same';
  /** Disposizione: '0' attuale, a/b/c compatte; d1/d2/d3 = «scena» (accampamento, ventaglio, comandi sul Totem). */
  layout: '0' | 'a' | 'b' | 'c' | 'd1' | 'd2' | 'd3';
}

export const DEFAULT_CARDS_CONFIG: CardsConfig = { opponents: 1, level: 3, die: 'round', swap: true, handSize: 5, taxKind: 'any', layout: 'd1' };

const KEY = 'totem.cardsConfig.v1';

export function loadCardsConfig(): CardsConfig {
  return { ...DEFAULT_CARDS_CONFIG, ...readJSON<Partial<CardsConfig>>(KEY, {}) };
}

export function saveCardsConfig(c: CardsConfig) {
  return writeJSON(KEY, c);
}

export function rulesOf(c: CardsConfig): CardRules {
  return {
    ...DEFAULT_CARD_RULES,
    handSize: c.handSize,
    swapSetSize: c.swap ? 3 : 0,
    die: c.die === 'off' ? 'off' : 'tax',
    dieScope: c.die === 'turn' ? 'turn' : 'round',
    taxKind: c.taxKind,
  };
}

/** Nuova partita del prototipo: il posto 0 è la persona; chi inizia è sorteggiato dal seme. */
export function createCardsMatch(cfg: CardsConfig, seed: number): CState {
  const players = cfg.opponents + 1;
  const s = createCardGame(players, seed, rulesOf(cfg));
  s.current = createRng(seed ^ 0x5bd1e995).int(players);
  return s;
}

const SEED_KEY = 'totem.cardsSeed';

/** Seme fisso per i test end-to-end (letto una volta e rimosso). */
export function takeTestSeed(): number | null {
  const raw = readRaw(SEED_KEY);
  if (raw === null) return null;
  removeKey(SEED_KEY);
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}
