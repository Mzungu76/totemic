# Playtest, Fase 3: tutte le partite, questionari obbligatori, statistiche — progetto

Data: 08/12/2026. Stato: **approvato** (08/12/2026). Riferimenti: `docs/playtest-piano.md`, `docs/playtest-guida.md`, skill «playtest-questionnaire»
(metodo e testi dei questionari).

## Perché
L'autore vuole **capire** come si gioca a Makoka con persone vere, senza usare le statistiche per decidere automaticamente modifiche alle
regole. Servono quindi: tutte le partite dei tester registrate, le loro impressioni raccolte con un metodo che le renda confrontabili, e un
quadro descrittivo nell'admin.

## Obiettivi
- Registrare **ogni partita** di un tester nella versione playtest: contro altri tester, contro gli spiriti, in due sullo stesso telefono;
  con le regole ufficiali o con quelle di una sessione.
- Le **regole ufficiali sono la normalità**; le sessioni sono eventuali (poche), per provare regole nuove o varianti.
- **Questionari obbligatori** a momenti fissi (1, 3, 10 partite), diversi per tester contro tester e tester contro spirito: finché un
  questionario dovuto non è inviato, il tester non può iniziare un'altra partita.
- «Segnala» durante la partita.
- **Statistiche descrittive** nell'admin ed export CSV.
- Codice del tester con un **numero casuale** da 1 a 999.

## Non obiettivi
- Nessuna modifica alle regole o ai bot a partire dalle risposte.
- Nessun voto totale del gioco, nessuna classifica di varianti, nessun test statistico.
- Bot contro bot: resta nel laboratorio (`docs/laboratorio.md`) e negli script; l'admin non lancia tornei.
- Questionari modificabili dall'admin (le domande sono fisse e versionate nel codice).

## Da evitare (anche se funziona)
- Mescolare nelle statistiche condizioni diverse: tester contro tester, tester contro spirito, partite in due sullo stesso telefono, regole
  diverse, versioni diverse dei questionari.
- Trattare N.V. o una risposta mancante come voto medio.
- Mostrare percentuali senza i conteggi («3 su 6», non «50%»).
- Raccogliere dati personali oltre a quelli già previsti (il tester compare solo con il codice).

## Decisioni dell'autore
1. Numero del tester: casuale da 1 a 999, **all'iscrizione**, mai riusato (nemmeno dopo una cancellazione).
2. Calendario dei questionari **fisso**: 1, 3, 10 partite completate.
3. Si registrano **tutte** le partite; le sessioni sono l'eccezione.
4. I questionari sono **obbligatori**: senza, non si gioca.
5. Con una sessione scelta, anche l'allenamento contro gli spiriti usa le regole della sessione.

## Approcci considerati
- **Domande nel codice, versionate** (scelto) contro domande nel database modificabili dall'admin: le seconde rompono la confrontabilità e
  richiedono un editor che non serve.
- **Questionario nell'app, a fine partita** (scelto) contro questionario nel portale con un avviso: il metodo chiede risposte subito dopo
  aver giocato; nel portale si perde il momento.
- **Partite contro gli spiriti inviate dall'app e rigiocate dal server** (scelto) contro fidarsi dell'esito inviato: il server ha il motore,
  rigiocare le mosse scarta dati incoerenti senza costi.

## Parte 1 — nella PR #108 (prima della Fase 3)
- **Numero casuale.** Colonna `testers.num` (unica, 1–999) assegnata all'iscrizione estraendo fra i numeri liberi; i numeri non tornano
  mai liberi (anche i tester cancellati tengono il loro). Migrazione per i tester esistenti. `testerCode` usa `num` (`T-427`): filigrana,
  admin, archivio, export. Con 999 numeri esauriti l'iscrizione si ferma con un messaggio.
- **Contro un tester con le regole ufficiali, sempre.** L'atrio dei tester mostra per prima la scelta «Regole ufficiali» (teste e
  modalità come nell'app pubblica; la coda accoppia chi ha le stesse scelte) e poi le eventuali sessioni aperte. Senza sessioni non è più
  vuoto. Le partite con regole ufficiali vanno nell'archivio con `session_id` vuoto.

## Parte 2 — Fase 3

### Contesti di gioco
Ogni partita registrata ha un **contesto** = regole + tipo di avversario:
- regole: «ufficiali» (teste e modalità come attributi, non come varianti) oppure la sessione `s<id>`;
- avversario: `tester` (online), `spirito:<0..3>` (Lepre Veloce, Fiume Calmo, Falco Notturno, Luna Grigia), `locale` (due persone sullo
  stesso telefono).

Il calendario dei questionari conta le partite **completate** (non annullate, non lasciate a metà) per tester e contesto; le partite
`locale` non fanno scattare questionari e nelle statistiche stanno a parte.

### Allenamento
- «Allenati» resta libero (regole ufficiali, teste e modalità a scelta). Se ci sono sessioni aperte si può scegliere di allenarsi con le
  regole di una sessione; la scelta si vede nella schermata dell'allenamento.
- A fine partita (o quando la si lascia a metà) l'app manda al server: id della partita generato dal telefono (per non registrarla due
  volte), contesto, regole, spirito con la sua etichetta visibile e i suoi parametri (profondità / tempo di ricerca), versione dell'app,
  chi ha iniziato, mosse, ora di ogni mossa, esito, se è stata lasciata a metà.
- Il server rigioca le mosse con il motore: se non tornano la partita è scartata. Senza rete, l'app la tiene e la manda appena può.

### Questionari
Testi dalla skill «playtest-questionnaire» (riferimento `questionnaire.md`), adattati solo nelle parole specifiche di Makoka e resi
neutri rispetto al genere. Scala: da «Per niente d'accordo» a «Completamente d'accordo» più **N.V.** («Non sono in grado di valutarlo»).

| Contesto | Dopo 1 | Dopo 3 | Dopo 10 |
|---|---|---|---|
| contro tester (ufficiali o sessione) | Rapido (A, 5 domande) | Principale (B, 16 affermazioni + domande aperte) | Tenuta (C) |
| contro uno spirito | Controllo rapido sul bot (F3) | Questionario sul bot (F1 + F2) | F con le domande di ripetitività e prevedibilità |

- Versione per ogni questionario (`rapido@1`, `principale@1`, …), salvata con le risposte.
- Una volta sola: esperienza con i giochi strategici (Mai o quasi mai / Occasionale / Frequente / Molto frequente).
- Ogni sessione ha il suo calendario; le regole ufficiali hanno un calendario unico; ogni spirito ha il suo.
- Arretrati: se un questionario è rimasto indietro (per esempio partite contro gli spiriti giocate senza rete) si propone solo il più
  recente dovuto; gli altri sono segnati come saltati.
- **Obbligatorio.** Quando un questionario è dovuto compare a fine partita come foglio sopra la schermata di fine. Si può chiudere e
  riprendere (le risposte si salvano mentre si compila), ma finché non è inviato non si può iniziare un'altra partita: né allenamento, né
  coda, né stanza, né rivincita. Il server rifiuta coda e stanze a chi ha un questionario dovuto; l'app blocca l'allenamento.
- Proposta: le affermazioni con la scala sono obbligatorie (N.V. è una risposta valida); le domande aperte sono facoltative, per non
  ottenere testo di riempimento. Il questionario dice quante domande ha e a che punto si è.
- Il campo «Questionario ogni N partite» delle sessioni (fase 2) sparisce: il calendario è uguale per tutti. Al suo posto nulla
  (i questionari sono sempre attivi).
- Senza rete l'app non sa se un questionario è dovuto: l'allenamento resta libero; il controllo riprende appena c'è rete.

### Segnala
Pulsante nel menu della partita: tipo (regola non chiara · non trovo come fare la mossa · non si capisce cosa è successo · errore
dell'app · connessione · altro) e una frase. Si salva con la partita, il numero della mossa e il contesto.

### Statistiche (admin, scheda «Statistiche»)
Per blocco: **Regole ufficiali** (poi una per sessione), e dentro ciascun blocco: tester contro tester, tester contro ciascuno spirito,
partite in due sullo stesso telefono (solo numeri di gioco).
- **Partite**: numero, tester attivi, durata (mosse e minuti), Lune per partita, vittorie di chi inizia (con il numero di partite), uso
  delle Magie e del Volo, tempi di riflessione, abbandoni, tempi scaduti, partite annullate; divise per teste e modalità.
- **Questionari**, per domanda: risposte valide, distribuzione 1–5, N.V. e mancanti, mediana. Risposte aperte in elenco, con codice del
  tester, contesto e numero di partite giocate fino a lì.
- **Segnalazioni** per tipo, con il testo.
- **Laboratorio**: accanto ai numeri delle regole ufficiali, le misure già note del laboratorio con le stesse regole, dicendo contro quali
  bot sono state ottenute (testo dalle misure salvate nei documenti, non calcolate dall'admin).
- **Export CSV**: partite, mosse (una riga per mossa con il tempo di riflessione), risposte, segnalazioni.
- Testo fisso in testa alla scheda: i numeri descrivono, non dimostrano; con pochi tester valgono i conteggi.

### Dati (D1, nuove migrazioni)
- `testers.num` (Parte 1); `testers.experience`.
- `pt_games`: colonne `opponent` (`tester` | `spirito` | `locale`), `bot` (indice), `bot_label`, `bot_params` JSON, `app_version`,
  `client_id` (unico, per le partite inviate dall'app), `abandoned`; le partite fra tester restano scritte dalla stanza.
- `pt_answers`: tester, questionario e versione, contesto, partita dopo cui è comparso, partite completate fino a lì, stato
  (`bozza` | `inviato` | `saltato`), risposte JSON, creato, aggiornato; unico per tester + questionario + contesto.
- `pt_reports`: tester, partita (chiave o id), numero della mossa, contesto, tipo, testo, creato.

### Cosa resta al costruttore
Forma esatta delle API, struttura dei componenti, ordine delle pagine del questionario principale, grafica (nello stile dell'app e del
bozzetto già visto), test (unitari per conteggi, calendario, validazione e aggregazioni; e2e per obbligo, ripresa, statistiche ed export).
