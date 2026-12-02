/**
 * Dal MatchView (uguale per tutti) allo stato del motore dal punto di vista di chi gioca: «io» è sempre il giocatore 0,
 * l'avversario il giocatore 1. Così tutta l'interfaccia locale (nomi, sedie, vittoria, Rivedi) funziona senza cambiare.
 */
import { type IState } from '../domain/interlock/model';
import { applySleepMove } from '../domain/interlock/sleep';
import { startState } from './match';
import type { MatchView } from './protocol';

export interface Derived {
  /** Stato prima della prima mossa e stato attuale, con «io» = giocatore 0. */
  initial: IState;
  state: IState;
  /** Partite vinte nella stanza [mie, dell'avversario] e chi ha vinto la partita (0 = io, 1 = avversario, −1 = nessuno). */
  wins: [number, number];
  seriesWinner: -1 | 0 | 1;
}

const flip = <T extends 0 | 1>(x: T, mySeat: number): 0 | 1 => (mySeat === 0 ? x : ((1 - x) as 0 | 1));

export function derive(view: MatchView, mySeat: number): Derived | null {
  if (!view.game) return null;
  const g = view.game;
  // gli indici dei giocatori sono quelli del mio punto di vista (io = 0): effetti usati e punti dei giri seguono
  const initial = startState({ starter: flip(g.starter, mySeat), blocks: g.blocks, target: g.target });
  let state = initial;
  for (const m of g.moves) state = applySleepMove(state, m);
  const w = view.series.wins;
  return {
    initial,
    state,
    wins: mySeat === 0 ? [w[0], w[1]] : [w[1], w[0]],
    seriesWinner: view.seriesWinner === -1 ? -1 : flip(view.seriesWinner, mySeat),
  };
}
