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
  chase: 'Una volta, al posto di girare, una testa gira da sola e poi una testa sopra di lei gira da sola, di quanti scatti vuoi.',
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
