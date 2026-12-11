import { useEffect, useRef, useState } from 'react';
import { EFFECT_LABEL, EffectMedal, type EffectKind } from '../../components/EffectIcon';
import { Modal } from '../../components/Modal';
import { MButton } from './ui';

/** Durata del popup quando il premio va al bot (si chiude da solo). */
export const REWARD_AUTO_MS = 2800;

const BLURB: Record<EffectKind, string> = {
  sleep: 'Una volta, al posto di ruotare, addormenta un animale: per la mossa dell’avversario è come se non ci fosse.',
  rage: 'Una volta, al posto di ruotare, fa arrabbiare un animale.',
  fear: 'Una volta, al posto di ruotare, spaventa un animale.',
  orme: 'Al posto di ruotare soltanto: un gruppo ruota e un’altra testa lo segue, girandosi dalla stessa parte.',
};

/**
 * Popup che annuncia un premio (oggi: il Sonno a chi chiude il primo giro nel Mix), con una piccola animazione del medaglione.
 * `options` è la lista degli effetti tra cui scegliere: con un solo effetto è un annuncio e «Ok» lo chiude; con più effetti ogni
 * medaglione diventa un bottone e `onClose` riceve la scelta. `auto` (premio vinto dal bot) lo chiude da solo dopo poco.
 */
export function RewardPopup({ who, mine, options, auto, onClose, title: titleOverride, sub }: { who: string; mine: boolean; options: EffectKind[]; auto?: boolean; onClose: (kind: EffectKind) => void; title?: string; sub?: string }) {
  const choose = options.length > 1 && !auto;
  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => onClose(options[0]), REWARD_AUTO_MS);
    return () => clearTimeout(t);
  }, [auto, onClose, options]);
  const single = options[0];
  const title = titleOverride ?? (choose ? 'Scegli il premio' : `${mine ? 'Hai vinto' : `${who} vince`} il ${EFFECT_LABEL[single]}!`);
  return (
    <Modal labelledBy="reward-title" onClose={auto || choose ? undefined : () => onClose(single)}>
      <div className="reward" data-testid="reward" data-kind={single} data-auto={auto ? 'true' : 'false'}>
        <div className="reward__medals">
          {options.map((k) =>
            choose ? (
              <button key={k} type="button" className="reward__medal reward__pick" onClick={() => onClose(k)} data-testid={`reward-${k}`}>
                <EffectMedal kind={k} size={84} />
                <span>{EFFECT_LABEL[k]}</span>
              </button>
            ) : (
              <span key={k} className={`reward__medal reward__medal--${k}`} aria-hidden>
                <span className="reward__glow" />
                <EffectMedal kind={k} size={112} />
                {k === 'sleep' && (
                  <span className="reward__zz">
                    <i>z</i>
                    <i>z</i>
                    <i>Z</i>
                  </span>
                )}
              </span>
            ),
          )}
        </div>
        <h2 id="reward-title" className="reward__title">
          {title}
        </h2>
        <p className="reward__sub">
          {sub ?? `${mine ? 'Hai' : 'Ha'} chiuso il primo giro: tutte le teste sono sul Fuoco o oltre.${choose ? '' : ` ${BLURB[single]}`}`}
        </p>
        {choose && (
          <ul className="reward__list">
            {options.map((k) => (
              <li key={k}>
                <b>{EFFECT_LABEL[k]}</b>: {BLURB[k].replace(/^./, (ch) => ch.toLowerCase())}
              </li>
            ))}
          </ul>
        )}
        {!choose && !auto && (
          <MButton tone="gld" onClick={() => onClose(single)} data-testid="reward-ok">
            Ok
          </MButton>
        )}
      </div>
    </Modal>
  );
}

/** Secondi prima che la Luna successiva parta da sola. */
export const LAP_AUTO_S = 5;

/**
 * Fine di una Luna (M12): «LUNA TUA» o «LUNA A …» in alto, il punteggio con le Lune, e in basso la prossima Luna
 * (decisiva, Magia in più, chi comincia) con «PRONTO». Parte da sola dopo qualche secondo.
 */
export function LapPopup({ who, mine, pts, names, faces, nextLap, starter, starterMe, auto, tok, refill, onClose }: { who: string; mine: boolean; pts: [number, number]; names: [string, string]; faces?: [string, string]; nextLap: number; starter: string; starterMe?: boolean; auto?: boolean; tok?: [number, number]; refill?: boolean; onClose: () => void }) {
  const total = auto ? Math.ceil(REWARD_AUTO_MS / 1000) : LAP_AUTO_S;
  const [left, setLeft] = useState(total);
  useEffect(() => {
    const t = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (left === 0) onClose();
  }, [left, onClose]);
  const ok = useRef<HTMLButtonElement>(null);
  useEffect(() => ok.current?.focus(), []);
  const decisive = nextLap === 3;
  const moons = (won: number) => (
    <span className="n-moons">
      {[0, 1].map((m) => (
        <i key={m} className={`n-moon big${m < won ? ' on' : ''}`} />
      ))}
    </span>
  );
  return (
    <div className="n-lap" data-testid="lap-pop" data-auto={auto ? 'true' : 'false'} role="dialog" aria-modal="true" aria-labelledby="lap-title">
      <div className="n-lap__top">
        <h2 id="lap-title" className={`n-lap__logo${mine ? '' : ' opp'}`}>
          {mine ? 'LUNA TUA' : `LUNA A ${who.toUpperCase()}`}
        </h2>
        <span className="sr-only">
          {mine ? 'Hai vinto' : `${who} vince`} la Luna {nextLap - 1}!
        </span>
        <div className="n-lap__score n-glass" aria-label={`Punteggio ${pts[0]} a ${pts[1]}`}>
          {faces && <img className="face me" src={faces[0]} alt={names[0]} width={34} height={34} />}
          {moons(pts[0])}
          <b>
            {pts[0]} – {pts[1]}
          </b>
          {moons(pts[1])}
          {faces && <img className="face opp" src={faces[1]} alt={names[1]} width={34} height={34} />}
        </div>
      </div>
      <div className="n-lap__card n-glass">
        <div className="n-lap__next">
          <span className={`n-lap__moon${decisive ? ' gold' : ''}`} aria-hidden />
          <span>
            <b>{decisive ? 'Luna decisiva' : `Luna ${nextLap}`}</b>
            <small>{decisive ? 'Chi la vince, prende la partita' : 'Il totem torna allineato sul Fuoco'}</small>
          </span>
        </div>
        <div className="n-lap__chips">
          {tok && (
            <span className="n-chip n-lap__chip" data-testid="lap-tok" aria-label={`Magie in mano: ${names[0]} ${tok[0]} · ${names[1]} ${tok[1]}`}>
              <i className="n-gem" />
              {refill ? '+1 Magia a testa' : `Magie in mano ${tok[0]} – ${tok[1]}`}
              <span className="sr-only">
                {' '}
                Magie in mano: {names[0]} {tok[0]} · {names[1]} {tok[1]}
              </span>
            </span>
          )}
          <span className="n-chip n-lap__chip">{starterMe ? 'Cominci tu' : `Comincia ${starter}`}</span>
        </div>
        <div className="n-lap__go">
          <span className="n-lap__count" aria-hidden>
            <svg viewBox="0 0 56 56" width="56" height="56">
              <circle cx="28" cy="28" r="24" fill="none" stroke="rgba(251,241,220,.15)" strokeWidth="5" />
              <circle cx="28" cy="28" r="24" fill="none" stroke="#ffc94a" strokeWidth="5" strokeLinecap="round" strokeDasharray="150.8" style={{ strokeDashoffset: 150.8 * (1 - left / total), transition: 'stroke-dashoffset 1s linear', transform: 'rotate(-90deg)', transformOrigin: '50% 50%' }} />
            </svg>
            <b>{left}</b>
          </span>
          <button ref={ok} type="button" className="n-cta n-cta--gold" onClick={onClose} data-testid="lap-ok">
            PRONTO
          </button>
        </div>
        <small className="n-lap__hint">Parte da sola tra {left} secondi</small>
      </div>
    </div>
  );
}
