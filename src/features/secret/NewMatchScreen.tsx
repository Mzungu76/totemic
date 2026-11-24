/** Creazione della partita: quanti giocatori, chi è persona e chi è bot (con il suo livello). */
import { useState } from 'react';
import { MAX_PLAYERS, MIN_PLAYERS } from '../../domain/model/constants';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { BOT_LEVELS, PACES, loadSetup, saveSetup, setupSummary, setupValid, startMatch, type MatchSetup } from './matchStore';
import { MButton, MIconButton, SeatAvatar } from './ui';

export function NewMatchScreen() {
  const { go, back } = useApp();
  const [setup, setSetup] = useState<MatchSetup>(loadSetup);
  const update = (next: MatchSetup) => {
    setSetup(next);
    saveSetup(next);
  };
  const setSeat = (i: number, patch: Partial<MatchSetup['seats'][number]>) => update({ ...setup, seats: setup.seats.map((s, k) => (k === i ? { ...s, ...patch } : s)) });
  const ok = setupValid(setup);
  const humans = setup.seats.slice(0, setup.players).filter((s) => s.kind === 'human').length;

  const start = () => {
    startMatch(setup);
    go(setup.mode === 'bet' ? 'match' : 'deal');
  };

  return (
    <main className="mscreen" data-testid="newmatch">
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(7,14,26,.5)' }} />
      <div className="mtop">
        <MIconButton icon="back" label="Indietro" onClick={back} data-testid="newmatch-back" />
        <span className="mpill">Nuova partita</span>
        <MIconButton icon="book" label="Regole" onClick={() => go('rules')} />
      </div>
      <div className="mscroll" style={{ zIndex: 10 }}>
        <div className="mpanel mcol" style={{ padding: '12px 12px 14px' }}>
          <h1 className="mh1">Chi si siede al fuoco?</h1>
          <div className="mlbl" style={{ margin: 0 }}>Modalità</div>
          <div className="mtokens" role="radiogroup" aria-label="Modalità di gioco">
            {([['identity', 'Identità segrete', 'Hai una testa segreta'], ['bet', 'Scommessa', 'Punti su una testa quando vuoi']] as const).map(([m, name, hint]) => (
              <button key={m} type="button" role="radio" aria-checked={setup.mode === m} className={`mtoken wide mmode ${setup.mode === m ? 'on' : ''}`} onClick={() => update({ ...setup, mode: m })} data-testid={`mode-${m}`}>
                <b>{name}</b>
                <small>{hint}</small>
              </button>
            ))}
          </div>
          <div className="mlbl" style={{ margin: 0 }}>Quanti giocatori</div>
          <div className="mtokens" role="radiogroup" aria-label="Numero di giocatori">
            {Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => i + MIN_PLAYERS).map((n) => (
              <button key={n} type="button" role="radio" aria-checked={n === setup.players} className={`mtoken ${n === setup.players ? 'on' : ''}`} onClick={() => update({ ...setup, players: n })} data-testid={`players-${n}`}>
                {n}
              </button>
            ))}
          </div>
          <div className="mseats">
            {setup.seats.slice(0, setup.players).map((s, i) => (
              <div key={i} className="mseat" data-testid={`seat-${i}`}>
                <SeatAvatar name={s.name} seat={i} />
                <input className="mseat__name" aria-label={`Nome del giocatore ${i + 1}`} value={s.name} maxLength={14} onChange={(e) => setSeat(i, { name: e.target.value })} />
                <div className="mseg" role="group" aria-label="Persona o bot">
                  <button type="button" className={s.kind === 'human' ? 'on' : ''} aria-pressed={s.kind === 'human'} onClick={() => setSeat(i, { kind: 'human' })} data-testid={`seat-${i}-human`}>
                    Io
                  </button>
                  <button type="button" className={s.kind === 'bot' ? 'on' : ''} aria-pressed={s.kind === 'bot'} onClick={() => setSeat(i, { kind: 'bot' })} data-testid={`seat-${i}-bot`}>
                    Bot
                  </button>
                </div>
                {s.kind === 'bot' && (
                  <div className="mlevels" role="group" aria-label="Livello del bot">
                    {BOT_LEVELS.map((l, k) => (
                      <button key={l.name} type="button" className={k === s.botLevel ? 'on' : ''} aria-pressed={k === s.botLevel} title={l.hint} onClick={() => setSeat(i, { botLevel: k })}>
                        {l.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="mlbl" style={{ margin: 0 }}>Ritmo dei bot</div>
          <div className="mtokens" role="radiogroup" aria-label="Ritmo dei bot">
            {PACES.map((p, k) => (
              <button key={p.name} type="button" role="radio" aria-checked={k === setup.pace} className={`mtoken wide ${k === setup.pace ? 'on' : ''}`} onClick={() => update({ ...setup, pace: k })} data-testid={`pace-${k}`}>
                {p.name}
              </button>
            ))}
          </div>
          <div className="mnote">
            <MIcon2 />
            <span>
              <b>{setupSummary(setup)}</b>
              <br />
              {setup.mode === 'bet' ? 'Nessuna carta: punti su una testa quando vuoi, in segreto.' : humans > 1 ? 'Si passa il telefono: ognuno vede la sua carta in privato.' : 'Le teste si distribuiscono in segreto.'}
            </span>
          </div>
          <MButton tone="pri" onClick={start} disabled={!ok} data-testid="deal-start" style={{ fontSize: '1.2rem' }}>
            {setup.mode === 'bet' ? 'Inizia la partita' : 'Distribuisci le teste'}
          </MButton>
          {!ok && <p className="mhint">Serve almeno una persona al tavolo.</p>}
          <p className="mhint">Online: in arrivo. L'app è già pronta, la partita gira in una stanza che custodisce i segreti.</p>
        </div>
      </div>
    </main>
  );
}

function MIcon2() {
  return (
    <svg viewBox="0 0 24 24" width={20} height={20} fill="none" stroke="#9a5b34" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3 Q6 9 8 15 Q9 18 12 20 Q16 18 16 14 Q16 11 14 9 Q14 12 12 12 Q13 8 12 3 Z" />
    </svg>
  );
}
