import { useState } from 'react';
import { Modal } from '../components/Modal';
import { MButton, MIcon, MIconButton } from '../features/incastro/ui';
import { promptInstall, useInstallKind } from './install';

/** «Installa l'app»: compare solo se si può installare. Su iPhone apre le istruzioni illustrate. */
export function InstallButton({ tone = 'cre', style, icon = false, row }: { tone?: 'cre' | 'gld'; style?: React.CSSProperties; /** Solo l'icona (per la barra in alto). */ icon?: boolean; /** Riga di un elenco nello stile «notte» (Profilo): l'icona e il testo. */ row?: React.ReactNode }) {
  const kind = useInstallKind();
  const [help, setHelp] = useState(false);
  if (!kind) return null;
  return (
    <>
      {row ? (
        <button type="button" className="n-row" onClick={() => (kind === 'prompt' ? void promptInstall() : setHelp(true))} data-testid="install-app">
          {row}
        </button>
      ) : icon ? (
        <MIconButton icon="download" label="Installa l'app" onClick={() => (kind === 'prompt' ? void promptInstall() : setHelp(true))} data-testid="install-app" />
      ) : (
        <MButton tone={tone} onClick={() => (kind === 'prompt' ? void promptInstall() : setHelp(true))} data-testid="install-app" style={style}>
          <span className="inst__label">
            <MIcon name="download" size={20} />
            Installa l'app
          </span>
        </MButton>
      )}
      {help && <InstallHelp onClose={() => setHelp(false)} />}
    </>
  );
}

/** Le istruzioni per iPhone/iPad (non c'è un pulsante vero: Condividi → Aggiungi alla schermata Home). */
export function InstallHelp({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Installa Makoka" onClose={onClose}>
      <div className="inst" data-testid="install-ios">
        <ol>
          <li>
            <span className="inst__ico" aria-hidden>
              <svg viewBox="0 0 24 24">
                <path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
              </svg>
            </span>
            <b>Tocca Condividi</b> in basso in Safari
          </li>
          <li>
            <span className="inst__ico" aria-hidden>
              <svg viewBox="0 0 24 24">
                <rect x="4" y="4" width="16" height="16" rx="3" />
                <path d="M12 8v8M8 12h8" />
              </svg>
            </span>
            <b>Aggiungi alla schermata Home</b>
          </li>
          <li>
            <span className="inst__ico" aria-hidden>
              <MIcon name="fire" size={22} />
            </span>
            Apri <b>Makoka</b> dall'icona: si gioca a schermo intero
          </li>
        </ol>
        <MButton tone="pri" onClick={onClose}>
          Ho capito
        </MButton>
      </div>
    </Modal>
  );
}
