/**
 * Playtest (solo build dei tester): «Segnala» dal menu della partita. Tipo e una frase; si salva con la partita, il numero della mossa
 * e il contesto (`POST /api/pt/report`).
 */
import { useState } from 'react';
import { Modal } from '../components/Modal';
import { REPORT_KINDS, REPORT_MAX, type ReportKind } from './surveys';

export interface ReportTarget {
  /** Chiave della partita nell'archivio: `c-<id>` (app) o `<stanza>-<n>` (online). */
  game: string;
  context: string;
}

export function ReportDialog({ target, move, onClose }: { target: ReportTarget; move: number; onClose: () => void }) {
  const [kind, setKind] = useState<ReportKind | null>(null);
  const [text, setText] = useState('');
  const [state, setState] = useState<'edit' | 'busy' | 'sent' | 'error'>('edit');
  const send = async () => {
    if (!kind || !text.trim()) return;
    setState('busy');
    try {
      const r = await fetch('/api/pt/report', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, text: text.trim(), game: target.game, move, context: target.context }) });
      setState(r.ok ? 'sent' : 'error');
    } catch {
      setState('error');
    }
  };
  return (
    <Modal title="Segnala" onClose={onClose}>
      {state === 'sent' ? (
        <div className="pt-report" data-testid="report-sent">
          <p>Grazie: la segnalazione è arrivata all’autore, con il punto della partita.</p>
          <button type="button" className="n-cta" onClick={onClose} data-testid="report-close">
            TORNA ALLA PARTITA
          </button>
        </div>
      ) : (
        <div className="pt-report" data-testid="report">
          <p className="pt-report__hint">Cosa è successo? Scegli il tipo e scrivi una frase: arriva con la mossa {move}.</p>
          <div className="pt-q__choices" role="radiogroup" aria-label="Tipo di segnalazione">
            {(Object.keys(REPORT_KINDS) as ReportKind[]).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={kind === k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)} data-testid={`report-kind-${k}`}>
                {REPORT_KINDS[k]}
              </button>
            ))}
          </div>
          <textarea value={text} maxLength={REPORT_MAX} rows={3} onChange={(e) => setText(e.target.value)} placeholder="Una frase basta" aria-label="Descrizione" data-testid="report-text" />
          {state === 'error' && (
            <p className="pt-survey__err" role="alert">
              Non sono riuscito a inviarla. Controlla la connessione e riprova.
            </p>
          )}
          <button type="button" className="n-cta" onClick={() => void send()} disabled={!kind || !text.trim() || state === 'busy'} data-testid="report-send">
            INVIA
          </button>
        </div>
      )}
    </Modal>
  );
}
