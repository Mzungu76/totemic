/**
 * «Come si gioca», in stile notte: cinque schede da scorrere (un disegno e una riga ciascuna) e sotto il regolamento in quattro voci
 * (la partita, le Magie, altre regole, consigli) che si aprono con un tocco. Pensato perché un neofita sia pronto a giocare in un minuto.
 */
import { useCallback, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ANIMAL_IDS } from '../../domain/model/constants';
import { NIcon, Sheet } from '../../components/night';
import { EFFECT_SRC } from '../../components/EffectIcon';
import { ATLAS_COLS, ATLAS_ROWS, BLOCK_RAGE_SPRITES, BLOCK_SLEEP_SPRITES, BLOCK_SPRITES, TILE_H, TILE_W } from '../../rendering/sprites/blockSprites';
import { SacredFireSprite } from '../../rendering/scene/SacredFire';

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

/** Una voce del regolamento: icona, titolo e una riga sempre in vista; tocchi e si apre il dettaglio. */
function Rule({ icon, tone, title, line, testid, children }: { icon: ReactNode; tone: string; title: string; line: string; testid: string; children: ReactNode }) {
  return (
    <details className="n-rule" data-testid={testid}>
      <summary>
        <span className="n-rule__ico" style={{ ['--tone' as string]: tone }}>
          {icon}
        </span>
        <span className="n-rule__txt">
          <b>{title}</b>
          <small>{line}</small>
        </span>
        <span className="n-rule__chev" aria-hidden>
          <NIcon name="chev" size={18} stroke={2.6} />
        </span>
      </summary>
      <ul>{children}</ul>
    </details>
  );
}

const Moon = () => (
  <svg viewBox="0 0 24 24" width={26} height={26} aria-hidden>
    <path d="M15 3.5A8.5 8.5 0 1 0 20.5 15 7 7 0 0 1 15 3.5z" fill="#fbf1dc" stroke="#1d130d" strokeWidth={1.6} strokeLinejoin="round" />
  </svg>
);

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
            <Tile animal="eagle" width={104} />
            <span className="howto__chain"><Lock /></span>
            <Tile animal="owl" width={104} />
            <span className="howto__chain"><Lock /></span>
            <Tile animal="puma" width={104} />
          </div>
          <div className="howto__word" aria-hidden>MAKOKA</div>
        </div>
      }
      title="Allinea tutto il totem e fai MAKOKA"
      hint="Tutte le teste guardano dalla stessa parte e la base guarda il Fuoco: vinci la Luna. Con due Lune vinci la partita."
    />,
    <Slide
      key="s2"
      art={
        <div className="howto__col">
          <Tile animal="eagle" width={104} />
          <div className="howto__tapped">
            <Tile animal="owl" width={104} />
            <Finger />
          </div>
          <Tile animal="puma" width={104} />
        </div>
      }
      title="Tocca una testa"
      hint="Intorno a lei si accende un cerchio di pietre."
    />,
    <Slide
      key="s3"
      art={
        <div className="howto__ring">
          <div className="howto__orbit" />
          <span className="howto__pos p1"><Hex n={1} tone="free" chosen /></span>
          <span className="howto__pos p2"><Hex n={2} tone="below" /></span>
          <span className="howto__pos p3"><Hex n={3} tone="above" /></span>
          <Tile animal="wolf" width={116} />
        </div>
      }
      title="Tocca una pietra, poi di nuovo per girare"
      hint={
        <>
          <span className="howto__dot howto__dot--below" /> azzurra ▼ si allinea con la testa sotto · <span className="howto__dot howto__dot--above" /> arancione ▲ con quella sopra
        </>
      }
    />,
    <Slide
      key="s4"
      art={
        <div className="howto__pairs">
          <div className="howto__pair">
            <Tile animal="wolf" tile={0} width={96} />
            <span className="howto__chain"><span className="howto__no" aria-hidden>✕</span></span>
            <Tile animal="bear" tile={3} width={96} />
            <small>direzioni diverse</small>
          </div>
          <div className="howto__pair howto__pair--ok">
            <Tile animal="wolf" tile={0} width={96} />
            <span className="howto__chain"><Lock /></span>
            <Tile animal="bear" tile={0} width={96} />
            <small>stessa direzione</small>
          </div>
        </div>
      }
      title="Stessa direzione? Si allineano"
      hint="Da lì in poi le due teste girano insieme."
    />,
    <Slide
      key="s5"
      art={
        <div className="howto__fire">
          <Tile animal="bear" width={116} />
          <svg viewBox="-70 -86 140 100" className="howto__flame" aria-hidden>
            <SacredFireSprite lit />
          </svg>
        </div>
      }
      title="La base guarda il Fuoco"
      hint="Allineata al Fuoco non si muove più: l'allineamento parte da lì."
    />,
  ];

  return (
    <Sheet title="Come si gioca" onClose={onClose} testid="incastro-rules">
      <div className="howto">
        <div className="howto__card">
          <div
            className="howto__track"
            ref={track}
            tabIndex={0}
            role="region"
            aria-label="Schede di Come si gioca"
            onScroll={(e) => {
              const el = e.currentTarget;
              setIdx(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
            }}
          >
            {slides}
          </div>
          <div className="howto__nav">
            <button type="button" className="n-round" aria-label="Scheda precedente" onClick={() => go(idx - 1)} disabled={idx === 0} style={{ transform: 'scaleX(-1)' }}>
              <NIcon name="chev" size={20} stroke={2.8} />
            </button>
            <div className="howto__dots" aria-hidden>
              {slides.map((_, i) => (
                <i key={i} className={i === idx ? 'on' : ''} />
              ))}
            </div>
            <button type="button" className="n-round" aria-label="Scheda successiva" onClick={() => go(idx + 1)} disabled={idx === COUNT - 1}>
              <NIcon name="chev" size={20} stroke={2.8} />
            </button>
          </div>
        </div>

        <p className="n-lbl howto__lbl">Le regole · tocca per aprire</p>
        <div className="howto__rules">
          <Rule icon={<Moon />} tone="var(--n-me)" title="La partita" line="Tre Lune: chi ne vince due vince" testid="incastro-rounds-rules">
            <li>Si gioca al meglio di tre Lune: chi completa il totem vince la Luna, chi ne vince due vince la partita. Nella Scintilla basta una Luna.</li>
            <li>Ogni Luna parte con tutte le teste rivolte al Fuoco.</li>
            <li><b>Apertura:</b> finché ogni testa non si è mossa almeno una volta, giri una testa sola (da 1 a 5 scatti), senza tornare al Fuoco. In apertura non si allinea niente.</li>
            <li>Poi si gioca normale: le teste allineate girano insieme e ogni giro si ferma al primo allineamento.</li>
            <li>La Luna dopo la inizia chi ha perso.</li>
          </Rule>
          <Rule icon={<img src={EFFECT_SRC.sleep} alt="" />} tone="var(--n-violet)" title="Le Magie" line="3 per partita: Sonno o Rabbia" testid="incastro-token-rules">
            <li>Hai 3 Magie per tutta la partita, ognuna a scelta Sonno o Rabbia. Quelle usate non tornano; allo spareggio (1-1) ne ricevi una in più.</li>
            <li>Si usano dopo l’apertura, al posto di girare: tocca la testa e poi la pietra della Magia. Ogni animale ne riceve al massimo una per Luna.</li>
            <li className="howto__magic" data-testid="incastro-sleep-rules">
              <img src={EFFECT_SRC.sleep} alt="" />
              <span><b>Sonno «Zz»:</b> l’animale dorme durante la mossa dell’avversario. Non gira e fa da muro: la testa sopra gira libera (al massimo 5 scatti). Se l’avversario completa il totem mentre dorme, la Luna è tua.</span>
            </li>
            <li className="howto__magic" data-testid="incastro-rage-rules">
              <img src={EFFECT_SRC.rage} alt="" />
              <span><b>Rabbia «Grr»:</b> se è allineata si stacca di uno scatto e per una mossa non può allinearsi con nessuno. Se l’avversario resta senza mosse, perde la Luna.</span>
            </li>
            <li>Nel Makoka del giorno le Magie che hai le decide l’enigma. Chi non ha mosse salta il turno.</li>
          </Rule>
          <Rule icon={<NIcon name="wing" size={24} stroke={2.4} />} tone="var(--n-gold, #f2b84b)" title="Il Volo" line="Aquila e Gufo scendono" testid="incastro-volo-rules">
            <li>Vale in ogni partita: contro gli spiriti, online e nel Makoka del giorno (lì volano anche gli uccelli del Maestro).</li>
            <li>Dopo l’apertura, al posto di ruotare, l’Aquila o il Gufo, se non sono allineati, volano dove vogliono, ma solo verso il basso: tocca l’uccello, poi la sua icona, poi il posto; per confermare tocca l’icona che compare sul posto. Le teste in mezzo salgono di un posto.</li>
            <li>Mai al posto dell’altro uccello (ma lo possono scavalcare). Si vola anche nel Sonno e nella Rabbia: l’uccello che dorme non vola (la testa che dorme, se scavalcata, sale con le altre) e il volo non può allineare la testa arrabbiata.</li>
            <li>Gli uccelli possono solo scendere, quindi i voli finiscono da soli: nessuna patta. A ogni Luna il totem torna com’era.</li>
          </Rule>
          <Rule icon={<NIcon name="spin" size={24} stroke={2.6} />} tone="var(--n-opp)" title="Altre regole" line="Vista, classifica, orologio, abbandono, da tavolo" testid="incastro-setup-rules">
            <li>Trascina il dito a destra o a sinistra per girare la vista del totem.</li>
            <li>Solo la Tre Lune online conta per la classifica.</li>
            <li data-testid="incastro-clock-rules">Orologio online: come agli scacchi, ognuno ha un tempo per tutta la partita (3, 4 o 5 minuti con 4, 5 o 6 teste; metà nella Scintilla) più 3 secondi a ogni mossa. Chi lo finisce perde. Contro gli spiriti o sullo stesso telefono l’orologio è facoltativo.</li>
            <li data-testid="incastro-quit-rules">Abbandono online: «Abbandona» o 90 secondi senza tornare dopo essersi scollegati valgono una sconfitta. Se chi lascia non ha ancora fatto due mosse la partita è annullata e nessuno perde punti. Chi lascia spesso aspetta di più per trovare un avversario.</li>
            <li>Gioco da tavolo: impila {n} blocchi sul Fuoco con l’Aquila in cima, tutti rivolti al Fuoco; una moneta decide chi inizia.</li>
          </Rule>
          <Rule icon={<NIcon name="target" size={24} stroke={2.6} />} tone="var(--n-ok)" title="Consigli" line="Come pensa uno sciamano esperto" testid="incastro-strategy">
            <li>Parti dalla fine: se la tua mossa lascia all’avversario un totem da completare in una mossa, è una mossa persa.</li>
            <li>Girare tanto non è meglio di girare poco: cerca la mossa che non gli lascia risposte sicure.</li>
            <li>Non spendere tutte le Magie nella prima Luna: arrivare alla fine con più Magie in mano conta.</li>
            <li>Per allenarti: il Makoka del giorno e «Rivedi» con l’analisi.</li>
          </Rule>
        </div>

        <p className="howto__credit" data-testid="howto-credit">
          Makoka, un gioco di <b>D. Mansetti</b>
          <small>© 2026 D. Mansetti. Tutti i diritti riservati.</small>
        </p>

        <div className="howto__cta">
          {onTutorial && (
            <button type="button" className="n-cta n-cta--gold" onClick={onTutorial} data-testid="howto-tutorial">
              <NIcon name="play" size={22} />
              Partita guidata
            </button>
          )}
          <button type="button" className={onTutorial ? 'n-btn' : 'n-cta'} onClick={onClose} data-testid="incastro-help-close">
            Ho capito
          </button>
        </div>
      </div>
    </Sheet>
  );
}
