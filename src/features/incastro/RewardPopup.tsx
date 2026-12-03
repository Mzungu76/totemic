import { useEffect } from 'react';
import { EFFECT_LABEL, EffectMedal, type EffectKind } from '../../components/EffectIcon';
import { Modal } from '../../components/Modal';
import { MButton } from './ui';

/** Durata del popup quando il premio va al bot (si chiude da solo). */
export const REWARD_AUTO_MS = 2800;

const BLURB: Record<EffectKind, string> = {
  sleep: 'Una volta, al posto di girare, addormenta un animale: per la mossa dell’avversario è come se non ci fosse.',
  rage: 'Una volta, al posto di girare, fa arrabbiare un animale.',
  fear: 'Una volta, al posto di girare, spaventa un animale.',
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

/** Tre giri: fine di un giro (punteggio, chi ha vinto, chi inizia il prossimo). Si chiude con «Ok» o da solo (`auto`, giro vinto dal bot). */
export function LapPopup({ who, mine, pts, names, nextLap, starter, starterMe, auto, tok, refill, onClose }: { who: string; mine: boolean; pts: [number, number]; names: [string, string]; nextLap: number; starter: string; starterMe?: boolean; auto?: boolean; tok?: [number, number]; refill?: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(onClose, REWARD_AUTO_MS);
    return () => clearTimeout(t);
  }, [auto, onClose]);
  return (
    <Modal labelledBy="lap-title" onClose={auto ? undefined : onClose}>
      <div className="reward" data-testid="lap-pop" data-auto={auto ? 'true' : 'false'}>
        <div className="lap-score" aria-label={`Punteggio ${pts[0]} a ${pts[1]}`}>
          <span>{names[0]}</span>
          <b>
            {pts[0]}–{pts[1]}
          </b>
          <span>{names[1]}</span>
        </div>
        <h2 id="lap-title" className="reward__title">
          {mine ? 'Hai vinto' : `${who} vince`} il giro {nextLap - 1}!
        </h2>
        <p className="reward__sub">
          Il totem torna allineato sul Fuoco. Il giro {nextLap}
          {nextLap === 3 ? ', l’ultimo,' : ''} {starterMe ? 'lo inizi tu' : `lo inizia ${starter}`}. {tok ? (refill ? 'Spareggio: un effetto in più a testa (al massimo 3).' : 'Gli effetti già usati non tornano.') : ''}
        </p>
        {tok && (
          <p className="reward__sub" data-testid="lap-tok">
            Effetti in mano: {names[0]} {tok[0]} · {names[1]} {tok[1]}
          </p>
        )}
        {!auto && (
          <MButton tone="gld" onClick={onClose} data-testid="lap-ok">
            Ok
          </MButton>
        )}
      </div>
    </Modal>
  );
}
