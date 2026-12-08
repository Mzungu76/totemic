/**
 * Home: solo il totem, grande e centrato nello spazio libero, e la barra in basso con GIOCA al centro.
 * Il totem si muove da solo (giri delle teste e Magie con i loro effetti scenici, vedi homeShow).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { TABBAR_SPACE, TabBar, useSafeInsets } from '../../components/night';
import { vibrate } from '../../services/haptics';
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
  // la prima volta che si apre l'app si apre da solo «Come si gioca» dalla prima scheda; «Iniziamo!» avvia la partita guidata; poi da GIOCA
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
  // ogni lettera di MAKOKA che arriva fa tremare lo schermo (e il telefono, dove si può); l'ultima più forte
  const hit = show.hit;
  useEffect(() => {
    if (!hit.n || reduced) return;
    const amp = 9 * hit.power;
    const dur = 260 + 260 * hit.power;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const k = (now - t0) / dur;
      if (k >= 1) return shake(0, 0);
      const a = amp * (1 - k) * (1 - k);
      shake(Math.sin(now / 17) * a * 0.6, Math.abs(Math.sin(now / 23)) * a);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    if (hit.power >= 1) vibrate(hit.power > 1 ? 'title' : 'letter', settings.vibration);
    return () => {
      cancelAnimationFrame(raf);
      shake(0, 0);
    };
  }, [hit, reduced, shake, settings.vibration]);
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
              <TotemTitle lit={show.lit} glow={show.glow} full={show.full} gone={show.gone} rect={api.blockRect} />
              <MagicFx shot={show.shot} width={api.width} height={api.height} rect={api.blockRect} shake={shake} />
            </>
          )}
        />
      </div>
      <div className="n-floor" aria-hidden />
      {/* l'autore del gioco: discreto, in basso a sinistra, compare quando il nome si è scritto */}
      <p className={`n-credit${reduced ? ' is-still' : ''}`} data-testid="home-credit">
        un gioco di <b>D. Mansetti</b>
      </p>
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
      {help && <HowToPlay start="Scheda1-Intro" onClose={() => setHelp(false)} />}
    </main>
  );
}
