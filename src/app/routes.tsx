import { useCallback, useEffect, useRef, useState } from 'react';
import { layerCount, setRoutePopListener, unwind } from './backLayers';

export type Route = 'home' | 'incastro' | 'online' | 'puzzle' | 'album' | 'board' | 'settings' | 'profile' | 'camp' | 'learn' | 'friends' | 'punteggio' | 'lab';

const ROUTES: Route[] = ['home', 'incastro', 'online', 'puzzle', 'album', 'board', 'settings', 'profile', 'camp', 'learn', 'friends', 'punteggio', 'lab'];

/**
 * Versione per i tester (build a parte): niente classifica, amici né laboratorio. Il gioco online c'è, ma solo fra tester e con le regole
 * delle sessioni del playtest (server «makoka-playtest», vedi playtest/worker/play.ts); niente account né bravura pubblica.
 */
export const TESTER_BUILD = import.meta.env.VITE_PLAYTEST === '1';
const HIDDEN: Route[] = TESTER_BUILD ? ['board', 'friends', 'punteggio', 'lab'] : [];

/** Anteprima incorporata (senza server): il gioco online non c'è. */
export const ONLINE_AVAILABLE = import.meta.env.VITE_MEMORY_ROUTER !== '1' && !TESTER_BUILD;

/**
 * Nella build di anteprima (pagina incorporata in un frame) la navigazione resta
 * in memoria: il frame non garantisce gli hash con percorso.
 */
const MEMORY = import.meta.env.VITE_MEMORY_ROUTER === '1';

function parse(hash: string): Route {
  const r = hash.replace(/^#\/?/, '').split(/[?/]/)[0] as Route;
  return ROUTES.includes(r) && !HIDDEN.includes(r) ? r : 'home';
}

/**
 * Quanto è «profonda» una schermata: la Home è 0, le schede della barra (Del giorno, Classifica, Amici, Profilo), il gioco e le altre schermate
 * principali sono 1, le sottoschermate (spiegazione del punteggio, album) sono 2. Passare a una schermata della stessa profondità (o meno)
 * sostituisce la voce della cronologia invece di aggiungerne una: così «indietro» da una scheda torna sempre alla Home, senza ripercorrere
 * tutte le schede toccate prima.
 */
const DEPTH: Partial<Record<Route, number>> = { home: 0, punteggio: 2, album: 2 };
const depthOf = (r: Route): number => DEPTH[r] ?? 1;
const urlOf = (r: Route): string => (r === 'home' ? '#/' : `#/${r}`);

/** Router minimale su hash: funziona offline e con il pulsante Indietro del telefono (vedi `backLayers.ts` per fogli e partita). */
export function useHashRoute(): [Route, (r: Route) => void, () => void] {
  const [route, setRoute] = useState<Route>(() => (MEMORY ? 'home' : parse(window.location.hash)));
  const routeRef = useRef<Route>(route);
  useEffect(() => {
    routeRef.current = route;
  }, [route]);
  const idx = useRef(0); // posizione della schermata attuale nella cronologia (0 = la prima voce)
  useEffect(() => {
    if (MEMORY) return;
    // la prima voce porta il suo numero: così si sa da quante voci si è «dentro» l'app
    if (typeof window.history.state?.i !== 'number') window.history.replaceState({ i: 0, L: 0 }, '');
    idx.current = window.history.state?.i ?? 0;
    const sync = () => {
      if (typeof window.history.state?.i === 'number') idx.current = window.history.state.i;
      setRoute(parse(window.location.hash));
    };
    window.addEventListener('hashchange', sync);
    setRoutePopListener(sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      setRoutePopListener(null);
    };
  }, []);
  const go = useCallback((r: Route) => {
    if (MEMORY) {
      setRoute(r);
      return;
    }
    const doGo = () => {
      const cur = routeRef.current;
      if (cur === r) return;
      const nd = depthOf(r);
      if (nd === 0 && idx.current > 0) {
        // verso la Home da lontano: si torna alla prima voce e, se non è la Home, la si sostituisce
        unwind(idx.current, () => {
          if (parse(window.location.hash) !== 'home') window.history.replaceState({ i: 0, L: 0 }, '', urlOf('home'));
          idx.current = 0;
          setRoute('home');
        });
        return;
      }
      if (nd > depthOf(cur)) {
        idx.current += 1;
        window.history.pushState({ i: idx.current, L: 0 }, '', urlOf(r));
      } else {
        window.history.replaceState({ i: idx.current, L: 0 }, '', urlOf(r));
      }
      setRoute(r);
    };
    // con un foglio aperto prima si tolgono gli strati dalla cronologia
    if (layerCount() > 0) unwind(0, doGo);
    else doGo();
  }, []);
  /** Torna alla schermata precedente (es. dalle regole alla partita). */
  const back = useCallback(() => {
    if (MEMORY) {
      setRoute('home');
      return;
    }
    if (idx.current > 0) window.history.back();
    else go('home');
  }, [go]);
  return [route, go, back];
}

/** Laboratorio bot-vs-bot: visibile solo in sviluppo o con ?dev=1. */
export function devToolsEnabled(): boolean {
  if (import.meta.env.DEV) return true;
  try {
    if (new URLSearchParams(window.location.search).has('dev')) sessionStorage.setItem('totem.dev', '1');
    return sessionStorage.getItem('totem.dev') === '1';
  } catch {
    return false;
  }
}
