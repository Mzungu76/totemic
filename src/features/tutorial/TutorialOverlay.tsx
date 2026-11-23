import { useState } from 'react';
import { GuideCharacter } from '../../components/GuideCharacter';
import { Button } from '../../components/Button';

const STEPS = [
  { title: 'Ciao, sono Lumi!', text: 'Il Totem ha sei blocchi. Ognuno porta un animale su una sola faccia. Allineali tutti verso il Fuoco Sacro, alla base. Trascina il Totem per farlo girare e vedere tutte le facce.' },
  { title: 'I blocchi sono appoggiati', text: 'Quando ruoti un blocco ruotano anche tutti quelli sopra. Toccane uno: si illuminano i blocchi che gireranno.' },
  { title: 'Scegli gli scatti e premi RUOTA', text: 'Ogni scatto è 60° in senso orario. Puoi ruotare al massimo fino all’allineamento: lì la rotazione si ferma.' },
  { title: 'Collegamenti per sempre', text: 'I blocchi allineati diventano solidali. Il blocco più basso si blocca sul Fuoco Sacro. Vince chi crea l’ultimo collegamento!' },
];

export function TutorialOverlay({ onClose }: { onClose: () => void }) {
  const [i, setI] = useState(0);
  const s = STEPS[i];
  const last = i === STEPS.length - 1;
  return (
    <div className="modal-backdrop tutorial" data-testid="tutorial">
      <div className="tutorial__wrap" role="dialog" aria-modal="true" aria-label="Tutorial">
        <div className="tutorial__guide">
          <GuideCharacter pose={i % 2 ? 'point' : 'wave'} size={110} />
        </div>
        <div className="panel tutorial__bubble">
          <div className="tutorial__count">
            {i + 1} / {STEPS.length}
          </div>
          <h2>{s.title}</h2>
          <p>{s.text}</p>
          <div className="tutorial__actions">
            <Button onClick={onClose} data-testid="tutorial-skip">
              Salta
            </Button>
            <Button variant="primary" onClick={() => (last ? onClose() : setI(i + 1))} autoFocus>
              {last ? 'Gioca!' : 'Avanti'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
