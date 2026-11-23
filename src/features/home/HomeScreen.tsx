import { useMemo } from 'react';
import { useApp } from '../../app/AppContext';
import { devToolsEnabled } from '../../app/routes';
import { Button } from '../../components/Button';
import { CampBackground } from '../../components/CampBackground';
import { GuideCharacter } from '../../components/GuideCharacter';
import { Logo } from '../../components/Logo';
import { matchService } from '../../services/gameRepository';
import { storageAvailable } from '../../services/localStorage';

export function HomeScreen() {
  const { go } = useApp();
  const saved = useMemo(() => matchService.repository.loadCurrent(), []);
  const canStore = useMemo(() => storageAvailable(), []);
  return (
    <main className="screen home" data-testid="home">
      <CampBackground variant="home" />
      <div className="screen__content home__content">
        <div className="home__logo">
          <Logo width={300} />
        </div>
        <div className="home__guide" aria-hidden>
          <GuideCharacter size={96} />
          <div className="home__bubble">Allinea il Totem al Fuoco Sacro!</div>
        </div>
        <nav className="home__menu" aria-label="Menu principale">
          {saved && saved.state.status === 'playing' && (
            <Button variant="gold" block xl icon="play" onClick={() => go('game')} data-testid="resume">
              Riprendi partita
            </Button>
          )}
          <Button variant="primary" block xl onClick={() => go('setup')} data-testid="new-game">
            Nuova partita
          </Button>
          <Button variant="teal" block onClick={() => go('cardsetup')} data-testid="open-cards">
            Carte e dado (prototipo)
          </Button>
          <div className="home__grid">
            <Button icon="book" onClick={() => go('rules')} data-testid="open-rules">
              Regole
            </Button>
            <Button icon="chart" onClick={() => go('stats')}>
              Statistiche
            </Button>
            <Button icon="gear" onClick={() => go('settings')}>
              Impostazioni
            </Button>
            {devToolsEnabled() && <Button onClick={() => go('lab')}>Laboratorio bot</Button>}
          </div>
          {!canStore && <p className="home__warn">Archiviazione non disponibile (navigazione privata?): partite e statistiche non verranno salvate.</p>}
        </nav>
      </div>
    </main>
  );
}
