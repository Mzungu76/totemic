import type { Page } from '@playwright/test';
import { createGameFromOrientations, makeRulesConfig, serializeGame, type Player } from '../src/domain';

export const HUMAN: Player = { id: 'p1', name: 'Anna', type: 'human', avatarKey: 'sun', color: '#E8573F' };
export const HUMAN2: Player = { id: 'p2', name: 'Bruno', type: 'human', avatarKey: 'moon', color: '#2F8F9D' };
export const BOT1: Player = { id: 'p2', name: 'Cucciolo', type: 'bot', botLevel: 1, avatarKey: 'bear', color: '#2F8F9D' };

/** Imposta impostazioni e (facoltativamente) una partita prima del caricamento dell'app. */
export async function prepare(page: Page, opts: { orientations?: number[]; players?: Player[]; variant?: 'base' | 'single'; tutorial?: boolean } = {}) {
  const settings = { tutorialSeen: !opts.tutorial, animationSpeed: 'fast' };
  const game = opts.orientations
    ? JSON.stringify({
        savedAt: Date.now(),
        game: serializeGame(
          createGameFromOrientations({
            orientations: opts.orientations,
            players: opts.players ?? [HUMAN, BOT1],
            rulesConfig: makeRulesConfig({ stopOnFirstLock: opts.variant === 'single' }),
            seed: 4242,
          }),
        ),
      })
    : null;
  await page.addInitScript(
    ([s, g]) => {
      if (sessionStorage.getItem('e2e-init')) return;
      sessionStorage.setItem('e2e-init', '1');
      localStorage.clear();
      localStorage.setItem('totem.settings.v1', s as string);
      if (g) localStorage.setItem('totem.currentMatch.v1', g as string);
    },
    [JSON.stringify(settings), game],
  );
}
