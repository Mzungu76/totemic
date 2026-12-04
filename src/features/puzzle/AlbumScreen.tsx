/**
 * Album delle stelle: il calendario del mese con il risultato di ogni Makoka del giorno. I giorni saltati restano giocabili in
 * allenamento (senza stelle né punti): l'album è la collezione di ciò che si è fatto davvero il giorno stesso.
 */
import { useMemo, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { NIcon } from '../../components/night';
import { dateKeyOf, puzzleNumber } from '../../domain/interlock/puzzle';
import { loadDays } from './puzzleStore';
import { requestDay } from './dayRequest';
import { MonthCal, monthKeys } from './MonthCal';

export function AlbumScreen() {
  const { go } = useApp();
  const today = useMemo(() => dateKeyOf(), []);
  const [days] = useState(loadDays);
  const [month, setMonth] = useState(today.slice(0, 7));
  const keys = monthKeys(month);
  const playable = keys.filter((k) => k <= today && puzzleNumber(k) >= 1);
  const solved = playable.filter((k) => days[k]?.solved);
  const stars = solved.reduce((a, k) => a + (days[k]?.stars ?? 0), 0);
  const perfect = solved.filter((k) => days[k]?.stars === 3).length;
  const complete = playable.length === keys.length && solved.length === keys.length;

  return (
    <main className="mscreen" data-testid="album">
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(4,12,16,.78)' }} />
      <div className="n-page">
        <div className="n-page__in">
          <header className="n-phead">
            <button type="button" className="n-round" aria-label="Indietro" onClick={() => go('puzzle')} data-testid="album-back">
              <span style={{ display: 'flex', transform: 'scaleX(-1)' }}>
                <NIcon name="chev" size={20} stroke={2.8} />
              </span>
            </button>
            <div>
              <h1 className="n-d">Album delle stelle</h1>
              <p className="n-muted" data-testid="album-total">
                {solved.length} {solved.length === 1 ? 'giorno risolto' : 'giorni risolti'} · {stars} {stars === 1 ? 'stella' : 'stelle'} · {perfect} con tre stelle
              </p>
            </div>
          </header>
          {complete && (
            <p className="n-card n-glass" data-testid="album-complete">
              Mese completo! Tutti i giorni risolti.
            </p>
          )}
          <div className="n-card n-glass">
            <MonthCal
              month={month}
              days={days}
              today={today}
              onMonth={setMonth}
              onPick={(k) => {
                requestDay(k);
                go('puzzle');
              }}
              testid="album"
            />
          </div>
          <p className="n-set__hint" style={{ textAlign: 'center' }}>
            I giorni passati si giocano in allenamento: niente stelle né punti. Le stelle valgono solo il giorno stesso, al primo tentativo.
          </p>
        </div>
      </div>
    </main>
  );
}
