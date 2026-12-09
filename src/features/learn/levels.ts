/**
 * «Come si gioca» a livelli: quattro partite vere, ognuna aggiunge una regola. Le regole di ogni livello e i testi (spiegazione iniziale,
 * fine partita) stanno qui; la partita la gioca `Play`, che con `lesson` mostra Luna Grigia e la scheda di fine livello.
 */
export interface Level {
  n: 1 | 2 | 3 | 4;
  title: string;
  /** Riga sotto il titolo nel percorso. */
  rules: string;
  goal: string;
  heads: 4 | 5;
  volo: boolean;
  /** Magie (gettoni) a testa: 0 = niente Sonno e Rabbia. */
  magie: 0 | 3;
  /** Tre Lune (al meglio di tre) o Scintilla (una Luna sola). */
  lune: boolean;
  /** Indice dell'avversario in `BOT_CHARS`: 0 Lepre Veloce, 1 Fiume Calmo. */
  bot: 0 | 1;
  /** Le schermate di spiegazione prima della partita. */
  explain: { head: string; title: string; lines: string[] }[];
  /** Fine partita vinta: cosa si è imparato e cosa viene dopo. */
  won: string;
  /** Il testo del pulsante «Passa al livello …» (assente all'ultimo livello). */
  next?: string;
}

export const LEVELS: Level[] = [
  {
    n: 1,
    title: 'Ruotare e MAKOKA',
    rules: '4 teste · Scintilla · Lepre Veloce',
    goal: 'Imparare a ruotare, allineare e fare MAKOKA.',
    heads: 4,
    volo: false,
    magie: 0,
    lune: false,
    bot: 0,
    explain: [
      {
        head: 'Il totem',
        title: 'Il totem e le sue direzioni',
        lines: [
          'Il totem è una colonna di teste di animali: in cima il Gufo e l’Aquila, in basso il Bisonte.',
          'Ogni testa guarda in 6 direzioni, come i lati di un esagono. Una sola guarda il Fuoco.',
          'Passare alla direzione successiva è uno scatto.',
        ],
      },
      {
        head: 'Come si vince',
        title: 'Come si vince',
        lines: [
          'Due teste vicine che guardano dalla stessa parte sono allineate: la gemma si colora e ruotano insieme.',
          'L’ultima azione che allinea completamente il totem verso il Fuoco si chiama MAKOKA: chi la esegue vince.',
          'Giochi contro Lepre Veloce. Luna Grigia ti guida mossa dopo mossa.',
        ],
      },
    ],
    won: 'Hai fatto l’ultima mossa: tutte le teste guardano il Fuoco. Vuoi passare al livello 2, con il Volo?',
    next: 'Passa al livello 2',
  },
  {
    n: 2,
    title: 'Il Volo',
    rules: '5 teste · Scintilla · Lepre Veloce',
    goal: 'Aggiungi il Volo di Aquila e Gufo.',
    heads: 5,
    volo: true,
    magie: 0,
    lune: false,
    bot: 0,
    explain: [
      {
        head: 'Il Volo',
        title: 'Nuovo: il Volo',
        lines: [
          'Al tuo turno, invece di ruotare, puoi far volare l’Aquila o il Gufo.',
          'Volano solo se non sono allineati, e solo verso il basso, mai al posto dell’altro uccello.',
          'Le teste in mezzo salgono di uno. Ora il totem ha 5 teste.',
        ],
      },
    ],
    won: 'Complimenti: sai ruotare, allineare e volare. Vuoi passare al livello 3, con le Magie?',
    next: 'Passa al livello 3',
  },
  {
    n: 3,
    title: 'Le Magie',
    rules: '5 teste · Scintilla · Fiume Calmo',
    goal: 'Aggiungi Sonno e Rabbia.',
    heads: 5,
    volo: true,
    magie: 3,
    lune: false,
    bot: 1,
    explain: [
      {
        head: 'Le Magie',
        title: 'Nuovo: Sonno e Rabbia',
        lines: [
          'Hai tre Magie per tutta la partita. Puoi usare una Magia in alternativa a ruotare o volare come azione del tuo turno.',
          'Sonno: la testa dorme, non ruota e non conta per gli allineamenti. Rabbia: si sblocca se è allineata e non si può allineare nel turno dell’avversario.',
          'Una Magia dura la mossa successiva dell’avversario. Giochi contro Fiume Calmo.',
        ],
      },
    ],
    won: 'Ora conosci tutte le regole. L’ultimo livello è una partita intera, con le Tre Lune. Ti va?',
    next: 'Passa al livello 4',
  },
  {
    n: 4,
    title: 'Partita intera',
    rules: '5 teste · Tre Lune · Fiume Calmo',
    goal: 'Tre Lune, spareggio e Magie in più.',
    heads: 5,
    volo: true,
    magie: 3,
    lune: true,
    bot: 1,
    explain: [
      {
        head: 'Tre Lune',
        title: 'La partita intera',
        lines: [
          'Una partita si gioca a Lune: chi ne vince due vince la partita.',
          'Ogni Luna comincia con l’apertura; la prima la comincia chi esce a sorte, poi chi ha perso la precedente.',
          'Se siete 1 a 1, alla terza Luna ognuno riceve una Magia in più.',
        ],
      },
    ],
    won: 'Hai completato tutti e quattro i livelli. Il totem è pronto: ora puoi sfidare gli spiriti più forti o un amico.',
  },
];

/** Cosa fa Luna Grigia vedere durante la partita del livello, quando c'è una novità da provare. */
export const LEVEL_NEW: Record<number, string> = {
  2: 'Prova il Volo: tocca l’Aquila o il Gufo, poi l’icona del Volo sopra la sua testa, scegli il posto e conferma.',
  3: 'Prova una Magia: trascina il medaglione del Sonno o della Rabbia su una testa e lascialo lì.',
};
