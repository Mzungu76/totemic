/**
 * Classifica della stagione (il mese) e traguardi. Per ora i compagni sono i 500 «spiriti del campo», personaggi del gioco che
 * guadagnano punti ogni giorno: non sono persone, e la schermata lo dice. Quando ci saranno abbastanza giocatori veri li affiancheranno.
 */
import { useMemo, useState } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { dateKeyOf } from '../../domain/interlock/puzzle';
import { gradeOf, MILESTONES, seasonOf } from '../../domain/progress/rules';
import { BOARD_SIZE, boardStanding, SPIRIT_LABEL, spiritScore, visibleSpirits, type Spirit } from '../../domain/progress/spirits';
import { COSTANZA_MAX, costanza, isProvisional } from '../../domain/progress/score';
import { streakState } from '../../domain/progress/streak';
import { MIconButton } from '../incastro/ui';
import { BOT_CHARS, Face, PLAYER_FACES, useProfile } from '../profile/profile';
import { loadDays } from '../puzzle/puzzleStore';
import { frameOf, myScore, useProgress } from './progressStore';

const BOT_FACE: Record<string, number> = { 'bot-lepre': 0, 'bot-fiume': 1, 'bot-falco': 2, 'bot-nonno': 3 };
const faceOf = (s: Spirit): string => (typeof s.face === 'number' ? PLAYER_FACES[s.face % PLAYER_FACES.length].src : BOT_CHARS[BOT_FACE[s.face] ?? 0].src);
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
  const activeDays = (pr.active[season] ?? []).length;
  const mine = myScore(pr, season);
  const fmt = (n: number) => n.toLocaleString('it-IT');
  const sk = useMemo(() => streakState(loadDays(), today), [today]);
  const best = Math.max(pr.best, sk.best);
  const rows: Row[] = useMemo(() => {
    const all: Row[] = visibleSpirits().map((sp) => ({ name: sp.name, points: spiritScore(sp, season, dayNo), src: faceOf(sp), spirit: true }));
    all.push({ name: profile.nick, points: mine, src: PLAYER_FACES[profile.face].src, spirit: false, me: true });
    return all.sort((a, b) => b.points - a.points || Number(!!b.me) - Number(!!a.me));
  }, [season, dayNo, mine, profile.nick, profile.face]);
  const { rank, inBoard, missing } = boardStanding(rows.filter((r) => !r.me).map((r) => r.points), mine, BOARD_SIZE);
  const board = rows.slice(0, BOARD_SIZE);
  const [full, setFull] = useState(false);
  // in cima i primi; se sei più in basso, anche chi ti sta intorno
  const TOP = rank <= 8 ? 8 : 5;
  const shown = full ? board : board.slice(0, TOP);
  const around = !full && inBoard && rank > 8 ? board.slice(Math.max(TOP, rank - 3), Math.min(board.length, rank + 2)) : [];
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
        {r.spirit && <em>{SPIRIT_LABEL}</em>}
      </span>
      <i>{fmt(r.points)}</i>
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
            {inBoard ? (
              <>
                Sei <b>{rank}°</b> su {Math.min(rows.length, BOARD_SIZE)}
              </>
            ) : (
              <>Non sei ancora in classifica</>
            )}
          </h1>
          {!inBoard && (
            <p className="pz__done" data-testid="board-outside">
              La classifica mostra i primi {BOARD_SIZE}. Ti servono ancora {fmt(missing)} punti per entrare: gioca una partita o il Makoka del giorno, ci sei quasi!
            </p>
          )}
          <p className="pz__sub" data-testid="board-points">
            {fmt(mine)} punti = {fmt(pr.rating.rating)} bravura{isProvisional(pr.rating) ? ' (provvisoria)' : ''} + {costanza(activeDays)} costanza
          </p>
          <p className="pz__sub" data-testid="board-training">
            Allenamento (simulato): <b>{fmt(pr.training.rating)}</b>{isProvisional(pr.training) ? ' (provvisorio)' : ''}. Cambia contro i bot e con il Makoka del giorno, ti dice a che punto sei, ma non conta in classifica.
          </p>
          <p className="pz__sub" data-testid="board-how">
            La bravura ufficiale cambia solo con le serie al meglio di tre contro altri giocatori: sale battendo avversari forti e scende perdendo con quelli deboli; la costanza dà 5 punti per ogni giorno del mese in cui hai giocato (al massimo {COSTANZA_MAX}) e riparte a ogni stagione.
          </p>
          <div className="brd__grade">
            <b data-testid="board-grade">{grade.name}</b>
            <span>
              {fmt(pr.total)} di esperienza{next ? ` · prossimo grado: ${next.name} a ${fmt(next.min)}` : ''}
            </span>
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
          {board.length > TOP && (
            <button type="button" className="pz__link" onClick={() => setFull((f) => !f)} data-testid="board-full">
              {full ? 'Mostra meno' : `Mostra tutta la classifica (${board.length})`}
            </button>
          )}
          <p className="pz__sub" data-testid="board-spirits-note">
            Le righe con l'etichetta «{SPIRIT_LABEL}» sono personaggi del gioco, non persone: tengono compagnia in classifica finché non ci sono abbastanza giocatori veri, e fanno posto man mano che arrivano.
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

          <h2 className="brd__h">Come funziona il punteggio</h2>
          <ul className="brd__how">
            <li>Punteggio = bravura ufficiale + costanza. La bravura parte da 1.000 e cambia a ogni serie al meglio di tre contro un altro giocatore, in base al risultato e alla sua forza, come negli scacchi. Le partite contro i bot non la toccano.</li>
            <li>Allenamento: una seconda scala, simulata, che cambia solo con le serie al meglio di tre contro i bot (Facile 800, Medio 1.200, Difficile 1.500, Maestro 2.100) e con il Makoka del giorno. Serve a capire a che punto sei arrivato; non conta in classifica.</li>
            <li>Il Makoka del giorno vale, per l'allenamento, come un avversario di livello crescente (da 900 a 1.500): tre stelle sono una vittoria piena.</li>
            <li>Online conta il livello dell'avversario. Nelle prime 20 serie ciascuna scala è provvisoria e si muove di più.</li>
            <li>L'esperienza (bot 5–40, online 40, Makoka del giorno fino a 100, con tetti giornalieri) fa salire di grado: Apprendista, Cacciatore, Sciamano…</li>
            <li>I premi sono solo estetici: cornici e gradi, nessun vantaggio in partita.</li>
          </ul>
        </div>
      </div>
    </main>
  );
}
