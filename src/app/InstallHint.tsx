import { useEffect, useState } from 'react';
import { readJSON, writeJSON } from '../services/localStorage';
import { InstallHelp } from './InstallButton';
import { promptInstall, useInstallKind } from './install';

/** Dopo «Non ora» il suggerimento non si ripresenta per due settimane. */
const KEY = 'makoka.installHint.v1';
const QUIET_MS = 14 * 24 * 3600 * 1000;
/** Compare qualche secondo dopo l'apertura della home, a spettacolo avviato: non copre il titolo mentre si scrive. */
const DELAY_MS = 4000;

const quiet = (): boolean => {
  const at = readJSON<number | null>(KEY, null);
  return typeof at === 'number' && Date.now() - at < QUIET_MS;
};

/**
 * Suggerisce di installare l'app, se il browser lo permette (Android/Chrome: un tocco; iPhone: istruzioni) e se non è già installata.
 * Non compare se l'app è aperta come app installata, e sparisce da sola appena l'installazione riesce.
 */
export function InstallHint({ top }: { top: number }) {
  const kind = useInstallKind();
  const [ready, setReady] = useState(false);
  const [hidden, setHidden] = useState(quiet);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), DELAY_MS);
    return () => clearTimeout(t);
  }, []);
  if (!kind || hidden) return null;
  const later = () => {
    writeJSON(KEY, Date.now());
    setHidden(true);
  };
  return (
    <>
      {ready && !help && (
        <div className="n-install" role="region" aria-label="Installa l'app" style={{ top }} data-testid="install-hint">
          <span>
            <b>Installa Makoka</b>
            <small>Gioca a schermo intero, con la sua icona sul telefono.</small>
          </span>
          <button type="button" className="n-btn" onClick={() => (kind === 'prompt' ? void promptInstall() : setHelp(true))} data-testid="install-hint-go">
            Installa
          </button>
          <button type="button" className="n-install__x" onClick={later} aria-label="Non ora" data-testid="install-hint-later">
            ✕
          </button>
        </div>
      )}
      {help && (
        <InstallHelp
          onClose={() => {
            setHelp(false);
            later(); // ha letto le istruzioni: non serve ripeterle subito
          }}
        />
      )}
    </>
  );
}
