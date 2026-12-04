/**
 * Home: solo il totem, grande e centrato nello spazio libero, e la barra in basso con GIOCA al centro.
 * Il totem si muove da solo (giri delle teste e Magie con i loro effetti scenici, vedi homeShow).
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { TABBAR_SPACE, TabBar, useSafeInsets } from '../../components/night';
import { systemPrefersReducedMotion } from '../../services/settings';
import { readJSON, storageAvailable, writeJSON } from '../../services/localStorage';
import { ProfileModal, useHasProfile } from '../profile/profile';
import { MagicFx, TotemTitle, useHomeShow } from './homeShow';
import { HowToPlay, PlaySheet } from './PlaySheet';

/** Segna che l'introduzione automatica è già stata mostrata. */
const INTRO_KEY = 'makoka.intro.v1';

export function HomeScreen() {
  const { settings } = useApp();
  const canStore = useMemo(() => storageAvailable(), []);
  const hasProfile = useHasProfile();
  const safe = useSafeInsets();
  const [editing, setEditing] = useState(false);
  const [play, setPlay] = useState(false);
  // la prima volta che si apre l'app si apre da solo «Come si gioca», con il pulsante per la partita guidata; poi da GIOCA
  const [help, setHelp] = useState(() => {
    if (settings.tutorialSeen || readJSON<boolean>(INTRO_KEY, false)) return false;
    writeJSON(INTRO_KEY, true); // si segna subito: anche chiudendo l'app a metà non si ripresenta
    return true;
  });
  const reduced = settings.reducedMotion ?? systemPrefersReducedMotion();
  const show = useHomeShow(!reduced);
  const stageRef = useRef<HTMLDivElement>(null);
  const shake = useCallback((x: number, y: number) => {
    const el = stageRef.current;
    if (el) el.style.transform = x || y ? `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` : '';
  }, []);
  return (
    <main className="mscreen" data-testid="home">
      <h1 className="sr-only">Makoka</h1>
      <div ref={stageRef} className="n-shake" style={{ position: 'absolute', inset: 0 }}>
        <CampStage
          blocks={show.blocks}
          locked={show.locked}
          effects={show.effects}
          insetTop={safe.top + 24}
          insetBottom={safe.bottom + TABBAR_SPACE + 10}
          ambient
          center
          overlay={(api) => (
            <>
              <TotemTitle lit={show.lit} glow={show.glow} rect={api.blockRect} />
              <MagicFx shot={show.shot} width={api.width} height={api.height} rect={api.blockRect} shake={shake} />
            </>
          )}
        />
      </div>
      <div className="n-floor" aria-hidden />
      {!hasProfile && (
        <button type="button" className="n-coach" onClick={() => setEditing(true)} data-testid="profile-coach">
          <b>Benvenuto!</b>
          Scegli il tuo nome e il tuo volto
        </button>
      )}
      {!canStore && <p className="n-badge" style={{ position: 'absolute', zIndex: 20, top: safe.top + 12, left: 12, right: 12, whiteSpace: 'normal', color: 'var(--n-text)' }}>Archiviazione non disponibile (navigazione privata?): le impostazioni non verranno salvate.</p>}
      <TabBar onPlay={() => setPlay(true)} profileDot={!hasProfile} />
      {play && (
        <PlaySheet onClose={() => setPlay(false)} />
      )}
      {editing && <ProfileModal onClose={() => setEditing(false)} />}
      {help && <HowToPlay onClose={() => setHelp(false)} />}
    </main>
  );
}
