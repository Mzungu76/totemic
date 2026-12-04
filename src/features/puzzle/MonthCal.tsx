/**
 * Il calendario del Makoka del giorno (M06): un mese, con le stelle dei giorni risolti, «OGGI», «RECUPERA» per i giorni saltati
 * e le Magie di ogni giorno. Lo usano la pagina «Del giorno» e l'Album delle stelle.
 */
import { EFFECT_SRC } from '../../components/EffectIcon';
import { NIcon } from '../../components/night';
import { fxOfDay, puzzleNumber, type PuzzleFx } from '../../domain/interlock/puzzle';
import type { PuzzleDays } from './puzzleStore';

const WEEK = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
export const monthTitle = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('it-IT', { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const shiftMonth = (m: string, n: number) => {
  const d = new Date(`${m}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 7);
};
export const monthKeys = (month: string): string[] => {
  const first = new Date(`${month}-01T00:00:00Z`);
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
};

export function FxIcons({ fx, size = 14 }: { fx: PuzzleFx | null; size?: number }) {
  if (!fx) return null;
  return (
    <>
      {(['sleep', 'rage', 'fear'] as const)
        .filter((k) => fx[k])
        .map((k) => (
          <img key={k} src={EFFECT_SRC[k]} alt="" width={size} height={size} className="n-cal__fx" />
        ))}
    </>
  );
}

function Stars({ n }: { n: number }) {
  return (
    <span className="n-cal__stars" aria-hidden>
      {[0, 1, 2].map((i) => (
        <svg key={i} viewBox="0 0 24 24" width={9} height={9} className={i < n ? 'on' : ''}>
          <path d="M12 2.5l2.9 6.2 6.6.7-5 4.5 1.4 6.6L12 17.2l-5.9 3.3 1.4-6.6-5-4.5 6.6-.7z" />
        </svg>
      ))}
    </span>
  );
}

export function MonthCal({ month, days, today, selected, onPick, onMonth, testid = 'cal' }: { month: string; days: PuzzleDays; today: string; selected?: string; onPick: (key: string) => void; onMonth: (m: string) => void; testid?: string }) {
  const keys = monthKeys(month);
  const offset = (new Date(`${month}-01T00:00:00Z`).getUTCDay() + 6) % 7; // lunedì = 0
  const playable = keys.filter((k) => k <= today && puzzleNumber(k) >= 1);
  const solved = playable.filter((k) => days[k]?.solved);
  const canPrev = puzzleNumber(`${shiftMonth(month, -1)}-28`) >= 1;
  const canNext = month < today.slice(0, 7);
  // le Magie per giorno della settimana (le stesse ogni settimana): in testa alle colonne
  const weekFx = WEEK.map((_, i) => fxOfDay(keys.filter((_k, j) => (j + offset) % 7 === i).at(-1) ?? keys[0]));
  return (
    <section className="n-cal" aria-label={`Calendario di ${monthTitle(month)}`}>
      <div className="n-cal__head">
        <h2 className="n-d" data-testid={`${testid}-month`}>
          {monthTitle(month).replace(/^./, (c) => c.toUpperCase())}
        </h2>
        <span className="n-cal__count n-muted" aria-label={`${solved.length} giorni risolti su ${playable.length}`}>
          <svg viewBox="0 0 24 24" width={14} height={14} aria-hidden>
            <path d="M12 2.5l2.9 6.2 6.6.7-5 4.5 1.4 6.6L12 17.2l-5.9 3.3 1.4-6.6-5-4.5 6.6-.7z" fill="#ffd257" />
          </svg>
          {solved.length} / {playable.length}
        </span>
        <span className="n-cal__nav">
          <button type="button" className="n-round" aria-label="Mese precedente" disabled={!canPrev} onClick={() => onMonth(shiftMonth(month, -1))} data-testid={`${testid}-prev`}>
            <span style={{ display: 'flex', transform: 'scaleX(-1)' }}>
              <NIcon name="chev" size={16} stroke={2.8} />
            </span>
          </button>
          <button type="button" className="n-round" aria-label="Mese successivo" disabled={!canNext} onClick={() => onMonth(shiftMonth(month, 1))} data-testid={`${testid}-next`}>
            <NIcon name="chev" size={16} stroke={2.8} />
          </button>
        </span>
      </div>
      <div className="n-cal__grid" role="grid">
        {WEEK.map((w, i) => (
          <span key={i} className="n-cal__wd" aria-hidden>
            <b>{w}</b>
            <span>
              <FxIcons fx={weekFx[i]} size={13} />
            </span>
          </span>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={`o${i}`} aria-hidden />
        ))}
        {keys.map((k) => {
          const r = days[k];
          const future = k > today || puzzleNumber(k) < 1;
          const state = future ? 'future' : r?.solved ? 'ok' : r ? 'failed' : k === today ? 'pending' : 'missed';
          const d = Number(k.slice(8));
          return (
            <button
              key={k}
              type="button"
              className={`n-cal__day ${state}${k === today ? ' today' : ''}${k === selected ? ' sel' : ''}`}
              disabled={future}
              onClick={() => onPick(k)}
              data-testid={`${testid}-day-${k.slice(8)}`}
              aria-label={`${d} ${monthTitle(month)}: ${state === 'ok' ? `risolto, ${r?.stars} stelle` : state === 'failed' ? 'non riuscito' : state === 'missed' ? 'non giocato, da recuperare' : state === 'pending' ? 'oggi, da giocare' : 'non disponibile'}`}
            >
              <b className="n-d">{d}</b>
              {state === 'ok' ? <Stars n={r?.stars ?? 0} /> : state === 'pending' ? <small>OGGI</small> : state === 'missed' ? <small>RECUPERA</small> : state === 'failed' ? <small>·</small> : null}
            </button>
          );
        })}
      </div>
      <div className="n-cal__legend n-muted" aria-hidden>
        <span>
          <FxIcons fx={{ sleep: true }} size={15} /> Sonno
        </span>
        <span>
          <FxIcons fx={{ rage: true }} size={15} /> Rabbia
        </span>
        <span>
          <FxIcons fx={{ fear: true }} size={15} /> Paura
        </span>
        <span>
          <Stars n={3} /> risolto
        </span>
      </div>
    </section>
  );
}
