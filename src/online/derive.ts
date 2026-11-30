/**
 * Dal MatchView (uguale per tutti) allo stato del motore dal punto di vista di chi gioca: «io» è sempre il giocatore 0,
 * l'avversario il giocatore 1. Così tutta l'interfaccia locale (nomi, sedie, vittoria, Rivedi) funziona senza cambiare.
 */
import { applyMove, createGameFrom, type IState } from '../domain/interlock/model';
import { applySleepMove, withSleep } from '../domain/interlock/sleep';
import type { MatchView } from './protocol';

export interface Derived {
  /** Stato prima della prima mossa e stato attuale, con «io» = giocatore 0. */
  initial: IState;
  state: IState;
  /** Vittorie [mie, dell'avversario] e chi ha vinto la serie (0 = io, 1 = avversario, −1 = nessuno). */
  wins: [number, number];
  seriesWinner: -1 | 0 | 1;
}

const flip = <T extends 0 | 1>(x: T, mySeat: number): 0 | 1 => (mySeat === 0 ? x : ((1 - x) as 0 | 1));

export function derive(view: MatchView, mySeat: number): Derived | null {
  if (!view.game) return null;
  const g = view.game;
  const base = createGameFrom(g.o, flip(g.starter, mySeat));
  // con il Sonno gli indici dei giocatori sono quelli del mio punto di vista (io = 0): i conteggi dei sonni usati seguono
  const initial = g.full ? withSleep(base, false, true, false, false, true) : g.sleep ? withSleep(base) : base;
  let state = initial;
  for (const m of g.moves) state = g.sleep ? applySleepMove(state, m) : applyMove(state, m);
  const w = view.series.wins;
  return {
    initial,
    state,
    wins: mySeat === 0 ? [w[0], w[1]] : [w[1], w[0]],
    seriesWinner: view.seriesWinner === -1 ? -1 : flip(view.seriesWinner, mySeat),
  };
}
