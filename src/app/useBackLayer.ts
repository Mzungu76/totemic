import { useEffect, useRef } from 'react';
import { pushLayer, type LayerHandler } from './backLayers';

/**
 * Mentre `active` è vero, il tasto «indietro» del telefono chiama `onBack` invece di cambiare schermata.
 * `onBack` restituisce `true` per restare «attivo» (la partita apre il menu e resta in guardia); altrimenti lo strato si consuma.
 */
export function useBackLayer(active: boolean, onBack: LayerHandler): void {
  const ref = useRef(onBack);
  useEffect(() => {
    ref.current = onBack;
  });
  useEffect(() => {
    if (!active) return;
    return pushLayer(() => ref.current());
  }, [active]);
}
