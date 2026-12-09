/**
 * Le schermate di «Come si gioca» in cui l'utente fa qualcosa (imparo giocando), più l'indice e il riepilogo. Le altre schermate,
 * statiche, sono in `tutorialScreens.tsx`; la mappa completa è in `tutorialMap.ts`.
 * «Avanti» si accende solo dopo che l'utente ha fatto la mossa che la scheda chiede.
 */
import { useContext, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { EffectMedal } from '../../components/EffectIcon';
import { CalloutBox, CREAM, Frame, GOLD, INK, LILITA, Spot, type Choice } from './TutorialFrame';
import { Go, TutorialNav } from './TutorialGo';
import { IMG } from './tutorialImages';
import type { ScreenId } from './tutorialOrder';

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
        <p style={{ margin: '6px 0 0', fontSize: 15, color: 'rgba(251,241,220,.8)' }}>Il regolamento di Makoka in 6 schede e un riepilogo, da leggere in ordine. Provi tu ogni mossa.</p>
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

// ───────────────────────────── scheda 1 ─────────────────────────────

const S1 = 'Scheda 1 di 6';

function Totem() {
  return (
    <Frame
      id="Scheda1-Totem"
      scheda={S1}
      name="Introduzione"
      title="Il totem"
      img={IMG.introHome}
      body={<>Il totem è una colonna di teste di animali. Dal basso verso l’alto: <b>Orso, Bisonte, Lupo, Puma, Gufo e Aquila</b>. Si gioca con 4, 5 o 6 teste: con meno teste si tolgono quelle in basso, quindi in cima ci sono sempre il Gufo e l’Aquila.</>}
      callouts={[{ x: 270, y: 330, w: 112, text: 'In cima: Aquila e Gufo, sempre' }, { x: 10, y: 560, w: 116, text: 'Alla base: l’Orso (6 teste) o il Bisonte (5)' }]}
      canNext
    />
  );
}

function Direzioni() {
  const [k, setK] = useState(2);
  const [n, setN] = useState(0);
  const [done, setDone] = useState(false);
  const cx = 195;
  const cy = 430;
  const R = 118;
  const rot = () => {
    const nk = (k + 1) % 6;
    setK(nk);
    setN(n + 1);
    if (nk === 0) setDone(true);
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
      task={done ? undefined : 'Porta la testa a guardare il Fuoco: uno scatto per volta'}
      toast={done ? 'Il Fuoco! Sei scatti fanno un giro completo.' : n ? `Scatto ${n}` : undefined}
      choices={[{ label: 'Ruota di uno scatto', onClick: rot, id: 'scatto' }]}
      canNext={done}
    >
      <div data-testid="dir-state" data-k={k} data-done={done ? '1' : '0'} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} style={dot(i)}>{i}</span>)}
        <span style={{ position: 'absolute', left: cx - 38, top: cy - 38, width: 76, height: 76, borderRadius: '50%', display: 'grid', placeItems: 'center', background: '#0b1b3d', border: `3px solid ${GOLD}`, color: GOLD, font: `400 18px ${LILITA}` }}>testa</span>
        <span style={{ position: 'absolute', left: cx - 3, top: cy, width: 6, height: R - 22, borderRadius: 3, background: '#ff8a2a', transformOrigin: '3px 0', transform: `rotate(${k * 60}deg)`, transition: 'transform .25s' }} />
        <span style={{ position: 'absolute', left: cx - 50, top: cy + R + 26, width: 100, textAlign: 'center', font: `400 22px ${LILITA}`, color: '#ff8a2a' }}>FUOCO</span>
      </div>
    </Frame>
  );
}

// ───────────────────────────── scheda 2 ─────────────────────────────

function Scopo() {
  const nav = useContext(TutorialNav);
  const go = () => nav('Scheda2-Scopo-Makoka');
  return (
    <Frame
      id="Scheda2-Scopo"
      scheda="Scheda 2 di 6"
      name="Scopo del gioco"
      title="Vince chi allinea il totem"
      img={IMG.scopoPrima}
      body="Vince chi compie l’ultima azione che allinea il totem davanti al fuoco sacro. Non importa chi ha preparato il lavoro: conta solo chi fa l’ultima mossa."
      task="Al Puma manca uno scatto: toccalo e ruotalo"
      callouts={[
        { x: 8, y: 330, w: 100, text: 'Il Puma guarda da un’altra parte' },
        { x: 276, y: 372, w: 108, text: 'Allineate: guardano dalla stessa parte, la gemma si colora' },
        { x: 284, y: 480, w: 100, text: 'La base guarda il Fuoco' },
      ]}
      choices={[{ label: 'Ruota il Puma', onClick: go, id: 'ruota-puma' }]}
    >
      <Spot x={195} y={278} w={160} h={84} label="Ruota il Puma" onClick={go} pulse />
    </Frame>
  );
}

// ───────────────────────────── scheda 3 ─────────────────────────────

const S3 = 'Scheda 3 di 6';
const STONES: [number, number][] = [[63, 372], [195, 348], [325, 372], [322, 425]];

function Gira() {
  const nav = useContext(TutorialNav);
  const [s, setS] = useState(0);
  const [toast, setToast] = useState<string | undefined>();
  const fatto = () => nav('Scheda3-Gira-Fatto');
  if (s === 0) {
    return (
      <Frame id="Scheda3-Gira" scheda={S3} name="Ruotare gli animali" title="Ruota quanto vuoi" img={IMG.scopoPrima} body="Tocca una testa: si apre il cerchio degli spiriti, con una pietra per ogni scatto che puoi fare." task="Tocca il Puma">
        <Spot x={195} y={278} w={160} h={84} label="Puma" onClick={() => setS(1)} pulse />
      </Frame>
    );
  }
  if (s === 1) {
    return (
      <Frame id="Scheda3-Gira" scheda={S3} name="Ruotare gli animali" title="Una pietra per scatto" img={IMG.ruotaPietra} body="Puoi ruotare di quanti scatti vuoi, ma ti fermi al primo allineamento: oltre la pietra che brilla non si va." task="Scegli la pietra 4 (brilla ▲)" toast={toast}>
        {STONES.map(([x, y], i) => (
          <Spot key={i} x={x} y={y} w={56} label={`Pietra ${i + 1}`} id={`stone-${i + 1}`} pulse={i === 3} onClick={() => (i === 3 ? setS(2) : setToast(`Con ${i + 1} scatti il Puma non si allinea ancora: puoi arrivare fino a 4.`))} />
        ))}
      </Frame>
    );
  }
  return (
    <Frame id="Scheda3-Gira" scheda={S3} name="Ruotare gli animali" title="Si allinea al Gufo sopra" img={IMG.ruotaPietra} body="La pietra 4 è scelta e brilla. Conferma col pulsante, oppure tocca due volte la stessa pietra." task="Premi «Ruota di 4»" choices={[{ label: 'Ruota di 4', onClick: fatto, id: 'ruota-4' }]}>
      <Spot x={322} y={425} w={56} label="Pietra 4, di nuovo" id="stone-4-ok" onClick={fatto} />
    </Frame>
  );
}

function Gruppi() {
  const [s, setS] = useState(0);
  const [toast, setToast] = useState<string | undefined>();
  const P: [number, number][] = [[58, 440], [96, 520], [294, 520], [332, 440]];
  if (s === 0) {
    return (
      <Frame id="Scheda3-Gruppi" scheda={S3} name="Ruotare gli animali" title="Le teste allineate fanno un gruppo" img={IMG.ruotaFatto} body="Puma e Gufo sono allineati: ruotano insieme, come un pezzo solo. Le teste sopra che non sono allineate restano ferme." task="Tocca il Puma">
        <Spot x={195} y={363} w={170} h={84} label="Puma" onClick={() => setS(1)} pulse />
      </Frame>
    );
  }
  if (s === 1) {
    return (
      <Frame id="Scheda3-Gruppi" scheda={S3} name="Ruotare gli animali" title="Il cerchio vale per tutti e due" img={IMG.ruotaFatto} body="Sotto il totem compare «Ruotano insieme». Anche un gruppo si ferma al primo allineamento: alla pietra 4 si allineerebbe con l’Aquila." task="Scegli la pietra 4" toast={toast}>
        {P.map(([x, y], i) => (
          <Spot key={i} x={x} y={y} w={44} label={`Pietra ${i + 1}`} id={`stone-${i + 1}`} stone pulse={i === 3} onClick={() => (i === 3 ? setS(2) : setToast(`Il gruppo ruota intero, ma con ${i + 1} non si allinea ancora: prova la 4.`))}>{i + 1}</Spot>
        ))}
        <CalloutBox x={120} y={600} w={150} style={{ textAlign: 'center' }}>Ruotano insieme</CalloutBox>
      </Frame>
    );
  }
  return (
    <Frame id="Scheda3-Gruppi" scheda={S3} name="Ruotare gli animali" title="Un gruppo più grande" img={IMG.ruotaFatto} body="Puma, Gufo e Aquila ora guardano dalla stessa parte e formano un unico gruppo di tre teste." choices={[{ label: 'Rivedi', onClick: () => setS(0), tone: 'no' }]} canNext>
      <span style={{ position: 'absolute', left: 96, top: 168, width: 198, height: 318, boxSizing: 'border-box', border: `3px dashed ${GOLD}`, background: 'rgba(255,201,74,.08)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', fontWeight: 900, color: GOLD, borderRadius: 12 }}>Gruppo di tre teste</span>
    </Frame>
  );
}

function Base() {
  const [l, setL] = useState(false);
  const [b, setB] = useState(false);
  const [toast, setToast] = useState<string | undefined>();
  const done = l && b;
  return (
    <Frame
      id="Scheda3-Base"
      scheda={S3}
      name="Ruotare gli animali"
      title="La base e il Fuoco"
      img={IMG.scopoPrima}
      body="Quando la testa alla base guarda il Fuoco è allineata e non si muove più, e con lei le teste del suo gruppo. Qui Bisonte e Lupo guardano il Fuoco."
      task={done ? undefined : 'Prova a ruotare il Lupo e il Bisonte'}
      toast={done ? 'Cambiano posto solo con un Volo (scheda 4) o si sbloccano con una Magia (scheda 6).' : toast}
      canNext={done}
    >
      <Spot x={195} y={278} w={160} h={80} label="Puma" onClick={() => setToast('Il Puma non è fermo sul Fuoco: lui si può ruotare.')} />
      <Spot x={195} y={370} w={160} h={66} label="Lupo" id="lupo" pulse={!l} onClick={() => { setL(true); setToast('Il Lupo non si muove: guarda il Fuoco insieme alla base.'); }} />
      <Spot x={195} y={446} w={160} h={60} label="Bisonte" id="bisonte" pulse={!b} onClick={() => { setB(true); setToast('Il Bisonte è alla base e guarda il Fuoco: fermo.'); }} />
      {l && <CalloutBox x={274} y={352} w={70} style={{ textAlign: 'center' }}>Fermo</CalloutBox>}
      {b && <CalloutBox x={274} y={430} w={70} style={{ textAlign: 'center' }}>Fermo</CalloutBox>}
    </Frame>
  );
}

// ───────────────────────────── domande sì/no ─────────────────────────────

type Q = { t: string; yes: boolean; why: string };

function Quiz({ id, scheda, name, title, img, qs, doneTitle, doneBody }: { id: ScreenId; scheda: string; name: string; title: string; img: string; qs: Q[]; doneTitle: string; doneBody: string }) {
  const [q, setQ] = useState(0);
  const [a, setA] = useState<'ok' | 'ko' | null>(null);
  if (q >= qs.length) {
    return <Frame id={id} scheda={scheda} name={name} title={doneTitle} body={doneBody} img={img} dim={0.5} choices={[{ label: 'Rifai la prova', onClick: () => { setQ(0); setA(null); }, tone: 'no' }]} canNext />;
  }
  const cur = qs[q];
  const choices: Choice[] =
    a === 'ok'
      ? [{ label: 'Continua', onClick: () => { setQ(q + 1); setA(null); }, id: 'continua' }]
      : [
          { label: 'Sì', onClick: () => setA(cur.yes ? 'ok' : 'ko'), id: 'si' },
          { label: 'No', onClick: () => setA(cur.yes ? 'ko' : 'ok'), tone: 'no', id: 'no' },
        ];
  return (
    <Frame
      id={id}
      scheda={scheda}
      name={name}
      title={`${title} (${q + 1}/${qs.length})`}
      body={cur.t}
      img={img}
      dim={0.5}
      task={a === 'ok' ? undefined : 'Sì o no?'}
      toast={a === 'ok' ? `Giusto. ${cur.why}` : a === 'ko' ? `Non proprio. ${cur.why}` : undefined}
      choices={choices}
      canNext={false}
    />
  );
}

const QUIZ_VOLO: Q[] = [
  { t: 'Siamo dopo l’apertura. L’Aquila non è allineata con nessuna testa vicina. Può volare?', yes: true, why: 'Dopo l’apertura un uccello non allineato può volare verso il basso.' },
  { t: 'Siamo ancora in apertura. L’Aquila può volare?', yes: false, why: 'Si vola solo dopo l’apertura.' },
  { t: 'Il Gufo è allineato con il Puma. Può volare?', yes: false, why: 'Un uccello può volare solo se non è allineato con nessuna testa vicina.' },
  { t: 'L’Aquila vuole volare più in basso del Gufo, scavalcandolo. Si può?', yes: true, why: 'Non può prendere il posto dell’altro uccello, ma può scavalcarlo.' },
];
const QUIZ_MAGIE: Q[] = [
  { t: 'Dopo l’apertura, al posto di ruotare, puoi usare una Magia?', yes: true, why: 'Le Magie si usano solo dopo l’apertura, al posto della mossa.' },
  { t: 'Hai usato una Magia nella Luna 1. Nella Luna 2 ti è tornata?', yes: false, why: 'Una Magia usata non torna: ne hai 3 per tutta la partita.' },
  { t: 'Hai addormentato il Puma. Nella sua mossa l’avversario può usare una Magia?', yes: false, why: 'Una Magia dura la mossa successiva dell’avversario, che in quella mossa non può usare Magie.' },
  { t: 'Il Puma è già stato addormentato in questa Luna. L’avversario può arrabbiarlo?', yes: false, why: 'Ogni animale riceve al massimo una Magia per Luna, da chiunque.' },
];

// ───────────────────────────── scheda 5 ─────────────────────────────

const S5 = 'Scheda 5 di 6';

function LuneIntro() {
  return (
    <Frame
      id="Scheda5-Lune"
      scheda={S5}
      name="Fasi di gioco"
      title="Una partita si gioca a Lune"
      img={IMG.fasiApertura}
      dim={0.7}
      body={<>Ogni round si chiama <b>Luna</b> e ha due fasi: l’<b>apertura</b> e la <b>partita</b>. Chi vince due Lune vince la partita. Ogni Luna comincia con il totem nel suo ordine e le teste al Fuoco. La prima la comincia chi esce a sorte con una moneta; le altre, <b>chi ha perso la precedente</b>.</>}
      canNext
    />
  );
}

const HEADS = ['Aquila', 'Gufo', 'Puma', 'Lupo', 'Bisonte'];

function Apertura() {
  const [m, setM] = useState<Record<string, boolean>>({});
  const [n, setN] = useState(0);
  const [toast, setToast] = useState<string | undefined>();
  const cnt = HEADS.filter((h) => m[h]).length;
  const move = (h: string) => {
    const nm = { ...m, [h]: true };
    setM(nm);
    setN(n + 1);
    setToast(Object.keys(nm).length === HEADS.length ? 'Tutte le teste si sono mosse: l’apertura è finita. Da qui le teste vicine che guardano dalla stessa parte si allineano.' : `${h} ruota di 1–5 scatti. Ora tocca ${n % 2 === 0 ? 'all’avversario' : 'a te'}.`);
  };
  return (
    <Frame
      id="Scheda5-Fasi"
      scheda={S5}
      name="Fasi di gioco"
      title="1 · L’apertura"
      stepper={0}
      img={IMG.fasiApertura}
      dim={0.7}
      body="A turno ognuno ruota una testa sola, da 1 a 5 scatti, senza allineare niente. Una testa che ha lasciato il Fuoco non può tornarci. Niente Voli né Magie."
      task={cnt < HEADS.length ? 'Muovi tutte e 5 le teste (un pallino per testa)' : undefined}
      toast={toast}
      choices={HEADS.map((h) => ({ label: `${m[h] ? '●' : '○'} ${h}`, onClick: () => move(h), tone: m[h] ? 'on' : '', id: h }))}
      canNext={cnt === HEADS.length}
    />
  );
}

function Partita() {
  const [u, setU] = useState('');
  const [toast, setToast] = useState<string | undefined>();
  const T: Record<string, string> = { Ruota: 'Hai ruotato una testa o un gruppo (scheda 3).', Vola: 'Hai fatto volare un uccello (scheda 4).', Magia: 'Hai usato una Magia (scheda 6).' };
  const pick = (a: string) => {
    if (u) return setToast('Una sola azione per turno: ora tocca all’avversario.');
    setU(a);
    setToast(`${T[a]} Ora tocca all’avversario.`);
  };
  return (
    <Frame
      id="Scheda5-Fasi-Partita"
      scheda={S5}
      name="Fasi di gioco"
      title="2 · La partita"
      stepper={1}
      img={IMG.fasiPartita}
      dim={0.7}
      body="Finita l’apertura le teste vicine che guardano dalla stessa parte si allineano e ruotano insieme. A ogni turno fai una sola azione. Si continua finché qualcuno fa MAKOKA e vince la Luna. Senza azioni possibili, salti il turno."
      task={u ? undefined : 'È il tuo turno: scegli la tua azione'}
      toast={toast}
      choices={['Ruota', 'Vola', 'Magia'].map((a) => ({ label: a, onClick: () => pick(a), tone: u === a ? 'on' : u ? 'no' : '', id: a }))}
      canNext={!!u}
    />
  );
}

function TreLune() {
  const [a, setA] = useState(0);
  const [b, setB] = useState(0);
  const [toast, setToast] = useState<string | undefined>();
  const over = a === 2 || b === 2;
  const win = (me: boolean) => {
    const na = a + (me ? 1 : 0);
    const nb = b + (me ? 0 : 1);
    let t = me ? 'Hai vinto la Luna: la prossima la comincia l’avversario.' : 'Hai perso la Luna: comincia tu la prossima.';
    if (na === 1 && nb === 1) t = 'Siete 1 a 1: alla terza Luna ognuno riceve una Magia in più (massimo 3).';
    if (na === 2) t = 'Hai vinto la partita!';
    if (nb === 2) t = 'L’avversario ha vinto la partita.';
    setA(na);
    setB(nb);
    setToast(t);
  };
  const choices: Choice[] = over
    ? [{ label: 'Rigioca', onClick: () => { setA(0); setB(0); setToast(undefined); }, tone: 'no' }]
    : [{ label: 'Vinco la Luna', onClick: () => win(true), id: 'vinco' }, { label: 'Vince l’avversario', onClick: () => win(false), tone: 'no', id: 'perdo' }];
  return (
    <Frame
      id="Scheda5-Fasi-Lune"
      scheda={S5}
      name="Fasi di gioco"
      title={`3 · Tre Lune — ${a} a ${b}`}
      stepper={2}
      img={IMG.fasiLune}
      dim={0.7}
      body="Ogni Luna la vince chi fa MAKOKA; chi vince due Lune vince la partita. A ogni nuova Luna il totem torna nel suo ordine; le Magie usate non tornano."
      task={over ? undefined : 'Gioca le Lune: chi la vince?'}
      toast={toast}
      choices={choices}
      canNext={over}
    />
  );
}

// ───────────────────────────── scheda 6: Sonno e Rabbia ─────────────────────────────

const S6 = 'Scheda 6 di 6';

/** Il medaglione si trascina sulla testa (o si tocca il medaglione e poi la testa). Fuori dal totem la Magia è annullata e non si perde. */
function Medal({ kind }: { kind: 'sleep' | 'rage' }) {
  const nav = useContext(TutorialNav);
  const [step, setStep] = useState<'take' | 'put' | 'done'>('take');
  const [toast, setToast] = useState<string | undefined>();
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const st = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const sleep = kind === 'sleep';
  const home: [number, number] = sleep ? [270, 787] : [322, 787];
  const PUMA = { x: 195, y: 385, w: 150, h: 100 };
  const success = () => (sleep ? nav('Scheda6-Magie-Dorme') : setStep('done'));
  const cancel = () => { setStep('take'); setToast('Magia annullata: non la perdi.'); };

  const local = (e: PointerEvent<HTMLElement>) => {
    const root = (e.currentTarget.closest('[data-frame]') as HTMLElement).getBoundingClientRect();
    const sc = root.width / 390;
    return { x: (e.clientX - root.left) / sc, y: (e.clientY - root.top) / sc };
  };
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    st.current = { x: e.clientX, y: e.clientY, moved: false };
    setDrag(local(e));
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    if (!st.current) return;
    if (Math.hypot(e.clientX - st.current.x, e.clientY - st.current.y) > 8) st.current.moved = true;
    setDrag(local(e));
  };
  const up = (e: PointerEvent<HTMLButtonElement>) => {
    const s = st.current;
    st.current = null;
    setDrag(null);
    if (!s) return;
    if (!s.moved) return setStep('put');
    const p = local(e);
    if (Math.abs(p.x - PUMA.x) < PUMA.w / 2 && Math.abs(p.y - PUMA.y) < PUMA.h / 2) return success();
    if (p.x < 100 || p.x > 290 || p.y > 700) return cancel();
    setToast('Lascialo sulla testa del Puma.');
  };

  const title = sleep ? (step === 'put' ? 'Lascialo sul Puma' : 'Il Sonno') : step === 'done' ? 'Grr!' : step === 'put' ? 'Su quale testa?' : 'La Rabbia';
  const body =
    step === 'take'
      ? sleep ? 'Trascina il medaglione del Sonno dalla tua barra fino alla testa, poi lascialo lì. Oppure toccalo e poi tocca la testa.' : 'Si usa come il Sonno, con il medaglione della Rabbia: trascinalo sulla testa, o toccalo e poi tocca la testa.'
      : step === 'put'
        ? sleep ? 'Il riquadro dice cosa farà. Lascialo fuori dal totem per annullare.' : 'La Rabbia sblocca una testa allineata: ruota da sola di uno scatto. Se non è allineata, resta dov’è.'
        : 'Il Puma si è sbloccato di uno scatto e il legame si scioglie. Per la mossa dell’avversario non può allinearsi con nessuno.';
  const task = step === 'take' ? (sleep ? 'Prendi il medaglione del Sonno' : 'Prendi il medaglione della Rabbia') : step === 'put' ? 'Lascia il medaglione sul Puma' : undefined;
  const img = step === 'done' ? IMG.magieRabbia : sleep && step === 'put' ? IMG.magieSonno : IMG.magie;
  return (
    <Frame
      id={sleep ? 'Scheda6-Magie-Sonno' : 'Scheda6-Magie-Rabbia'}
      scheda={S6}
      name="Le Magie"
      title={title}
      body={body}
      img={img}
      task={task}
      toast={step === 'done' ? 'Non si può far arrabbiare una testa che, ruotando di uno scatto, si allineerebbe. Se per la Rabbia l’avversario resta senza mosse, perde la Luna.' : toast}
      noBar={step !== 'done'}
      canNext={step === 'done' ? true : undefined}
      choices={step === 'done' ? [{ label: 'Rivedi', onClick: () => setStep('take'), tone: 'no' }] : undefined}
    >
      {step === 'take' && (
        <button type="button" className="tut-go tut-go--spot" data-spot={`medal-${kind}`} aria-label={sleep ? 'Medaglione del Sonno' : 'Medaglione della Rabbia'} onPointerDown={down} onPointerMove={move} onPointerUp={up} style={{ position: 'absolute', left: home[0] - 32, top: home[1] - 32, width: 64, height: 64, borderRadius: '50%', boxShadow: `0 0 0 3px ${GOLD}, 0 0 22px rgba(255,201,74,.9)`, touchAction: 'none' }} />
      )}
      {step === 'put' && (
        <>
          <Spot x={PUMA.x} y={PUMA.y} w={PUMA.w} h={PUMA.h} label="Puma" id="puma" pulse onClick={success} />
          <Spot x={45} y={520} w={90} h={300} label="Fuori dal totem" id="fuori" onClick={cancel} />
          {!sleep && <CalloutBox x={20} y={640} w={350}>Rabbia al Puma: si sblocca di uno scatto e per la mossa dell’avversario non può allinearsi con nessuno.</CalloutBox>}
        </>
      )}
      {drag && (
        <span aria-hidden="true" style={{ position: 'absolute', left: drag.x - 28, top: drag.y - 28, pointerEvents: 'none', zIndex: 5 }}>
          <EffectMedal kind={kind} size={56} />
        </span>
      )}
    </Frame>
  );
}

// ───────────────────────────── riepilogo ─────────────────────────────

const CARDS: [string, string][] = [
  ['Scopo', 'Fai l’ultima azione che porta tutte le teste a guardare il Fuoco: MAKOKA. Chi vince due Lune vince la partita.'],
  ['Apertura', 'Una testa sola, da 1 a 5 scatti, mai di nuovo sul Fuoco. Niente allineamenti, Voli o Magie. Finisce quando tutte le teste si sono mosse.'],
  ['Ruotare', 'Una testa o il suo gruppo, quanti scatti vuoi fino al primo allineamento. La base allineata al Fuoco è ferma.'],
  ['Volo', 'Aquila o Gufo, se non allineati, volano verso il basso dove vogliono, mai al posto dell’altro uccello. Le teste in mezzo salgono di uno.'],
  ['Magie', '3 per partita (+1 allo spareggio). Sonno: la testa non ruota e non vale per gli allineamenti. Rabbia: si sblocca e non si allinea. Una per animale per Luna.'],
  ['Chi comincia', 'La prima Luna a sorte; poi chi ha perso la Luna precedente.'],
];

function Riepilogo() {
  return (
    <Frame id="Riepilogo" scheda="Per ripassare" name="★ Riepilogo" title="" img={IMG.introHome} dim={0.3} canNext nextTo="__start" nextLabel="Iniziamo!">
      <div style={{ position: 'absolute', left: 14, right: 14, top: 84, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 9 }}>
        {CARDS.map(([t, x]) => (
          <div key={t} style={{ boxSizing: 'border-box', padding: '9px 11px', borderRadius: 14, background: 'rgba(20,36,76,.92)', border: '1px solid rgba(255,201,74,.35)', minHeight: 118 }}>
            <div style={{ font: `400 17px/1.1 ${LILITA}`, color: GOLD, marginBottom: 4 }}>{t}</div>
            <div style={{ fontSize: 11.5, lineHeight: 1.3, fontWeight: 700 }}>{x}</div>
          </div>
        ))}
      </div>
    </Frame>
  );
}

// ───────────────────────────── mappa ─────────────────────────────

export const LIVE: Partial<Record<ScreenId, () => ReactNode>> = {
  Main: () => <Index />,
  'Scheda1-Totem': () => <Totem />,
  'Scheda1-Direzioni': () => <Direzioni key="d" />,
  'Scheda2-Scopo': () => <Scopo />,
  'Scheda3-Gira': () => <Gira key="g" />,
  'Scheda3-Gruppi': () => <Gruppi key="gr" />,
  'Scheda3-Base': () => <Base key="b" />,
  'Scheda4-Regole': () => <Quiz key="qv" id="Scheda4-Regole" scheda="Scheda 4 di 6" name="Il Volo" title="Può volare?" img={IMG.voloTocca} qs={QUIZ_VOLO} doneTitle="Hai le regole del Volo" doneBody="Si vola dopo l’apertura, solo se non si è allineati, verso il basso, mai al posto dell’altro uccello. Un uccello che dorme non vola. Gli uccelli restano tali anche dopo aver volato." />,
  'Scheda5-Lune': () => <LuneIntro />,
  'Scheda5-Fasi': () => <Apertura key="a" />,
  'Scheda5-Fasi-Partita': () => <Partita key="p" />,
  'Scheda5-Fasi-Lune': () => <TreLune key="l" />,
  'Scheda6-Regole': () => <Quiz key="qm" id="Scheda6-Regole" scheda={S6} name="Le Magie" title="Puoi usare la Magia?" img={IMG.magie} qs={QUIZ_MAGIE} doneTitle="Hai le regole delle Magie" doneBody="3 Magie per tutta la partita, dopo l’apertura, una per animale per Luna. Una Magia dura solo la mossa successiva dell’avversario." />,
  'Scheda6-Magie-Sonno': () => <Medal key="s" kind="sleep" />,
  'Scheda6-Magie-Rabbia': () => <Medal key="r" kind="rage" />,
  Riepilogo: () => <Riepilogo />,
};

