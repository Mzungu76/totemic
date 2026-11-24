import { useMemo } from 'react';
import { useApp } from '../../app/AppContext';
import { devToolsEnabled } from '../../app/routes';
import { CampStage } from '../../components/CampStage';
import { currentMatch } from '../secret/matchStore';
import { MButton } from '../secret/ui';
import { matchService } from '../../services/gameRepository';
import { storageAvailable } from '../../services/localStorage';

export function HomeScreen() {
  const { go } = useApp();
  const classic = useMemo(() => matchService.repository.loadCurrent(), []);
  const canStore = useMemo(() => storageAvailable(), []);
  const running = currentMatch();
  return (
    <main className="mscreen" data-testid="home">
      <CampStage insetTop={120} insetBottom={150} />
      <div className="mlayer mhome">
        <div className="mlogo" role="img" aria-label="TOTEM">
          TOTEM
        </div>
        <p className="mtag">
          Ognuno ha una testa.
          <br />
          Nessuno sa di chi.
        </p>
        <nav className="mhome__menu" aria-label="Menu principale">
          {running && (
            <MButton tone="gld" onClick={() => go('match')} data-testid="resume-match">
              Riprendi la partita
            </MButton>
          )}
          <MButton tone="pri" onClick={() => go('newmatch')} data-testid="new-match" style={{ minHeight: 50, fontSize: '1.3rem' }}>
            Nuova partita
          </MButton>
          <MButton tone="gld" onClick={() => go('incastro')} data-testid="new-incastro" style={{ minHeight: 44, fontSize: '1.1rem' }}>
            Nim a incastro · nuovo
          </MButton>
          <MButton tone="tea" onClick={() => go('tutorial')} data-testid="open-tutorial" style={{ minHeight: 40, fontSize: '1rem' }}>
            Come si gioca
          </MButton>
          <div className="mhome__row">
            <MButton small onClick={() => go('rules')} data-testid="open-rules">
              Regole
            </MButton>
            <MButton small onClick={() => go('stats')}>
              Storia
            </MButton>
            <MButton small onClick={() => go('settings')}>
              Opzioni
            </MButton>
          </div>
          <div className="mhome__more">
            {classic && classic.state.status === 'playing' && (
              <button type="button" onClick={() => go('game')} data-testid="resume">
                Riprendi il Nim classico
              </button>
            )}
            <button type="button" onClick={() => go('setup')} data-testid="new-game">
              Nim classico
            </button>
            {devToolsEnabled() && (
              <>
                <button type="button" onClick={() => go('lab')}>Laboratorio bot</button>
                <button type="button" onClick={() => go('camp')} data-testid="open-camp">Accampamento</button>
              </>
            )}
          </div>
          {!canStore && <p className="mhint" style={{ color: '#cfe0e0' }}>Archiviazione non disponibile (navigazione privata?): partite e statistiche non verranno salvate.</p>}
        </nav>
      </div>
    </main>
  );
}
