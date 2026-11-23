import type { Player } from '../../domain';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';

/** Pass-and-play: schermata di passaggio del dispositivo tra giocatori umani. */
export function HandoffOverlay({ player, onReady }: { player: Player; onReady: () => void }) {
  return (
    <div className="modal-backdrop handoff" data-testid="handoff">
      <div className="panel modal handoff__card" role="dialog" aria-modal="true" aria-label={`Turno di ${player.name}`}>
        <Avatar avatarKey={player.avatarKey} color={player.color} size={72} />
        <p className="muted">Passa il dispositivo a</p>
        <h2>{player.name}</h2>
        <Button variant="primary" block xl onClick={onReady} autoFocus>
          Inizia il turno
        </Button>
      </div>
    </div>
  );
}
