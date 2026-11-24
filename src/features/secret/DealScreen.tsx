/**
 * Distribuzione delle carte segrete. Ogni persona vede la propria testa tenendo premuto; la carta si nasconde da sola.
 * Con più persone sullo stesso telefono compare prima «Passa il telefono a …».
 */
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { currentMatch } from './matchStore';
import { HeadImg, MButton, SeatAvatar, animalName } from './ui';
import { useViews } from './useMatch';

const HIDE_AFTER_MS = 6000;

export function DealScreen() {
  const { go } = useApp();
  const match = currentMatch();
  if (!match) return <NoMatch />;
  return <Deal humans={match.humans} onDone={() => go('match')} />;
}

function NoMatch() {
  const { go } = useApp();
  return (
    <main className="mscreen" data-testid="deal-empty" style={{ display: 'grid', placeItems: 'center', color: '#fff' }}>
      <div style={{ display: 'grid', gap: 12, textAlign: 'center' }}>
        <p>Nessuna partita in corso.</p>
        <MButton tone="pri" onClick={() => go('newmatch')}>Nuova partita</MButton>
      </div>
    </main>
  );
}

function Deal({ humans, onDone }: { humans: number[]; onDone: () => void }) {
  const match = currentMatch()!;
  const views = useViews(match.conn);
  const [idx, setIdx] = useState(0);
  const [stage, setStage] = useState<'pass' | 'card'>(humans.length > 1 ? 'pass' : 'card');
  const [shown, setShown] = useState(false);
  const [seen, setSeen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seat = humans[idx];
  const view = views.get(seat);

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  if (!view) return null;
  const name = view.seats[seat].name;
  const myHead = view.game.myHead;

  const reveal = () => {
    setShown(true);
    setSeen(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setShown(false), HIDE_AFTER_MS);
  };
  const hide = () => {
    if (timer.current) clearTimeout(timer.current);
    setShown(false);
  };
  const next = () => {
    hide();
    setSeen(false);
    if (idx + 1 >= humans.length) return onDone();
    setIdx(idx + 1);
    setStage('pass');
  };

  return (
    <main className="mscreen mnight" data-testid="deal" data-stage={stage}>
      <div className="mdeal">
        <span className="mpill">Carte segrete · {idx + 1} di {humans.length}</span>
        {stage === 'pass' ? (
          <>
            <SeatAvatar name={name} seat={seat} size={92} />
            <h1 className="mbig">
              Passa il telefono
              <br />a <b>{name}</b>
            </h1>
            <p className="mmuted">Gli altri girano lo sguardo. Quando sei solo, guarda la tua testa.</p>
            <MButton tone="gld" style={{ width: '100%', maxWidth: 340 }} onClick={() => setStage('card')} data-testid="deal-ready">
              Sono io
            </MButton>
          </>
        ) : (
          <>
            <p className="mmuted" style={{ margin: 0 }}>{humans.length > 1 ? `Solo per te, ${name}` : 'La tua testa è un segreto'}</p>
            {shown ? (
              <div className="mcardface" data-testid="deal-face" data-head={myHead}>
                <div className="mart">
                  <HeadImg head={myHead} width={150} full />
                </div>
                <h2 className="mcardname">{animalName(myHead).toUpperCase()}</h2>
                <p className="mcardtext">Ogni volta che il {animalName(myHead)} si ferma davanti al fuoco, i suoi punti sono <b>tuoi</b>.</p>
              </div>
            ) : (
              <button
                type="button"
                className="mcardback"
                data-testid="deal-back"
                aria-label="Tieni premuto per vedere la tua testa"
                onPointerDown={reveal}
                onPointerUp={hide}
                onPointerLeave={hide}
                onPointerCancel={hide}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), reveal())}
              >
                <svg viewBox="0 0 24 24" width={54} height={54} fill="none" stroke="#f6c445" strokeWidth={1.6} strokeLinecap="round" aria-hidden>
                  <path d="M2 12 Q12 3 22 12 Q12 21 2 12 Z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            )}
            <p className="mmuted" style={{ margin: 0 }}>{shown ? 'Nessuno deve saperlo. Si nasconde da sola.' : 'Tieni premuto sulla carta per vederla.'}</p>
            <MButton tone="tea" style={{ width: '100%', maxWidth: 340 }} disabled={!seen || shown} onClick={next} data-testid="deal-next">
              {idx + 1 >= humans.length ? 'Ho memorizzato: inizia' : 'Ho memorizzato: avanti'}
            </MButton>
          </>
        )}
      </div>
    </main>
  );
}
