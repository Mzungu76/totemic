import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppContext, type AppContextValue } from './AppContext';
import { useHashRoute } from './routes';
import { loadSettings, saveSettings, systemPrefersReducedMotion, type Settings } from '../services/settings';
import { onUpdateAvailable } from './pwa';
import { configureAudio, setMusicScene, unlockAudio } from '../services/audio';
import { HomeScreen } from '../features/home/HomeScreen';
import { ProfileScreen } from '../features/profile/ProfileScreen';
import { CampScreen } from '../features/camp/CampScreen';
import { IncastroScreen } from '../features/incastro/IncastroScreen';
import { OnlineScreen } from '../features/online/OnlineScreen';
import { PuzzleScreen } from '../features/puzzle/PuzzleScreen';
import { BoardScreen } from '../features/progress/BoardScreen';
import { ScoreScreen } from '../features/progress/ScoreScreen';
import { AlbumScreen } from '../features/puzzle/AlbumScreen';
import { LearnScreen } from '../features/learn/LearnScreen';
import { FriendsScreen } from '../features/friends/FriendsScreen';
import { InviteBanner } from '../features/friends/InviteBanner';
import { useProfile } from '../features/profile/profile';
import { startAccountSync, syncAccount } from '../services/account';

/** Laboratorio delle regole (pagina nascosta): si scarica solo quando si apre. */
const LabScreen = lazy(() => import('../features/lab/LabScreen'));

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

  // il giocatore sul server: registrazione, bravura, amici e sfide; nome e volto nuovi si mandano subito
  const profile = useProfile();
  useEffect(() => startAccountSync(), []);
  // chiede al browser di non cancellare da solo i dati del gioco quando manca spazio (non protegge da «Cancella dati del sito»)
  useEffect(() => {
    void navigator.storage?.persist?.().catch(() => undefined);
  }, []);
  const firstProfile = useRef(true);
  useEffect(() => {
    if (firstProfile.current) {
      firstProfile.current = false;
      return;
    }
    void syncAccount();
  }, [profile.nick, profile.face]);

  const reduced = settings.reducedMotion ?? systemPrefersReducedMotion();
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', !!settings.reducedMotion);
  }, [settings.reducedMotion, reduced]);

  // suoni e musica: il contesto audio nasce al primo tocco
  useEffect(() => {
    const on = () => unlockAudio();
    window.addEventListener('pointerdown', on);
    window.addEventListener('keydown', on);
    return () => {
      window.removeEventListener('pointerdown', on);
      window.removeEventListener('keydown', on);
    };
  }, []);
  useEffect(() => configureAudio({ sound: settings.sound, music: settings.music }), [settings.sound, settings.music]);
  useEffect(() => setMusicScene(route === 'incastro' || route === 'online' || route === 'puzzle' ? 'game' : 'home'), [route]);

  const ctx: AppContextValue = useMemo(() => ({ settings, updateSettings, go, back, toast }), [settings, updateSettings, go, back, toast]);

  let screen: React.ReactElement;
  switch (route) {
    case 'camp':
      screen = <CampScreen />;
      break;
    case 'learn':
      screen = <LearnScreen />;
      break;
    case 'incastro':
      screen = <IncastroScreen />;
      break;
    case 'online':
      screen = <OnlineScreen />;
      break;
    case 'puzzle':
      screen = <PuzzleScreen />;
      break;
    case 'album':
      screen = <AlbumScreen />;
      break;
    case 'board':
      screen = <BoardScreen />;
      break;
    case 'punteggio':
      screen = <ScoreScreen />;
      break;
    case 'friends':
      screen = <FriendsScreen />;
      break;
    case 'lab':
      screen = (
        <Suspense fallback={null}>
          <LabScreen />
        </Suspense>
      );
      break;
    case 'settings': // le opzioni ora stanno nel Profilo
    case 'profile':
      screen = <ProfileScreen />;
      break;
    default:
      screen = <HomeScreen />;
  }

  return (
    <AppContext.Provider value={ctx}>
      {screen}
      {route !== 'incastro' && route !== 'online' && route !== 'lab' && <InviteBanner />}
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
