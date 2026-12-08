/** Il regolamento completo (pagina statica in `public/regolamento/`), aperto a tutto schermo sopra il gioco. */
import { useEffect } from 'react';
import { NIcon } from '../../components/night';

export function Rulebook({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [onClose]);

  return (
    <div className="rulebook" role="dialog" aria-modal="true" aria-label="Regolamento" data-testid="rulebook">
      <iframe className="rulebook__frame" src={`${import.meta.env.BASE_URL}regolamento/`} title="Regolamento di Makoka" />
      <button type="button" className="rulebook__close" aria-label="Chiudi il regolamento" onClick={onClose} data-testid="rulebook-close">
        <NIcon name="close" size={18} stroke={2.8} />
      </button>
    </div>
  );
}
