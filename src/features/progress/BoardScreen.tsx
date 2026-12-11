/**
 * Classifica della stagione (il mese) e traguardi. «Mondo»: i giocatori veri della stagione (dal server) insieme agli «spiriti del campo»,
 * personaggi del gioco che guadagnano punti ogni giorno e tengono piena la classifica. «Amici»: tu e i tuoi amici.
 * La lista si guarda in tre modi: i primi 10, intorno a te (si allarga di 5 in 5) e tutti (a pagine, con la ricerca per soprannome).
 * Le regole del punteggio stanno in una pagina a parte (`ScoreScreen`).
 */
import { useEffect, useMemo, useState } from 'react';
import type { BoardRow } from '../../online/protocol';
import { fetchBoard, subscribePremium, useAccount } from '../../services/account';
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
import { frameOf, useProgress } from './progressStore';

const BOT_FACE: Record<string, number> = { 'bot-lepre': 0, 'bot-fiume': 1, 'bot-falco': 2, 'bot-nonno': 3 };
const faceOf = (s: Spirit): string => (typeof s.face === 'number' ? PLAYER_FACES[s.face % PLAYER_FACES.length].src : BOT_CHARS[BOT_FACE[s.face] ?? 0].src);
const monthName = (season: string) => new Date(`${season}-01T00:00:00Z`).toLocaleDateString('it-IT', { month: 'long', year: 'numeric', timeZone: 'UTC' });

interface Row {
  name: string;
  points: number;
  src: string;
  spirit: boolean;
  me?: boolean;
  code?: string;
}

type BoardTab = 'world' | 'friends';
type View = 'top' | 'around' | 'all';
const TOP_N = 10;
const AROUND = 5;
const PAGE = 25;

export function BoardScreen() {
  const { go } = useApp();
  const profile = useProfile();
  const pr = useProgress();
  const today = useMemo(() => dateKeyOf(), []);
  const season = seasonOf(today);
  const dayNo = Number(today.slice(8, 10));
  const daysLeft = new Date(Number(season.slice(0, 4)), Number(season.slice(5, 7)), 0).getDate() - dayNo;
  const activeDays = (pr.active[season] ?? []).length;
  const acc = useAccount().me;
  // iscritto (premium): posizione e bravura ufficiali. Chi non lo è vede una stima con la bravura di allenamento: non è ufficiale e la vede solo lui
  const premium = !!acc?.premium;
  const ratingOf = premium ? pr.rating : pr.training;
  const mine = ratingOf.rating;
  const fmt = (n: number) => n.toLocaleString('it-IT');
  const sk = useMemo(() => streakState(loadDays(), today), [today]);
  const best = Math.max(pr.best, sk.best);
  const [tab, setTab] = useState<BoardTab>('world');
  const [view, setView] = useState<View>('around');
  const [more, setMore] = useState({ up: 0, down: 0, all: PAGE });
  const [q, setQ] = useState('');
  const [server, setServer] = useState<BoardRow[]>([]);
  useEffect(() => {
    let live = true;
    void fetchBoard().then((b) => live && b && setServer(b.top));
    return () => {
      live = false;
    };
  }, []);
  const myCode = acc?.code;
  const friends = acc?.friends;
  const rows: Row[] = useMemo(() => {
    const face = (f: number) => PLAYER_FACES[f % PLAYER_FACES.length].src;
    const all: Row[] =
      tab === 'world'
        ? [
            ...visibleSpirits().map((sp) => ({ name: sp.name, points: spiritScore(sp, season, dayNo), src: faceOf(sp), spirit: true })),
            ...server.filter((r) => r.code !== myCode).map((r) => ({ name: r.nick, points: r.score, src: face(r.face), spirit: false, code: r.code })),
          ]
        : (friends ?? []).map((f) => ({ name: f.nick, points: f.score, src: face(f.face), spirit: false, code: f.code }));
    all.push({ name: profile.nick, points: mine, src: PLAYER_FACES[profile.face].src, spirit: false, me: true });
    return all.sort((a, b) => b.points - a.points || Number(!!b.me) - Number(!!a.me));
  }, [tab, server, myCode, friends, season, dayNo, mine, profile.nick, profile.face]);
  const noFriends = tab === 'friends' && rows.length < 2;
  const { rank, inBoard, missing } = boardStanding(rows.filter((r) => !r.me).map((r) => r.points), mine, BOARD_SIZE);
  const board = useMemo(() => rows.slice(0, BOARD_SIZE).map((r, i) => ({ r, i })), [rows]);
  const meIdx = board.findIndex((e) => e.r.me);
  const [play, setPlay] = useState(false);
  const { grade, next } = gradeOf(pr.total);
  const frame = frameOf(best);
  const nextMs = MILESTONES.find((m) => best < m.days) ?? null;
  const above = meIdx > 0 ? board[meIdx - 1].r : null;

  // «Intorno a me»: la mia riga si porta a metà schermo (all'apertura, cambiando scheda o quando arrivano i dati)
  useEffect(() => {
    if (view !== 'around' || meIdx < 0) return;
    document.querySelector('[data-testid=board-me]')?.scrollIntoView({ block: 'center' });
  }, [view, tab, meIdx]);

  const choose = (v: View) => {
    setView(v);
    setMore({ up: 0, down: 0, all: PAGE });
    setQ('');
  };
  const goMe = () => {
    choose('around');
    document.querySelector('.n-board')?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // le righe da mostrare nella vista scelta
  const centre = meIdx >= 0 ? meIdx : Math.max(0, board.length - 1);
  const from = Math.max(0, centre - AROUND - more.up);
  const to = Math.min(board.length, centre + AROUND + 1 + more.down);
  const needle = q.trim().toLowerCase();
  const found = needle ? board.filter((e) => e.r.name.toLowerCase().includes(needle)) : board;
  const shown = view === 'top' ? board.slice(0, TOP_N) : view === 'around' ? board.slice(from, to) : found.slice(0, more.all);

  const line = ({ r, i }: { r: Row; i: number }) => (
    <li key={`${r.code ?? r.name}-${i}`} className={`n-brow n-lrow${r.me ? ' me' : ''}${i < 3 ? ` m${i + 1}` : ''}`} data-testid={r.me ? 'board-me' : r.code ? `board-player-${r.code}` : undefined}>
      <b className="n-lrow__pos n-d">{i + 1}</b>
      <Face src={r.src} size={38} style={r.me && frame ? { boxShadow: `0 0 0 3px ${frame.color}` } : undefined} />
      <span className="n-lrow__name">
        {r.me ? `${r.name} · tu` : r.name}
        {(r.me || r.spirit) && <small>{r.me ? (premium ? grade.name : `${grade.name} · stima non ufficiale`) : SPIRIT_LABEL}</small>}
      </span>
      <i className="n-d">{fmt(r.points)}</i>
    </li>
  );

  const views: [View, string][] = [
    ['top', `Primi ${TOP_N}`],
    ['around', 'Intorno a me'],
    ['all', 'Tutti'],
  ];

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
              <span className="n-chip n-board__season">
                {monthName(season)} · {daysLeft > 0 ? `finisce tra ${daysLeft} ${daysLeft === 1 ? 'giorno' : 'giorni'}` : 'ultimo giorno'}
              </span>
            </div>
            <button type="button" className="n-round" aria-label="Come funziona il punteggio" onClick={() => go('punteggio')} data-testid="board-help">
              <NIcon name="help" size={20} stroke={2.6} />
            </button>
          </header>

          <div className="n-seg" role="radiogroup" aria-label="Classifica">
            <button type="button" role="radio" aria-checked={tab === 'world'} onClick={() => (setTab('world'), choose('around'))} data-testid="board-tab-world">
              Mondo
            </button>
            <button type="button" role="radio" aria-checked={tab === 'friends'} onClick={() => (setTab('friends'), choose('around'))} data-testid="board-tab-friends">
              Amici
            </button>
          </div>

          <section className="n-card n-glass n-mr" data-testid="board-mine" aria-label="La tua posizione">
            <div className="n-mr__rank" data-testid="board-rank" data-official={premium ? 'true' : 'false'} aria-label={inBoard ? `Sei ${rank}° su ${Math.min(rows.length, BOARD_SIZE)}` : 'Non sei ancora in classifica'}>
              <b className="n-d">{inBoard ? `${rank}°` : '–'}</b>
              <small>{inBoard ? `su ${Math.min(rows.length, BOARD_SIZE)}` : 'fuori'}</small>
            </div>
            <div className="n-mr__txt">
              <b className="n-d">{fmt(mine)} punti</b>
              <small data-testid="board-points">
                {premium ? 'bravura' : 'bravura di allenamento'}
                {isProvisional(ratingOf) ? ' (provvisoria)' : ''}
              </small>
              {!inBoard ? (
                <em data-testid="board-outside">Ti mancano {fmt(missing)} punti per entrare nei primi {BOARD_SIZE}</em>
              ) : above ? (
                <em>
                  Ti {above.points - mine === 1 ? 'manca 1 punto' : `mancano ${fmt(above.points - mine)} punti`} per il {rank - 1}°
                </em>
              ) : (
                <em>Sei in testa alla classifica</em>
              )}
            </div>
          </section>

          {!premium && (
            <p className="n-set__hint n-board__unofficial" data-testid="board-unofficial" role="note">
              La tua posizione è una stima fatta con la bravura di allenamento: non è ufficiale e la vedi solo tu. Iscriviti per entrare in classifica e sfidare altri giocatori.
            </p>
          )}
          {!premium && (
            <button type="button" className="n-btn" onClick={() => void subscribePremium()} data-testid="board-subscribe">
              <NIcon name="globe" size={18} /> Iscriviti
            </button>
          )}

          <section className="n-card n-glass n-const" data-testid="board-costanza" aria-label="La tua costanza">
            <div className="n-const__row">
              <span className="n-lbl">Costanza · {monthName(season)}</span>
              <b className="n-d" data-testid="board-costanza-pts">
                {costanza(activeDays)} <small>/ {COSTANZA_MAX}</small>
              </b>
            </div>
            <span className="n-streak__bar" aria-hidden>
              <i style={{ width: `${Math.round((costanza(activeDays) / COSTANZA_MAX) * 100)}%` }} />
            </span>
            <small className="n-muted" data-testid="board-costanza-days">
              {activeDays} {activeDays === 1 ? 'giorno giocato' : 'giorni giocati'} questo mese · misura quanto sei assiduo, non cambia i punti della classifica
            </small>
          </section>

          <div className="n-rule" data-testid="board-rule">
            <NIcon name="help" size={18} stroke={2.4} />
            <span>Contano solo le Tre Lune a 6 teste trovate con «Cerca un avversario».</span>
            <button type="button" className="n-link" onClick={() => go('punteggio')} data-testid="board-how">
              Come funziona
              <NIcon name="chev" size={14} stroke={2.6} />
            </button>
          </div>

          {noFriends ? (
            <section className="n-card n-glass" data-testid="board-no-friends">
              <p className="n-set__hint">Qui vedi come vai rispetto ai tuoi amici. Aggiungili con il loro codice amico, o manda il tuo.</p>
              <button type="button" className="n-btn" onClick={() => go('friends')} data-testid="board-add-friends">
                <NIcon name="friends" size={18} /> Aggiungi amici
              </button>
            </section>
          ) : (
            <>
              <div className="n-seg n-seg--sm" role="radiogroup" aria-label="Quale parte della classifica">
                {views.map(([v, label]) => (
                  <button key={v} type="button" role="radio" aria-checked={view === v} onClick={() => choose(v)} data-testid={`board-view-${v}`}>
                    {label}
                  </button>
                ))}
              </div>

              {view === 'all' && (
                <label className="n-search">
                  <span className="sr-only">Cerca un giocatore</span>
                  <input type="search" value={q} onChange={(e) => (setQ(e.target.value), setMore((m) => ({ ...m, all: PAGE })))} placeholder="Cerca un soprannome" maxLength={14} autoComplete="off" data-testid="board-search" />
                </label>
              )}

              {view === 'around' && from > 0 && (
                <button type="button" className="n-link" onClick={() => setMore((m) => ({ ...m, up: m.up + AROUND }))} data-testid="board-more-up">
                  Mostra altri {Math.min(AROUND, from)} sopra di te
                </button>
              )}
              <ol className="n-lrows n-glass" start={shown.length ? shown[0].i + 1 : 1} aria-label="Classifica del mese" data-testid="board-list">
                {shown.map(line)}
                {shown.length === 0 && <li className="brd__gap">Nessun giocatore con questo soprannome</li>}
              </ol>
              {view === 'around' && to < board.length && (
                <button type="button" className="n-link" onClick={() => setMore((m) => ({ ...m, down: m.down + AROUND }))} data-testid="board-more-down">
                  Mostra altri {Math.min(AROUND, board.length - to)} sotto di te
                </button>
              )}
              {view === 'all' && found.length > more.all && (
                <button type="button" className="n-link" onClick={() => setMore((m) => ({ ...m, all: m.all + PAGE }))} data-testid="board-full">
                  Mostra altri {Math.min(PAGE, found.length - more.all)} ({more.all} di {found.length})
                </button>
              )}
              {view === 'top' && (
                <button type="button" className="n-link" onClick={() => choose('all')} data-testid="board-full">
                  Vedi tutta la classifica ({board.length})
                </button>
              )}
            </>
          )}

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
        </div>
      </div>

      {view !== 'around' && !noFriends && inBoard && (
        <button type="button" className="n-mine n-glass n-glass--hi" onClick={goMe} data-testid="board-goto-me">
          <b className="n-d n-mine__pos">{rank}°</b>
          <Face src={PLAYER_FACES[profile.face].src} size={42} style={frame ? { boxShadow: `0 0 0 3px ${frame.color}` } : undefined} />
          <span className="n-mine__txt">
            <b>{profile.nick} · tu</b>
            <small>Vai al mio posto</small>
          </span>
          <span className="n-mine__pts n-d">{fmt(mine)}</span>
        </button>
      )}
      <TabBar active="board" onPlay={() => setPlay(true)} />
      {play && <PlaySheet onClose={() => setPlay(false)} />}
    </main>
  );
}
