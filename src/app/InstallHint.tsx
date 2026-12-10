import { useEffect, useState } from 'react';
import { InstallHelp } from './InstallButton';
import { promptInstall, useInstallKind } from './install';

/** Compare 1 secondo dopo l'apertura della home. Ad ogni apertura dell'app, finché non è installata. */
const DELAY_MS = 1000;

/**
 * Suggerisce di installare l'app, se il browser lo permette (Android/Chrome: un tocco; iPhone: istruzioni) e se non è già installata.
 * «Non ora» lo chiude solo fino alla prossima apertura. Non compare se l'app è aperta come app installata, e sparisce da sola appena l'installazione riesce.
 */
export function InstallHint({ top }: { top: number }) {
  const kind = useInstallKind();
  const [ready, setReady] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [help, setHelp] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), DELAY_MS);
    return () => clearTimeout(t);
  }, []);
  if (!kind || hidden) return null;
  const later = () => {
    setHidden(true);
  };
  return (
    <>
      {ready && !help && (
        <div className="n-install" role="region" aria-label="Installa l'app" style={{ top }} data-testid="install-hint">
          <span>
            <b>Installa Makoka e gioca a schermo intero</b>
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
