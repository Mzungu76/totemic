import { createInitialGame, makeRulesConfig, type GameState, type Player } from '../../domain';
import { BOT_AVATAR, HUMAN_AVATARS, PLAYER_COLORS } from '../../components/Avatar';
import { matchService } from '../../services/gameRepository';
import { saveLastSetup, type MatchConfig } from '../../services/setupStore';

export function randomSeed(): number {
  try {
    return crypto.getRandomValues(new Uint32Array(1))[0];
  } catch {
    return Math.floor(Math.random() * 2 ** 32);
  }
}

export function playersFromConfig(cfg: MatchConfig): Player[] {
  return cfg.seats.map((s, i) => ({
    id: `p${i + 1}`,
    name: s.name.trim() || (s.type === 'bot' ? `Bot ${i + 1}` : `Giocatore ${i + 1}`),
    type: s.type,
    botLevel: s.type === 'bot' ? s.botLevel : undefined,
    avatarKey: s.type === 'bot' ? BOT_AVATAR[s.botLevel] : (HUMAN_AVATARS as readonly string[]).includes(s.avatarKey) ? s.avatarKey : HUMAN_AVATARS[i % HUMAN_AVATARS.length],
    color: PLAYER_COLORS[i % PLAYER_COLORS.length],
  }));
}

/** Crea e salva una nuova partita; restituisce lo stato iniziale. */
export function startMatch(cfg: MatchConfig, seed = randomSeed()): GameState {
  const rules = makeRulesConfig({ stopOnFirstLock: cfg.variant === 'single' });
  const state = createInitialGame(seed, playersFromConfig(cfg), rules);
  saveLastSetup(cfg);
  matchService.repository.saveCurrent(state);
  return state;
}
