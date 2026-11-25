import { createContext, useContext } from 'react';
import type { Settings } from '../services/settings';
import type { Route } from './routes';

export interface AppContextValue {
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  go: (r: Route) => void;
  back: () => void;
  toast: (message: string) => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const v = useContext(AppContext);
  if (!v) throw new Error('AppContext mancante');
  return v;
}
