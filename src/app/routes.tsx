import { useCallback, useEffect, useRef, useState } from 'react';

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

/** Router minimale su hash: funziona offline e con il pulsante Indietro. */
export function useHashRoute(): [Route, (r: Route) => void, () => void] {
  const [route, setRoute] = useState<Route>(() => (MEMORY ? 'home' : parse(window.location.hash)));
  const stack = useRef<Route[]>([]);
  useEffect(() => {
    if (MEMORY) return;
    const on = () => setRoute(parse(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = useCallback((r: Route) => {
    setRoute((cur) => {
      if (cur !== r) stack.current.push(cur);
      return r;
    });
    if (!MEMORY) {
      const target = r === 'home' ? '#/' : `#/${r}`;
      if (window.location.hash !== target) window.location.hash = target;
    }
  }, []);
  /** Torna alla schermata precedente (es. dalle regole alla partita). */
  const back = useCallback(() => {
    const prev = stack.current.pop() ?? 'home';
    if (!MEMORY && window.history.length > 1) {
      window.history.back();
      return;
    }
    setRoute(prev);
  }, []);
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
