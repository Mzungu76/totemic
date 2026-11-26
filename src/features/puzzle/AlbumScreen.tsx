/**
 * Album delle stelle: il calendario del mese con il risultato di ogni Makoka del giorno. I giorni saltati restano giocabili in
 * allenamento (senza stelle né punti): l'album è la collezione di ciò che si è fatto davvero il giorno stesso.
 */
import { useMemo, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { dateKeyOf, puzzleNumber } from '../../domain/interlock/puzzle';
import { MIconButton } from '../incastro/ui';
import { loadDays } from './puzzleStore';
import { requestDay } from './dayRequest';

const WEEK = ['lu', 'ma', 'me', 'gi', 've', 'sa', 'do'];
const monthTitle = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('it-IT', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const shiftMonth = (m: string, n: number) => {
  const d = new Date(`${m}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 7);
};

export function AlbumScreen() {
  const { go } = useApp();
  const today = useMemo(() => dateKeyOf(), []);
  const [days] = useState(loadDays);
  const [month, setMonth] = useState(today.slice(0, 7));
  const first = new Date(`${month}-01T00:00:00Z`);
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 6) % 7; // lunedì = 0
  const keys = Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  const playable = keys.filter((k) => k <= today && puzzleNumber(k) >= 1);
  const solved = playable.filter((k) => days[k]?.solved);
  const stars = solved.reduce((a, k) => a + (days[k]?.stars ?? 0), 0);
  const perfect = solved.filter((k) => days[k]?.stars === 3).length;
  const complete = playable.length === count && solved.length === count;
  const canPrev = puzzleNumber(`${shiftMonth(month, -1)}-28`) >= 1;
  const canNext = month < today.slice(0, 7);

  return (
    <main className="mscreen" data-testid="album">
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(7,14,26,.6)' }} />
      <div className="mtop">
        <MIconButton icon="back" label="Indietro" onClick={() => go('puzzle')} data-testid="album-back" />
        <span className="mpill">Album delle stelle</span>
        <span style={{ width: 40 }} aria-hidden />
      </div>
      <div className="mscroll" style={{ zIndex: 10 }}>
        <div className="mpanel mcol alb" style={{ padding: '16px 14px' }}>
          <div className="alb__nav">
            <button type="button" className="alb__arrow" aria-label="Mese precedente" disabled={!canPrev} onClick={() => setMonth((m) => shiftMonth(m, -1))} data-testid="album-prev">
              ‹
            </button>
            <h1 className="pz__goal" data-testid="album-month">
              {monthTitle(month)}
            </h1>
            <button type="button" className="alb__arrow" aria-label="Mese successivo" disabled={!canNext} onClick={() => setMonth((m) => shiftMonth(m, 1))} data-testid="album-next">
              ›
            </button>
          </div>
          <p className="pz__sub" data-testid="album-total">
            {solved.length} {solved.length === 1 ? 'giorno risolto' : 'giorni risolti'} · {stars} {stars === 1 ? 'stella' : 'stelle'} · {perfect} con tre stelle
          </p>
          {complete && (
            <p className="pz__done" data-testid="album-complete">
              Mese completo! Tutti i giorni risolti.
            </p>
          )}
          <div className="alb__grid" role="grid" aria-label={`Calendario di ${monthTitle(month)}`}>
            {WEEK.map((w) => (
              <span key={w} className="alb__wd" aria-hidden>
                {w}
              </span>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <span key={`o${i}`} aria-hidden />
            ))}
            {keys.map((k) => {
              const r = days[k];
              const n = puzzleNumber(k);
              const future = k > today || n < 1;
              const state = future ? 'future' : r?.solved ? 'ok' : r ? 'failed' : k === today ? 'pending' : 'missed';
              return (
                <button
                  key={k}
                  type="button"
                  className={`alb__day ${state}${k === today ? ' today' : ''}`}
                  disabled={future}
                  onClick={() => {
                    requestDay(k);
                    go('puzzle');
                  }}
                  data-testid={`album-day-${k.slice(8)}`}
                  aria-label={`${Number(k.slice(8))} ${monthTitle(month)}: ${state === 'ok' ? `risolto, ${r?.stars} stelle` : state === 'failed' ? 'non riuscito' : state === 'missed' ? 'non giocato' : state === 'pending' ? 'da giocare' : 'non disponibile'}`}
                >
                  <b>{Number(k.slice(8))}</b>
                  <i>{state === 'ok' ? '★'.repeat(r?.stars ?? 0) : state === 'failed' ? '·' : ''}</i>
                </button>
              );
            })}
          </div>
          <p className="pz__sub">I giorni passati si possono giocare in allenamento: non danno stelle né punti. Le stelle valgono solo il giorno stesso, al primo tentativo.</p>
        </div>
      </div>
    </main>
  );
}
