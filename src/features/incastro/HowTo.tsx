/**
 * «Come si gioca» per immagini: cinque schede da scorrere, ognuna con un disegno e una riga. Il regolamento completo
 * (prima mossa, setup da tavolo) sta in fondo, chiuso. Pensato perché un neofita sia pronto a giocare in un minuto.
 */
import { useCallback, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ANIMAL_IDS } from '../../domain/model/constants';
import { Modal } from '../../components/Modal';
import { ATLAS_COLS, ATLAS_ROWS, BLOCK_SPRITES, TILE_H, TILE_W } from '../../rendering/sprites/blockSprites';
import { SacredFireSprite } from '../../rendering/scene/SacredFire';
import { MButton, MIcon } from './ui';

type Animal = (typeof ANIMAL_IDS)[number];

/** Blocchi già incollati ammessi in partenza: nessuno con 3 blocchi, al più uno con 4, al più due con 5 e 6. */
const GLUED_OK: Record<number, number> = { 3: 0, 4: 1, 5: 2, 6: 2 };

/** Una vista (tessera) di una testa dall'atlante: 0 = di fronte, 3 = di profilo a destra, 9 = di profilo a sinistra. */
function Tile({ animal, tile = 0, width = 128, style }: { animal: Animal; tile?: number; width?: number; style?: CSSProperties }) {
  const atlas = BLOCK_SPRITES[animal];
  const h = (width * TILE_H) / TILE_W;
  return (
    <span
      aria-hidden
      className="howto__tile"
      style={{ width, height: h * 0.78, backgroundImage: atlas ? `url(${atlas.href})` : undefined, backgroundSize: `${ATLAS_COLS * width}px ${ATLAS_ROWS * h}px`, backgroundPosition: `${-(tile % ATLAS_COLS) * width}px ${-Math.floor(tile / ATLAS_COLS) * h}px`, backgroundRepeat: 'no-repeat', ...style }}
    />
  );
}

function Hex({ n, tone, chosen }: { n: number; tone: 'free' | 'below' | 'above'; chosen?: boolean }) {
  const gid = useId().replace(/:/g, '');
  return (
    <span className={`howto__hex howto__hex--${tone}${chosen ? ' is-chosen' : ''}`}>
      <svg viewBox="0 0 48 48" aria-hidden>
        <polygon points="12,3 36,3 46,24 36,45 12,45 2,24" />
        <polygon points="15,9 33,9 40,24 33,39 15,39 8,24" className="howto__facet" />
        {tone !== 'free' && (
          <>
            <defs>
              <radialGradient id={`hc${gid}`} cx="50%" cy="50%" r="50%">
                <stop offset="0" stopColor="#fff" stopOpacity=".95" />
                <stop offset=".45" stopColor={tone === 'below' ? '#25d9ff' : '#ff8f26'} stopOpacity=".55" />
                <stop offset="1" stopColor={tone === 'below' ? '#25d9ff' : '#ff8f26'} stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle className="howto__core" cx="24" cy="24" r="15" fill={`url(#hc${gid})`} />
          </>
        )}
      </svg>
      <b>{n}</b>
      {tone === 'below' && <i aria-hidden>▼</i>}
      {tone === 'above' && <i aria-hidden>▲</i>}
      {chosen && (
        <svg className="howto__spin" viewBox="0 0 80 80" aria-hidden>
          <path d="M 18.3 17.3 A 34 34 0 0 1 72.0 51.1" />
          <polygon points="68.3,54.9 76.5,52.7 67.9,43.7" />
          <path d="M 61.7 62.7 A 34 34 0 0 1 8.0 28.9" />
          <polygon points="11.7,25.1 3.5,27.3 12.1,36.3" />
        </svg>
      )}
    </span>
  );
}

function Lock() {
  return (
    <span className="howto__lock" aria-hidden>
      <svg viewBox="0 0 24 24">
        <rect x="5" y="11" width="14" height="9" rx="2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </svg>
    </span>
  );
}

function Finger() {
  return (
    <span className="howto__finger" aria-hidden>
      <i />
      <svg viewBox="0 0 32 32">
        <path d="M13 5a2 2 0 0 1 4 0v9l2.5-.8c1.300-.4 2.500.3 2.900 1.500l1.300 6.500c.4 2-1 4-3.200 4H14.500c-1 0-1.900-.5-2.500-1.300L6.800 18c-.7-1 0-2.300 1.200-2.300.5 0 .9.200 1.300.6L13 19z" />
      </svg>
    </span>
  );
}

function Slide({ art, title, hint }: { art: ReactNode; title: ReactNode; hint?: ReactNode }) {
  return (
    <section className="howto__slide">
      <div className="howto__art">{art}</div>
      <h3>{title}</h3>
      {hint && <p>{hint}</p>}
    </section>
  );
}

export function HowTo({ n, onClose, onTutorial }: { n: number; onClose: () => void; onTutorial?: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const COUNT = 5;
  const go = useCallback((i: number) => {
    const el = track.current;
    if (!el) return;
    const t = Math.max(0, Math.min(COUNT - 1, i));
    el.scrollTo({ left: t * el.clientWidth, behavior: 'smooth' });
    setIdx(t);
  }, []);

  const slides: ReactNode[] = [
    <Slide
      key="s1"
      art={
        <div className="howto__goal">
          <div className="howto__rays" aria-hidden />
          <div className="howto__col howto__col--win">
            <Tile animal="eagle" width={112} />
            <span className="howto__chain"><Lock /></span>
            <Tile animal="owl" width={112} />
            <span className="howto__chain"><Lock /></span>
            <Tile animal="puma" width={112} />
          </div>
          <div className="howto__word" aria-hidden>MAKOKA</div>
        </div>
      }
      title="Chi allinea tutto il totem fa MAKOKA e vince"
      hint="Allineamento completo: tutte le teste guardano dalla stessa parte, e la base guarda il Fuoco."
    />,
    <Slide
      key="s2"
      art={
        <div className="howto__col">
          <Tile animal="eagle" width={112} />
          <div className="howto__tapped">
            <Tile animal="owl" width={112} />
            <Finger />
          </div>
          <Tile animal="puma" width={112} />
        </div>
      }
      title="Tocca una testa"
      hint="Si accende un cerchio di pietre intorno a lei."
    />,
    <Slide
      key="s3"
      art={
        <div className="howto__ring">
          <div className="howto__orbit" />
          <span className="howto__pos p1"><Hex n={1} tone="free" chosen /></span>
          <span className="howto__pos p2"><Hex n={2} tone="below" /></span>
          <span className="howto__pos p3"><Hex n={3} tone="above" /></span>
          <Tile animal="wolf" width={124} />
        </div>
      }
      title="Tocca una pietra, poi toccala ancora per girare"
      hint={
        <>
          <span className="howto__dot howto__dot--below" /> ciano ▼: si allinea al blocco sotto · <span className="howto__dot howto__dot--above" /> arancione ▲: si allinea al blocco sopra
        </>
      }
    />,
    <Slide
      key="s4"
      art={
        <div className="howto__pairs">
          <div className="howto__pair">
            <Tile animal="wolf" tile={0} width={104} />
            <span className="howto__chain"><span className="howto__no" aria-hidden>✕</span></span>
            <Tile animal="bear" tile={3} width={104} />
            <small>guardano in direzioni diverse</small>
          </div>
          <div className="howto__pair howto__pair--ok">
            <Tile animal="wolf" tile={0} width={104} />
            <span className="howto__chain"><Lock /></span>
            <Tile animal="bear" tile={0} width={104} />
            <small>guardano dalla stessa parte</small>
          </div>
        </div>
      }
      title="Teste che guardano dalla stessa parte si allineano"
      hint="Restano allineate per sempre: da lì in poi girano insieme."
    />,
    <Slide
      key="s5"
      art={
        <div className="howto__fire">
          <Tile animal="bear" width={124} />
          <svg viewBox="-70 -86 140 100" className="howto__flame" aria-hidden>
            <defs>
              <radialGradient id="fireAir" cx="50%" cy="55%" r="50%">
                <stop offset="0" stopColor="#FFD27A" stopOpacity="0.85" />
                <stop offset="1" stopColor="#F39A2E" stopOpacity="0" />
              </radialGradient>
            </defs>
            <SacredFireSprite lit />
          </svg>
        </div>
      }
      title="La base si allinea guardando il Fuoco"
      hint="Anche lei conta: l'allineamento completo parte dalla base."
    />,
  ];

  return (
    <Modal title="Come si gioca" onClose={onClose}>
      <div className="howto" data-testid="incastro-rules">
        <div
          className="howto__track"
          ref={track}
          onScroll={(e) => {
            const el = e.currentTarget;
            setIdx(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
          }}
        >
          {slides}
        </div>
        <div className="howto__nav">
          <button type="button" className="mibtn" aria-label="Scheda precedente" onClick={() => go(idx - 1)} disabled={idx === 0}>
            <MIcon name="back" size={20} />
          </button>
          <div className="howto__dots" aria-hidden>
            {slides.map((_, i) => (
              <i key={i} className={i === idx ? 'on' : ''} />
            ))}
          </div>
          <button type="button" className="mibtn" aria-label="Scheda successiva" onClick={() => go(idx + 1)} disabled={idx === COUNT - 1} style={{ transform: 'scaleX(-1)' }}>
            <MIcon name="back" size={20} />
          </button>
        </div>

        <details className="howto__more" data-testid="incastro-setup-rules">
          <summary>Altre regole</summary>
          <ul>
            <li>La prima mossa della partita è di un solo scatto.</li>
            <li>Ti fermi appena la testa si allinea con una vicina: le pietre colorate del cerchio dicono dove ti allinei (ciano ▼ col blocco sotto, arancione ▲ col sopra).</li>
            <li>Trascina il dito a destra o a sinistra per girare la vista del totem.</li>
            <li>Meglio di tre: vince chi vince due partite; chi perde inizia la successiva.</li>
            <li>Gioco da tavolo: impila {n} blocchi sopra il Fuoco con il gufo in cima; per ogni testa tira un dado (il 6 vale 0) per gli scatti in senso orario; ritira tutto il totem {GLUED_OK[n] === 0 ? "se ce n'è anche solo uno" : `se sono più di ${GLUED_OK[n] === 1 ? 'uno' : 'due'}`} già allineati; una moneta decide chi inizia.</li>
          </ul>
        </details>

        <details className="howto__more" open data-testid="incastro-sleep-rules">
          <summary>Il Sonno (da 4 teste: a 3 teste non ci sono effetti)</summary>
          <ul>
            <li>Una volta a testa, al posto di girare, puoi addormentare un animale, anche allineato (ma ogni animale si addormenta una sola volta per partita, da chiunque): tocca la sua testa e poi la pietra «Zz» del cerchio (toccala di nuovo, o tieni premuto sulla testa, per confermare).</li>
            <li>Dorme durante la mossa dell'avversario e si risveglia all'inizio del tuo turno. Finché uno dorme, nessuno può addormentarne un altro.</li>
            <li>Chi dorme è come se non ci fosse: non gira e non conta. Le teste si allineano con quella sotto di loro; la testa appena sopra il dormiente non ha nulla sotto (nemmeno il Fuoco) e può ruotare liberamente, ma non fare un giro intero (al massimo 5 scatti). Quando si sveglia i legami si ricalcolano: un legame con lui può essersi rotto.</li>
            <li>Il totem è finito quando tutte le teste sono allineate, anche se una dorme. Se l'animale che dorme non è allineato, nessuno può finire: puoi usarlo per impedire all'avversario di vincere.</li>
            <li>Chi non ha mosse possibili salta il turno (l'animale che dorme si sveglia). La prima mossa della partita non può essere un sonno.</li>
          </ul>
        </details>

        <details className="howto__more" data-testid="incastro-rage-rules">
          <summary>La Rabbia</summary>
          <ul>
            <li>Una volta a testa, al posto di girare, puoi far arrabbiare un animale: tocca la sua testa e poi la pietra «Grr». Se è allineato (con una testa o con il Fuoco) si stacca subito di uno scatto.</li>
            <li>Durante la mossa dell'avversario non può allinearsi con nessuno: nessun collegamento che lo riguarda si chiude. Poi si calma. Chi non ha nessuna mossa legale perde.</li>
          </ul>
        </details>

        <details className="howto__more" data-testid="incastro-chase-rules">
          <summary>L'Inseguimento</summary>
          <ul>
            <li>Una volta a testa, al posto di girare, puoi far ruotare due teste: tocca la testa che insegue, la pietra «Insegui» (la testa si colora, le altre diventano grigie) e poi una testa che le sta sopra. Su tutte e due compaiono i cerchi degli spiriti.</li>
            <li>Scegli gli scatti di ciascuna (da 1 a 5): ruotano da sole, a piacere, e possono staccare allineamenti e crearne di nuovi. Se completano il totem, vinci subito.</li>
            <li>Gerarchia: l'orso insegue tutti, il bisonte tutti tranne l'orso, e così via; si insegue solo chi sta sopra, quindi il gufo in cima non può inseguire nessuno (ruota solo lui). Solo la testa che insegue riceve l'effetto.</li>
          </ul>
        </details>

        <details className="howto__more" data-testid="incastro-caos-rules">
          <summary>Caos e Ordine (l'altro gioco)</summary>
          <ul>
            <li>Nessun effetto. Il totem parte tutto allineato al Fuoco. Inizia a sorte la prima partita, poi chi ha perso.</li>
            <li>CAOS: a turno si ruota una testa da sola, da 1 a 5 scatti, senza tornare mai al Fuoco (una testa mossa non va mai a 0°). Le teste mai mosse sono grigie; due teste allineate non si incollano. Il Caos finisce quando tutte hanno lasciato il Fuoco.</li>
            <li>ORDINE: si gioca il classico (gruppi incollati, rotazione fino al primo allineamento). In più c'è una possibilità da scoprire da soli: c'è una mossa speciale, la Caccia, da scoprire da soli: con un cerchio aperto tocca un'altra testa e se ne apre un secondo (la 1 si muove per prima, la 2 per seconda); scegli gli scatti di tutte e due e premi «Caccia». Le due rotazioni si fanno una dopo l'altra, ma contano solo se insieme chiudono il totem; altrimenti l'azione non è possibile e tutto resta com'era.</li>
          </ul>
        </details>

        <details className="howto__more" data-testid="incastro-sr-rules">
          <summary>Sonno e Rabbia ripetibili (altra variante)</summary>
          <ul>
            <li>Valgono solo il Sonno e la Rabbia (niente Inseguimento), ma puoi usarli quante volte vuoi, al posto di girare, mai alla prima mossa.</li>
            <li>Ogni animale riceve un solo effetto in tutta la partita, da chiunque, e un effetto alla volta. Si gioca con la regola della torta, da 4 teste.</li>
          </ul>
        </details>

        <details className="howto__more" data-testid="incastro-bis-rules">
          <summary>Bis (altra variante, senza effetti)</summary>
          <ul>
            <li>Si gioca il classico. Se la tua mossa crea un allineamento (con un'altra testa o con il Fuoco) e non chiude il totem, puoi muovere ancora, una sola volta: la seconda mossa è una normale mossa classica ma non può chiudere il totem, e il turno finisce comunque, anche se allinea.</li>
            <li>Nel Bis la seconda mossa è facoltativa: «Fine turno» la salta. Nel Bis obbligatorio devi giocarla (se esiste una mossa che non chiude il totem). Per fare Makoka serve sempre una mossa sola.</li>
            <li>Come per la Caccia, «Caos e Ordine» si può attivare o no: disattivato, si parte da un totem casuale equilibrato (da 4 teste).</li>
          </ul>
        </details>

        <details className="howto__more" data-testid="incastro-strategy">
          <summary>Strategia</summary>
          <ul>
            <li>Parti dalla fine: prima di muovere chiediti se l'avversario può allineare tutto il totem con una sola mossa. Se sì, quella mossa perde.</li>
            <li>Quando restano uno o due gruppi liberi la partita si calcola a mano: lì vince chi conta con attenzione.</li>
            <li>Non fidarti del «più grande è meglio»: girare il massimo (e allineare) o fare un solo scatto vince quasi con la stessa frequenza. Cerca la mossa che non lascia all'avversario una risposta sicura.</li>
            <li>Con la regola della torta: se prepari il totem, cerca che sia equilibrato (chi inizia vince circa una volta su due); se scegli, valuta per ciascun lato quanti allineamenti restano.</li>
            <li>Per allenarti: il Makoka del giorno e «Rivedi» con l'analisi, che segna le mosse vincenti (★) e l'errore decisivo (!).</li>
          </ul>
        </details>

        <div className="howto__cta">
          {onTutorial && (
            <MButton tone="gld" onClick={onTutorial} data-testid="howto-tutorial">
              Prova con una partita guidata
            </MButton>
          )}
          <MButton tone="pri" onClick={onClose} data-testid="incastro-help-close">
            Ho capito
          </MButton>
        </div>
      </div>
    </Modal>
  );
}
