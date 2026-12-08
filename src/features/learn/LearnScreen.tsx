/**
 * «Impara»: le schede di «Come si gioca» a tutto schermo. «Iniziamo!» avvia la partita guidata (Luna Grigia dice
 * dove toccare); chiudendo si torna indietro.
 */
import { useApp } from '../../app/AppContext';
import { requestTutorial } from '../incastro/tutorial';
import { Tutorial } from './Tutorial';

export function LearnScreen() {
  const { go, back, updateSettings } = useApp();
  const guided = () => {
    requestTutorial();
    updateSettings({ tutorialSeen: false });
    go('incastro');
  };
  return (
    <main className="mscreen" data-testid="learn">
      <Tutorial start="Scheda1-Intro" onClose={back} onStart={guided} />
    </main>
  );
}
