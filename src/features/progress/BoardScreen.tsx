/**
 * Classifica della stagione (il mese) e traguardi. Per ora i compagni sono i 500 «spiriti del campo», personaggi del gioco che
 * guadagnano punti ogni giorno: non sono persone, e la schermata lo dice. Quando ci saranno abbastanza giocatori veri li affiancheranno.
 */
import { useMemo } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { dateKeyOf } from '../../domain/interlock/puzzle';
import { gradeOf, MILESTONES, seasonOf } from '../../domain/progress/rules';
import { SPIRITS, spiritPoints, type Spirit } from '../../domain/progress/spirits';
import { streakState } from '../../domain/progress/streak';
import { MIconButton } from '../incastro/ui';
import { BOT_CHARS, Face, PLAYER_FACES, useProfile } from '../profile/profile';
import { loadDays } from '../puzzle/puzzleStore';
import { frameOf, useProgress } from './progressStore';

const BOT_FACE: Record<string, number> = { 'bot-lepre': 0, 'bot-fiume': 1, 'bot-falco': 2, 'bot-nonno': 3 };
const faceOf = (s: Spirit): string => (typeof s.face === 'number' ? PLAYER_FACES[s.face].src : BOT_CHARS[BOT_FACE[s.face]].src);
const monthName = (season: string) => new Date(`${season}-01T00:00:00Z`).toLocaleDateString('it-IT', { month: 'long', year: 'numeric', timeZone: 'UTC' });

interface Row {
  name: string;
  points: number;
  src: string;
  spirit: boolean;
  me?: boolean;
}

export function BoardScreen() {
  const { go } = useApp();
  const profile = useProfile();
  const pr = useProgress();
  const today = useMemo(() => dateKeyOf(), []);
  const season = seasonOf(today);
  const dayNo = Number(today.slice(8, 10));
  const mine = pr.seasons[season] ?? 0;
  const sk = useMemo(() => streakState(loadDays(), today), [today]);
  const best = Math.max(pr.best, sk.best);
  const rows: Row[] = useMemo(() => {
    const all: Row[] = SPIRITS.map((s) => ({ name: s.name, points: spiritPoints(s, season, dayNo), src: faceOf(s), spirit: true }));
    all.push({ name: profile.nick, points: mine, src: PLAYER_FACES[profile.face].src, spirit: false, me: true });
    return all.sort((a, b) => b.points - a.points || Number(!!b.me) - Number(!!a.me));
  }, [season, dayNo, mine, profile.nick, profile.face]);
  const rank = rows.findIndex((r) => r.me) + 1;
  // in cima i primi; se sei più in basso, anche chi ti sta intorno
  const TOP = rank <= 8 ? 8 : 5;
  const shown = rows.slice(0, TOP);
  const around = rank > 8 ? rows.slice(Math.max(TOP, rank - 3), Math.min(rows.length, rank + 2)) : [];
  const aroundStart = Math.max(TOP, rank - 3);
  const { grade, next } = gradeOf(pr.total);
  const frame = frameOf(best);
  const nextMs = MILESTONES.find((m) => best < m.days) ?? null;

  const line = (r: Row, i: number) => (
    <li key={`${r.name}-${i}`} className={`brd__row${r.me ? ' me' : ''}`} data-testid={r.me ? 'board-me' : undefined}>
      <b>{i + 1}</b>
      <Face src={r.src} size={34} style={r.me && frame ? { boxShadow: `0 0 0 3px ${frame.color}` } : undefined} />
      <span className="brd__name">
        {r.name}
        {r.spirit && <em>spirito</em>}
      </span>
      <i>{r.points}</i>
    </li>
  );

  return (
    <main className="mscreen" data-testid="board">
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(7,14,26,.6)' }} />
      <div className="mtop">
        <MIconButton icon="back" label="Indietro" onClick={() => go('home')} data-testid="board-back" />
        <span className="mpill">Classifica</span>
        <span style={{ width: 40 }} aria-hidden />
      </div>
      <div className="mscroll" style={{ zIndex: 10 }}>
        <div className="mpanel mcol brd" style={{ padding: '16px 14px' }}>
          <div className="pz__no">Stagione di {monthName(season)}</div>
          <h1 className="pz__goal" data-testid="board-rank">
            Sei <b>{rank}°</b> su {rows.length}
          </h1>
          <p className="pz__sub" data-testid="board-points">
            {mine} punti questo mese · {pr.total} in tutto
          </p>
          <div className="brd__grade">
            <b data-testid="board-grade">{grade.name}</b>
            {next && (
              <span>
                prossimo grado: {next.name} a {next.min}
              </span>
            )}
            <div className="brd__bar" aria-hidden>
              <i style={{ width: `${next ? Math.min(100, Math.round(((pr.total - grade.min) / (next.min - grade.min)) * 100)) : 100}%` }} />
            </div>
          </div>

          <ol className="brd__list" aria-label="Classifica del mese">
            {shown.map(line)}
            {around.length > 0 && (
              <>
                <li className="brd__gap" aria-hidden>
                  …
                </li>
                {around.map((r, k) => line(r, aroundStart + k))}
              </>
            )}
          </ol>
          <p className="pz__sub" data-testid="board-spirits-note">
            Gli spiriti sono personaggi del gioco, non persone: sono 500 e tengono compagnia in classifica finché non ci sono abbastanza giocatori veri.
          </p>

          <h2 className="brd__h">Traguardi della serie</h2>
          <ul className="brd__ms" data-testid="board-milestones">
            {MILESTONES.map((m) => {
              const on = best >= m.days;
              return (
                <li key={m.days} className={on ? 'on' : ''} data-testid={`ms-${m.days}`}>
                  <span className="brd__ring" style={{ borderColor: on ? m.color : undefined }} aria-hidden />
                  <b>{m.days} giorni</b>
                  <small>
                    {m.name} · cornice · +{m.bonus} punti
                  </small>
                </li>
              );
            })}
          </ul>
          <p className="pz__sub">
            {nextMs ? `Serie più lunga: ${best}. Ti mancano ${nextMs.days - best} giorni al prossimo traguardo.` : 'Hai raggiunto tutti i traguardi.'} Ogni 7 giorni di fila si guadagna un giorno di grazia (ne hai {sk.graces}, al massimo 2): copre da solo un giorno saltato.
          </p>

          <button type="button" className="pz__link" onClick={() => go('album')} data-testid="board-album">
            Album delle stelle
          </button>

          <h2 className="brd__h">Come si guadagnano i punti</h2>
          <ul className="brd__how">
            <li>Contro i bot: da 5 (Facile) a 40 (Maestro) per vittoria, 2 per partecipare. Meglio di tre: una volta e mezza. Al massimo 120 al giorno.</li>
            <li>Online: 40 per vittoria, 8 per partecipare. Al massimo 160 al giorno.</li>
            <li>Makoka del giorno: 40 più 20 per stella, 5 se non riesci. Conta solo il primo tentativo.</li>
            <li>I premi sono solo estetici: cornici e gradi, nessun vantaggio in partita.</li>
          </ul>
        </div>
      </div>
    </main>
  );
}
