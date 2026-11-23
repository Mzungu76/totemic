/**
 * Laboratorio bot-vs-bot (solo sviluppo o ?dev=1): tornei nel Web Worker.
 * I benchmark ufficiali sono generati da `npm run bench:bots` (docs/bot-benchmark.md).
 */
import { useState } from 'react';
import { BOT_LEVELS, type BotLevel } from '../../domain';
import { useApp } from '../../app/AppContext';
import { Button, IconButton } from '../../components/Button';
import { runTournamentInWorker } from '../../services/botClient';
import type { TournamentResult } from '../../workers/protocol';

export function BotLab() {
  const { go } = useApp();
  const [levels, setLevels] = useState<BotLevel[]>([2, 5]);
  const [games, setGames] = useState(40);
  const [variant, setVariant] = useState<'base' | 'single'>('single');
  const [progress, setProgress] = useState<string | null>(null);
  const [result, setResult] = useState<TournamentResult | null>(null);
  const run = async () => {
    setResult(null);
    setProgress('0');
    const r = await runTournamentInWorker({ levels, games, variant, seed: 1 }, (d, t) => setProgress(`${d}/${t}`));
    setResult(r);
    setProgress(null);
  };
  return (
    <main className="screen" style={{ background: 'var(--c-petrol-deep)' }}>
      <div className="screen__content">
        <header className="topbar">
          <IconButton icon="back" label="Indietro" onClick={() => go('home')} />
          <h1 className="topbar__title">Laboratorio bot</h1>
        </header>
        <section className="panel">
          <span className="label">Posti ({levels.length})</span>
          {levels.map((l, i) => (
            <div key={i} className="segmented" style={{ marginBottom: 6 }}>
              {BOT_LEVELS.map((b) => (
                <button key={b.level} type="button" aria-pressed={l === b.level} onClick={() => setLevels(levels.map((x, k) => (k === i ? b.level : x)))}>
                  {b.level}
                </button>
              ))}
            </div>
          ))}
          <div style={{ display: 'flex', gap: 8 }}>
            <Button disabled={levels.length >= 6} onClick={() => setLevels([...levels, 1])}>
              + posto
            </Button>
            <Button disabled={levels.length <= 2} onClick={() => setLevels(levels.slice(0, -1))}>
              − posto
            </Button>
          </div>
          <div className="segmented" style={{ marginTop: 8 }}>
            <button type="button" aria-pressed={variant === 'base'} onClick={() => setVariant('base')}>
              Base
            </button>
            <button type="button" aria-pressed={variant === 'single'} onClick={() => setVariant('single')}>
              Aggancio singolo
            </button>
          </div>
          <label className="field" style={{ marginTop: 8 }}>
            Partite
            <input className="input" type="number" min={1} max={2000} value={games} onChange={(e) => setGames(Math.max(1, Number(e.target.value) || 1))} />
          </label>
          <Button variant="primary" block onClick={run} disabled={progress !== null}>
            {progress ? `In corso ${progress}` : 'Avvia torneo'}
          </Button>
        </section>
        {result && (
          <section className="panel">
            <h2>Risultati</h2>
            <ul>
              {levels.map((l, i) => (
                <li key={i}>
                  Posto {i + 1} (liv. {l}): {result.wins[i]} vittorie ({((100 * result.wins[i]) / result.games).toFixed(1)}%)
                </li>
              ))}
              <li>Vittorie di chi muove per primo: {((100 * result.firstPlayerWins) / result.games).toFixed(1)}%</li>
              <li>Mosse medie: {result.avgMoves.toFixed(2)} · scatti medi: {result.avgRotations.toFixed(1)} · fusioni per mossa: {result.avgMerges.toFixed(2)}</li>
              {Object.entries(result.msPerMoveByLevel).map(([l, ms]) => (
                <li key={l}>
                  Tempo medio per mossa liv. {l}: {ms.toFixed(1)} ms
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
