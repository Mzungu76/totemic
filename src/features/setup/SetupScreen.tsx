import { useState } from 'react';
import { BOT_LEVELS, MAX_PLAYERS, MIN_PLAYERS, type BotLevel } from '../../domain';
import { useApp } from '../../app/AppContext';
import { Avatar, BOT_AVATAR, HUMAN_AVATARS, PLAYER_COLORS } from '../../components/Avatar';
import { Button, IconButton } from '../../components/Button';
import { CampBackground } from '../../components/CampBackground';
import { loadLastSetup, type MatchConfig, type SeatConfig } from '../../services/setupStore';
import { startMatch } from '../game/matchFactory';

export function SetupScreen() {
  const { go, settings, updateSettings } = useApp();
  const [cfg, setCfg] = useState<MatchConfig>(() => {
    const c = loadLastSetup();
    return { ...c, seats: c.seats.map((s, i) => (i === 0 && s.type === 'human' && s.name === 'Tu' ? { ...s, name: settings.lastPlayerName } : s)) };
  });

  const setCount = (n: number) => {
    const seats = [...cfg.seats];
    while (seats.length < n) {
      const i = seats.length;
      seats.push({ type: 'bot', name: BOT_LEVELS[1].name, avatarKey: HUMAN_AVATARS[i % HUMAN_AVATARS.length], botLevel: 2 });
    }
    setCfg({ ...cfg, seats: seats.slice(0, n) });
  };
  const setSeat = (i: number, patch: Partial<SeatConfig>) => {
    const seats = cfg.seats.map((s, k) => (k === i ? { ...s, ...patch } : s));
    setCfg({ ...cfg, seats });
  };

  const start = () => {
    const firstHuman = cfg.seats.find((s) => s.type === 'human');
    if (firstHuman) updateSettings({ lastPlayerName: firstHuman.name });
    startMatch(cfg);
    go('game');
  };

  return (
    <main className="screen setup" data-testid="setup">
      <CampBackground />
      <div className="screen__content">
        <header className="topbar">
          <IconButton icon="back" label="Indietro" onClick={() => go('home')} />
          <h1 className="topbar__title">Nuova partita</h1>
        </header>

        <section className="panel">
          <div className="field">
            <span className="label" id="count-label">
              Giocatori
            </span>
            <div className="segmented" role="group" aria-labelledby="count-label">
              {Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, k) => k + MIN_PLAYERS).map((n) => (
                <button key={n} type="button" aria-pressed={cfg.seats.length === n} onClick={() => setCount(n)} data-testid={`count-${n}`}>
                  {n}
                </button>
              ))}
            </div>
          </div>
        </section>

        <ul className="list-reset seats">
          {cfg.seats.map((s, i) => (
            <li key={i} className="panel seat" style={{ ['--pc' as string]: PLAYER_COLORS[i] }} data-testid={`seat-${i + 1}`}>
              <div className="seat__head">
                <Avatar avatarKey={s.type === 'bot' ? BOT_AVATAR[s.botLevel] : s.avatarKey} color={PLAYER_COLORS[i]} bot={s.type === 'bot'} size={44} />
                <span className="seat__num">Posto {i + 1}</span>
                <div className="segmented seat__type" role="group" aria-label={`Tipo del posto ${i + 1}`}>
                  <button type="button" aria-pressed={s.type === 'human'} onClick={() =>
                      setSeat(i, {
                        type: 'human',
                        name: s.type === 'human' ? s.name : `Giocatore ${i + 1}`,
                        avatarKey: (HUMAN_AVATARS as readonly string[]).includes(s.avatarKey) ? s.avatarKey : HUMAN_AVATARS[i % HUMAN_AVATARS.length],
                      })
                    }>
                    Umano
                  </button>
                  <button type="button" aria-pressed={s.type === 'bot'} onClick={() => setSeat(i, { type: 'bot', name: BOT_LEVELS[s.botLevel - 1].name })} data-testid={`seat-${i + 1}-bot`}>
                    Bot
                  </button>
                </div>
              </div>
              {s.type === 'human' ? (
                <div className="seat__body">
                  <div className="field">
                    <label htmlFor={`name-${i}`}>Nome</label>
                    <input id={`name-${i}`} className="input" value={s.name} maxLength={16} onChange={(e) => setSeat(i, { name: e.target.value })} />
                  </div>
                  <div className="avatar-pick" role="radiogroup" aria-label="Avatar">
                    {HUMAN_AVATARS.map((a) => (
                      <button key={a} type="button" role="radio" aria-checked={s.avatarKey === a} aria-label={a} className="avatar-pick__opt" onClick={() => setSeat(i, { avatarKey: a })}>
                        <Avatar avatarKey={a} color={PLAYER_COLORS[i]} size={36} />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="seat__body">
                  <span className="label">Livello del bot</span>
                  <div className="segmented" role="group" aria-label={`Livello bot posto ${i + 1}`}>
                    {BOT_LEVELS.map((l) => (
                      <button key={l.level} type="button" aria-pressed={s.botLevel === l.level} onClick={() => setSeat(i, { botLevel: l.level as BotLevel, name: l.name })} data-testid={`seat-${i + 1}-level-${l.level}`}>
                        {l.level}
                      </button>
                    ))}
                  </div>
                  <p className="seat__level-desc">
                    <strong>{BOT_LEVELS[s.botLevel - 1].name}</strong> — {BOT_LEVELS[s.botLevel - 1].description}
                  </p>
                </div>
              )}
            </li>
          ))}
        </ul>

        <section className="panel">
          <span className="label" id="rules-label">
            Regole della partita
          </span>
          <div className="segmented" role="group" aria-labelledby="rules-label">
            <button type="button" aria-pressed={cfg.variant === 'base'} onClick={() => setCfg({ ...cfg, variant: 'base' })} data-testid="variant-base">
              Regolamento base
            </button>
            <button type="button" aria-pressed={cfg.variant === 'single'} onClick={() => setCfg({ ...cfg, variant: 'single' })} data-testid="variant-single">
              Aggancio singolo
            </button>
          </div>
          {cfg.variant === 'base' ? (
            <p className="note">
              Nota di design: con il regolamento base chi muove può sempre completare il Totem in una sola mossa. Dettagli in <em>Regole › Note di design</em>.
            </p>
          ) : (
            <p className="note">
              <strong>Variante sperimentale:</strong> la rotazione si ferma al primo nuovo collegamento. Partite più lunghe e strategiche.
            </p>
          )}
        </section>

        <Button variant="primary" block xl onClick={start} data-testid="start-game">
          Inizia partita
        </Button>
      </div>
    </main>
  );
}
