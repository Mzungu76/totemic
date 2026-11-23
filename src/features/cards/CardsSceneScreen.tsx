/**
 * Schermo di gioco «scena»: la torre è la protagonista, in mezzo a un accampamento con il
 * fuoco sacro vero (fuori dalla torre). Sullo schermo resta lo stretto necessario:
 * avversari, menù, ventaglio di carte e, vicino al blocco scelto, i comandi del momento.
 */
import { useMemo, useState } from 'react';
import { ANIMAL_IDS } from '../../domain/model/constants';
import { makeBlockDefinition } from '../../domain/model/blocks';
import { getAvailableViews } from '../../domain';
import { handTotal } from '../../domain/cards/model';
import { useApp } from '../../app/AppContext';
import { Avatar, BOT_AVATAR, PLAYER_COLORS } from '../../components/Avatar';
import { Button, IconButton } from '../../components/Button';
import { CampBackdrop } from '../../components/CampBackdrop';
import { Icon } from '../../components/Icon';
import { Modal } from '../../components/Modal';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import type { SceneTime } from '../../rendering/scene/worldScene';
import { stepDuration, systemPrefersReducedMotion } from '../../services/settings';
import { TotemStage, type StageApi } from '../game/TotemStage';
import { buildOverlay, type ControlStyle } from './ContextControls';
import { CardBack, FanHand, type FanStyle } from './FanHand';
import type { CardsConfig } from './cardsConfig';
import { useCardsGame } from './useCardsGame';

export const SCENE_VARIANTS: Record<'d1' | 'd2' | 'd3', { time: SceneTime; pitch: number; fan: FanStyle; control: ControlStyle; fireDistance: number; name: string }> = {
  d1: { time: 'dusk', pitch: 12, fan: 'wide', control: 'bubble', fireDistance: 226, name: 'Tramonto' },
  d2: { time: 'night', pitch: 20, fan: 'tight', control: 'ring', fireDistance: 236, name: 'Notte' },
  d3: { time: 'day', pitch: 30, fan: 'split', control: 'stack', fireDistance: 250, name: 'Radura' },
};

export function CardsSceneScreen({ cfg, seed, onRematch }: { cfg: CardsConfig & { layout: 'd1' | 'd2' | 'd3' }; seed: number; onRematch: () => void }) {
  const { settings, updateSettings, go } = useApp();
  const V = SCENE_VARIANTS[cfg.layout];
  const stepMs = stepDuration(settings);
  const c = useCardsGame(cfg, settings.lastPlayerName || 'Tu', stepMs, seed);
  const { game } = c;
  const [stage, setStage] = useState<StageApi | null>(null);
  const [menu, setMenu] = useState(false);
  const [help, setHelp] = useState(false);
  const me = 0;

  const blocks: RenderBlock[] = useMemo(
    () => game.order.map((head, pos) => ({ def: makeBlockDefinition(ANIMAL_IDS[head]), angle: c.displayAngles[pos], stackIndex: pos })),
    [game.order, c.displayAngles],
  );

  const headPos = c.plan.head !== null ? game.order.indexOf(c.plan.head) : null;
  const dieAnimal = game.die !== null ? ANIMAL_IDS[game.die] : null;
  const canDraw = c.humanTurn && c.legal.some((a) => a.kind === 'draw');
  const canEnd = c.humanTurn && c.legal.some((a) => a.kind === 'end');
  const mustMulligan = c.humanTurn && c.legal.length === 1 && c.legal[0].kind === 'mulligan';
  const iWon = game.over === 'won' && game.winner === me;

  const movableHeads = useMemo(() => {
    const set = new Set<number>();
    game.order.forEach((head, pos) => {
      let k = -1;
      while (k + 1 < c.locked.length && c.locked[k + 1]) k++;
      if (!(c.locked[0] && pos <= k)) set.add(head);
    });
    return set;
  }, [game.order, c.locked]);

  const overlay = useMemo(
    () =>
      buildOverlay({
        plan: c.plan,
        moving: c.movingSet,
        headPos,
        dieAnimal,
        style: V.control,
        showStepsLeft: settings.showStepsLeft,
        enabled: c.humanTurn && c.selection.length > 0,
        onPlay: c.play,
        onSwap: c.swapSelected,
      }),
    [c.plan, c.movingSet, headPos, dieAnimal, V.control, settings.showStepsLeft, c.humanTurn, c.selection.length, c.play, c.swapSelected],
  );

  const caption = c.log[0];

  return (
    <main className={`scene scene--${cfg.layout}`} data-testid="cards-screen" data-layout={cfg.layout} data-time={V.time}>
      <CampBackdrop time={V.time} />

      <div className="scene-stage">
        <TotemStage
          blocks={blocks}
          locks={c.locked}
          selected={c.movingSet}
          selectable={[]}
          flashLinks={[]}
          fireLit={game.over === 'won'}
          interactive={c.humanTurn}
          onSelect={c.tapBlock}
          showRuler={false}
          reducedMotion={settings.reducedMotion ?? systemPrefersReducedMotion()}
          minimal
          home={{ yawDeg: 0, pitchDeg: V.pitch }}
          onApi={setStage}
          scene={{ time: V.time, fireDistance: V.fireDistance, overlay }}
        />
      </div>

      {/* Barra minima: casa, avversari, menù */}
      <div className="scene-hud">
        <IconButton icon="home" label="Home" onClick={() => go('home')} />
        <div className="scene-opps" data-testid="opponents">
          {game.hands.map((h, p) =>
            p === me ? null : (
              <div key={p} className={`opp ${game.current === p && !game.over ? 'opp--on' : ''}`} data-testid={`player-${p}`} title={c.names[p]} aria-label={`${c.names[p]}, ${handTotal(h)} carte`}>
                <Avatar avatarKey={BOT_AVATAR[cfg.level]} color={PLAYER_COLORS[p % PLAYER_COLORS.length]} bot size={34} />
                <span className="opp__n">{handTotal(h)}</span>
                {game.current === p && !game.over && <span className="opp__think" aria-hidden />}
              </div>
            ),
          )}
        </div>
        <IconButton icon="gear" label="Menù" onClick={() => setMenu((m) => !m)} aria-expanded={menu} data-testid="scene-menu" />
      </div>

      {menu && (
        <div className="scene-menu" role="menu">
          <div className="scene-menu__views" role="group" aria-label="Vista">
            {getAvailableViews().map((v) => (
              <button
                key={v.id}
                type="button"
                role="menuitem"
                className="view-chip"
                onClick={() => {
                  stage?.preset(v.id);
                  setMenu(false);
                }}
              >
                {v.shortLabel}
              </button>
            ))}
          </div>
          <button type="button" role="menuitem" className="scene-menu__item" onClick={() => (setHelp(true), setMenu(false))}>
            Regole
          </button>
          <button type="button" role="menuitem" className="scene-menu__item" onClick={() => updateSettings({ showStepsLeft: !settings.showStepsLeft })}>
            Scatti all’allineamento: {settings.showStepsLeft ? 'sì' : 'no'}
          </button>
          <button type="button" role="menuitem" className="scene-menu__item" onClick={() => go('cardsetup')}>
            Impostazioni partita
          </button>
        </div>
      )}

      {caption && (
        <div key={`${caption}-${game.turn}`} className="scene-caption" data-testid="cards-log" aria-live="polite">
          {caption}
        </div>
      )}

      {/* Mazzo (pesca) e fine turno: compaiono solo quando servono */}
      {!game.over && (
        <>
          <button type="button" className={`pile ${canDraw || mustMulligan ? 'pile--on' : ''}`} onClick={mustMulligan ? c.mulligan : c.draw} disabled={!(canDraw || mustMulligan)} aria-label={mustMulligan ? 'Cambia mano' : 'Pesca'} data-testid={mustMulligan ? 'cards-mulligan' : 'cards-draw'}>
            <CardBack className="pile__back" />
            <span className="pile__n">{game.deck.length}</span>
            {(canDraw || mustMulligan) && <span className="pile__label">{mustMulligan ? 'Cambia' : 'Pesca'}</span>}
          </button>
          {canEnd && (
            <button type="button" className="end-chip" onClick={c.endTurn} data-testid="cards-end">
              <Icon name="play" size={22} />
              <span>Fine</span>
            </button>
          )}
          <FanHand
            nudge={c.humanTurn && c.selection.length === 0 && c.log.length === 0}
            cards={c.handList}
            selection={c.selection}
            dieHead={game.die}
            active={c.humanTurn}
            dimUnusable={(h) => !movableHeads.has(h)}
            onTap={c.selectCard}
            style={V.fan}
          />
        </>
      )}

      <span className="sr-only" data-testid="cards-status" aria-live="polite">
        {game.over ? 'Partita finita' : c.anim ? 'Il Totem gira' : game.current === me ? (game.acted ? 'Puoi giocare ancora o finire' : 'Tocca a te') : `${c.names[game.current]} sta giocando`}
      </span>
      <span className="sr-only" data-testid="link-progress" data-locked={c.locked.filter(Boolean).length}>
        {c.locked.filter(Boolean).length} collegamenti su 6
      </span>

      {game.over && (
        <div className="scene-victory" data-testid="cards-victory" role="dialog" aria-label="Fine partita">
          <h2>{game.over === 'draw' ? 'Patta' : iWon ? 'Hai acceso il Fuoco Sacro!' : `Vince ${c.names[game.winner!]}`}</h2>
          <div className="victory__actions">
            <Button variant="primary" onClick={onRematch} data-testid="cards-rematch">
              Rivincita
            </Button>
            <Button variant="gold" onClick={() => go('cardsetup')}>
              Impostazioni
            </Button>
            <Button onClick={() => go('home')}>Home</Button>
          </div>
        </div>
      )}

      {help && (
        <Modal title="Regole delle carte" onClose={() => setHelp(false)}>
          <h2>Carte e dado</h2>
          <ul className="cards-help">
            <li>Nel tuo turno <strong>peschi</strong> (il mazzo in basso a sinistra) <strong>oppure giochi</strong>.</li>
            <li><strong>Ruotare:</strong> tocca una carta o un blocco: è il blocco da ruotare. Ogni altra carta che tocchi è uno scatto di 60°. Compare il comando vicino alla torre.</li>
            {game.rules.swapSetSize > 0 && <li><strong>Spostare:</strong> con un tris di teste uguali compaiono ▲ ▼ vicino al blocco.</li>}
            {game.rules.die === 'tax' && <li><strong>Dado:</strong> il blocco con il dado costa una carta in più.</li>}
            <li>Vince chi crea l’<strong>ultimo collegamento</strong>.</li>
          </ul>
          <Button variant="primary" block onClick={() => setHelp(false)}>
            Capito
          </Button>
        </Modal>
      )}
    </main>
  );
}
