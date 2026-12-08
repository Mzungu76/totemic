/**
 * Questionari del playtest: domande fisse e versionate (le stesse per l'app dei tester e per il Worker, che controlla le risposte).
 * Testi dalla skill «playtest-questionnaire» (riferimento `questionnaire.md`), adattati solo nelle parole di Makoka e resi neutri
 * rispetto al genere. Regola: una domanda già usata non si riscrive; per cambiarla si alza `version` del questionario (le risposte
 * di versioni diverse nelle statistiche restano separate).
 *
 *   contro un tester:   1 partita → «rapido» (A) · 3 → «principale» (B) · 10 → «tenuta» (C)
 *   contro uno spirito: 1 partita → «bot-rapido» (F3) · 3 → «bot» (F1 + F2) · 10 → «bot-tenuta» (F1 + F2 + ripetitività e prevedibilità, C3 e C6)
 *
 * Scala: 1 «Per niente d'accordo» … 5 «Completamente d'accordo», più «N.V.» (non so valutarlo). Le affermazioni con la scala e le
 * domande a scelta sono obbligatorie (N.V. vale come risposta); le domande aperte sono facoltative.
 */

export type SurveyId = 'rapido' | 'principale' | 'tenuta' | 'bot-rapido' | 'bot' | 'bot-tenuta' | 'veterano';

export interface Item {
  id: string;
  kind: 'scale' | 'choice' | 'text';
  text: string;
  /** Solo per `choice`. */
  options?: string[];
  /** Ambito, per le statistiche: comprensione, decisioni, ritmo, interfaccia, gradimento, spirito. */
  area?: string;
  required: boolean;
}

export interface Survey {
  version: number;
  title: string;
  /** Una riga sotto il titolo. */
  intro: string;
  items: Item[];
}

/** Risposta a una domanda: 1–5 o 'nv' per la scala, un'opzione per la scelta, testo per le aperte (null = non risposta). */
export type Answer = number | string | null;

export const SCALE = ['Per niente d’accordo', 'Poco d’accordo', 'Né d’accordo né in disaccordo', 'Abbastanza d’accordo', 'Completamente d’accordo'] as const;
export const NV = 'nv';
export const NV_LABEL = 'N.V. — Non sono in grado di valutarlo';
export const TEXT_MAX = 2000;

/** Chiesta una volta sola, in testa al primo questionario. */
export const EXPERIENCE: Item = {
  id: 'esperienza',
  kind: 'choice',
  text: 'Quanto spesso giochi a giochi da tavolo strategici?',
  options: ['Mai o quasi mai', 'Occasionalmente', 'Spesso', 'Molto spesso'],
  required: true,
};

const s = (id: string, area: string, text: string): Item => ({ id, kind: 'scale', area, text, required: true });
const c = (id: string, area: string, text: string, options: string[]): Item => ({ id, kind: 'choice', area, text, options, required: true });
const t = (id: string, area: string, text: string): Item => ({ id, kind: 'text', area, text, required: false });

const VOGLIA = ['Per niente', 'Poco', 'Abbastanza', 'Molto', 'Moltissimo'];
const FREQ4 = ['Mai', 'Raramente', 'Qualche volta', 'Spesso'];
const PROB = ['Assolutamente no', 'Probabilmente no', 'Non so', 'Probabilmente sì', 'Sicuramente sì'];

const F1: Item[] = [
  s('f1', 'spirito', 'La difficoltà dello spirito è stata adeguata alla mia esperienza.'),
  s('f2', 'spirito', 'Le mosse dello spirito mi sono sembrate coerenti con le regole.'),
  s('f3', 'spirito', 'Ho riconosciuto una logica nel modo in cui lo spirito giocava.'),
  s('f4', 'spirito', 'Ho avuto opportunità concrete per contrastare le sue mosse.'),
  s('f5', 'spirito', 'Le partite contro questo spirito hanno presentato situazioni e decisioni differenti.'),
  s('f6', 'spirito', 'Ho avuto la sensazione che lo spirito disponesse di informazioni o possibilità non accessibili a me.'),
  s('f7', 'spirito', 'Il comportamento dello spirito mi è sembrato prevedibile.'),
  s('f8', 'spirito', 'Ho avuto la sensazione di poter imparare qualcosa affrontando questo spirito.'),
  s('f9', 'spirito', 'Dopo queste partite, vorrei affrontare di nuovo questo spirito.'),
];
const F2: Item[] = [
  t('f10', 'spirito', 'Quale mossa o comportamento dello spirito ti ha messo più in difficoltà? Perché?'),
  t('f11', 'spirito', 'Hai notato comportamenti ripetitivi o una strategia che hai imparato a sfruttare? Descrivi un episodio concreto.'),
  t('f12', 'spirito', 'C’è stata una mossa dello spirito che non hai capito o che ti è sembrata incoerente? In quale situazione?'),
  t('f13', 'spirito', 'Lo spirito ti è sembrato troppo facile, troppo difficile o adeguato? Descrivi cosa ti ha dato questa impressione.'),
  t('f14', 'spirito', 'C’è stato un momento in cui hai pensato che il risultato fosse già deciso? Spiega cosa è successo.'),
  t('f15', 'spirito', 'Quale aspetto delle partite contro questo spirito cambieresti per primo? Descrivi il problema, non una soluzione.'),
];

/** Domande di tenuta che il questionario dopo la 30ª partita ripete con le stesse parole: così si confronta com'erano le impressioni alla 10ª. */
const C4 = c('c4', 'decisioni', 'Mi è sembrato che una strategia fosse nettamente più efficace delle altre.', FREQ4);
const C4D = t('c4d', 'decisioni', 'Se è successo, descrivila (senza proporre subito una modifica).');
const C5 = c('c5', 'decisioni', 'Ho avuto la sensazione che chi inizia avesse un vantaggio.', [...FREQ4, 'Non so']);
const C5D = t('c5d', 'decisioni', 'In quali partite?');
const C6 = c('c6', 'ritmo', 'Le partite sono diventate ripetitive.', VOGLIA);
const C6D = t('c6d', 'ritmo', 'In quali situazioni?');
const C8 = s('c8', 'gradimento', 'Dopo tutte queste partite, desidero ancora giocare.');

export const SURVEYS: Record<SurveyId, Survey> = {
  rapido: {
    version: 1,
    title: 'Dopo la prima partita',
    intro: 'Cinque domande. Rispondi pensando a ciò che è successo, non a come pensi che il gioco dovrebbe funzionare.',
    items: [
      s('a1', 'comprensione', 'Ho capito l’obiettivo della partita e cosa dovevo fare per vincere.'),
      t('a2', 'comprensione', 'Quale regola, azione o situazione non ti è risultata chiara? (Lascia vuoto se nulla.)'),
      s('a3', 'interfaccia', 'Nell’app è sempre stato chiaro come fare la mossa che volevo fare.'),
      t('a4', 'gradimento', 'Qual è stato il momento più confuso o frustrante della partita? Descrivi cosa è successo.'),
      c('a5', 'gradimento', 'Dopo questa partita, quanto desideri giocarne un’altra?', VOGLIA),
    ],
  },
  principale: {
    version: 1,
    title: 'Dopo tre partite',
    intro: 'Il questionario principale: sedici affermazioni e qualche domanda aperta. Circa dieci minuti.',
    items: [
      s('b1', 'comprensione', 'Ho capito chiaramente l’obiettivo del gioco e le condizioni per vincere.'),
      s('b2', 'comprensione', 'Ho capito quali mosse e azioni potevo fare.'),
      s('b3', 'comprensione', 'Durante la partita capivo chiaramente la situazione di gioco e le conseguenze delle mie mosse.'),
      s('b4', 'decisioni', 'Nel mio turno avevo diverse possibilità di scelta, non una sola mossa evidentemente obbligata.'),
      s('b5', 'decisioni', 'Il gioco mi ha chiesto di pianificare le mosse e anticipare le intenzioni dell’avversario.'),
      s('b6', 'decisioni', 'Le mie decisioni hanno avuto conseguenze significative sull’andamento della partita.'),
      s('b7', 'decisioni', 'Ho individuato strategie o approcci diversi che valeva la pena provare.'),
      s('b8', 'decisioni', 'Ho avuto la sensazione che entrambi i giocatori avessero concrete possibilità di vincere.'),
      s('b9', 'ritmo', 'La durata e il ritmo delle partite sono stati adeguati.'),
      s('b10', 'ritmo', 'Il gioco ha mantenuto il mio interesse dall’inizio alla fine.'),
      s('b11', 'ritmo', 'Finita una partita, ho avuto voglia di giocare ancora.'),
      s('b12', 'interfaccia', 'Il totem e la posizione delle teste erano sempre facili da leggere.'),
      s('b13', 'interfaccia', 'L’app rendeva chiaro a chi toccava e quali azioni potevo fare.'),
      s('b14', 'interfaccia', 'I comandi rispondevano correttamente alle mie intenzioni.'),
      s('b15', 'interfaccia', 'Le conseguenze delle mosse erano mostrate chiaramente sullo schermo.'),
      s('b16', 'interfaccia', 'Durante le partite non ho avuto problemi tecnici che abbiano ostacolato il gioco.'),
      t('b17', 'esperienza', 'Qual è stato il momento o la decisione più interessante delle partite? Perché?'),
      t('b18', 'esperienza', 'Qual è stato il momento più frustrante, noioso o poco comprensibile? Descrivi cosa è successo.'),
      c('b19', 'esperienza', 'Ti è capitato di non avere mosse davvero utili, o di non poter più influenzare il risultato?', FREQ4),
      t('b19d', 'esperienza', 'Se è successo, descrivi la situazione.'),
      t('b20', 'esperienza', 'C’è un’azione che avresti voluto fare ma che non hai potuto fare? Dipendeva dalle regole, dalle possibilità del gioco o dall’app?'),
      t('b21', 'miglioramenti', 'Se potessi cambiare una sola cosa del gioco, quale sarebbe? Descrivi il problema che vorresti risolvere.'),
      t('b22', 'miglioramenti', 'C’è qualcosa che vorresti provare nella prossima partita e che non hai ancora provato?'),
      t('b23', 'miglioramenti', 'Come descriveresti Makoka a qualcuno che non l’ha mai provato?'),
      c('b24', 'gradimento', 'Dopo questa esperienza, giocheresti di nuovo?', PROB),
      c('b25', 'gradimento', 'Consiglieresti ad altre persone di provare questo gioco?', PROB),
      t('b26', 'miglioramenti', 'Hai altre osservazioni, critiche o suggerimenti che ritieni importanti?'),
    ],
  },
  tenuta: {
    version: 1,
    title: 'Dopo dieci partite',
    intro: 'Ora che conosci il gioco: come regge nel tempo?',
    items: [
      s('c1', 'decisioni', 'Dopo più partite ho continuato a scoprire strategie o approcci diversi.'),
      s('c2', 'decisioni', 'Le decisioni sono rimaste interessanti anche dopo aver imparato le regole.'),
      s('c3', 'decisioni', 'Ho cominciato a prevedere con facilità l’andamento delle partite.'),
      C4,
      C4D,
      C5,
      C5D,
      C6,
      C6D,
      s('c7', 'decisioni', 'Ho trovato modi per contrastare le strategie dell’avversario.'),
      C8,
      t('c9', 'esperienza', 'Quale nuova strategia o possibilità hai scoperto più di recente?'),
      t('c10', 'esperienza', 'Cosa ti ha fatto perdere interesse, oppure cosa ha continuato a mantenerlo?'),
      t('c11', 'esperienza', 'C’è una situazione in cui il risultato ti è sembrato già deciso prima della fine? Descrivila.'),
      t('c12', 'esperienza', 'Quali aspetti del gioco non hai ancora esplorato?'),
    ],
  },
  // Dopo la 30ª partita (tutti i contesti insieme): per chi conosce bene il gioco. Descrivere, non proporre soluzioni.
  veterano: {
    version: 1,
    title: 'Dopo trenta partite',
    intro: 'Ormai conosci bene Makoka: ci serve il tuo sguardo da chi ha giocato molto. Descrivi cosa succede, non cosa cambieresti.',
    items: [
      s('v1', 'padronanza', 'Con l’esperienza ho notato che le mie scelte miglioravano in modo riconoscibile.'),
      s('v2', 'padronanza', 'Ho sviluppato un mio modo di giocare, diverso da come giocavo all’inizio.'),
      s('v3', 'padronanza', 'Quando ho perso, di solito ho capito cosa avrei potuto fare diversamente.'),
      s('v4', 'padronanza', 'Anche dopo molte partite mi sono capitate situazioni nuove.'),
      s('v5', 'decisioni', 'Le Magie hanno cambiato in modo significativo le mie decisioni.'),
      s('v6', 'decisioni', 'Il Volo ha cambiato in modo significativo le mie decisioni.'),
      s('v7', 'decisioni', 'Le partite contro persone e quelle contro gli spiriti mi hanno dato esperienze diverse.'),
      C4,
      C4D,
      C5,
      C5D,
      C6,
      C6D,
      s('v8', 'interfaccia', 'Dopo molte partite ho continuato a trovare scomode alcune azioni dell’app.'),
      t('v8d', 'interfaccia', 'Se è così, quali azioni e in quale momento della partita?'),
      C8,
      c('v9', 'gradimento', 'Giochi a Makoka anche quando non devi farlo per il playtest?', FREQ4),
      c('v10', 'gradimento', 'Consiglieresti Makoka a chi ama i giochi di strategia?', PROB),
      t('v11', 'padronanza', 'Cosa sai ora di Makoka che alla prima partita non sapevi? Cosa te l’ha fatto capire?'),
      t('v12', 'padronanza', 'Cosa diresti a una persona che comincia oggi, per farle evitare i tuoi errori iniziali?'),
      t('v13', 'decisioni', 'Quali parti del gioco usi molto meno di altre? Perché?'),
      t('v14', 'esperienza', 'Descrivi una partita che ricordi in modo particolare, bella o brutta: cosa è successo?'),
      t('v15', 'esperienza', 'La tua opinione sul gioco è cambiata col tempo? In che senso?'),
      t('v16', 'miglioramenti', 'Hai altre osservazioni sul gioco che finora non hai potuto dire? Descrivi il problema o la situazione, non la soluzione.'),
    ],
  },
  'bot-rapido': {
    version: 1,
    title: 'Dopo la prima partita contro questo spirito',
    intro: 'Cinque domande veloci sullo spirito che hai affrontato.',
    items: [
      c('g1', 'spirito', 'Hai capito perché lo spirito ha fatto le sue mosse principali?', ['Sì', 'In parte', 'No', 'Non saprei']),
      c('g2', 'spirito', 'La difficoltà ti è sembrata:', ['Troppo bassa', 'Adeguata', 'Troppo alta', 'Non saprei']),
      c('g3', 'interfaccia', 'Hai avuto difficoltà a fare le tue mosse o a leggere il totem?', ['Mai', 'Una volta', 'Più volte']),
      t('g4', 'spirito', 'Quale comportamento dello spirito o quale situazione è rimasta poco chiara?'),
      c('g5', 'gradimento', 'Giocheresti un’altra partita contro questo spirito?', VOGLIA),
    ],
  },
  bot: {
    version: 1,
    title: 'Dopo tre partite contro questo spirito',
    intro: 'Le tue impressioni su questo spirito. Non serve a dire se il gioco è equilibrato fra persone.',
    items: [...F1, ...F2],
  },
  'bot-tenuta': {
    version: 1,
    title: 'Dopo dieci partite contro questo spirito',
    intro: 'Come regge questo spirito dopo tante partite?',
    items: [
      ...F1,
      s('c3', 'decisioni', 'Ho cominciato a prevedere con facilità l’andamento delle partite.'),
      c('c6', 'ritmo', 'Le partite sono diventate ripetitive.', VOGLIA),
      t('c6d', 'ritmo', 'In quali situazioni?'),
      ...F2,
    ],
  },
};

/** Partite completate (in tutti i contesti insieme) dopo cui esce il questionario per chi ha giocato molto. */
export const VETERAN_AT = 30;
/** Contesto di quel questionario: non è legato alle regole né all'avversario. */
export const VETERAN_CONTEXT = 'tutti';

/** Soglie del calendario fisso (partite completate nello stesso contesto). */
export const THRESHOLDS = [1, 3, 10] as const;

/** Il questionario della soglia per il tipo di avversario. */
export function surveyFor(threshold: number, vsSpirit: boolean): SurveyId {
  const i = THRESHOLDS.indexOf(threshold as (typeof THRESHOLDS)[number]);
  return ((vsSpirit ? ['bot-rapido', 'bot', 'bot-tenuta'] : ['rapido', 'principale', 'tenuta']) as SurveyId[])[i];
}

/** Le domande da mostrare: con l'esperienza in testa se manca ancora. */
export const itemsOf = (id: SurveyId, askExperience: boolean): Item[] => (askExperience ? [EXPERIENCE, ...SURVEYS[id].items] : SURVEYS[id].items);

/** Controlla le risposte per l'invio: tutte le obbligatorie, valori ammessi. Ritorna l'id della prima domanda che non va, o null. */
export function invalidAnswer(items: Item[], answers: Record<string, Answer>): string | null {
  for (const it of items) {
    const a = answers[it.id];
    const empty = a === undefined || a === null || a === '';
    if (empty) {
      if (it.required) return it.id;
      continue;
    }
    if (it.kind === 'scale' && !(a === NV || (typeof a === 'number' && Number.isInteger(a) && a >= 1 && a <= 5))) return it.id;
    if (it.kind === 'choice' && !(typeof a === 'string' && it.options!.includes(a))) return it.id;
    if (it.kind === 'text' && !(typeof a === 'string' && a.length <= TEXT_MAX)) return it.id;
  }
  return null;
}

/** «Segnala» durante la partita: i tipi, nell'ordine in cui si propongono. */
export const REPORT_KINDS = {
  regola: 'Regola non chiara',
  comando: 'Non trovo come fare la mossa',
  effetto: 'Non si capisce cosa è successo',
  errore: 'Errore dell’app',
  connessione: 'Connessione',
  altro: 'Altro',
} as const;
export type ReportKind = keyof typeof REPORT_KINDS;
export const REPORT_MAX = 500;

/** Contesto di una partita (questionari, statistiche, segnalazioni): regole (sessione o ufficiali) e avversario (con lo spirito, se c'è). */
export const contextOf = (g: { session: number | null; opponent: string; bot: number | null | undefined }): string =>
  `${g.session ? `s${g.session}` : 'ufficiali'}:${g.opponent}${g.bot !== null && g.bot !== undefined ? `:${g.bot}` : ''}`;
