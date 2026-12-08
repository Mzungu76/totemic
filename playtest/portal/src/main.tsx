import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import '../../../src/styles/tokens.css';
import '../../../src/styles/global.css';
import '../../../src/styles/scene.css';
import '../../../src/styles/match.css';
import '../../../src/styles/night.css';
import './portal.css';
import { Portal } from './Portal';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Portal />
  </StrictMode>,
);
