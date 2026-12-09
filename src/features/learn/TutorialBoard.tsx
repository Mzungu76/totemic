/**
 * La partita vera dentro una scheda di «Come si gioca»: lo stesso totem, lo stesso cerchio degli spiriti, gli stessi voli e le stesse
 * Magie della partita, ma da una posizione scelta e senza avversario (vedi `tutorial` in `Play`). La scheda sa che cosa ha fatto
 * l'utente da `onMove` (ogni mossa) e `onTap` (ogni testa toccata).
 */
import { useMemo, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import type { IState } from '../../domain/interlock/model';
import { createGameFrom } from '../../domain/interlock/model';
import { withRounds } from '../../domain/interlock/sleep';
import { Play, type Series } from '../incastro/IncastroScreen';

const SERIES: Series = { fmt: 'single', wins: [0, 0], game: 1, loser: null, done: false };
const noop = () => undefined;

/** Il gioco semplice (niente Magie né Voli): per le schede su scopo e rotazioni. `o` = direzione di ogni testa, dalla base. */
export const classicStart = (o: number[]): IState => ({ ...createGameFrom(o, 0), turn: 2 });

/** Il gioco ufficiale (Tre Lune con Magie e Volo) già dopo l'apertura, dalla posizione `o`. */
export const officialStart = (o: number[]): IState => {
  const g = withRounds(createGameFrom(o, 0));
  return { ...g, o, turn: 2, current: 0, sleep: { ...g.sleep!, open: o.map(() => 1) } };
};

/** Il gioco ufficiale all'inizio di una Luna: totem allineato e apertura da giocare. */
export const openingStart = (n: number): IState => withRounds(createGameFrom(Array(n).fill(0), 0));

export function Board({ start, bar, hint, onMove, onTap }: { start: IState; bar?: boolean; hint?: number | null; onMove?: (s: IState) => void; onTap?: (pos: number) => void }) {
  const { settings } = useApp();
  const [game0] = useState(start);
  const tutorial = useMemo(() => ({ onMove, onTap, bar, hint }), [onMove, onTap, bar, hint]);
  return (
    <Play
      game0={game0}
      seed={7}
      opp={0}
      series={SERIES}
      onGameOver={noop}
      onNext={noop}
      onRestart={noop}
      onChange={noop}
      onHome={noop}
      help={false}
      setHelp={noop}
      menu={false}
      setMenu={noop}
      settings={settings}
      tutorial={tutorial}
    />
  );
}

/** Il totem in posa, senza gioco: per le schede che spiegano a parole. */
export function Scene({ bottom = 16 }: { bottom?: number }) {
  return <CampStage insetTop={16} insetBottom={bottom} center />;
}
