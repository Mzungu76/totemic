/**
 * Il foglio che si apre da GIOCA: Classificata, Sfida un amico, Allenamento, e «Prima volta? Impara in un minuto» (le sei scene di Impara).
 * Da Impara, da «Come si gioca» e dall'introduzione della prima apertura si può partire con la partita guidata.
 */
import { useApp } from '../../app/AppContext';
import { ONLINE_AVAILABLE } from '../../app/routes';
import { NIcon, Sheet, SheetOption } from '../../components/night';
import { HelpModal } from '../incastro/IncastroScreen';
import { requestTutorial } from '../incastro/tutorial';
import { OnlineChip } from '../online/OnlineScreen';
import { useOnlineCount } from '../online/presence';

export function PlaySheet({ onClose }: { onClose: () => void }) {
  const { go } = useApp();
  const online = useOnlineCount(ONLINE_AVAILABLE);
  return (
    <Sheet title="Gioca" onClose={onClose} testid="play-sheet">
      {ONLINE_AVAILABLE && (
        <SheetOption icon="globe" color="var(--n-ember)" title="Classificata" sub="Tre Lune contro un altro sciamano · conta per la classifica" onClick={() => go('online')} testid="home-online" extra={<OnlineChip n={online} />} />
      )}
      {ONLINE_AVAILABLE && <SheetOption icon="link" color="var(--n-opp)" title="Sfida un amico" sub="Crea una stanza e mandagli il link" onClick={() => go('online')} testid="play-friend" />}
      <SheetOption icon="target" color="var(--n-violet)" title="Allenamento" sub="Contro gli spiriti del campo · non conta" onClick={() => go('incastro')} testid="play-training" />
      <button type="button" className="n-link" onClick={() => go('learn')} data-testid="home-help">
        Prima volta? Impara in un minuto
        <NIcon name="chev" size={14} stroke={2.6} />
      </button>
    </Sheet>
  );
}

/** «Come si gioca», con il pulsante che avvia la partita guidata. */
export function HowToPlay({ onClose }: { onClose: () => void }) {
  const { go, updateSettings } = useApp();
  return (
    <HelpModal
      n={6}
      onClose={onClose}
      onTutorial={() => {
        requestTutorial();
        updateSettings({ tutorialSeen: false });
        onClose();
        go('incastro');
      }}
    />
  );
}
