import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/pinyon-script/latin-400.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import './styles/tokens.css';
import './styles/global.css';
import './styles/screens.css';
import './styles/game.css';
import './styles/scene.css';
import './styles/match.css';
import { App } from './app/App';
import { registerServiceWorker } from './app/pwa';
import './app/install'; // ascolta subito l'evento di installazione, prima che React parta

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

registerServiceWorker();
