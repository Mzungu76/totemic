import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import './styles/tokens.css';
import './styles/global.css';
import './styles/screens.css';
import './styles/game.css';
import './styles/scene.css';
import './styles/match.css';
import './styles/night.css';
import { App } from './app/App';
import { registerServiceWorker } from './app/pwa';
import './app/install'; // ascolta subito l'evento di installazione, prima che React parta

const root = createRoot(document.getElementById('root')!);
if (import.meta.env.VITE_PLAYTEST === '1') {
  // build per i tester: l'app passa dal controllo dell'accesso (il codice sta in src/playtest/ e nella build pubblica non c'è)
  void import('./playtest/shell').then(({ PlaytestRoot }) =>
    root.render(
      <StrictMode>
        <PlaytestRoot />
      </StrictMode>,
    ),
  );
} else {
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

registerServiceWorker();
