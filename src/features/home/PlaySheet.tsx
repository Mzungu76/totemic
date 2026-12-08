/**
 * Il foglio che si apre da GIOCA: Contro una persona, Con un amico, Allenati, e «Prima volta? Impara in un minuto» (le sei scene di Impara).
 * Da Impara, da «Come si gioca» e dall'introduzione della prima apertura si può partire con la partita guidata.
 */
import type { ReactNode } from 'react';
import { useApp } from '../../app/AppContext';
import { ONLINE_AVAILABLE, TESTER_BUILD } from '../../app/routes';
import { NIcon, Sheet, SheetOption } from '../../components/night';
import { HelpModal } from '../incastro/IncastroScreen';
import { requestTutorial } from '../incastro/tutorial';
import type { ScreenId } from '../learn/tutorialScreens';
import { BOT_CHARS, Face, PLAYER_FACES, useProfile } from '../profile/profile';
import { useAccount } from '../../services/account';
import { OnlineChip } from '../online/OnlineScreen';
import { useOnlineCount } from '../online/presence';

/** Le due facce dell'icona: tu (anello oro) e chi avrai davanti. */
function VsArt({ me, opp, oppClass }: { me: string; opp: ReactNode; oppClass?: string }) {
  return (
    <>
      <span className="n-vs-me">
        <Face src={me} size={44} />
      </span>
      <span className={oppClass}>{opp}</span>
    </>
  );
}

export function PlaySheet({ onClose }: { onClose: () => void }) {
  const { go } = useApp();
  const online = useOnlineCount(ONLINE_AVAILABLE || TESTER_BUILD);
  const profile = useProfile();
  const { me } = useAccount();
  const mine = PLAYER_FACES[profile.face].src;
  const friend = me?.friends[0];
  const friendFace = PLAYER_FACES[(friend ? friend.face : profile.face + 7) % PLAYER_FACES.length].src;
  return (
    <Sheet title="Gioca" onClose={onClose} testid="play-sheet">
      {ONLINE_AVAILABLE && (
        <SheetOption
          art={<VsArt me={mine} opp={<span className="n-vs-unknown">?</span>} />}
          color="var(--n-opp)"
          title="Contro una persona"
          sub="Ti troviamo un avversario della tua bravura · conta per la classifica"
          onClick={() => go('online')}
          testid="home-online"
          extra={<OnlineChip n={online} />}
        />
      )}
      {TESTER_BUILD && (
        <SheetOption
          art={<VsArt me={mine} opp={<span className="n-vs-unknown">?</span>} />}
          color="var(--n-opp)"
          title="Contro un tester"
          sub="Con le regole della sessione di prova · in coda o con un codice"
          onClick={() => go('online')}
          testid="home-online"
          extra={<OnlineChip n={online} />}
        />
      )}
      {ONLINE_AVAILABLE && (
        <SheetOption
          art={<VsArt me={mine} opp={<Face src={friendFace} size={44} />} oppClass="n-vs-opp" />}
          color="var(--n-opp)"
          title="Con un amico"
          sub="Crea una partita e mandagli il link"
          onClick={() => go('online')}
          testid="play-friend"
        />
      )}
      <SheetOption
        art={<VsArt me={mine} opp={<Face src={BOT_CHARS[0].src} size={44} />} oppClass="n-vs-spirit" />}
        color="var(--n-violet)"
        title="Allenati"
        sub="Contro gli spiriti del campo · non conta per la classifica"
        onClick={() => go('incastro')}
        testid="play-training"
      />
      <button type="button" className="n-link" onClick={() => go('learn')} data-testid="home-help">
        Prima volta? Impara in un minuto
        <NIcon name="chev" size={14} stroke={2.6} />
      </button>
    </Sheet>
  );
}

/** «Come si gioca», con il pulsante che avvia la partita guidata. */
export function HowToPlay({ onClose, start }: { onClose: () => void; start?: ScreenId }) {
  const { go, updateSettings } = useApp();
  return (
    <HelpModal
      start={start}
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
