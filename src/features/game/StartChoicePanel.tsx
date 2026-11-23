import type { GameState } from '../../domain';
import { Avatar } from '../../components/Avatar';

/**
 * Il secondo giocatore sceglie chi inizia, dopo aver guardato il Totem (anche da
 * tutte le viste: il pannello non copre il Totem e non è modale).
 */
export function StartChoicePanel({ game, onChoose }: { game: GameState; onChoose: (index: number) => void }) {
  const chooser = game.players[game.chooserIndex];
  const human = chooser.type === 'human';
  return (
    <section className="control-panel start-choice" aria-label="Scelta di chi inizia" data-testid="start-choice">
      <div className="start-choice__title">
        <strong>{chooser.name}</strong> {human ? 'sceglie chi inizia' : 'sta scegliendo chi inizia…'}
      </div>
      {human ? (
        <>
          <p className="start-choice__hint">Guarda il Totem, anche da altre viste, poi tocca chi deve muovere per primo.</p>
          <div className="start-choice__list" role="group" aria-label="Chi inizia">
            {game.players.map((p, i) => (
              <button key={p.id} type="button" className="start-choice__opt" onClick={() => onChoose(i)} data-testid={`start-${i + 1}`}>
                <Avatar avatarKey={p.avatarKey} color={p.color} bot={p.type === 'bot'} size={34} />
                <span>{i === game.chooserIndex ? `${p.name} (tu)` : p.name}</span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="start-choice__hint thinking">Il bot osserva il Totem</p>
      )}
    </section>
  );
}
