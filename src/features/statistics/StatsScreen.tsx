import { useMemo, useState } from 'react';
import { BOT_LEVELS } from '../../domain';
import { useApp } from '../../app/AppContext';
import { Button, IconButton } from '../../components/Button';
import { CampBackground } from '../../components/CampBackground';
import { Avatar } from '../../components/Avatar';
import { clearStats, loadStats, summarize } from '../../services/statistics';

export function StatsScreen() {
  const { go } = useApp();
  const [stats, setStats] = useState(loadStats);
  const [confirmClear, setConfirmClear] = useState(false);
  const sum = useMemo(() => summarize(stats), [stats]);
  return (
    <main className="screen" data-testid="stats">
      <CampBackground />
      <div className="screen__content">
        <header className="topbar">
          <IconButton icon="back" label="Indietro" onClick={() => go('home')} />
          <h1 className="topbar__title">Statistiche</h1>
        </header>
        {sum.played === 0 ? (
          <section className="panel">
            <h2>Ancora nessuna partita</h2>
            <p>Gioca la prima partita: qui troverai vittorie, durata media e risultati contro i bot.</p>
            <Button variant="primary" onClick={() => go('setup')}>
              Nuova partita
            </Button>
          </section>
        ) : (
          <>
            <section className="panel stat-tiles">
              <Tile label="Partite" value={sum.played} />
              <Tile label="Vinte da umani" value={sum.humanWins} />
              <Tile label="Vinte da bot" value={sum.botWins} />
              <Tile label="Mosse medie" value={sum.avgMoves.toFixed(1)} />
            </section>
            {sum.byName.length > 0 && (
              <section className="panel">
                <h2>Giocatori</h2>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Nome</th>
                      <th>Partite</th>
                      <th>Vittorie</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sum.byName.map((r) => (
                      <tr key={r.name}>
                        <td>{r.name}</td>
                        <td>{r.played}</td>
                        <td>{r.wins}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
            {sum.vsBotLevel.length > 0 && (
              <section className="panel">
                <h2>Contro i bot</h2>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Livello</th>
                      <th>Partite</th>
                      <th>Vinte da umani</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sum.vsBotLevel.map((r) => (
                      <tr key={r.level}>
                        <td>
                          {r.level} · {BOT_LEVELS[r.level - 1]?.name}
                        </td>
                        <td>{r.played}</td>
                        <td>{r.humanWins}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
            <section className="panel">
              <h2>Ultime partite</h2>
              <ul className="list-reset recent">
                {stats.games.slice(0, 10).map((g) => {
                  const w = g.players.find((p) => p.name === g.winnerName);
                  return (
                    <li key={g.id}>
                      {w && <Avatar avatarKey={w.avatarKey} color={w.color} bot={w.type === 'bot'} size={28} />}
                      <span>
                        <strong>{g.winnerName ?? '—'}</strong> · {g.players.length} giocatori · {g.moves} {g.moves === 1 ? 'mossa' : 'mosse'}
                        {g.variant === 'single' ? ' · variante' : ''}
                      </span>
                      <time className="muted">{new Date(g.endedAt).toLocaleDateString('it-IT')}</time>
                    </li>
                  );
                })}
              </ul>
            </section>
            {confirmClear ? (
              <section className="panel">
                <p>Cancellare tutte le statistiche salvate su questo dispositivo?</p>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Button
                    variant="primary"
                    onClick={() => {
                      clearStats();
                      setStats(loadStats());
                      setConfirmClear(false);
                    }}
                  >
                    Cancella statistiche
                  </Button>
                  <Button onClick={() => setConfirmClear(false)}>Annulla</Button>
                </div>
              </section>
            ) : (
              <Button onClick={() => setConfirmClear(true)}>Cancella statistiche</Button>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="tile">
      <div className="tile__value">{value}</div>
      <div className="tile__label">{label}</div>
    </div>
  );
}
