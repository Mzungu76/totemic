import { useEffect, useState } from 'react';

export type Route = 'home' | 'setup' | 'game' | 'rules' | 'stats' | 'settings' | 'lab';

const ROUTES: Route[] = ['home', 'setup', 'game', 'rules', 'stats', 'settings', 'lab'];

function parse(hash: string): Route {
  const r = hash.replace(/^#\/?/, '').split('?')[0] as Route;
  return ROUTES.includes(r) ? r : 'home';
}

/** Router minimale su hash: funziona offline e con il pulsante Indietro. */
export function useHashRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parse(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go = (r: Route) => {
    const target = r === 'home' ? '#/' : `#/${r}`;
    if (window.location.hash !== target) window.location.hash = target;
    else setRoute(r);
  };
  return [route, go];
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
