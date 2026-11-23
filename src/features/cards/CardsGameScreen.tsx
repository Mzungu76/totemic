import { useMemo, useState } from 'react';
import { ANIMAL_IDS } from '../../domain/model/constants';
import { makeBlockDefinition } from '../../domain/model/blocks';
import { useApp } from '../../app/AppContext';
import { Avatar, BOT_AVATAR, PLAYER_COLORS } from '../../components/Avatar';
import { Button, IconButton } from '../../components/Button';
import { CampBackground } from '../../components/CampBackground';
import { Icon } from '../../components/Icon';
import { Modal } from '../../components/Modal';
import { handTotal } from '../../domain/cards/model';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import { AnimalEmblem } from '../../rendering/art/AnimalEmblem';
import { stepDuration, systemPrefersReducedMotion } from '../../services/settings';
import { TotemStage } from '../game/TotemStage';
import { CardView } from './CardView';
import { loadCardsConfig, takeTestSeed } from './cardsConfig';
import { headName, useCardsGame } from './useCardsGame';
import { CardsSceneScreen } from './CardsSceneScreen';

export function CardsGameScreen() {
  const [seed, setSeed] = useState(() => takeTestSeed() ?? Math.floor(Math.random() * 2 ** 31));
  const cfg = useMemo(() => loadCardsConfig(), []);
  const again = () => setSeed(Math.floor(Math.random() * 2 ** 31));
  if (cfg.layout === 'd1' || cfg.layout === 'd2' || cfg.layout === 'd3') return <CardsSceneScreen key={seed} cfg={{ ...cfg, layout: cfg.layout }} seed={seed} onRematch={again} />;
  return <CardsGameView key={seed} cfg={cfg} seed={seed} onRematch={again} />;
}

function CardsGameView({ cfg, seed, onRematch }: { cfg: ReturnType<typeof loadCardsConfig>; seed: number; onRematch: () => void }) {
  const { settings, updateSettings, go } = useApp();
  const stepMs = stepDuration(settings);
  const c = useCardsGame(cfg, settings.lastPlayerName || 'Tu', stepMs, seed);
  const [help, setHelp] = useState(false);
  const { game } = c;
  const me = 0;

  const blocks: RenderBlock[] = useMemo(
    () => game.order.map((head, pos) => ({ def: makeBlockDefinition(ANIMAL_IDS[head]), angle: c.displayAngles[pos], stackIndex: pos })),
    [game.order, c.displayAngles],
  );
  const lockedCount = c.locked.filter(Boolean).length;
  const dieHead = game.die;
  const plan = c.plan;
  const iAmWinner = game.over === 'won' && game.winner === me;
  const canDraw = c.humanTurn && c.legal.some((a) => a.kind === 'draw');
  const canEnd = c.humanTurn && c.legal.some((a) => a.kind === 'end');
  const mustMulligan = c.humanTurn && c.legal.length === 1 && c.legal[0].kind === 'mulligan';
  const swapAvailable = game.rules.swapSetSize > 0;
  const selectedHeads = c.selection.map((i) => c.handList[i]);
  const movableHeads = useMemo(() => {
    const set = new Set<number>();
    game.order.forEach((head, pos) => {
      if (!(c.locked[pos] && pos === 0) && !anchoredAt(c.locked, pos)) set.add(head);
    });
    return set;
  }, [game.order, c.locked]);

  const status = game.over
    ? 'Partita finita'
    : c.anim
      ? 'Il Totem gira…'
      : game.current === me
        ? game.acted
          ? 'Puoi giocare ancora o finire'
          : 'Tocca a te'
        : `${c.names[game.current]} sta giocando…`;

  const layout = cfg.layout;
  const compact = layout !== '0';

  const players = (
    <div className="cards-players">
      {game.hands.map((h, p) => (
        <div key={p} className={`cp ${game.current === p && !game.over ? 'cp--on' : ''}`} data-testid={`player-${p}`} title={c.names[p]} aria-label={`${c.names[p]}, ${handTotal(h)} carte`}>
          <Avatar avatarKey={p === me ? 'sun' : BOT_AVATAR[cfg.level]} color={PLAYER_COLORS[p % PLAYER_COLORS.length]} bot={p !== me} size={30} />
          <span className="cp__name">{c.names[p]}</span>
          <span className="cp__cards">🂠 {handTotal(h)}</span>
        </div>
      ))}
    </div>
  );
  const die = (
    <div className="cards-die" data-testid="die" title={dieHead === null ? 'Dado spento' : `Il dado: ${headName(dieHead)} costa una carta in più`}>
      {dieHead === null ? (
        <span className="cards-die__off">Senza dado</span>
      ) : (
        <>
          <svg viewBox="0 0 100 100" width={28} height={28} aria-hidden>
            <AnimalEmblem animal={ANIMAL_IDS[dieHead]} ring="#1d130d" />
          </svg>
          <span className="cards-die__text">
            <strong className="cards-die__name">{headName(dieHead)}</strong> +1
          </span>
        </>
      )}
    </div>
  );
  const statusBlock = (
    <div className="turn-bar__status" data-testid="cards-status">
      {status}
      <small className="cards-deck" title="Carte nel mazzo e negli scarti">
        mazzo {game.deck.length} · scarti {game.discard.reduce((a, b) => a + b, 0)}
      </small>
    </div>
  );
  const links = (
    <div className="links" role="img" aria-label={`Collegamenti ${lockedCount} su 6`} data-testid="link-progress" data-locked={lockedCount}>
      <div className="links__pips">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className={`pip ${i < lockedCount ? 'pip--on' : ''}`} />
        ))}
      </div>
      <span className="links__text">
        {lockedCount}/6 <small>collegati</small>
      </span>
    </div>
  );

  return (
    <main className={`screen game-screen cards-screen cl-${layout}`} data-testid="cards-screen" data-layout={layout}>
      <CampBackground />
      {compact ? (
        <header className="game-top cards-bar">
          <IconButton icon="home" label="Home" onClick={() => go('home')} />
          {players}
          {die}
          <IconButton icon="help" label="Regole delle carte" onClick={() => setHelp(true)} />
          <IconButton icon="gear" label="Impostazioni" onClick={() => go('settings')} />
        </header>
      ) : (
        <>
          <header className="game-top">
            <IconButton icon="home" label="Home" onClick={() => go('home')} />
            <div className="game-top__title">TOTEM</div>
            <span className="variant-tag">Carte</span>
            <IconButton icon="help" label="Regole delle carte" onClick={() => setHelp(true)} />
            <IconButton icon="gear" label="Impostazioni" onClick={() => go('settings')} />
          </header>
          <section className="cards-top" aria-label="Giocatori e dado">
            {players}
            {die}
          </section>
          <section className="turn-bar" aria-live="polite">
            {statusBlock}
            {links}
          </section>
          {c.log[0] && (
            <div className="last-move" data-testid="cards-log">
              {c.log[0]}
            </div>
          )}
        </>
      )}

      <TotemStage
        blocks={blocks}
        locks={c.locked}
        selected={c.movingSet}
        selectable={[]}
        flashLinks={[]}
        fireLit={game.over === 'won'}
        interactive={c.humanTurn}
        onSelect={c.tapBlock}
        showRuler={settings.showRuler && layout !== 'c'}
        reducedMotion={settings.reducedMotion ?? systemPrefersReducedMotion()}
        viewMode={layout === 'b' || layout === 'c' ? 'menu' : 'row'}
        overlay={
          compact ? (
            <div className="stage-overlay" aria-live="polite">
              <div className="stage-status">
                {statusBlock}
                {c.log[0] && (
                  <small className="stage-log" data-testid="cards-log">
                    {c.log[0]}
                  </small>
                )}
              </div>
              {links}
            </div>
          ) : null
        }
      />

      {game.over ? (
        <section className="control-panel victory panel" data-testid="cards-victory">
          <h2 style={{ gridColumn: '1 / -1' }}>{game.over === 'draw' ? 'Patta: limite di turni' : iAmWinner ? 'Hai vinto!' : `Vince ${c.names[game.winner!]}`}</h2>
          <div className="victory__actions" style={{ gridColumn: '1 / -1' }}>
            <Button variant="primary" onClick={onRematch} data-testid="cards-rematch">
              Rivincita
            </Button>
            <Button variant="gold" onClick={() => go('cardsetup')}>
              Impostazioni
            </Button>
            <Button onClick={() => go('home')}>Home</Button>
          </div>
        </section>
      ) : (
        <section className="cards-panel" aria-label="La tua mano">
          <div className="cards-tray" data-testid="cards-tray">
            {c.message ? (
              <span className="cards-tray__msg" role="alert" data-testid="cards-message">
                {c.message}
              </span>
            ) : selectedHeads.length === 0 ? (
              <span className="cards-tray__hint">{c.mode === 'move' ? 'Tocca un blocco o una carta: la prima è il blocco, le altre sono scatti.' : 'Tocca una testa di cui hai un tris.'}</span>
            ) : c.mode === 'move' ? (
              <span className="cards-tray__sum" data-testid="cards-summary">
                <strong>{plan.head !== null ? headName(plan.head) : ''}</strong>
                {plan.steps > 0 ? ` · ${plan.steps} ${plan.steps === 1 ? 'scatto' : 'scatti'} (${plan.steps * 60}°)` : ''}
                {plan.tax > 0 ? ` · dado +${plan.tax}` : ''}
                {settings.showStepsLeft && plan.maxSteps !== null ? ` · si allinea dopo ${plan.maxSteps}` : ''}
                {plan.problem ? <em> — {plan.problem}</em> : null}
              </span>
            ) : (
              <span className="cards-tray__sum" data-testid="cards-summary">
                <strong>{plan.head !== null ? headName(plan.head) : ''}</strong>
                {plan.problem ? <em> — {plan.problem}</em> : ' · scegli dove spostarlo'}
              </span>
            )}
            <button type="button" className="mini-toggle" aria-pressed={settings.showStepsLeft} onClick={() => updateSettings({ showStepsLeft: !settings.showStepsLeft })} title="Mostra gli scatti all'allineamento" data-testid="steps-toggle">
              <Icon name="eye" size={20} />
              <span className="sr-only">Scatti all’allineamento</span>
            </button>
          </div>

          <div className="cards-hand" role="group" aria-label="Carte in mano" data-testid="cards-hand">
            {c.handList.map((h, i) => {
              const sel = c.selection.indexOf(i);
              return (
                <CardView
                  key={`${h}-${i}`}
                  head={h}
                  selected={sel >= 0}
                  order={sel >= 0 && c.mode === 'move' ? sel + 1 : undefined}
                  dim={c.mode === 'move' && sel < 0 && c.selection.length === 0 && !movableHeads.has(h)}
                  die={dieHead === h}
                  onClick={c.humanTurn ? () => c.selectCard(i) : undefined}
                />
              );
            })}
            {c.handList.length === 0 && <span className="cards-tray__hint">Mano vuota: pesca.</span>}
          </div>

          <div className="cards-actions">
            {swapAvailable && (
              <div className="segmented cards-mode" role="group" aria-label="Tipo di mossa">
                <button type="button" aria-pressed={c.mode === 'move'} onClick={() => c.setMode('move')} data-testid="mode-move">
                  Ruota
                </button>
                <button type="button" aria-pressed={c.mode === 'swap'} onClick={() => c.setMode('swap')} data-testid="mode-swap">
                  Sposta
                </button>
              </div>
            )}
            {c.mode === 'swap' ? (
              <>
                <Button onClick={() => c.swap(1)} disabled={!c.humanTurn || !plan.swapDirs.includes(1)} data-testid="swap-up">
                  ▲ Su
                </Button>
                <Button onClick={() => c.swap(-1)} disabled={!c.humanTurn || !plan.swapDirs.includes(-1)} data-testid="swap-down">
                  ▼ Giù
                </Button>
              </>
            ) : (
              <Button variant="primary" onClick={c.play} disabled={!c.humanTurn || !plan.action} data-testid="cards-play">
                <Icon name="rotate" size={22} />
                Ruota
              </Button>
            )}
            {mustMulligan ? (
              <Button variant="gold" onClick={c.mulligan} data-testid="cards-mulligan">
                Cambia mano
              </Button>
            ) : canEnd ? (
              <Button variant="gold" onClick={c.endTurn} data-testid="cards-end">
                Fine turno
              </Button>
            ) : (
              <Button variant="gold" onClick={c.draw} disabled={!canDraw} data-testid="cards-draw">
                Pesca
              </Button>
            )}
          </div>
        </section>
      )}

      {help && (
        <Modal title="Regole delle carte" onClose={() => setHelp(false)}>
          <h2>Carte e dado</h2>
          <ul className="cards-help">
            <li>Nel tuo turno <strong>peschi</strong> fino a {game.rules.handSize} carte <strong>oppure giochi</strong>.</li>
            <li><strong>Ruotare:</strong> la prima carta è la testa del blocco; ogni altra carta è uno scatto di 60°. Ruotano anche i blocchi sopra e ci si ferma all’allineamento. Puoi fare più mosse nel turno.</li>
            {swapAvailable && <li><strong>Sposta:</strong> un tris di teste uguali scambia quel blocco con quello sopra o sotto, se nessuno dei due è già collegato.</li>}
            {game.rules.die === 'tax' && <li><strong>Dado:</strong> la testa uscita costa <strong>una carta in più</strong> per essere mossa, per tutti{game.rules.dieScope === 'round' ? ' fino al giro successivo' : ' in quel turno'}.</li>}
            <li>Se la mano è piena e non puoi muovere nulla, cambi la mano.</li>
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

/** Vero se il blocco in posizione `pos` fa parte del gruppo ancorato al Fuoco Sacro. */
function anchoredAt(locked: readonly boolean[], pos: number): boolean {
  if (!locked[0]) return false;
  let k = 0;
  while (k + 1 < locked.length && locked[k + 1]) k++;
  return pos <= k;
}
