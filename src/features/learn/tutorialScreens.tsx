/**
 * Le schermate di «Come si gioca»: 6 schede e un riepilogo (18 schermate) allineate al regolamento ufficiale. Dove si impara facendo,
 * il palco è la partita vera (`Board`): stesso totem, stessi gesti, stesse animazioni; «Avanti» si accende solo dopo la mossa.
 * Le altre spiegano a parole sulla scena. L'indice è `Main`.
 */
import { useCallback, useState, type CSSProperties, type ReactNode } from 'react';
import { EffectMedal } from '../../components/EffectIcon';
import { ANIMAL_NAMES_IT, totemFor, withArticle } from '../../domain/model/constants';
import type { IState } from '../../domain/interlock/model';
import { openingLeft } from '../../domain/interlock/sleep';
import { Board, Scene, classicStart, officialStart, openingStart } from './TutorialBoard';
import { CREAM, Frame, GOLD, INK, LILITA, type Choice } from './TutorialFrame';
import { Go } from './TutorialGo';
import type { ScreenId } from './tutorialOrder';

const ORDER5 = totemFor(5);
const nameAt = (pos: number) => ANIMAL_NAMES_IT[ORDER5[pos]];
const the = (pos: number) => withArticle(nameAt(pos));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Che cosa ha fatto l'ultima mossa (per i messaggi in verde). */
const lastMove = (s: IState) => s.log.at(-1)!;

// ───────────────────────────── indice ─────────────────────────────

const INDEX: { n: string; to: ScreenId; title: string; sub: string }[] = [
  { n: '1', to: 'Scheda1-Intro', title: 'Introduzione', sub: 'Il totem, le teste e le direzioni' },
  { n: '2', to: 'Scheda2-Scopo', title: 'Scopo del gioco', sub: 'Come si vince: allineamenti e MAKOKA' },
  { n: '3', to: 'Scheda3-Gira', title: 'Ruotare gli animali', sub: 'Il cerchio, i gruppi, la base' },
  { n: '4', to: 'Scheda4-Regole', title: 'Il Volo', sub: 'Chi vola, dove e quando' },
  { n: '5', to: 'Scheda5-Lune', title: 'Fasi di gioco', sub: 'Apertura, partita, Tre Lune' },
  { n: '6', to: 'Scheda6-Magie', title: 'Le Magie', sub: 'Regole, Sonno e Rabbia' },
  { n: '★', to: 'Riepilogo', title: 'Riepilogo', sub: 'Le sei carte per ripassare' },
];

function Index() {
  const row: CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 18, background: 'rgba(10,26,32,.72)', border: '1.5px solid rgba(255,236,200,.16)', color: CREAM, textDecoration: 'none' };
  return (
    <div style={{ position: 'relative', width: 390, height: 844, overflow: 'hidden', background: 'radial-gradient(120% 60% at 50% 0%, #17306a, #0b1b3d 55%, #061014)', color: CREAM, fontFamily: 'Nunito, sans-serif', fontWeight: 700 }}>
      <div style={{ padding: '22px 16px 0' }}>
        <h1 style={{ margin: 0, font: `400 34px/1.05 ${LILITA}`, color: GOLD, textShadow: `0 3px 0 ${INK}` }}>Come si gioca</h1>
        <p style={{ margin: '6px 0 0', fontSize: 15, color: 'rgba(251,241,220,.8)' }}>Il regolamento di Makoka in 6 schede e un riepilogo, da leggere in ordine. Provi tu ogni mossa, sul totem vero.</p>
      </div>
      <ol style={{ listStyle: 'none', margin: '14px 0 0', padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {INDEX.map((r) => (
          <li key={r.to}>
            <Go to={r.to} style={row}>
              <span style={{ width: 38, height: 38, flex: 'none', borderRadius: '50%', display: 'grid', placeItems: 'center', background: GOLD, color: INK, border: `2.5px solid ${INK}`, font: `400 19px ${LILITA}` }}>{r.n}</span>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1, minWidth: 0 }}>
                <b style={{ font: `400 19px/1.1 ${LILITA}` }}>{r.title}</b>
                <span style={{ fontSize: 13, color: 'rgba(251,241,220,.72)' }}>{r.sub}</span>
              </span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(251,241,220,.6)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
            </Go>
          </li>
        ))}
      </ol>
      <div style={{ position: 'absolute', left: 16, right: 16, bottom: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Go to="Scheda1-Intro" style={{ minHeight: 58, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 20, border: `3px solid ${INK}`, background: GOLD, color: INK, font: `400 22px ${LILITA}`, boxShadow: `0 5px 0 ${INK}` }}>Inizia dalla scheda 1</Go>
        <Go to="__rules" style={{ textAlign: 'center', color: CREAM, fontSize: 14, fontWeight: 800 }}>Regolamento completo</Go>
      </div>
    </div>
  );
}

// ───────────────────────────── schermate di sola lettura ─────────────────────────────

type Read = { id: ScreenId; scheda: string; name: string; title: string; body?: ReactNode; list?: ReactNode[]; nextTo?: ScreenId | '__start'; nextLabel?: string; stage?: ReactNode };
function Reading({ stage, ...r }: Read) {
  return <Frame {...r} stage={stage ?? <Scene />} canNext />;
}

const S1 = 'Scheda 1 di 6';
const S2 = 'Scheda 2 di 6';
const S3 = 'Scheda 3 di 6';
const S4 = 'Scheda 4 di 6';
const S5 = 'Scheda 5 di 6';
const S6 = 'Scheda 6 di 6';

const Intro = () => (
  <Reading id="Scheda1-Intro" scheda={S1} name="Introduzione" title="Il totem ha perso il suo potere" body={<>Siete sciamani. Il totem ha perso il suo potere protettivo e tocca a voi riattivarlo: accendete il <b>fuoco sacro</b> e ruotate le teste del totem fino al <b>MAKOKA</b>, l’allineamento completo.</>} />
);
const Totem = () => (
  <Reading id="Scheda1-Totem" scheda={S1} name="Introduzione" title="Il totem" body={<>Il totem è una colonna di teste di animali. Dal basso verso l’alto: <b>Orso, Bisonte, Lupo, Puma, Gufo e Aquila</b>. Si gioca con 4, 5 o 6 teste: con meno teste si tolgono quelle in basso, quindi in cima ci sono sempre il Gufo e l’Aquila.</>} />
);
const VoloRegole = () => (
  <Reading
    id="Scheda4-Regole"
    scheda={S4}
    name="Il Volo"
    title="Chi può volare"
    body="Al tuo turno, invece di ruotare, puoi far volare un uccello. Cinque regole:"
    list={['Si vola solo dopo l’apertura.', 'Volano solo l’Aquila e il Gufo, e solo se non sono allineati con una testa vicina.', 'Si vola solo verso il basso, nel posto che vuoi.', 'Mai al posto dell’altro uccello, ma si può scavalcarlo.', 'Le teste in mezzo salgono di uno. Un uccello che dorme non vola.']}
  />
);
const LuneIntro = () => (
  <Reading id="Scheda5-Lune" scheda={S5} name="Fasi di gioco" title="Una partita si gioca a Lune" body={<>Ogni round si chiama <b>Luna</b> e ha due fasi: l’<b>apertura</b> e la <b>partita</b>. Chi vince due Lune vince la partita. Ogni Luna comincia con il totem nel suo ordine e le teste al Fuoco. La prima la comincia chi esce a sorte con una moneta; le altre, <b>chi ha perso la precedente</b>.</>} />
);
const MagieIntro = () => (
  <Reading
    id="Scheda6-Magie"
    scheda={S6}
    name="Le Magie"
    title="Sonno e Rabbia"
    body={<><b>3 Magie per tutta la partita</b>: sono i tre rombi accanto ai medaglioni. Dopo l’apertura, al posto di ruotare o di volare, puoi usarne una su una testa: il <b>Sonno</b> o la <b>Rabbia</b>.</>}
    stage={
      <>
        <Scene bottom={84} />
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 14, display: 'flex', justifyContent: 'center', gap: 22 }}>
          {(['sleep', 'rage'] as const).map((k) => (
            <span key={k} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px 6px 8px', borderRadius: 999, background: '#061014', border: '1.5px solid rgba(255,236,200,.25)', font: "900 14px 'Nunito', sans-serif" }}>
              <EffectMedal kind={k} size={40} />
              {k === 'sleep' ? 'Sonno' : 'Rabbia'}
            </span>
          ))}
        </div>
      </>
    }
  />
);
const MagieRegole = () => (
  <Reading
    id="Scheda6-Regole"
    scheda={S6}
    name="Le Magie"
    title="Le regole delle Magie"
    list={['Hai 3 Magie per tutta la partita: una usata non torna.', 'Si usano solo dopo l’apertura, al posto di una mossa.', 'Una Magia dura solo la mossa successiva dell’avversario, che in quella mossa non può usare Magie.', 'Ogni animale riceve al massimo una Magia per Luna, da chiunque.', 'Allo spareggio (1 a 1) ognuno riceve una Magia in più, fino a 3.']}
  />
);

const CARDS: [string, string][] = [
  ['Scopo', 'Fai l’ultima azione che porta tutte le teste a guardare il Fuoco: MAKOKA. Chi vince due Lune vince la partita.'],
  ['Apertura', 'Una testa sola, da 1 a 5 scatti, mai di nuovo sul Fuoco. Niente allineamenti, Voli o Magie. Finisce quando tutte le teste si sono mosse.'],
  ['Ruotare', 'Una testa o il suo gruppo, quanti scatti vuoi fino al primo allineamento. La base allineata al Fuoco è ferma.'],
  ['Volo', 'Aquila o Gufo, se non allineati, volano verso il basso dove vogliono, mai al posto dell’altro uccello. Le teste in mezzo salgono di uno.'],
  ['Magie', '3 per partita (+1 allo spareggio). Sonno: la testa non ruota e non vale per gli allineamenti. Rabbia: si sblocca e non si allinea. Una per animale per Luna.'],
  ['Chi comincia', 'La prima Luna a sorte; poi chi ha perso la Luna precedente.'],
];
const Riepilogo = () => (
  <Reading
    id="Riepilogo"
    scheda="Per ripassare"
    name="★ Riepilogo"
    title="Le sei carte"
    nextTo="__start"
    nextLabel="Iniziamo!"
    stage={
      <div style={{ padding: 12, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 9, alignContent: 'start', height: '100%', boxSizing: 'border-box', overflow: 'hidden', background: '#0b1b3d' }}>
        {CARDS.map(([t, x]) => (
          <div key={t} style={{ boxSizing: 'border-box', padding: '9px 11px', borderRadius: 14, background: 'rgba(20,36,76,.92)', border: '1px solid rgba(255,201,74,.35)' }}>
            <div style={{ font: `400 17px/1.1 ${LILITA}`, color: GOLD, marginBottom: 4 }}>{t}</div>
            <div style={{ fontSize: 11.5, lineHeight: 1.3, fontWeight: 700 }}>{x}</div>
          </div>
        ))}
      </div>
    }
  />
);

// ───────────────────────────── scheda 1: le direzioni ─────────────────────────────

function Direzioni() {
  const [k, setK] = useState(2);
  const [n, setN] = useState(0);
  const done = n > 0 && k === 0;
  const cx = 195;
  const cy = 215;
  const R = 112;
  const rot = () => {
    setK((k + 1) % 6);
    setN(n + 1);
  };
  const dot = (i: number): CSSProperties => {
    const t = (i * Math.PI) / 3;
    return { position: 'absolute', left: cx - R * Math.sin(t) - 16, top: cy + R * Math.cos(t) - 16, width: 32, height: 32, borderRadius: '50%', display: 'grid', placeItems: 'center', border: `2px solid ${INK}`, color: INK, fontWeight: 900, background: i === 0 ? '#ff8a2a' : i === k ? GOLD : 'rgba(251,241,220,.85)' };
  };
  return (
    <Frame
      id="Scheda1-Direzioni"
      scheda={S1}
      name="Introduzione"
      title="Le sei direzioni"
      body="Ogni testa guarda in 6 direzioni, come i lati di un esagono visto dall’alto. Solo una guarda il Fuoco. Passare da una direzione alla successiva è uno scatto."
      task="Porta la testa a guardare il Fuoco: uno scatto per volta"
      toast={done ? 'Il Fuoco! Sei scatti fanno un giro completo.' : undefined}
      fixed
      choices={[{ label: 'Ruota di uno scatto', onClick: rot, id: 'scatto' }]}
      canNext={done}
      stage={
        <div data-testid="dir-state" data-k={k} data-done={done ? '1' : '0'} style={{ position: 'absolute', inset: 0 }}>
          {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} style={dot(i)}>{i}</span>)}
          <span style={{ position: 'absolute', left: cx - 38, top: cy - 38, width: 76, height: 76, borderRadius: '50%', display: 'grid', placeItems: 'center', background: '#0b1b3d', border: `3px solid ${GOLD}`, color: GOLD, font: `400 18px ${LILITA}` }}>testa</span>
          <span className="tut-hand" style={{ position: 'absolute', left: cx - 3, top: cy, width: 6, height: R - 22, borderRadius: 3, background: '#ff8a2a', transformOrigin: '3px 0', transform: `rotate(${k * 60}deg)` }} />
          <span style={{ position: 'absolute', left: cx - 50, top: cy + R + 26, width: 100, textAlign: 'center', font: `400 22px ${LILITA}`, color: '#ff8a2a' }}>FUOCO</span>
        </div>
      }
    />
  );
}

// ───────────────────────────── schermate con la partita vera ─────────────────────────────

/** Il comune delle schermate con la partita: `done` si accende dopo la mossa giusta, `say` dice che cosa è successo. */
function useBoard() {
  const [msg, setMsg] = useState<string | undefined>();
  const [done, setDone] = useState(false);
  const [round, setRound] = useState(0);
  return { msg, setMsg, done, setDone, round, again: () => { setMsg(undefined); setDone(false); setRound((r) => r + 1); } };
}

// Scopo: all'Aquila mancano due scatti
function Scopo() {
  const b = useBoard();
  const start = classicStart([0, 0, 0, 0, 4]);
  const onMove = useCallback((s: IState) => {
    if (s.over) {
      b.setMsg('MAKOKA! Tutta la colonna guarda il fuoco sacro: chi fa l’ultima mossa vince.');
      b.setDone(true);
    } else b.setMsg('Ancora uno scatto: tocca di nuovo l’Aquila e finisci il lavoro.');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Frame
      id="Scheda2-Scopo"
      scheda={S2}
      name="Scopo del gioco"
      title="Vince chi allinea il totem"
      body="Vince chi compie l’ultima azione che allinea il totem davanti al fuoco sacro. Non importa chi ha preparato il lavoro: conta solo chi fa l’ultima mossa."
      task="All’Aquila mancano due scatti: toccala e ruotala"
      toast={b.msg}
      fixed
      canNext={b.done}
      onRetry={b.done ? b.again : undefined}
      stage={<Board key={b.round} start={start} hint={b.done ? null : 4} onMove={onMove} />}
    />
  );
}

// Gira: una testa, il cerchio, una pietra per scatto
function Gira() {
  const b = useBoard();
  const start = classicStart([0, 0, 2, 4, 1]); // vale solo alla prima volta: «Rivedi» rimonta la partita
  const onMove = useCallback((s: IState) => {
    const e = lastMove(s);
    const al = e.gluedAbove || e.gluedBelow;
    b.setMsg(`${cap(the(e.move.pos))} ruota di ${e.move.steps} ${e.move.steps === 1 ? 'scatto' : 'scatti'}${al ? ' e si allinea: la gemma tra le due teste si colora' : ''}.`);
    b.setDone(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Frame
      id="Scheda3-Gira"
      scheda={S3}
      name="Ruotare gli animali"
      title="Ruota quanto vuoi"
      body="Tocca una testa: si apre il cerchio degli spiriti, con una pietra per ogni scatto che puoi fare. Ti fermi al primo allineamento: oltre non si va."
      task="Tocca il Puma, scegli una pietra e conferma"
      toast={b.msg}
      fixed
      canNext={b.done}
      onRetry={b.done ? b.again : undefined}
      stage={<Board key={b.round} start={start} hint={b.done ? null : 2} onMove={onMove} />}
    />
  );
}

// Gruppi: Lupo, Puma e Gufo guardano da una parte sola
function Gruppi() {
  const b = useBoard();
  const start = classicStart([0, 2, 2, 2, 5]); // vale solo alla prima volta: «Rivedi» rimonta la partita
  const onMove = useCallback((s: IState) => {
    const e = lastMove(s);
    if (e.move.pos >= 1 && e.move.pos <= 3) {
      b.setMsg(`Lupo, Puma e Gufo hanno ruotato insieme di ${e.move.steps} ${e.move.steps === 1 ? 'scatto' : 'scatti'}, come un pezzo solo.`);
      b.setDone(true);
    } else b.setMsg('Quella era un’altra testa. Prova con Lupo, Puma o Gufo.');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Frame
      id="Scheda3-Gruppi"
      scheda={S3}
      name="Ruotare gli animali"
      title="Le teste allineate fanno un gruppo"
      body="Lupo, Puma e Gufo guardano dalla stessa parte: sono allineati e ruotano insieme, come un pezzo solo. Anche un gruppo si ferma al primo allineamento."
      task="Tocca una delle tre teste e ruota il gruppo"
      toast={b.msg}
      fixed
      canNext={b.done}
      onRetry={b.done ? b.again : undefined}
      stage={<Board key={b.round} start={start} hint={b.done ? null : 2} onMove={onMove} />}
    />
  );
}

// Base: Bisonte e Lupo guardano il Fuoco, fermi
function Base() {
  const b = useBoard();
  const [seen, setSeen] = useState<number[]>([]);
  const start = classicStart([0, 0, 3, 3, 1]); // vale solo alla prima volta: «Rivedi» rimonta la partita
  const onTap = useCallback((pos: number) => {
    if (pos > 1) return;
    setSeen((s) => (s.includes(pos) ? s : [...s, pos]));
  }, []);
  const both = seen.includes(0) && seen.includes(1);
  return (
    <Frame
      id="Scheda3-Base"
      scheda={S3}
      name="Ruotare gli animali"
      title="La base e il Fuoco"
      body="Quando la testa alla base guarda il Fuoco è allineata e non si muove più, e con lei le teste del suo gruppo. Qui Bisonte e Lupo guardano il Fuoco."
      task={`Prova a toccare il Lupo e il Bisonte (${seen.length} di 2)`}
      toast={both ? 'Fermi. Cambiano posto solo con un Volo (scheda 4) o si sbloccano con una Magia (scheda 6).' : undefined}
      fixed
      canNext={both}
      stage={<Board key={b.round} start={start} hint={both ? null : seen.includes(1) ? 0 : 1} onTap={onTap} />}
    />
  );
}

// Volo
function Volo() {
  const b = useBoard();
  const start = officialStart([0, 0, 2, 4, 1]); // vale solo alla prima volta: «Rivedi» rimonta la partita
  const onMove = useCallback((s: IState) => {
    const e = lastMove(s);
    if (e.move.steps === -4) {
      b.setMsg('Fatto: le teste sopra il nuovo posto salgono di uno. Si vola solo verso il basso.');
      b.setDone(true);
    } else b.setMsg('Era una rotazione. Per il Volo tocca l’Aquila e poi la sua icona.');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Frame
      id="Scheda4-Volo"
      scheda={S4}
      name="Il Volo"
      title="L’Aquila vola"
      body="L’Aquila non è allineata con il Gufo: può volare. Tocca l’Aquila, poi l’icona del Volo sopra la sua testa. Scegli il posto più in basso dove farla scendere e conferma."
      task="Tocca l’Aquila, l’icona del Volo, il posto e conferma"
      toast={b.msg}
      fixed
      canNext={b.done}
      onRetry={b.done ? b.again : undefined}
      stage={<Board key={b.round} start={start} hint={b.done ? null : 4} onMove={onMove} />}
    />
  );
}

// Apertura: ogni testa una volta
function Apertura() {
  const b = useBoard();
  const [left, setLeft] = useState(5);
  const start = openingStart(5);
  const onMove = useCallback((s: IState) => {
    const l = openingLeft(s);
    setLeft(l);
    const e = lastMove(s);
    b.setMsg(l === 0 ? 'Apertura finita: da qui le teste vicine che guardano dalla stessa parte si allineano.' : `${cap(the(e.move.pos))} ruota di ${e.move.steps} ${e.move.steps === 1 ? 'scatto' : 'scatti'}. Ne mancano ${l}.`);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const next = left > 0 ? 4 - (5 - left) : null; // la prima testa ancora ferma, dall'alto
  return (
    <Frame
      id="Scheda5-Fasi"
      scheda={S5}
      name="Fasi di gioco"
      title="1 · L’apertura"
      stepper={0}
      body="A turno ognuno ruota una testa sola, da 1 a 5 scatti, senza allineare niente. Una testa che ha lasciato il Fuoco non può tornarci. Niente Voli né Magie."
      task={`Muovi tutte e 5 le teste: ne mancano ${left}`}
      toast={b.msg}
      fixed
      canNext={left === 0}
      stage={<Board key="a" start={start} hint={next} onMove={onMove} />}
    />
  );
}

// Partita: una sola azione per turno
function Partita() {
  const b = useBoard();
  const start = officialStart([0, 0, 2, 4, 1]); // vale solo alla prima volta: «Rivedi» rimonta la partita
  const onMove = useCallback((s: IState) => {
    const e = lastMove(s);
    const m = e.move.steps;
    b.setMsg(`${m > 0 ? 'Hai ruotato una testa (scheda 3).' : m === -4 ? 'Hai fatto volare un uccello (scheda 4).' : 'Hai usato una Magia (scheda 6).'} Una sola azione per turno: ora tocca all’avversario.`);
    b.setDone(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Frame
      id="Scheda5-Fasi-Partita"
      scheda={S5}
      name="Fasi di gioco"
      title="2 · La partita"
      stepper={1}
      body="Finita l’apertura le teste vicine che guardano dalla stessa parte si allineano e ruotano insieme. A ogni turno fai una sola azione. Si continua finché qualcuno fa MAKOKA. Senza azioni possibili, salti il turno."
      task="È il tuo turno: ruota, vola o usa una Magia"
      toast={b.msg}
      fixed
      canNext={b.done}
      onRetry={b.done ? b.again : undefined}
      stage={<Board key={b.round} start={start} bar hint={b.done ? null : 2} onMove={onMove} />}
    />
  );
}

// Tre Lune: il punteggio
function TreLune() {
  const [a, setA] = useState(0);
  const [bb, setBb] = useState(0);
  const [toast, setToast] = useState<string | undefined>();
  const over = a === 2 || bb === 2;
  const win = (me: boolean) => {
    const na = a + (me ? 1 : 0);
    const nb = bb + (me ? 0 : 1);
    let t = me ? 'Hai vinto la Luna: la prossima la comincia l’avversario.' : 'Hai perso la Luna: comincia tu la prossima.';
    if (na === 1 && nb === 1) t = 'Siete 1 a 1: alla terza Luna ognuno riceve una Magia in più (massimo 3).';
    if (na === 2) t = 'Hai vinto la partita!';
    if (nb === 2) t = 'L’avversario ha vinto la partita.';
    setA(na);
    setBb(nb);
    setToast(t);
  };
  const choices: Choice[] = over
    ? [{ label: 'Rigioca', onClick: () => { setA(0); setBb(0); setToast(undefined); }, tone: 'no' }]
    : [{ label: 'Vinco la Luna', onClick: () => win(true), id: 'vinco' }, { label: 'Vince l’avversario', onClick: () => win(false), tone: 'no', id: 'perdo' }];
  const moon = (on: boolean) => <span style={{ width: 34, height: 34, borderRadius: '50%', border: `3px solid ${on ? INK : 'rgba(251,241,220,.4)'}`, background: on ? GOLD : 'transparent', display: 'inline-block' }} />;
  return (
    <Frame
      id="Scheda5-Fasi-Lune"
      scheda={S5}
      name="Fasi di gioco"
      title="3 · Tre Lune"
      stepper={2}
      body="Ogni Luna la vince chi fa MAKOKA; chi vince due Lune vince la partita. A ogni nuova Luna il totem torna nel suo ordine; le Magie usate non tornano."
      task="Gioca le Lune: chi la vince?"
      toast={toast}
      fixed
      choices={choices}
      canNext={over}
      stage={
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, background: 'radial-gradient(120% 80% at 50% 30%, #17306a, #0b1b3d)' }}>
          <div style={{ font: `400 64px/1 ${LILITA}`, color: GOLD }} aria-label={`${a} a ${bb}`}>{a} – {bb}</div>
          <div style={{ display: 'flex', gap: 28 }}>
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 900 }}>Tu<span style={{ display: 'flex', gap: 6 }}>{moon(a >= 1)}{moon(a >= 2)}</span></span>
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 900 }}>Avversario<span style={{ display: 'flex', gap: 6 }}>{moon(bb >= 1)}{moon(bb >= 2)}</span></span>
          </div>
          <div style={{ fontSize: 13, color: 'rgba(251,241,220,.8)' }}>{over ? 'Partita finita' : `Luna ${a + bb + 1} di 3`}</div>
        </div>
      }
    />
  );
}

// Sonno e Rabbia: il medaglione sul totem vero
function Magia({ kind }: { kind: 'sleep' | 'rage' }) {
  const sleep = kind === 'sleep';
  const b = useBoard();
  const start = officialStart(sleep ? [0, 0, 2, 4, 1] : [0, 0, 3, 3, 1]); // vale solo alla prima volta: «Rivedi» rimonta la partita
  const onMove = useCallback((s: IState) => {
    const e = lastMove(s);
    if (sleep ? e.move.steps === 0 : e.move.steps === -1) {
      b.setMsg(sleep ? `Zz: ${the(e.move.pos)} dorme per la mossa dell’avversario.` : `Grr: ${the(e.move.pos)} si sblocca di uno scatto.`);
      b.setDone(true);
    } else b.setMsg(`Non era ${sleep ? 'il Sonno' : 'la Rabbia'}: prendi il medaglione dalla barra e portalo su una testa.`);
  }, [sleep]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Frame
      id={sleep ? 'Scheda6-Magie-Sonno' : 'Scheda6-Magie-Rabbia'}
      scheda={S6}
      name="Le Magie"
      title={sleep ? 'Il Sonno' : 'La Rabbia'}
      body={
        b.done
          ? sleep
            ? 'La testa che dorme non ruota e non vale per gli allineamenti: la testa sopra può ruotare libera, fino a 5 scatti. Se l’avversario completa il totem mentre una testa dorme, la Luna la vince chi l’ha addormentata.'
            : 'La Rabbia sblocca una testa allineata: ruota da sola di uno scatto e per la mossa dell’avversario non può allinearsi. Non si può far arrabbiare una testa che, ruotando di uno scatto, si allineerebbe.'
          : sleep
            ? 'Trascina il medaglione del Sonno dalla tua barra fino a una testa e lascialo lì (o toccalo e poi tocca la testa). Fuori dal totem la Magia è annullata e non la perdi.'
            : 'Si usa come il Sonno: trascina il medaglione della Rabbia su una testa allineata (qui Puma e Gufo guardano dalla stessa parte).'
      }
      task={sleep ? 'Porta il medaglione del Sonno sul Puma' : 'Porta il medaglione della Rabbia sul Puma'}
      toast={b.msg}
      fixed
      canNext={b.done}
      onRetry={b.done ? b.again : undefined}
      stage={<Board key={b.round} start={start} bar hint={null} onMove={onMove} />}
    />
  );
}

export const SCREENS: Record<ScreenId, () => ReactNode> = {
  Main: () => <Index />,
  'Scheda1-Intro': () => <Intro />,
  'Scheda1-Totem': () => <Totem />,
  'Scheda1-Direzioni': () => <Direzioni key="d" />,
  'Scheda2-Scopo': () => <Scopo key="s" />,
  'Scheda3-Gira': () => <Gira key="g" />,
  'Scheda3-Gruppi': () => <Gruppi key="gr" />,
  'Scheda3-Base': () => <Base key="b" />,
  'Scheda4-Regole': () => <VoloRegole />,
  'Scheda4-Volo': () => <Volo key="v" />,
  'Scheda5-Lune': () => <LuneIntro />,
  'Scheda5-Fasi': () => <Apertura key="a" />,
  'Scheda5-Fasi-Partita': () => <Partita key="p" />,
  'Scheda5-Fasi-Lune': () => <TreLune key="l" />,
  'Scheda6-Magie': () => <MagieIntro />,
  'Scheda6-Regole': () => <MagieRegole />,
  'Scheda6-Magie-Sonno': () => <Magia key="s" kind="sleep" />,
  'Scheda6-Magie-Rabbia': () => <Magia key="r" kind="rage" />,
  Riepilogo: () => <Riepilogo />,
};
