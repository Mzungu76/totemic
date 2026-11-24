/** Aggancia un GameConnection a React: ogni cambio di stato ridisegna l'interfaccia. */
import { useSyncExternalStore } from 'react';
import type { GameConnection } from '../../client/connection';
import type { RoomView } from '../../online/protocol';

/** Le viste cambiano identità solo quando la connessione le sostituisce: si può usare come snapshot stabile. */
export function useViews(conn: GameConnection): Map<number, RoomView> {
  return useSyncExternalStore(
    (cb) => conn.subscribe(cb),
    () => conn.views(),
  );
}
