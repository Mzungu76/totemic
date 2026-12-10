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
  /**
   * Totem di partenza già oltre l'apertura (uguale per tutti): dal livello 2 non si rifà l'apertura, che si impara al livello 1.
   * Una rotazione per testa, dalla base alla cima; nessuna testa sul Fuoco e nessuna coppia allineata.
   */
  start?: number[];
  /** La carta d'inizio livello (sopra la partita, per pochi secondi): il titolo e la novità in una riga. */
  splash: string;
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
    splash: 'Allinea tutte le teste verso il Fuoco: chi fa l’ultima mossa vince.',
    won: 'Hai fatto l’ultima mossa: tutte le teste guardano il Fuoco. Vuoi passare al livello 2, con il Volo?',
    next: 'Passa al livello 2',
  },
  {
    n: 2,
    title: 'Il Volo',
    rules: '5 teste · Scintilla · Lepre Veloce',
    goal: 'Aggiungi il Volo di Aquila e Gufo.',
    heads: 5,
    start: [2, 4, 1, 3, 5],
    volo: true,
    magie: 0,
    lune: false,
    bot: 0,
    splash: 'Parti con il totem già pronto, dopo l’apertura. Nuovo: l’Aquila e il Gufo possono volare verso il basso.',
    won: 'Complimenti: sai ruotare, allineare e volare. Vuoi passare al livello 3, con le Magie?',
    next: 'Passa al livello 3',
  },
  {
    n: 3,
    title: 'Le Magie',
    rules: '5 teste · Scintilla · Fiume Calmo',
    goal: 'Aggiungi Sonno e Rabbia.',
    heads: 5,
    start: [2, 4, 1, 3, 5],
    volo: true,
    magie: 3,
    lune: false,
    bot: 1,
    splash: 'Parti dopo l’apertura. Nuovo: Sonno e Rabbia. Hai tre Magie per tutta la partita.',
    won: 'Ora conosci tutte le regole. L’ultimo livello è una partita intera, con le Tre Lune. Ti va?',
    next: 'Passa al livello 4',
  },
  {
    n: 4,
    title: 'Partita intera',
    rules: '5 teste · Tre Lune · Fiume Calmo',
    goal: 'Tre Lune, spareggio e Magie in più.',
    heads: 5,
    start: [2, 4, 1, 3, 5],
    volo: true,
    magie: 3,
    lune: true,
    bot: 1,
    splash: 'Chi vince due Lune vince la partita. Parti dopo l’apertura; dalla seconda Luna l’apertura si rifà.',
    won: 'Hai completato tutti e quattro i livelli. Il totem è pronto: ora puoi sfidare gli spiriti più forti o un amico.',
  },
];

/** I fumetti di Luna Grigia che spiegano la novità del livello mentre si gioca. */
export const LEVEL_NEW: Record<number, string> = {
  2: 'Nuovo: il Volo! Al posto di ruotare, l’Aquila o il Gufo volano verso il basso (se non sono allineati). Tocca l’Aquila, poi l’icona del Volo.',
  3: 'Nuove: le Magie! Il Sonno addormenta una testa, la Rabbia la sblocca. Trascina un medaglione su una testa e lascialo lì.',
};

/** I fumetti che appaiono subito dopo una cosa nuova (una sola volta a partita): cosa è successo e perché. */
export const REACTIONS = {
  align: 'Allineate! La gemma si colora: da ora le due teste ruotano insieme.',
  volo: 'Hai volato! Le teste in mezzo sono salite di un posto.',
  sleep: 'Zzz… la testa dorme: non ruota e non conta per gli allineamenti.',
  rage: 'Rabbia! La testa si è sbloccata e nel turno di lui non si allinea.',
  lunaMine: 'La Luna è tua! Ne serve un’altra per vincere la partita.',
  lunaHis: 'La Luna è sua. Ne serve ancora una: puoi rimontare!',
  tiebreak: 'Spareggio! Alla terza Luna ognuno riceve una Magia in più.',
} as const;
