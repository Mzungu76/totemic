import { useMemo, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { ONLINE_AVAILABLE } from '../../app/routes';
import { storageAvailable } from '../../services/localStorage';
import { HelpModal } from '../incastro/IncastroScreen';
import { MButton, MIconButton } from '../incastro/ui';
import { Face, PLAYER_FACES, ProfileModal, useProfile } from '../profile/profile';

export function HomeScreen() {
  const { go } = useApp();
  const canStore = useMemo(() => storageAvailable(), []);
  const profile = useProfile();
  const [editing, setEditing] = useState(false);
  const [help, setHelp] = useState(false);
  return (
    <main className="mscreen" data-testid="home">
      <CampStage insetTop={200} insetBottom={160} ambient />
      <div className="mtop mtop--home">
        <button type="button" className="pchip" onClick={() => setEditing(true)} data-testid="open-profile" aria-label={`Il tuo profilo: ${profile.nick}. Tocca per cambiare volto e soprannome`}>
          <Face src={PLAYER_FACES[profile.face].src} size={34} />
          <span>{profile.nick}</span>
        </button>
        <MIconButton icon="gear" label="Opzioni" onClick={() => go('settings')} data-testid="open-settings" />
      </div>
      <div className="mlayer mhome">
        <div className="mlogo" role="img" aria-label="MAKOKA">
          MAKOKA
        </div>
        <p className="mtag">
          Sei tu il migliore sciamano?
        </p>
        <nav className="mhome__menu" aria-label="Menu principale">
          <MButton tone="pri" onClick={() => go('incastro')} data-testid="play" style={{ minHeight: 60, fontSize: '1.6rem' }}>
            Gioca
          </MButton>
          <div className="mhome__row">
            {ONLINE_AVAILABLE && (
              <MButton tone="gld" onClick={() => go('online')} data-testid="home-online" style={{ minHeight: 50 }}>
                Gioca online
              </MButton>
            )}
          </div>
          <div className="mhome__row">
            <MButton small onClick={() => setHelp(true)} data-testid="home-help">
              Come si gioca
            </MButton>
          </div>
          {!canStore && <p className="mhint" style={{ color: '#cfe0e0' }}>Archiviazione non disponibile (navigazione privata?): le impostazioni non verranno salvate.</p>}
        </nav>
      </div>
      {editing && <ProfileModal onClose={() => setEditing(false)} />}
      {help && <HelpModal n={6} onClose={() => setHelp(false)} />}
    </main>
  );
}
