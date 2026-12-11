/**
 * «Come funziona il punteggio»: pagina indipendente (aperta dalla Classifica) con le regole di bravura, costanza, esperienza e abbandoni.
 * I numeri vengono dalle costanti del gioco, così non possono andare fuori sincrono con le regole.
 */
import { useMemo } from 'react';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import { NIcon, TabBar } from '../../components/night';
import { dateKeyOf } from '../../domain/interlock/puzzle';
import { GRADES, ONLINE_DAILY_CAP, ONLINE_LOSS, ONLINE_WIN, seasonOf } from '../../domain/progress/rules';
import { COSTANZA_MAX, COSTANZA_PER_DAY, PROVISIONAL_SERIES, RATING_MAX, RATING_MIN, START_RATING } from '../../domain/progress/score';
import { CLOCK_INC_MS, clockBaseMs, FORFEIT_MS, RANKED_HEIGHT } from '../../online/protocol';
import { QUIT_WINDOW, queueDelayMs } from '../../online/players';
import { useProgress } from './progressStore';
import { useState } from 'react';
import { PlaySheet } from '../home/PlaySheet';

const fmt = (n: number) => n.toLocaleString('it-IT');

type Tag = 'elo' | 'xp' | 'train' | 'none';
const WHICH: { text: string; tag: Tag; label: string }[] = [
  { text: `Tre Lune · ${RANKED_HEIGHT} teste · «Cerca un avversario» (iscritti)`, tag: 'elo', label: 'Bravura e classifica' },
  { text: 'Tre Lune · 4 o 5 teste, o Scintilla · contro una persona', tag: 'xp', label: 'Solo esperienza' },
  { text: 'Sfide con gli amici', tag: 'xp', label: 'Solo esperienza' },
  { text: 'Contro gli spiriti del campo', tag: 'train', label: 'Allenamento' },
  { text: 'In due sullo stesso telefono', tag: 'none', label: 'Niente' },
  { text: 'Makoka del giorno', tag: 'xp', label: 'Esperienza e costanza' },
];

export function ScoreScreen() {
  const { go } = useApp();
  const pr = useProgress();
  const [play, setPlay] = useState(false);
  const today = useMemo(() => dateKeyOf(), []);
  const season = seasonOf(today);
  const active = new Set(pr.active[season] ?? []);
  const daysInMonth = new Date(Number(season.slice(0, 4)), Number(season.slice(5, 7)), 0).getDate();
  const dots = Array.from({ length: daysInMonth }, (_, i) => `${season}-${String(i + 1).padStart(2, '0')}`);

  return (
    <main className="mscreen" data-testid="score">
      <CampStage />
      <div className="mdim" style={{ background: 'rgba(4,12,16,.74)' }} />
      <div className="n-page">
        <div className="n-page__in">
          <header className="n-phead">
            <button type="button" className="n-round" aria-label="Torna alla classifica" onClick={() => go('board')} data-testid="score-back">
              <span style={{ display: 'flex', transform: 'scaleX(-1)' }}>
                <NIcon name="chev" size={20} stroke={2.8} />
              </span>
            </button>
            <div>
              <h1 className="n-d">Come funziona il punteggio</h1>
            </div>
          </header>

          <section className="n-card n-glass n-formula" aria-label="Il punteggio di classifica">
            <b className="n-d">
              Classifica = <span className="g">bravura</span>
            </b>
            <small className="n-muted">È l’unico numero che decide la posizione. La <span className="o">costanza</span> è un parametro a parte e non si somma. Lo calcola il server di gioco.</small>
          </section>

          <section className="n-card n-glass" aria-label="Quali partite valgono">
            <span className="n-lbl">Quali partite valgono</span>
            <ul className="n-vrows" data-testid="score-which">
              {WHICH.map((w) => (
                <li key={w.text}>
                  <span>{w.text}</span>
                  <i className={`n-vtag ${w.tag}`}>{w.label}</i>
                </li>
              ))}
            </ul>
            <p className="n-set__hint">L’esperienza serve per i gradi e le cornici del profilo: non entra mai nella bravura.</p>
          </section>

          <section className="n-card n-glass" aria-label="La bravura">
            <span className="n-lbl">La bravura</span>
            <p className="n-set__hint" data-testid="score-elo">
              È un punteggio in stile Elo: si parte da {fmt(START_RATING)}. Battere chi è più forte di te fa salire molto, battere chi è più debole poco; perdere con chi è più debole costa molto. Nelle prime {PROVISIONAL_SERIES} partite la bravura è «provvisoria» e si muove di più. Resta tra {fmt(RATING_MIN)} e {fmt(RATING_MAX)} e non si azzera a fine mese.
            </p>
          </section>

          <section className="n-card n-glass" aria-label="La costanza">
            <span className="n-lbl">La costanza</span>
            <p className="n-set__hint" data-testid="score-costanza">
              {COSTANZA_PER_DAY} punti per ogni giorno del mese in cui hai giocato una partita che conta (o il Makoka del giorno), fino a {COSTANZA_MAX}. Si azzera a ogni stagione. Misura quanto sei assiduo: non entra nei punti della classifica.
            </p>
            <ul className="n-dots" aria-label={`Giorni giocati questo mese: ${active.size}`}>
              {dots.map((d) => (
                <li key={d} className={active.has(d) ? 'on' : ''} aria-hidden />
              ))}
            </ul>
            <small className="n-muted">
              Questo mese: {active.size} {active.size === 1 ? 'giorno' : 'giorni'} · {Math.min(COSTANZA_MAX, COSTANZA_PER_DAY * active.size)} punti
            </small>
          </section>

          <section className="n-card n-glass" aria-label="Abbandoni e tempo">
            <span className="n-lbl">Abbandoni e tempo</span>
            <ul className="n-how">
              <li>
                Online ogni giocatore ha {Math.round(clockBaseMs(RANKED_HEIGHT, 'lune') / 60000)} minuti, più {CLOCK_INC_MS / 1000} secondi a ogni mossa.
              </li>
              <li>Chi finisce il tempo, abbandona o resta assente {FORFEIT_MS / 1000} secondi perde la partita.</li>
              <li>Se chi lascia non ha ancora fatto 2 mosse, la partita è annullata e nessuno cambia.</li>
              <li>
                Chi abbandona spesso aspetta di più in coda: {queueDelayMs(2) / 1000} secondi con 2 abbandoni nelle ultime {QUIT_WINDOW} partite, {queueDelayMs(3) / 1000} con 3 o più.
              </li>
            </ul>
          </section>

          <section className="n-card n-glass" aria-label="Esperienza e gradi">
            <span className="n-lbl">Esperienza e gradi</span>
            <p className="n-set__hint">
              Ogni partita online dà esperienza: {ONLINE_WIN} per una vittoria, {ONLINE_LOSS} per partecipare, al massimo {ONLINE_DAILY_CAP} al giorno. Servono solo per i gradi, che sono un premio da mostrare e non danno vantaggi in partita.
            </p>
            <ul className="n-vrows n-grades" data-testid="score-grades">
              {GRADES.map((g) => (
                <li key={g.name}>
                  <span>{g.name}</span>
                  <i className="n-muted">{fmt(g.min)}</i>
                </li>
              ))}
            </ul>
          </section>

          <button type="button" className="n-btn n-btn--gold" onClick={() => go('board')} data-testid="score-to-board">
            Torna alla classifica
          </button>
        </div>
      </div>
      <TabBar active="board" onPlay={() => setPlay(true)} />
      {play && <PlaySheet onClose={() => setPlay(false)} />}
    </main>
  );
}
