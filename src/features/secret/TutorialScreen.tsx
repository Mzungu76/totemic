/**
 * Tutorial: una partita in miniatura (senza motore) con un tutore che spiega una cosa per volta e illumina dove guardare.
 * Non cambia lo stato di nessuna partita: si può aprire in qualunque momento.
 */
import { useState } from 'react';
import { ANIMAL_IDS } from '../../domain/model/constants';
import { makeBlockDefinition } from '../../domain/model/blocks';
import { useApp } from '../../app/AppContext';
import { CampStage } from '../../components/CampStage';
import type { RenderBlock } from '../../rendering/components/TotemRenderer';
import { HeadImg, MButton, MIcon, MIconButton } from './ui';

interface Step {
  title: string;
  text: string;
  /** Zona illuminata, in percentuale dello schermo: [x, y, larghezza, altezza]. */
  hl: [number, number, number, number];
  /** Quale parte della vista evidenziare: dock o punteggi o nulla. */
  focus?: 'score' | 'dock' | 'fire';
}

const STEPS: Step[] = [
  { title: 'Il totem', text: 'Sei teste, una per animale. Ognuna ha dei punti, visibili a tutti in alto.', hl: [30, 17, 40, 48] },
  { title: 'La tua carta', text: 'A inizio partita ricevi in segreto una testa. I suoi punti sono tuoi, ma nessuno sa che è la tua.', hl: [2, 8, 96, 11], focus: 'score' },
  { title: 'Il Fuoco Sacro', text: 'Una testa che si ferma davanti al fuoco segna punti: 6 la base, 1 la cima.', hl: [24, 62, 52, 22], focus: 'fire' },
  { title: 'Ruota', text: 'Tocca un blocco e scegli di quanti scatti ruotarlo. Ruotano anche i blocchi sopra. Un\'anteprima ti dice chi segna.', hl: [2, 88, 24, 11], focus: 'dock' },
  { title: 'Scambia', text: 'Se due blocchi vicini guardano nella stessa direzione puoi scambiarli di posto. I punti restano alle teste.', hl: [26, 88, 24, 11], focus: 'dock' },
  { title: 'Accusa', text: '«Sara è il Gufo». Se hai ragione, Sara è fuori. Se sbagli, sei fuori tu. Pensaci bene.', hl: [50, 88, 24, 11], focus: 'dock' },
  { title: 'Chiudi', text: 'Finiti i round, o quando piazzi il segnalino, inizia il finale: si gioca al Nim e chi chiude il totem prende +3. Vince la testa con più punti.', hl: [74, 88, 24, 11], focus: 'dock' },
];

const BLOCKS: RenderBlock[] = ANIMAL_IDS.map((id, pos) => ({ def: makeBlockDefinition(id), angle: [0, 2, 4, 1, 5, 3][pos], stackIndex: pos }));

export function TutorialScreen() {
  const { back, updateSettings } = useApp();
  const [i, setI] = useState(0);
  const s = STEPS[i];
  const last = i === STEPS.length - 1;
  const close = () => {
    updateSettings({ tutorialSeen: true });
    back();
  };
  return (
    <main className="mscreen" data-testid="tutorial" data-step={i}>
      <CampStage blocks={BLOCKS} insetTop={150} insetBottom={96} />
      <div className="mtop" style={{ zIndex: 70 }}>
        <MIconButton icon="x" label="Cerca fuori dal tutorial" onClick={close} data-testid="tutorial-close" />
        <span className="mpill">Tutorial · {i + 1} di {STEPS.length}</span>
        <span style={{ width: 40 }} />
      </div>
      <div className="mscore" style={{ zIndex: 20 }} aria-hidden>
        {[5, 4, 3, 2, 1, 0].map((h) => (
          <div key={h} className={`mchip ${h === 1 ? 'me' : ''}`}>
            <span className="mchip__img"><HeadImg head={h} width={34} /></span>
            <span className="mpt">{[4, 12, 7, 3, 9, 6][h]}</span>
          </div>
        ))}
      </div>
      <div className="mdock" style={{ zIndex: 20 }} aria-hidden>
        {[
          ['rot', 'Ruota'],
          ['swap', 'Scambia'],
          ['acc', 'Accusa'],
          ['flag', 'Chiudi'],
        ].map(([ic, l]) => (
          <div key={l} className="mact">
            <MIcon name={ic as 'rot'} size={24} />
            {l}
          </div>
        ))}
      </div>
      <div className="mhl" style={{ left: `${s.hl[0]}%`, top: `${s.hl[1]}%`, width: `${s.hl[2]}%`, height: `${s.hl[3]}%`, zIndex: 60 }} data-testid="tutorial-hl" />
      <div className="mtutor" style={{ zIndex: 65, ...(s.hl[1] > 50 ? { top: 'calc(var(--safe-top) + 118px)', bottom: 'auto' } : {}) }}>
        <div className="mtutor__row">
          <span className="mtutor__av"><HeadImg head={3} width={64} /></span>
          <div className="mbubble mtutor__b">
            <div className="mtutor__k">{s.title.toUpperCase()}</div>
            <p data-testid="tutorial-text">{s.text}</p>
          </div>
        </div>
        <div className="mtutor__nav">
          <span className="mpips" style={{ gap: 5 }} aria-hidden>
            {STEPS.map((_, k) => (
              <i key={k} className={k <= i ? 'on' : ''} style={{ width: 10, height: 10 }} />
            ))}
          </span>
          <div style={{ display: 'flex', gap: 8 }}>
            {i > 0 ? (
              <MButton small onClick={() => setI(i - 1)}>Indietro</MButton>
            ) : (
              <MButton small onClick={close}>Salta</MButton>
            )}
            <MButton tone="pri" small onClick={() => (last ? close() : setI(i + 1))} data-testid="tutorial-next">
              {last ? 'Fine' : 'Avanti'}
            </MButton>
          </div>
        </div>
      </div>
    </main>
  );
}
