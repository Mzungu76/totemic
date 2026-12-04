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
import { NIcon, TabBar } from '../../components/night';
import { PlaySheet } from '../home/PlaySheet';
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
  const [play, setPlay] = useState(false);
  // in cima i primi; se sei più in basso, anche chi ti sta intorno
  const TOP = rank <= 8 ? 8 : 5;
  const shown = full ? board : board.slice(0, TOP);
  const around = !full && inBoard && rank > 8 ? board.slice(Math.max(TOP, rank - 3), Math.min(board.length, rank + 2)) : [];
  const aroundStart = Math.max(TOP, rank - 3);
  const { grade, next } = gradeOf(pr.total);
  const frame = frameOf(best);
  const nextMs = MILESTONES.find((m) => best < m.days) ?? null;

  const line = (r: Row, i: number) => (
    <li key={`${r.name}-${i}`} className={`n-brow n-lrow${r.me ? ' me' : ''}`} data-testid={r.me ? 'board-me' : undefined}>
      <b className="n-lrow__pos n-d">{i + 1}</b>
      <Face src={r.src} size={38} style={r.me && frame ? { boxShadow: `0 0 0 3px ${frame.color}` } : undefined} />
      <span className="n-lrow__name">
        {r.me ? `${r.name} · tu` : r.name}
        <small>{r.me ? grade.name : r.spirit ? SPIRIT_LABEL : ''}</small>
      </span>
      <i className="n-d">{fmt(r.points)}</i>
    </li>
  );
  const podium = board.slice(0, 3);
  const rest = shown.slice(3);

  return (
    <main className="mscreen" data-testid="board">
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(4,12,16,.74)' }} />
      <div className="n-page n-board">
        <div className="n-page__in">
          <header className="n-phead">
            <button type="button" className="n-round" aria-label="Indietro" onClick={() => go('home')} data-testid="board-back">
              <span style={{ display: 'flex', transform: 'scaleX(-1)' }}>
                <NIcon name="chev" size={20} stroke={2.8} />
              </span>
            </button>
            <div>
              <h1 className="n-d">Classifica</h1>
              <span className="n-chip n-board__season">Stagione di {monthName(season)}</span>
            </div>
            <button type="button" className="n-round" aria-label="Come si calcolano i punti" onClick={() => document.getElementById('board-how')?.scrollIntoView({ behavior: 'smooth' })}>
              <NIcon name="help" size={20} stroke={2.6} />
            </button>
          </header>

          <div className="n-seg" role="radiogroup" aria-label="Classifica">
            <button type="button" role="radio" aria-checked>
              Mondo
            </button>
            <button type="button" role="radio" aria-checked={false} disabled title="Arriva con gli amici online">
              Amici · presto
            </button>
          </div>

          <ol className="n-podium" aria-label="I primi tre">
            {[1, 0, 2].map((i) =>
              podium[i] ? (
                <li key={i} className={`n-brow n-podium__p p${i + 1}${podium[i].me ? ' me' : ''}`} data-testid={podium[i].me ? 'board-me' : undefined}>
                  <span className="n-podium__face">
                    {i === 0 && (
                      <svg className="n-podium__crown" viewBox="0 0 24 24" width={26} height={26} aria-hidden>
                        <path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" fill="#ffd257" stroke="#1d130d" strokeWidth={1.6} strokeLinejoin="round" />
                      </svg>
                    )}
                    <Face src={podium[i].src} size={i === 0 ? 66 : 54} />
                  </span>
                  <b className="n-d">{podium[i].me ? `${podium[i].name} · tu` : podium[i].name}</b>
                  <i>{fmt(podium[i].points)}</i>
                  <span className="n-podium__base n-glass n-d" aria-label={`${i + 1}°`}>
                    {i + 1}
                  </span>
                </li>
              ) : null,
            )}
          </ol>

          <ol className="n-lrows n-glass" start={4} aria-label="Classifica del mese">
            {rest.map((r, k) => line(r, k + 3))}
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
            <button type="button" className="n-link" onClick={() => setFull((f) => !f)} data-testid="board-full">
              {full ? 'Mostra meno' : `Mostra tutta la classifica (${board.length})`}
            </button>
          )}
          <p className="n-set__hint" data-testid="board-spirits-note" style={{ textAlign: 'center' }}>
            «{SPIRIT_LABEL}» sono personaggi del gioco, non persone: tengono compagnia finché non arrivano abbastanza giocatori veri.
          </p>

          <section className="n-card n-glass" aria-label="Il tuo grado">
            <div className="n-grade">
              <b className="n-d" data-testid="board-grade">
                {grade.name}
              </b>
              <span className="n-muted">
                {fmt(pr.total)} di esperienza{next ? ` · ${next.name} a ${fmt(next.min)}` : ''}
              </span>
              <span className="n-streak__bar" aria-hidden>
                <i style={{ width: `${next ? Math.min(100, Math.round(((pr.total - grade.min) / (next.min - grade.min)) * 100)) : 100}%` }} />
              </span>
            </div>
            <p className="n-set__hint" data-testid="board-training">
              Allenamento (simulato): <b>{fmt(pr.training.rating)}</b>
              {isProvisional(pr.training) ? ' (provvisorio)' : ''}. Cambia con le Tre Lune contro gli spiriti: ti dice a che punto sei, ma non conta in classifica.
            </p>
          </section>

          <section className="n-card n-glass" aria-label="Traguardi della serie">
            <span className="n-lbl">Traguardi della serie</span>
            <ul className="n-ms" data-testid="board-milestones">
              {MILESTONES.map((m) => {
                const on = best >= m.days;
                return (
                  <li key={m.days} className={on ? 'on' : ''} data-testid={`ms-${m.days}`} style={{ ['--ms' as string]: m.color }}>
                    <span className="n-ms__ring" aria-hidden />
                    <b>{m.days}</b>
                    <small>{m.name}</small>
                  </li>
                );
              })}
            </ul>
            <p className="n-set__hint">
              {nextMs ? `Serie più lunga: ${best}. Mancano ${nextMs.days - best} giorni al prossimo traguardo.` : 'Hai raggiunto tutti i traguardi.'} Ogni 7 giorni di fila guadagni un giorno di grazia (ne hai {sk.graces}, al massimo 2).
            </p>
            <button type="button" className="n-link" onClick={() => go('album')} data-testid="board-album">
              Album delle stelle
              <NIcon name="chev" size={14} stroke={2.6} />
            </button>
          </section>

          <section className="n-card n-glass" id="board-how" aria-label="Come funziona il punteggio">
            <span className="n-lbl">Come funziona il punteggio</span>
            <p className="n-set__hint" data-testid="board-how">
              Punteggio = bravura + costanza. La bravura parte da 1.000 e cambia solo con le Tre Lune online contro altri giocatori: sale battendo avversari forti, scende perdendo con quelli deboli. La costanza dà 5 punti per ogni giorno del mese in cui hai giocato (al massimo {COSTANZA_MAX}) e riparte a ogni stagione.
            </p>
            <ul className="n-how">
              <li>Scintilla e partite contro gli spiriti non toccano la bravura. Nelle prime 20 partite si muove di più.</li>
              <li>Il Makoka del giorno dà esperienza e serie di giorni, non bravura.</li>
              <li>L’esperienza fa salire di grado: Apprendista, Cacciatore, Sciamano…</li>
              <li>I premi sono solo estetici: cornici e gradi, nessun vantaggio in partita.</li>
            </ul>
          </section>
        </div>
      </div>

      <div className="n-mine n-glass n-glass--hi" data-testid="board-mine">
        <b className="n-d n-mine__pos" data-testid="board-rank" aria-label={inBoard ? `Sei ${rank}° su ${Math.min(rows.length, BOARD_SIZE)}` : 'Non sei ancora in classifica'}>
          {inBoard ? rank : '–'}
          <span className="sr-only">{inBoard ? `° su ${Math.min(rows.length, BOARD_SIZE)}` : ' non sei ancora in classifica'}</span>
        </b>
        <Face src={PLAYER_FACES[profile.face].src} size={42} style={frame ? { boxShadow: `0 0 0 3px ${frame.color}` } : undefined} />
        <span className="n-mine__txt">
          <b>{profile.nick} · tu</b>
          <small data-testid="board-points">
            <span className="sr-only">{fmt(mine)} punti = </span>
            {fmt(pr.rating.rating)} bravura{isProvisional(pr.rating) ? ' (provvisoria)' : ''} + {costanza(activeDays)} costanza
          </small>
          {!inBoard && (
            <small className="n-mine__out" data-testid="board-outside">
              Ti mancano {fmt(missing)} punti per entrare nei primi {BOARD_SIZE}
            </small>
          )}
        </span>
        <span className="n-mine__pts n-d">{fmt(mine)}</span>
      </div>
      <TabBar active="board" onPlay={() => setPlay(true)} />
      {play && <PlaySheet onClose={() => setPlay(false)} />}
    </main>
  );
}
