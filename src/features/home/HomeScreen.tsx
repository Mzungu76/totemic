import { useMemo } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { storageAvailable } from '../../services/localStorage';
import { MButton } from '../incastro/ui';

export function HomeScreen() {
  const { go } = useApp();
  const canStore = useMemo(() => storageAvailable(), []);
  return (
    <main className="mscreen" data-testid="home">
      <CampStage insetTop={200} insetBottom={160} ambient />
      <div className="mlayer mhome">
        <div className="mlogo" role="img" aria-label="TOTEM">
          TOTEM
        </div>
        <p className="mtag">
          Gira, incastra.
          <br />
          Chi chiude il totem vince.
        </p>
        <nav className="mhome__menu" aria-label="Menu principale">
          <MButton tone="pri" onClick={() => go('incastro')} data-testid="play" style={{ minHeight: 56, fontSize: '1.5rem' }}>
            Gioca
          </MButton>
          <div className="mhome__row">
            <MButton small onClick={() => go('settings')} data-testid="open-settings">
              Opzioni
            </MButton>
          </div>
          {!canStore && <p className="mhint" style={{ color: '#cfe0e0' }}>Archiviazione non disponibile (navigazione privata?): le impostazioni non verranno salvate.</p>}
        </nav>
      </div>
    </main>
  );
}
