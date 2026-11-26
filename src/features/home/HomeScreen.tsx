import { useMemo, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { InstallButton } from '../../app/InstallButton';
import { ONLINE_AVAILABLE } from '../../app/routes';
import { readJSON, storageAvailable, writeJSON } from '../../services/localStorage';
import { HelpModal } from '../incastro/IncastroScreen';
import { requestTutorial } from '../incastro/tutorial';
import { MButton, MIconButton } from '../incastro/ui';
import { Face, PLAYER_FACES, ProfileModal, useHasProfile, useProfile } from '../profile/profile';
import { frameOf, useProgress } from '../progress/progressStore';

/** Segna che l'introduzione automatica è già stata mostrata. */
const INTRO_KEY = 'makoka.intro.v1';

export function HomeScreen() {
  const { go, updateSettings, toast, settings } = useApp();
  const canStore = useMemo(() => storageAvailable(), []);
  const profile = useProfile();
  const hasProfile = useHasProfile();
  const frame = frameOf(useProgress().best);
  const [editing, setEditing] = useState(false);
  // la prima volta che si apre l'app si apre da solo «Come si gioca», con il pulsante per la partita guidata; poi solo dal «?»
  const [help, setHelp] = useState(() => {
    if (settings.tutorialSeen || readJSON<boolean>(INTRO_KEY, false)) return false;
    writeJSON(INTRO_KEY, true); // si segna subito: anche chiudendo l'app a metà non si ripresenta
    return true;
  });
  const shareApp = () => {
    const url = window.location.origin;
    const text = 'Makoka: il gioco dei totem. Sei tu il migliore sciamano?';
    if (typeof navigator.share === 'function') void navigator.share({ title: 'Makoka', text, url }).catch(() => undefined);
    else void navigator.clipboard?.writeText(`${text} ${url}`).then(() => toast('Link copiato'), () => toast('Non riesco a copiare il link'));
  };
  return (
    <main className="mscreen" data-testid="home">
      <CampStage insetTop={200} insetBottom={160} ambient />
      <div className="mtop mtop--home">
        <button type="button" className={`pchip${hasProfile ? '' : ' pchip--new'}`} style={frame ? { boxShadow: `0 3px 0 var(--ink), 0 0 0 3px ${frame.color}` } : undefined} onClick={() => setEditing(true)} data-testid="open-profile" aria-label={`Il tuo profilo: ${profile.nick}. Tocca per cambiare volto e soprannome`}>
          <Face src={PLAYER_FACES[profile.face].src} size={34} />
          <span>{profile.nick}</span>
        </button>
        {!hasProfile && (
          <button type="button" className="coach-bubble coach-bubble--home" onClick={() => setEditing(true)} data-testid="profile-coach">
            <b>Benvenuto!</b> Scegli il tuo nome e il tuo volto
          </button>
        )}
        <div className="mtop__right">
          <InstallButton icon />
          <MIconButton icon="crown" label="Classifica" onClick={() => go('board')} data-testid="home-board" />
          <MIconButton icon="share" label="Condividi Makoka" onClick={shareApp} data-testid="home-share" />
          <MIconButton icon="help" label="Come si gioca" onClick={() => setHelp(true)} data-testid="home-help" />
          <MIconButton icon="gear" label="Opzioni" onClick={() => go('settings')} data-testid="open-settings" />
        </div>
      </div>
      <div className="mlayer mhome">
        <p className="mauthor" data-testid="home-author">
          Autore: D. Mansetti
        </p>
        <div className="mlogo" role="img" aria-label="MAKOKA">
          MAKOKA
        </div>
        <p className="mtag">
          Sei tu il migliore sciamano?
        </p>
        <nav className="mhome__menu" aria-label="Menu principale">
          {ONLINE_AVAILABLE && (
            <MButton tone="gld" onClick={() => go('online')} data-testid="home-online">
              Gioca online
            </MButton>
          )}
          <MButton onClick={() => go('puzzle')} data-testid="home-puzzle">
            Makoka del giorno
          </MButton>
          <MButton tone="pri" onClick={() => go('incastro')} data-testid="play" className="mhome__play">
            Gioca
          </MButton>
          {!canStore && <p className="mhint mhome__hint">Archiviazione non disponibile (navigazione privata?): le impostazioni non verranno salvate.</p>}
        </nav>
      </div>
      {editing && <ProfileModal onClose={() => setEditing(false)} />}
      {help && (
        <HelpModal
          n={6}
          onClose={() => setHelp(false)}
          onTutorial={() => {
            requestTutorial();
            updateSettings({ tutorialSeen: false });
            setHelp(false);
            go('incastro');
          }}
        />
      )}
    </main>
  );
}
