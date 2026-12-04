/** Una sfida da un amico: compare in alto in qualunque schermata (tranne in partita). «Gioca» porta nella sua stanza. */
import { dropInvite, useAccount } from '../../services/account';
import { Face, PLAYER_FACES } from '../profile/profile';
import { configText, goRoom } from './challenge';

export function InviteBanner() {
  const inv = useAccount().me?.invites[0];
  if (!inv) return null;
  return (
    <div className="n-invite n-glass n-glass--hi" role="alert" data-testid="invite-banner">
      <Face src={PLAYER_FACES[inv.from.face % PLAYER_FACES.length].src} size={44} />
      <span className="n-invite__txt">
        <b>{inv.from.nick} ti sfida!</b>
        <small className="n-muted">{configText(inv.config)}</small>
      </span>
      <button type="button" className="n-btn" onClick={() => void dropInvite(inv)} data-testid="invite-drop">
        No
      </button>
      <button
        type="button"
        className="n-btn n-btn--gold"
        onClick={() => {
          void dropInvite(inv);
          goRoom(inv.room);
        }}
        data-testid="invite-accept"
      >
        Gioca
      </button>
    </div>
  );
}
