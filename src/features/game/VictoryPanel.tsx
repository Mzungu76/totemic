import type { GameState } from '../../domain';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';

export function VictoryPanel({ game, onRematch, onNew, onHome }: { game: GameState; onRematch: () => void; onNew: () => void; onHome: () => void }) {
  const winner = game.players.find((p) => p.id === game.winnerId);
  return (
    <section className="victory panel" role="dialog" aria-label="Fine partita" data-testid="victory-panel">
      {winner ? (
        <div className="victory__head">
          <Avatar avatarKey={winner.avatarKey} color={winner.color} bot={winner.type === 'bot'} size={56} />
          <div>
            <div className="victory__kicker">
              <Icon name="trophy" size={18} /> Totem completato in {game.moveHistory.length} {game.moveHistory.length === 1 ? 'mossa' : 'mosse'}
            </div>
            <h2 data-testid="winner-name">Vince {winner.name}!</h2>
          </div>
        </div>
      ) : (
        <h2>Partita interrotta</h2>
      )}
      <div className="victory__actions">
        <Button variant="primary" onClick={onRematch} data-testid="rematch">
          Rivincita
        </Button>
        <Button variant="gold" onClick={onNew}>
          Nuova partita
        </Button>
        <Button onClick={onHome}>Home</Button>
      </div>
    </section>
  );
}
