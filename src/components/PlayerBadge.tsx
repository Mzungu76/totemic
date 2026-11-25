import type { Player } from '../domain';
import { BOT_LEVELS } from '../domain';
import { Avatar } from './Avatar';

export function PlayerBadge({ player, active, compact }: { player: Player; active?: boolean; compact?: boolean }) {
  const level = player.type === 'bot' ? BOT_LEVELS.find((l) => l.level === player.botLevel) : null;
  return (
    <div className={`player-badge ${active ? 'player-badge--active' : ''} ${compact ? 'player-badge--compact' : ''}`} style={{ ['--pc' as string]: player.color }}>
      <Avatar avatarKey={player.avatarKey} color={player.color} bot={player.type === 'bot'} size={compact ? 30 : 40} />
      {!compact && (
        <span className="player-badge__text">
          <span className="player-badge__name">{player.name}</span>
          {level && <span className="player-badge__sub">Bot · liv. {level.level}</span>}
        </span>
      )}
    </div>
  );
}
