/**
 * «Come si gioca» per immagini: cinque schede da scorrere, ognuna con un disegno e una riga. Sotto, il regolamento dei Tre giri (il gioco)
 * e degli effetti del Makoka del giorno. Pensato perché un neofita sia pronto a giocare in un minuto.
 */
import { useCallback, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ANIMAL_IDS } from '../../domain/model/constants';
import { Modal } from '../../components/Modal';
import { ATLAS_COLS, ATLAS_ROWS, BLOCK_RAGE_SPRITES, BLOCK_SLEEP_SPRITES, BLOCK_SPRITES, TILE_H, TILE_W } from '../../rendering/sprites/blockSprites';
import { SacredFireSprite } from '../../rendering/scene/SacredFire';
import { MButton, MIcon } from './ui';

type Animal = (typeof ANIMAL_IDS)[number];

/** Una vista (tessera) di una testa dall'atlante: 0 = di fronte, 3 = di profilo a destra, 9 = di profilo a sinistra. */
export function Tile({ animal, tile = 0, width = 128, style, look }: { animal: Animal; tile?: number; width?: number; style?: CSSProperties; look?: 'sleep' | 'rage' }) {
  const atlas = (look === 'sleep' ? BLOCK_SLEEP_SPRITES : look === 'rage' ? BLOCK_RAGE_SPRITES : BLOCK_SPRITES)[animal];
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

export function Finger() {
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
      title="Chi allinea tutto il totem fa MAKOKA e vince la Luna"
      hint="Allineamento completo: tutte le teste guardano dalla stessa parte, e la base guarda il Fuoco. Chi vince due Lune vince la partita."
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
      hint="Da lì in poi girano insieme."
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

        <details className="howto__more" open data-testid="incastro-rounds-rules">
          <summary>Le tre Lune</summary>
          <ul>
            <li>Tre Lune, la modalità normale: la partita è al meglio di tre Lune, chi completa il totem vince la Luna e un punto, chi arriva a 2 punti vince la partita. Scintilla: una Luna sola.</li>
            <li>Ogni Luna parte dal totem tutto allineato sul Fuoco. Apertura: finché una testa non si è mai mossa, ogni mossa gira una testa sola (da 1 a 5 scatti); una testa si può girare più volte, ma senza tornare al Fuoco (al massimo 5 scatti in tutto). In apertura non ci sono allineamenti e nessuno può completare il totem.</li>
            <li>Quando ogni testa si è mossa almeno una volta si gioca il classico: le teste allineate girano insieme, la base allineata al Fuoco non si muove più, ogni rotazione (1–5 scatti) si ferma al primo allineamento.</li>
            <li>A fine Luna il totem torna allineato sul Fuoco e la Luna successiva la inizia chi ha perso. La prima Luna la inizia la sorte (nel meglio di tre, chi ha perso la partita precedente).</li>
          </ul>
        </details>

        <details className="howto__more" open data-testid="incastro-token-rules">
          <summary>Le Magie: 3 per la partita</summary>
          <ul>
            <li>Ognuno ha 3 Magie per tutta la partita. Ogni Magia è, a scelta, un Sonno o una Rabbia. Quelle usate non tornano nelle Lune successive: il numero accanto al nome dice quante ne restano.</li>
            <li>Allo spareggio (la terza Luna della Tre Lune, sull’1-1) ognuno riceve una Magia in più, fino a un massimo di 3. Nella Scintilla le 3 Magie valgono per l’unica Luna.</li>
            <li>Si usano solo dopo l’apertura, al posto di girare, una alla volta (non mentre un’altra è in corso). Ogni animale può ricevere una sola Magia per Luna, da chiunque.</li>
            <li>Sonno: tocca la testa e poi la pietra «Zz». L’animale non gira e non si allinea durante la mossa dell’avversario (fa da muro: la testa sopra di lui ruota libera, al massimo 5 scatti), poi si risveglia. Se l’avversario allinea tutto mentre dorme, vince il giro chi l’ha addormentato.</li>
            <li>Rabbia: tocca la testa e poi la pietra «Grr». Se è allineata si stacca di uno scatto (non si può usare se quello scatto la allineerebbe ad altro); nella mossa dell’avversario non può allinearsi con nessuno. Se l’avversario non ha mosse permesse, perde la Luna.</li>
            <li>Chi non ha mosse possibili (per il Sonno) salta il turno.</li>
          </ul>
        </details>

        <details className="howto__more" data-testid="incastro-setup-rules">
          <summary>Altre regole</summary>
          <ul>
            <li>Ti fermi appena la testa si allinea con una vicina: le pietre colorate del cerchio dicono dove ti allinei (ciano ▼ col blocco sotto, arancione ▲ col sopra).</li>
            <li>Trascina il dito a destra o a sinistra per girare la vista del totem.</li>
            <li>Due modalità: Tre Lune (al meglio di tre Lune, la normale: solo questa vale per la classifica) e Scintilla (una Luna sola, chi lo vince vince la partita).</li>
            <li>Orologio (facoltativo, partite sullo stesso telefono o contro i bot): ognuno ha un tempo per tutta la partita, come agli scacchi. Scorre mentre scegli la mossa e si ferma quando l’hai fatta; chi lo finisce perde la partita. Il tempo dipende dal ritmo scelto (Lampo, Rapido, Normale, Comodo) e dal numero di teste.</li>
            <li>Gioco da tavolo: impila {n} blocchi sopra il Fuoco con l'aquila in cima, tutti rivolti verso il Fuoco; una moneta decide chi inizia la prima Luna.</li>
          </ul>
        </details>

        <details className="howto__more" data-testid="incastro-sleep-rules">
          <summary>Makoka del giorno: il Sonno</summary>
          <ul>
            <li>Negli enigmi del Makoka del giorno che le prevedono le Magie sono un Sonno, una Rabbia e una Paura, ciascuna una volta: si usano al posto di una mossa, dalla seconda mossa in poi, una alla volta; ogni animale riceve al massimo una Magia.</li>
            <li>Sonno: tocca la testa e poi la pietra «Zz» del cerchio (toccala di nuovo, o tieni premuto sulla testa, per confermare). L'animale dorme durante la mossa dell'avversario e si risveglia all'inizio del tuo turno.</li>
            <li>Chi dorme non gira e non conta: fa da muro. La testa appena sopra il dormiente non ha nulla sotto (nemmeno il Fuoco) e può ruotare liberamente, ma al massimo 5 scatti. Quando si sveglia i legami si ricalcolano.</li>
            <li>Se l'avversario allinea tutto mentre l'animale dorme, il totem si completa al risveglio e vince la Luna chi l'ha addormentato.</li>
            <li>Chi non ha mosse possibili salta il turno (l'animale che dorme si sveglia).</li>
          </ul>
        </details>

        <details className="howto__more" data-testid="incastro-rage-rules">
          <summary>Makoka del giorno: la Rabbia</summary>
          <ul>
            <li>Tocca la testa e poi la pietra «Grr». Se è allineata (con una testa o, la base, con il Fuoco) si stacca subito di uno scatto; non si può usare se quello scatto la allineerebbe a qualcos'altro.</li>
            <li>Durante la mossa dell'avversario non può allinearsi con nessuno: nessun collegamento che la riguarda si chiude. Poi si calma. Se l'avversario non ha nessuna mossa permessa, perde la Luna.</li>
          </ul>
        </details>

        <details className="howto__more" data-testid="incastro-fear-rules">
          <summary>Makoka del giorno: la Paura</summary>
          <ul>
            <li>Tocca la testa, la pietra «Paura» e poi il posto dove spostarla: la testa cambia posto nel totem e guarda sempre dalla stessa parte, le altre scivolano. La mossa deve cambiare davvero il totem.</li>
          </ul>
        </details>

        <details className="howto__more" data-testid="incastro-strategy">
          <summary>Strategia</summary>
          <ul>
            <li>Parti dalla fine: prima di muovere chiediti se l'avversario può allineare tutto il totem con una sola mossa. Se sì, quella mossa perde.</li>
            <li>Quando restano uno o due gruppi liberi la partita si calcola a mano: lì vince chi conta con attenzione.</li>
            <li>Non fidarti del «più grande è meglio»: girare il massimo (e allineare) o fare un solo scatto vince quasi con la stessa frequenza. Cerca la mossa che non lascia all'avversario una risposta sicura.</li>
            <li>In apertura conta la mossa che la chiude: guarda se lascia all'avversario un totem da completare subito.</li>
            <li>Le Magie sono poche e valgono per tutta la partita: chi arriva a una Luna con più Magie in mano è favorito. Non spenderle tutte nella prima Luna; allo spareggio te ne torna una sola.</li>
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
