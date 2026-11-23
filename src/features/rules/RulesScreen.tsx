import { useApp } from '../../app/AppContext';
import { IconButton } from '../../components/Button';
import { CampBackground } from '../../components/CampBackground';
import { AnimalEmblem } from '../../rendering/art/AnimalEmblem';
import { AnimatedMove, StaticTotem } from './RuleIllustration';

const SECTIONS = [
  ['prep', 'Preparazione'],
  ['goal', 'Obiettivo'],
  ['turn', 'Come ruotare'],
  ['align', 'Allineamento'],
  ['groups', 'Gruppi rigidi'],
  ['fire', 'Fuoco Sacro'],
  ['win', 'Vittoria'],
  ['example', 'Esempio animato'],
  ['design', 'Note di design'],
] as const;

export function RulesScreen() {
  const { go } = useApp();
  return (
    <main className="screen rules" data-testid="rules">
      <CampBackground />
      <div className="screen__content">
        <header className="topbar">
          <IconButton icon="back" label="Indietro" onClick={() => (window.history.length > 1 ? window.history.back() : go('home'))} />
          <h1 className="topbar__title">Regole</h1>
        </header>
        <nav className="rules-toc" aria-label="Sezioni del regolamento">
          {SECTIONS.map(([id, label]) => (
            <a key={id} href={`#/rules`} onClick={(e) => {
              e.preventDefault();
              document.getElementById(`r-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}>
              {label}
            </a>
          ))}
        </nav>

        <article className="panel rule" id="r-prep">
          <h2>1. Preparazione</h2>
          <p>Il Totem ha <strong>sei blocchi a prisma esagonale</strong> sopra una base fissa con il simbolo del <strong>Fuoco Sacro</strong>. Ogni blocco ha sei facce laterali e <strong>una sola faccia con l’animale</strong>: aquila, lupo, orso, gufo, bisonte o puma.</p>
          <p>A inizio partita i blocchi vengono mescolati e ognuno riceve un orientamento casuale (0°, 60°, … 300°). Gli allineamenti già presenti diventano subito collegamenti permanenti. Si gioca in 2-6, il primo giocatore è sorteggiato.</p>
          <StaticTotem orientations={[0, 4, 2, 2, 5, 1]} label="Un Totem appena mescolato" />
        </article>

        <article className="panel rule" id="r-goal">
          <h2>2. Obiettivo</h2>
          <div className="rule-row">
            <svg viewBox="0 0 100 100" width={84} height={84} aria-hidden>
              <AnimalEmblem animal="owl" />
            </svg>
            <p>Questa è una <strong>faccia del Totem</strong>: il medaglione con l’animale. Le altre cinque facce hanno solo motivi geometrici.</p>
          </div>
          <p>Bisogna allineare i blocchi uno sull’altro: un blocco è allineato quando la sua faccia del Totem guarda <strong>nella stessa direzione</strong> di quella del blocco sotto. Il blocco più basso si allinea quando guarda il Fuoco Sacro.</p>
          <StaticTotem orientations={[0, 0, 0, 0, 0, 0]} lit label="Totem completo: tutte le facce verso il Fuoco Sacro" />
        </article>

        <article className="panel rule" id="r-turn">
          <h2>3. Come ruotare</h2>
          <ol>
            <li>Tocca un blocco: si illumina il suo gruppo, cioè tutti i blocchi che si muoveranno.</li>
            <li>Scegli gli <strong>scatti</strong> con − e +: da 1 a 30. <strong>Uno scatto = 60°</strong> in senso orario (6 scatti = un giro).</li>
            <li>Premi <strong>RUOTA</strong>.</li>
          </ol>
          <p>Ogni mossa deve creare <strong>almeno un nuovo collegamento</strong>: se con gli scatti scelti non se ne crea nessuno, la mossa viene rifiutata prima di essere eseguita.</p>
          <StaticTotem orientations={[0, 4, 2, 2, 5, 1]} selected={[2, 3]} label="Il gruppo selezionato (blocchi 3-4) brilla: si muoverà insieme" />
        </article>

        <article className="panel rule" id="r-align">
          <h2>4. Allineamento relativo</h2>
          <p>Conta solo la direzione <em>rispetto al blocco sotto</em>. Qui i blocchi 1 e 2 guardano entrambi a 240°: non guardano il Fuoco, ma sono allineati tra loro e quindi collegati (anello dorato).</p>
          <StaticTotem orientations={[4, 4, 1, 3, 5, 2]} view="iso" label="Blocchi 1 e 2 allineati tra loro (vista assonometrica)" />
        </article>

        <article className="panel rule" id="r-groups">
          <h2>5. Gruppi rigidi</h2>
          <p>Due blocchi collegati non si separano più: formano un <strong>gruppo rigido</strong>. Un blocco collegato non può ruotare da solo, ma <strong>ruota insieme</strong> al suo gruppo. Toccando un blocco qualsiasi del gruppo selezioni tutto il gruppo.</p>
          <p>Se durante una rotazione il gruppo si allinea con un gruppo vicino, i due si uniscono subito e continuano a ruotare insieme per gli scatti rimanenti.</p>
          <StaticTotem orientations={[2, 2, 5, 5, 5, 1]} selected={[2, 3, 4]} label="Tre gruppi: 1-2, 3-4-5 (selezionato) e 6" />
        </article>

        <article className="panel rule" id="r-fire">
          <h2>6. Fuoco Sacro e ancoraggio</h2>
          <p>Il gruppo che si collega al Fuoco Sacro è <strong>ancorato</strong> (lucchetto): non può più muoversi. Se un gruppo in rotazione si aggancia alla base o al gruppo ancorato, <strong>la rotazione si ferma subito</strong>.</p>
          <StaticTotem orientations={[0, 0, 3, 3, 1, 2]} label="Blocchi 1-2 ancorati al Fuoco Sacro" />
        </article>

        <article className="panel rule" id="r-win">
          <h2>7. Vittoria</h2>
          <p>Vince chi, con una mossa, collega <strong>tutti e sei i blocchi</strong> al Fuoco Sacro. Una sola mossa può fare molti collegamenti in sequenza.</p>
          <AnimatedMove orientations={[1, 2, 3, 4, 5, 0]} blockIndex={0} steps={5} label="Una mossa che completa il Totem" />
        </article>

        <article className="panel rule" id="r-example">
          <h2>8. Esempio animato di una mossa</h2>
          <p>Il lupo (blocco 2) ruota da solo; al 2° scatto si aggancia all’aquila e ruotano insieme; al 3° si aggancia l’orso; al 5° il gruppo raggiunge il Fuoco Sacro e la rotazione si ferma, anche se erano stati chiesti più scatti.</p>
          <AnimatedMove orientations={[3, 1, 4, 0, 2, 5]} blockIndex={1} steps={30} label="Lupo, 30 scatti richiesti" />
        </article>

        <article className="panel rule" id="r-design">
          <h2>9. Note di design (prototipo)</h2>
          <p><strong>Regola di progressione.</strong> Nel prototipo ogni mossa deve creare almeno un nuovo collegamento (<code>mustCreateLockPerMove</code>). Poiché i collegamenti sono sei e non si rompono, una partita dura al massimo sei mosse. Il limite di 30 scatti è un limite tecnico di sicurezza.</p>
          <p><strong>Scoperta dell’analisi matematica.</strong> Con il regolamento base, chi deve muovere può <em>sempre</em> completare il Totem subito: basta ruotare il gruppo in cima con abbastanza scatti, perché raccoglie uno a uno i blocchi sotto prima di ancorarsi. Il regolamento base resta quello predefinito, come previsto dal progetto.</p>
          <p><strong>Variante sperimentale «Aggancio singolo».</strong> La rotazione si ferma al primo nuovo collegamento. Le vittorie immediate diventano rare e le partite durano di più. Si sceglie in <em>Nuova partita › Regole della partita</em>. I dettagli e i numeri sono nel rapporto di bilanciamento del progetto.</p>
        </article>
      </div>
    </main>
  );
}
