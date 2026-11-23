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
  ['stop', 'Stop all’allineamento'],
  ['groups', 'Blocchi solidali'],
  ['fire', 'Fuoco Sacro'],
  ['win', 'Vittoria'],
  ['design', 'Note di design'],
] as const;

export function RulesScreen() {
  const { back } = useApp();
  return (
    <main className="screen rules" data-testid="rules">
      <CampBackground />
      <div className="screen__content">
        <header className="topbar">
          <IconButton icon="back" label="Indietro" onClick={back} />
          <h1 className="topbar__title">Regole</h1>
        </header>
        <nav className="rules-toc" aria-label="Sezioni del regolamento">
          {SECTIONS.map(([id, label]) => (
            <a
              key={id}
              href={`#r-${id}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(`r-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
            >
              {label}
            </a>
          ))}
        </nav>

        <article className="panel rule" id="r-prep">
          <h2>1. Preparazione</h2>
          <p>Il Totem ha <strong>sei blocchi a prisma esagonale</strong> impilati su una base fissa con il simbolo del <strong>Fuoco Sacro</strong>. Ogni blocco ha sei facce laterali e <strong>una sola faccia con l’animale</strong>: aquila, lupo, orso, gufo, bisonte o puma.</p>
          <p>A inizio partita i blocchi vengono mescolati e ognuno riceve un orientamento casuale (0°, 60°, … 300°). Gli allineamenti già presenti diventano subito collegamenti. Si gioca in 2-6. <strong>Il secondo giocatore guarda il Totem e sceglie chi inizia</strong> (anche se stesso).</p>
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
          <p>Bisogna allineare tutti i blocchi: ogni faccia del Totem deve guardare <strong>nella stessa direzione</strong> di quella del blocco sotto, e il blocco più basso deve guardare il Fuoco Sacro.</p>
          <StaticTotem orientations={[0, 0, 0, 0, 0, 0]} lit label="Totem completo: tutte le facce verso il Fuoco Sacro" />
        </article>

        <article className="panel rule" id="r-turn">
          <h2>3. Come ruotare</h2>
          <ol>
            <li>Tocca un blocco. Si illuminano tutti i blocchi che gireranno.</li>
            <li>Scegli gli <strong>scatti</strong> con − e +. <strong>Uno scatto = 60°</strong> in senso orario.</li>
            <li>Premi <strong>RUOTA</strong>.</li>
          </ol>
          <p><strong>Navigazione 3D.</strong> Trascina il Totem per farlo girare come un piatto rotante e inclinare la camera; i pulsanti ai lati lo ruotano di una faccia, quello al centro lo fa girare da solo. Cambiare vista non cambia mai la partita.</p>
          <p>I blocchi sono <strong>appoggiati</strong> uno sull’altro: quando ruoti un blocco, ruotano con lui <strong>tutti i blocchi sopra</strong>. Quelli sotto restano fermi.</p>
          <StaticTotem orientations={[0, 4, 2, 2, 5, 1]} selected={[2, 3, 4, 5]} label="Toccando il blocco 3 ruotano i blocchi 3, 4, 5 e 6" />
        </article>

        <article className="panel rule" id="r-align">
          <h2>4. Allineamento</h2>
          <p>Conta solo la direzione <em>rispetto al blocco sotto</em>. Qui i blocchi 1 e 2 guardano entrambi a 240°: non guardano il Fuoco, ma sono allineati tra loro e quindi collegati (anello dorato).</p>
          <p>Poiché i blocchi sopra girano insieme a quello che ruoti, una mossa avvicina all’allineamento <strong>solo il blocco che tocchi</strong> rispetto a quello sotto: gli altri allineamenti non cambiano.</p>
          <StaticTotem orientations={[4, 4, 1, 3, 5, 2]} view="iso" label="Blocchi 1 e 2 allineati tra loro (vista assonometrica)" />
        </article>

        <article className="panel rule" id="r-stop">
          <h2>5. Stop all’allineamento</h2>
          <p>Quando un blocco si allinea con quello sotto, <strong>la rotazione si ferma</strong>. Non si può ruotare oltre: il selettore degli scatti arriva al massimo fino all’allineamento. Puoi anche fermarti prima.</p>
          <AnimatedMove orientations={[0, 3, 1, 4, 2, 5]} blockIndex={1} steps={3} label="Il lupo (blocco 2) e i blocchi sopra ruotano finché il lupo si allinea" />
        </article>

        <article className="panel rule" id="r-groups">
          <h2>6. Blocchi solidali</h2>
          <p>Due blocchi allineati diventano <strong>solidali</strong>: da quel momento ruotano solo insieme. Toccando un blocco qualsiasi del gruppo ruota tutto il gruppo, con i blocchi sopra.</p>
          <StaticTotem orientations={[2, 2, 5, 5, 5, 1]} selected={[2, 3, 4, 5]} label="Gruppi 1-2 e 3-4-5: toccando il 4 ruotano 3, 4, 5 e 6" />
        </article>

        <article className="panel rule" id="r-fire">
          <h2>7. Fuoco Sacro</h2>
          <p>Il blocco più basso <strong>si blocca sul Fuoco Sacro</strong> quando si allinea con la base (lucchetto). Da quel momento lui e i blocchi solidali con lui non ruotano più.</p>
          <StaticTotem orientations={[0, 0, 3, 3, 1, 2]} label="Blocchi 1-2 bloccati sul Fuoco Sacro" />
        </article>

        <article className="panel rule" id="r-win">
          <h2>8. Vittoria</h2>
          <p>Vince chi crea <strong>l’ultimo collegamento</strong>, completando il Totem. Ogni mossa avvicina un blocco all’allineamento, quindi la partita finisce sempre.</p>
          <AnimatedMove orientations={[0, 0, 0, 0, 0, 4]} blockIndex={5} steps={2} label="Ultimo collegamento: il puma ruota di 2 scatti e completa il Totem" />
        </article>

        <article className="panel rule" id="r-design">
          <h2>9. Note di design</h2>
          <p>Ogni collegamento mancante è come una piccola riserva di scatti (da 1 a 5): a ogni turno ne consumi quanti vuoi da una sola riserva. Questa struttura è identica a quella di un classico gioco matematico, il <strong>Nim</strong>: esiste una strategia vincente che si può imparare, e il Maestro del Totem la conosce.</p>
          <p>Chi inizia ha spesso un vantaggio: per questo non è sorteggiato ma scelto dal secondo giocatore, che può studiare il Totem prima di decidere. Una partita dura al massimo 30 mosse. Con molti giocatori conta anche l’ordine di turno. I dettagli sono nel rapporto di bilanciamento del progetto.</p>
        </article>
      </div>
    </main>
  );
}
