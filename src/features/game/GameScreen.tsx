import { useCallback, useEffect, useMemo, useState } from 'react';
import { ANIMAL_NAMES_IT, type GameState } from '../../domain';
import { useApp } from '../../app/AppContext';
import { matchService } from '../../services/gameRepository';
import { loadLastSetup } from '../../services/setupStore';
import { systemPrefersReducedMotion } from '../../services/settings';
import { TotemStage } from './TotemStage';
import { StartChoicePanel } from './StartChoicePanel';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import { CampBackground } from '../../components/CampBackground';
import { IconButton, Button } from '../../components/Button';
import { PlayerBadge } from '../../components/PlayerBadge';
import { RotationStepper } from '../../components/RotationStepper';
import { Icon } from '../../components/Icon';
import { useGameController } from './useGameController';
import { startMatch } from './matchFactory';
import { VictoryPanel } from './VictoryPanel';
import { HandoffOverlay } from './HandoffOverlay';
import { TutorialOverlay } from '../tutorial/TutorialOverlay';

export function GameScreen() {
  const { go } = useApp();
  const [match, setMatch] = useState<GameState | null>(() => matchService.repository.loadCurrent()?.state ?? null);
  if (!match) {
    return (
      <main className="screen">
        <CampBackground />
        <div className="screen__content" style={{ marginTop: '30dvh' }}>
          <div className="panel">
            <h2>Nessuna partita in corso</h2>
            <p>Prepara una nuova partita per iniziare.</p>
            <Button variant="primary" block onClick={() => go('setup')}>
              Nuova partita
            </Button>
          </div>
        </div>
      </main>
    );
  }
  return <GameView key={`${match.seed}-${match.players.length}`} initial={match} onRematch={(s) => setMatch(s)} />;
}

function GameView({ initial, onRematch }: { initial: GameState; onRematch: (s: GameState) => void }) {
  const { settings, updateSettings, go, toast } = useApp();
  const onStorageError = useCallback((m: string) => toast(m), [toast]);
  const c = useGameController(initial, settings, onStorageError);
  const [showTutorial, setShowTutorial] = useState(!settings.tutorialSeen);
  const { game } = c;

  const blocks: RenderBlock[] = useMemo(
    () => game.blocks.map((b, i) => ({ def: game.blockDefs.find((d) => d.id === b.blockId)!, angle: c.display.angles[i], stackIndex: b.stackIndex })),
    [game, c.display.angles],
  );
  const lockedCount = c.display.locks.filter(Boolean).length;
  const humanTurn = c.current.type === 'human' && c.phase === 'idle';

  // Scorciatoie da tastiera (desktop): 1-6 selezione, +/− scatti, R ruota.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (/^[1-6]$/.test(e.key)) c.selectBlock(Number(e.key) - 1);
      else if (e.key === '+' || e.key === '=') c.setSteps(c.steps + 1);
      else if (e.key === '-') c.setSteps(Math.max(1, c.steps - 1));
      else if (e.key === 'r' || e.key === 'R') c.rotate();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [c]);

  const sel = c.selectedGroup;
  const selName = c.selected !== null ? ANIMAL_NAMES_IT[game.blockDefs.find((d) => d.id === game.blocks[c.selected!].blockId)!.animal] : null;

  const rematch = () => {
    const s = startMatch(loadLastSetup());
    onRematch(s);
  };

  return (
    <main className="screen game-screen" data-phase={c.phase} data-testid="game-screen">
      <CampBackground />
      <header className="game-top">
        <IconButton icon="home" label="Home" onClick={() => go('home')} />
        <div className="game-top__title">TOTEM</div>
        <IconButton icon="help" label="Regole" onClick={() => go('rulesclassic')} />
        <IconButton icon="gear" label="Impostazioni" onClick={() => go('settings')} />
      </header>

      <section className="turn-bar" aria-live="polite">
        <PlayerBadge player={c.current} active />
        <div className="turn-bar__status" data-testid="turn-status">
          {c.phase === 'choose-start' ? 'Si sceglie chi inizia' : c.phase === 'over' ? 'Partita finita' : c.phase === 'bot-thinking' ? <span className="thinking">Sta pensando…</span> : c.phase === 'animating' ? 'Il Totem gira…' : c.current.type === 'human' ? 'Tocca a te' : 'Turno del bot'}
        </div>
        <LinkProgress locked={lockedCount} />
      </section>
      {c.lastMove && c.phase !== 'over' && (
        <div className="last-move" data-testid="last-move">
          {c.lastMove.playerName}: gruppo {c.lastMove.groupLabel}, {c.lastMove.effectiveSteps} {c.lastMove.effectiveSteps === 1 ? 'scatto' : 'scatti'}
          {c.lastMove.effectiveSteps < c.lastMove.steps ? ` (stop all'allineamento, ne volevi ${c.lastMove.steps})` : ''} · +{c.lastMove.newLocks} {c.lastMove.newLocks === 1 ? 'collegamento' : 'collegamenti'}
        </div>
      )}

      <TotemStage
        blocks={blocks}
        locks={c.display.locks}
        selected={c.movingSet}
        selectable={c.movable}
        flashLinks={c.flashLinks}
        fireLit={c.phase === 'over' && game.status === 'won'}
        interactive={humanTurn}
        onSelect={c.selectBlock}
        showRuler={settings.showRuler}
        reducedMotion={settings.reducedMotion ?? systemPrefersReducedMotion()}
      />

      {c.phase === 'choose-start' ? (
        <StartChoicePanel game={game} onChoose={c.chooseStart} />
      ) : c.phase === 'over' ? (
        <VictoryPanel game={game} onRematch={rematch} onNew={() => go('setup')} onHome={() => go('home')} />
      ) : (
        <section className="control-panel" aria-label="Comandi di rotazione">
          {c.message ? (
            <div className="move-msg" role="alert" data-testid="move-message">
              {c.message}
            </div>
          ) : sel && c.selected !== null ? (
            <div className="panel-info" data-testid="selection-badge">
              <span className="panel-info__num">{c.selected + 1}</span>
              <span>
                Blocco {c.selected + 1} · {selName}
                <br />
                <small>
                  {c.movingSet.length === 1 ? 'si muove 1 blocco' : `si muovono ${c.movingSet.length} blocchi (${c.movingSet[0] + 1}–${c.movingSet[c.movingSet.length - 1] + 1})`}
                  {settings.showStepsLeft && (
                    <>
                      {' '}
                      · si allinea dopo {c.maxSteps} {c.maxSteps === 1 ? 'scatto' : 'scatti'}
                    </>
                  )}
                </small>
              </span>
              <StepsToggle on={settings.showStepsLeft} onToggle={() => updateSettings({ showStepsLeft: !settings.showStepsLeft })} />
            </div>
          ) : (
            <div className="panel-info panel-info__hint">{humanTurn ? 'Tocca un blocco del Totem per selezionare il suo gruppo.' : c.phase === 'bot-thinking' ? `${c.current.name} sta scegliendo…` : '\u00a0'}</div>
          )}
          <RotationStepper value={c.steps} onChange={c.setSteps} disabled={!humanTurn} max={c.stepCap} />
          <button type="button" className="btn btn--primary rotate-btn" onClick={c.rotate} disabled={!humanTurn} data-testid="rotate-button">
            <Icon name="rotate" size={30} />
            RUOTA
          </button>
        </section>
      )}

      {c.phase === 'handoff' && <HandoffOverlay player={c.current} onReady={c.acceptHandoff} />}
      {showTutorial && c.phase !== 'over' && (
        <TutorialOverlay
          onClose={() => {
            setShowTutorial(false);
            updateSettings({ tutorialSeen: true });
          }}
        />
      )}
    </main>
  );
}

function StepsToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="mini-toggle" aria-pressed={on} onClick={onToggle} data-testid="steps-toggle" title={on ? 'Nascondi gli scatti all’allineamento' : 'Mostra gli scatti all’allineamento'}>
      <Icon name="eye" size={20} />
      <span className="sr-only">{on ? 'Nascondi gli scatti rimasti' : 'Mostra gli scatti rimasti'}</span>
    </button>
  );
}

function LinkProgress({ locked }: { locked: number }) {
  return (
    <div className="links" role="img" aria-label={`Collegamenti consolidati ${locked} su 6`} data-testid="link-progress" data-locked={locked}>
      <div className="links__pips">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className={`pip ${i < locked ? 'pip--on' : ''}`} />
        ))}
      </div>
      <span className="links__text">
        {locked}/6 <small>collegati</small>
      </span>
    </div>
  );
}
