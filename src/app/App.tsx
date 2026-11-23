import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppContext, type AppContextValue } from './AppContext';
import { devToolsEnabled, useHashRoute } from './routes';
import { loadSettings, saveSettings, systemPrefersReducedMotion, type Settings } from '../services/settings';
import { onUpdateAvailable } from './pwa';
import { HomeScreen } from '../features/home/HomeScreen';
import { SetupScreen } from '../features/setup/SetupScreen';
import { GameScreen } from '../features/game/GameScreen';
import { RulesScreen } from '../features/rules/RulesScreen';
import { StatsScreen } from '../features/statistics/StatsScreen';
import { SettingsScreen } from '../features/settings/SettingsScreen';
import { BotLab } from '../features/lab/BotLab';
import { CardsSetupScreen } from '../features/cards/CardsSetupScreen';
import { CardsGameScreen } from '../features/cards/CardsGameScreen';
import { CarvingLab } from '../features/lab/CarvingLab';

export function App() {
  const [route, go, back] = useHashRoute();
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [updateApply, setUpdateApply] = useState<(() => void) | null>(null);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((s) => {
      const next = { ...s, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const toast = useCallback((m: string) => setToastMsg(m), []);
  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => onUpdateAvailable((apply) => setUpdateApply(() => apply)), []);

  const reduced = settings.reducedMotion ?? systemPrefersReducedMotion();
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', !!settings.reducedMotion);
  }, [settings.reducedMotion, reduced]);

  const ctx: AppContextValue = useMemo(() => ({ settings, updateSettings, go, back, toast }), [settings, updateSettings, go, back, toast]);

  let screen: React.ReactElement;
  switch (route) {
    case 'setup':
      screen = <SetupScreen />;
      break;
    case 'game':
      screen = <GameScreen />;
      break;
    case 'cardsetup':
      screen = <CardsSetupScreen />;
      break;
    case 'cards':
      screen = <CardsGameScreen />;
      break;
    case 'lab3d':
      screen = devToolsEnabled() ? <CarvingLab /> : <HomeScreen />;
      break;
    case 'rules':
      screen = <RulesScreen />;
      break;
    case 'stats':
      screen = <StatsScreen />;
      break;
    case 'settings':
      screen = <SettingsScreen />;
      break;
    case 'lab':
      screen = devToolsEnabled() ? <BotLab /> : <HomeScreen />;
      break;
    default:
      screen = <HomeScreen />;
  }

  return (
    <AppContext.Provider value={ctx}>
      {screen}
      {toastMsg && (
        <div className="toast" role="status" aria-live="polite">
          {toastMsg}
        </div>
      )}
      {updateApply && (
        <div className="toast" role="status">
          Nuova versione disponibile.
          <button type="button" className="btn btn--gold" onClick={() => updateApply()}>
            Aggiorna
          </button>
          <button type="button" className="btn" onClick={() => setUpdateApply(null)}>
            Dopo
          </button>
        </div>
      )}
    </AppContext.Provider>
  );
}
