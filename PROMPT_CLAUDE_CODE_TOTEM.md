# PROMPT PER CLAUDE CODE — TOTEM

> **Archivio.** Specifica iniziale: le regole e l'app sono cambiate molto. Stato attuale in `README.md` e `docs/passaggio-di-consegne.md`.

Agisci come un senior game developer, gameplay programmer, game designer tecnico e UI engineer. Devi realizzare **TOTEM**, un gioco da tavolo digitale per smartphone, completo e giocabile, con interfaccia illustrata in stile cartoon fumettoso. Il repository sarà versionato su GitHub e l'app sarà pubblicata su Cloudflare.

Non limitarti a generare una demo visiva o un prototipo statico: realizza un'app funzionante, con motore di gioco separato dall'interfaccia, regolamento consultabile, partite contro bot con livelli di abilità realmente differenti, test automatici, PWA installabile e configurazione di deploy.

Lavora direttamente nella cartella del repository aperto. Prima ispeziona i file già presenti. Se il repository è vuoto, inizializza il progetto. Non cancellare o sovrascrivere contenuti esistenti senza averli prima esaminati.

---

# 1. Riferimenti grafici da usare

Nel repository sono presenti due immagini:

- `references/totem-ui-reference.png`: mockup mobile approvato. È il riferimento principale per composizione, proporzioni, atmosfera, gerarchia degli elementi e aspetto del totem.
- `references/comic-style-reference.jpg`: riferimento per lo stile dei personaggi, il tratto, le espressioni, i contorni e la resa fumettosa.

**Esaminale entrambe prima di progettare l'interfaccia.**

Le immagini sono riferimenti artistici, non schermate da usare come sfondo interattivo. Non inserire il mockup completo come unica immagine di background e non simulare pulsanti cliccabili disegnandoli dentro un'immagine. Tutti i controlli devono essere veri componenti dell'app.

## Direzione artistica

- Formato prioritario: smartphone verticale, con layout responsive.
- Grafica 2D/2.5D illustrata, con volumi e prospettiva, senza richiedere un ambiente 3D navigabile.
- Stile cartoon fumettoso, contorni neri spessi, forme marcate, espressioni esagerate ma curate, ombre nette e campiture cromatiche ricche.
- Evitare il realismo fotografico, il low-poly generico, l'estetica da app aziendale e lo stile infantile troppo piatto.
- Palette principale: rosso corallo, arancio, ocra, oro, turchese, blu petrolio, crema e marrone legno. Contrasto elevato per mantenere leggibili blocchi e controlli.
- Ambientazione: accampamento fantasy ispirato al mondo dei nativi americani, con montagne, foreste, tende, rocce e Fuoco Sacro. Trattare l'ispirazione culturale con rispetto: usare un mondo immaginario e motivi decorativi originali, senza copiare simboli sacri o attribuire elementi inventati a una tribù reale.
- Il totem deve essere il protagonista assoluto: alto, monumentale e molto più grande delle persone e delle tende sullo sfondo. Nativi/personaggi e tende sono elementi secondari, non devono coprire i blocchi.
- Il totem è composto esattamente da **sei prismi esagonali sovrapposti**, non da cubi e non da scatole quadrate.
- Ogni blocco ha un emblema animale cartoon su una sola delle sei facce laterali e motivi geometrici originali sulle altre facce.
- Proposta di sei animali: aquila, lupo, orso, gufo, bisonte e puma. L'ordine dei blocchi può essere casuale a ogni partita; ogni blocco mantiene la propria identità animale.
- La faccia dell'animale deve essere ben leggibile nella vista frontale. Le facce laterali devono mostrare la profondità del prisma esagonale.
- La base è un basamento decorato con il simbolo del Fuoco Sacro, che costituisce il riferimento di allineamento del blocco inferiore.
- Inserire un personaggio-guida cartoon nell'ambientazione, ma non deve rubare spazio al totem.

## Orientamento e viste

La vista principale deve essere **frontale**, come nel mockup approvato: asse verticale perfettamente verticale, asse orizzontale perfettamente orizzontale, blocchi impilati in modo leggibile. Non inclinare arbitrariamente la torre e non usare una prospettiva obliqua che renda difficile capire quale faccia è rivolta verso il Fuoco Sacro.

Prevedere viste selezionabili, tutte derivate dallo stesso modello matematico e dalla stessa geometria:

1. Fronte — vista principale predefinita.
2. Retro.
3. Sinistra.
4. Destra.
5. Alto.
6. Assonometrica/isometrica — vista di controllo per leggere la profondità dei prismi.

Le viste devono essere preset ortogonali coerenti, non rotazioni libere casuali della camera. Il cambio vista non deve cambiare lo stato della partita né l'orientamento logico dei blocchi. La stessa faccia deve essere visibile nelle diverse viste secondo la geometria reale del prisma.

## Rendering

Preferire un renderer SVG o Canvas 2D custom, basato su coordinate e facce esagonali, con trasformazioni deterministiche. Non introdurre Three.js/WebGL salvo necessità dimostrata: il prodotto non richiede un mondo 3D completo.

Ogni blocco deve essere composto da facce poligonali reali di un prisma esagonale. La vista deve evidenziare:

- faccia superiore esagonale, dove visibile;
- faccia laterale frontale;
- facce laterali adiacenti, per dare volume;
- emblema animale su una sola faccia laterale;
- decorazioni sulle altre facce;
- bordo nero fumettoso e ombre coerenti.

Le sei viste devono essere generate dallo stesso modello. Non creare sei immagini indipendenti del totem con orientamenti potenzialmente incoerenti.

Se non è possibile produrre illustrazioni animali dettagliate con SVG a mano, crea emblemi vettoriali originali e curati. Non usare emoji come sostituti finali degli animali. Mantieni sempre la stessa identità grafica per ogni animale.

---

# 2. Obiettivo del prodotto

Realizzare una PWA mobile-first chiamata **TOTEM**.

La prima versione deve consentire:

- partita contro uno o più bot;
- partita locale pass-and-play da 2 a 6 giocatori, con combinazioni di umani e bot;
- scelta della difficoltà dei bot;
- setup casuale del totem;
- selezione visuale di un blocco/gruppo;
- esecuzione delle rotazioni;
- visualizzazione delle facce da più viste;
- rilevazione automatica degli allineamenti e dei blocchi;
- rilevazione della vittoria;
- schermata finale e rivincita;
- regolamento consultabile nell'app;
- statistiche locali di base;
- installazione come PWA e funzionamento offline per le partite locali.

Non implementare account, registrazione, chat, acquisti, pubblicità o backend dati non necessari. L'online multiplayer in tempo reale è una possibile fase successiva e non deve rallentare la prima versione.

---

# 3. Regolamento di gioco — versione base da implementare

Il testo seguente costituisce il regolamento operativo del primo prototipo. Va mostrato nell'app in una sezione “Regole”, con linguaggio semplice e illustrazioni di supporto.

## 3.1 Componenti

- Una base fissa con il simbolo del **Fuoco Sacro**.
- Sei blocchi, ciascuno a forma di prisma esagonale.
- Ogni blocco ha sei facce laterali e una sola faccia laterale contrassegnata dall'emblema del Totem (animale).
- Ogni blocco ha un orientamento iniziale casuale.
- I sei blocchi vengono posizionati in ordine casuale uno sopra l'altro.
- Il numero dei giocatori è da 2 a 6.

## 3.2 Scopo

I giocatori devono allineare progressivamente i blocchi del Totem. Un blocco è allineato quando la sua faccia contrassegnata dal Totem guarda nella stessa direzione della faccia contrassegnata del blocco immediatamente inferiore.

Il blocco inferiore è allineato quando la propria faccia del Totem guarda il Fuoco Sacro sulla base.

Gli allineamenti diventano permanenti: un blocco allineato non può più essere ruotato da solo, ma può continuare a ruotare insieme al gruppo di blocchi al quale è collegato.

**Vince il giocatore che, con una singola mossa legale, porta l'intero Totem nella configurazione completamente allineata.**

Non usare la regola “vince chi fa l'ultima rotazione” o la regola misère: la condizione di vittoria è quella appena specificata.

## 3.3 Turno

Al proprio turno il giocatore:

1. Seleziona un blocco del Totem.
2. L'interfaccia evidenzia il blocco e gli eventuali blocchi solidali che si muoveranno insieme.
3. Sceglie il numero di scatti di rotazione da effettuare.
4. Conferma con il pulsante **RUOTA**.
5. Il sistema anima la rotazione in senso orario, a scatti di 60°.
6. Il motore aggiorna gli allineamenti, i collegamenti permanenti e verifica la vittoria.
7. Se la partita non è terminata, il turno passa al giocatore successivo.

La rotazione è esclusivamente oraria. Uno scatto equivale a 60°. Una rotazione di 360° non cambia lo stato e non deve essere proposta come mossa utile.

## 3.4 Allineamento e blocco

- Il riferimento angolare è il Fuoco Sacro sulla base.
- Il primo blocco si allinea quando la sua faccia del Totem coincide con la direzione del Fuoco Sacro.
- Ogni blocco successivo si allinea quando la sua faccia del Totem coincide con quella del blocco immediatamente inferiore.
- Quando due elementi adiacenti si allineano, il loro collegamento diventa permanente.
- I due blocchi collegati non possono più ruotare separatamente.
- Possono però ruotare insieme quando il giocatore seleziona il gruppo rigido che li comprende.
- I collegamenti già acquisiti non devono mai rompersi.
- Quando il gruppo collegato al Fuoco Sacro comprende tutti e sei i blocchi, il Totem è completo e vince il giocatore che ha effettuato la mossa che ha completato il collegamento.

## 3.5 Precisazione tecnica necessaria per il prototipo

Per rendere non ambiguo il movimento, implementa il seguente modello di gruppi rigidi:

- Due blocchi consecutivi uniti da un collegamento permanente appartengono allo stesso gruppo rigido.
- Un blocco non collegato ad altri costituisce un gruppo composto da un solo blocco.
- Se il giocatore seleziona un blocco appartenente a un gruppo rigido non ancorato al Fuoco Sacro, ruota l'intero gruppo come un'unica unità.
- I blocchi esterni al gruppo selezionato restano fermi, salvo che vengano uniti al gruppo durante la rotazione.
- Il gruppo che comprende il blocco inferiore già collegato al Fuoco Sacro è ancorato alla base e non può essere ruotato autonomamente.
- Durante una rotazione multipla, ogni scatto da 60° viene elaborato in sequenza. Se il gruppo mobile si allinea con il gruppo adiacente, i due gruppi si uniscono immediatamente e da quel momento ruotano insieme per gli scatti successivi della stessa mossa.
- Se il gruppo mobile si collega al gruppo ancorato alla base, il gruppo diventa ancorato. La rotazione termina immediatamente: non è possibile continuare a ruotare una struttura collegata al Fuoco Sacro.
- Se una mossa collega simultaneamente o in successione tutti i blocchi alla base, il giocatore vince immediatamente.

Questa è la formalizzazione MVP della frase “un blocco allineato non si ruota da solo, ma può ruotare insieme agli altri”. Mantieni questa logica isolata nel motore di gioco, così che possa essere modificata senza riscrivere UI, bot o renderer.

## 3.6 Regola di progressione per evitare partite infinite

Il gioco deve avere una conclusione. Introduci una regola di prototipo configurabile:

- **Regola predefinita MVP:** una mossa è valida solo se, durante la sequenza di rotazioni, produce almeno un nuovo collegamento permanente.
- Il giocatore sceglie il numero di scatti prima di confermare. Ogni scatto equivale a 60° orari.
- Il limite tecnico MVP è 30 scatti per mossa. È un limite di sicurezza per consentire eventuali fusioni in sequenza tra i gruppi; non deve essere presentato come una limitazione tematica del gioco.
- Quando il gruppo mobile si aggancia a un gruppo non ancorato, i gruppi si fondono e continuano a ruotare insieme per gli scatti rimanenti.
- Quando il gruppo mobile si aggancia al gruppo collegato al Fuoco Sacro, la rotazione termina immediatamente.
- Se il giocatore sceglie un numero di scatti che non produce alcun nuovo collegamento, la mossa non è valida e deve essere segnalata prima di applicarla.
- Poiché ogni mossa valida aumenta il numero di collegamenti permanenti e questi non possono essere rimossi, il numero di mosse è finito: ci sono al massimo sei collegamenti tra base e blocchi.

Questa regola di progressione è un'assunzione di design da rendere configurabile (`mustCreateLockPerMove`). Documentala chiaramente nel codice e nel regolamento. Non nasconderla. Aggiungi anche un'opzione di test `mustCreateLockPerMove=false` per verificare, nel simulatore, se senza obbligo di progresso si producono cicli o partite interminabili. La modalità normale dell'app deve usare `true` finché i test di design non dimostrano un'alternativa migliore.

## 3.7 Preparazione della partita

1. I sei blocchi vengono mescolati.
2. Ogni blocco riceve un orientamento casuale fra 0° e 300°, in multipli di 60°.
3. La base resta fissa e il Fuoco Sacro definisce il riferimento 0°.
4. Gli allineamenti già presenti casualmente all'inizio vengono riconosciuti e bloccati automaticamente.
5. Se il totem risulta già completamente allineato al setup, genera un'altra configurazione.
6. Si sorteggia il primo giocatore.

Usa un generatore casuale seedabile, in modo che i test possano riprodurre esattamente una configurazione.

## 3.8 Chiarimenti visibili nel regolamento

Inserisci esempi illustrati che chiariscano:

- cosa significa uno scatto di 60°;
- come si riconosce la faccia del Totem;
- come funziona l'allineamento relativo;
- come due blocchi diventano un gruppo rigido;
- perché un blocco bloccato può ancora muoversi insieme al proprio gruppo;
- perché il gruppo collegato al Fuoco Sacro non può più muoversi;
- come una singola mossa può completare l'intero Totem.

---

# 4. Modello matematico e motore di gioco

Il motore deve essere indipendente da React e non deve contenere codice grafico.

## 4.1 Orientamenti

Ogni blocco ha un orientamento intero `0..5`, dove ogni unità equivale a 60°.

- `0` = faccia del Totem rivolta verso il Fuoco Sacro/frontale.
- `1` = 60° in senso orario.
- `2` = 120°.
- `3` = 180°.
- `4` = 240°.
- `5` = 300°.

Normalizzare sempre con modulo 6.

Rappresentare gli allineamenti relativi:

- `d[0] = orientation[0] - baseOrientation mod 6`.
- `d[i] = orientation[i] - orientation[i-1] mod 6`, per i da 1 a 5.

Un collegamento è allineato quando `d[i] === 0`. Il collegamento del primo blocco usa il Fuoco Sacro come elemento inferiore.

Usa gli orientamenti relativi per verificare rapidamente gli allineamenti. Non affidarti alla sola posizione grafica.

## 4.2 Stato di gioco

Definisci tipi TypeScript espliciti, ad esempio:

- `BlockDefinition`: id, animal, colorPalette, faceArtKey.
- `BlockState`: blockId, orientation (0..5), stackIndex.
- `LockState`: link tra base/B1 e tra coppie consecutive, locked boolean.
- `RigidGroup`: lista ordinata di blockId, anchored boolean.
- `Player`: id, name, type (`human` | `bot`), botLevel, avatarKey, color.
- `GameState`: seed, blocks, locks, groups, players, currentPlayerIndex, moveHistory, status, winnerId, rulesConfig, repeatedStateKeys.
- `Move`: selectedBlockId, selectedGroupBlockIds, steps, resultingLocks, stateHash.

La rappresentazione dei gruppi deve poter essere ricalcolata dai collegamenti, senza mantenere copie divergenti.

## 4.3 Funzioni pure richieste

Implementa funzioni pure e testabili:

- `createInitialGame(seed, players, rulesConfig)`
- `getRelativeOrientations(state)`
- `getLockedLinks(state)`
- `deriveRigidGroups(state)`
- `isGroupAnchored(state, groupId)`
- `getLegalMoves(state)`
- `simulateMove(state, move)`
- `validateMove(state, move)`
- `applyMove(state, move)`
- `checkVictory(state)`
- `getWinner(state)`
- `getAvailableViews()`
- `getStateHash(state)`
- `serializeGame(state)` / `deserializeGame(data)`

Non mutare direttamente lo stato precedente: ogni transizione deve restituire un nuovo stato immutabile.

## 4.4 Regole di movimento e controlli

- Il numero di scatti richiesto è da 1 a 30, con incremento di 1. Ogni scatto equivale a 60° orari. Il renderer deve animare ogni scatto e processare gli eventuali agganci progressivi.
- La direzione è sempre oraria.
- Si può selezionare solo un gruppo non ancorato alla base.
- Se l'utente tocca un blocco appartenente a un gruppo rigido, la selezione deve evidenziare tutto il gruppo che si muoverà.
- Durante l'animazione ogni scatto deve rispettare il modello di gioco.
- Gli allineamenti diventano permanenti appena si verificano.
- I collegamenti permanenti non possono mai essere rimossi.
- Se il gruppo si collega al Fuoco Sacro, si ancora e la rotazione termina.
- Se il gruppo completo raggiunge la base, la partita termina e il giocatore corrente vince.
- Non accettare mosse non valide dal frontend. La validazione deve avvenire nel motore.

## 4.5 Audit matematico obbligatorio

Prima di dichiarare concluso il motore, esegui una verifica matematica delle regole.

In particolare:

- Verifica che ogni stato non finale abbia almeno una mossa legale quando `mustCreateLockPerMove=true`.
- Verifica che ogni mossa legale produca almeno un nuovo collegamento.
- Verifica che il numero di collegamenti permanenti non diminuisca mai.
- Verifica che la partita termini in un numero limitato di mosse.
- Verifica se esistono configurazioni iniziali già vinte o senza mosse; il setup deve rigenerarle o gestirle esplicitamente.
- Verifica se, con la regola di progressione, il numero massimo di turni è limitato dal numero di collegamenti iniziali mancanti.
- Confronta il modello con la variante `mustCreateLockPerMove=false` e misura la presenza di cicli.
- Verifica se il vantaggio del primo giocatore è eccessivo e pubblica i risultati in `docs/game-balance-report.md`.

**Non dichiarare che il gioco è strategicamente equilibrato senza averlo testato.** Se i test dimostrano che la strategia ottimale si riduce a una parità banale o che alcune configurazioni sono già decise, descrivilo chiaramente e proponi varianti sperimentali separate, senza modificare silenziosamente il regolamento base.

---

# 5. Bot e livelli di abilità

I bot devono essere realmente distinti per capacità decisionale. Non basta cambiare il nome o introdurre una percentuale casuale su uno stesso algoritmo.

Il motore dei bot deve essere indipendente dalla UI e deve restituire una mossa valida. Se il bot non trova una mossa, deve restituire un risultato esplicito, non bloccare la partita.

## Livello 1 — Cucciolo

- Sceglie casualmente fra le mosse legali.
- Non deve mai effettuare mosse illegali.
- Ha una valutazione minima dello stato e tende a scegliere gruppi casuali.
- Serve a dare una partita rilassata ai principianti.

## Livello 2 — Esploratore

- Controlla sempre se esiste una mossa che completa immediatamente il Totem: se esiste, la sceglie.
- In assenza di vittoria immediata, preferisce mosse che producono nuovi collegamenti senza regalare troppo facilmente la vittoria al giocatore successivo.
- Usa una funzione euristica semplice basata su numero di gruppi, collegamenti mancanti, dimensione dei gruppi e opportunità di fusione.

## Livello 3 — Stratega

- Usa ricerca look-ahead almeno a 2-3 turni.
- Simula le risposte degli avversari.
- Valuta le mosse in base alla probabilità di vittoria, non solo al numero di blocchi allineati.
- Deve saper riconoscere una mossa che sembra vantaggiosa ma lascia all'avversario una vittoria immediata.

## Livello 4 — Sciamano

- Usa ricerca più profonda con iterative deepening, ordinamento delle mosse, memoizzazione e tabella di trasposizione.
- Per due giocatori usa negamax/minimax con alpha-beta pruning.
- Per 3-6 giocatori usa una strategia multiplayer esplicita (Max-n oppure paranoid search), documentando il criterio scelto e perché.
- Deve distinguere vittoria immediata, posizione favorevole, posizione neutra e posizione di rischio.

## Livello 5 — Maestro del Totem

- Utilizza un solver esatto quando la dimensione dello stato lo consente.
- Per 2 giocatori cerca la soluzione ottimale fino a fine partita, sfruttando il limite massimo di durata garantito dalla regola di progressione.
- Per 3-6 giocatori usa il migliore algoritmo multiplayer implementabile con ricerca completa o quasi completa, con budget temporale configurabile.
- Usa transposition table, hash stabile, move ordering e riduzione di simmetrie solo quando matematicamente corretta.
- Deve essere il bot più forte nei tornei interni.

## Requisiti comuni dei bot

- Nessuna chiamata a LLM o servizi esterni durante la partita.
- Calcolo locale, deterministico a parità di seed e stato quando richiesto.
- Tempi di risposta adeguati a smartphone; usare Web Worker per i livelli 4 e 5 se la ricerca può bloccare il thread UI.
- Mostrare un breve indicatore “Sta pensando…” durante la ricerca.
- Nessun accesso diretto al DOM dal motore AI.
- Configurare un budget massimo di calcolo per livello.
- I bot devono rispettare esattamente il motore regole e non conoscere informazioni non presenti nello stato pubblico.

## Test di forza dei bot

Crea una modalità di simulazione bot-vs-bot non visibile all'utente normale, attivabile in sviluppo.

Esegui almeno:

- tornei con molti seed iniziali;
- partite con ogni livello contro ogni altro livello;
- alternanza delle posizioni di partenza;
- partite da 2, 3, 4, 5 e 6 giocatori;
- misurazione di win rate, durata, numero medio di rotazioni, numero di fusioni per mossa e tempo di calcolo.

Genera `docs/bot-benchmark.md` con i risultati reali dei test. Non inventare percentuali.

L'ordine di forza deve essere ragionevolmente monotono: il livello 4 dovrebbe battere il livello 2 più spesso di quanto il livello 2 batta il livello 4, e il livello 5 deve essere almeno pari o superiore al livello 4 nei casi testati. Se la struttura matematica del gioco non permette una differenza di forza significativa, documentalo e non simulare una falsa difficoltà.

---

# 6. Esperienza utente e schermate

## 6.1 Home

- Logo TOTEM in stile legno/intaglio, con piume e motivi geometrici originali.
- Sfondo illustrato dell'accampamento.
- Pulsanti: `Nuova partita`, `Regole`, `Statistiche`, `Impostazioni`.
- CTA principale grande e leggibile.

## 6.2 Setup partita

- Selettore numero giocatori: 2-6.
- Per ogni posto: Umano o Bot.
- Per i bot: livello 1-5.
- Nome e avatar per i giocatori umani.
- Colori/icone distintivi per identificare rapidamente i partecipanti.
- Possibilità di configurare una partita solo bot per test.
- Pulsante `Inizia partita`.

## 6.3 Schermata di gioco

Deve essere ottimizzata prioritariamente per un telefono in verticale.

Gerarchia consigliata:

1. Barra superiore compatta: logo/partita, pulsante home, aiuto e impostazioni.
2. Indicazione del giocatore di turno, con avatar e colore ben visibili.
3. Totem centrale molto grande, protagonista della schermata. Il totem deve occupare la maggior parte dello spazio verticale disponibile.
4. Selettore delle viste compatto, preferibilmente in una riga scorrevole o in un pannello richiudibile; non deve sottrarre troppo spazio al totem.
5. Pannello inferiore con blocco/gruppo selezionato, numero di scatti e pulsante `RUOTA`.
6. Indicatore di avanzamento: collegamenti consolidati e collegamenti ancora da completare, senza mostrare suggerimenti strategici ai giocatori.

Non riempire la schermata con pannelli laterali come nella versione desktop. Su smartphone il totem deve essere grande e leggibile, con controlli raggiungibili dal pollice.

## 6.4 Interazione con il totem

- Tocco su un blocco: seleziona il suo gruppo rigido.
- Evidenzia il gruppo selezionato con contorno luminoso o alone, senza coprire l'emblema animale.
- Mostra un piccolo badge con il numero del blocco selezionato e quanti blocchi si muoveranno.
- I blocchi ancorati al Fuoco Sacro devono apparire chiaramente bloccati (piccolo simbolo lucchetto o incisione dedicata).
- Un blocco già appartenente a un gruppo non deve poter essere selezionato come elemento indipendente: toccarlo seleziona il gruppo completo.
- Il selettore delle rotazioni deve consentire da 1 a 30 scatti, con controllo `−` / `+` e valore numerico ben visibile. Mostrare anche l'equivalente angolare (es. 3 scatti = 180°). La scelta deve essere visibile prima di premere `RUOTA`.
- Durante la rotazione, anima scatti successivi di 60°. Se una fusione avviene durante la mossa, mostra visivamente il blocco/gruppo che si aggancia agli altri.
- Disabilita temporaneamente input e pulsanti mentre l'animazione è in corso.
- Dopo la mossa, aggiorna turno, allineamenti, gruppi e stato partita.

## 6.5 Viste

Implementa preset: Fronte, Retro, Sinistra, Destra, Alto, Assonometrica.

- Fronte è la vista predefinita.
- Le viste devono mantenere identiche dimensioni e identico stato dei blocchi.
- Non duplicare lo stato per vista.
- Il cambio vista modifica solo la proiezione grafica.
- Le viste laterali devono consentire di riconoscere la faccia animale e i lati decorati.
- La vista Alto deve chiarire l'orientamento delle sei facce.
- La vista Assonometrica deve mostrare il volume dei prismi.
- Durante la selezione si deve poter identificare il blocco corrispondente anche nelle viste laterali.

## 6.6 Vittoria

- Animazione breve del Fuoco Sacro che si illumina.
- Il totem completato viene evidenziato senza nasconderlo.
- Mostrare il nome/avatar del vincitore.
- Pulsanti: `Rivincita`, `Nuova partita`, `Home`.
- Registrare il risultato nelle statistiche locali.

## 6.7 Regole e tutorial

Creare una schermata consultabile anche durante il gioco:

- preparazione;
- obiettivo;
- come ruotare;
- allineamento relativo;
- gruppi rigidi;
- Fuoco Sacro e ancoraggio;
- condizione di vittoria;
- esempio animato di una mossa.

Prevedere un tutorial iniziale in 3-4 passaggi, saltabile.

---

# 7. Specifiche responsive e qualità visiva

- Mobile-first, testare almeno larghezze 360, 375, 390, 414 e 430 px.
- Supportare anche tablet e desktop senza deformare il totem.
- Usare `100dvh` e safe areas per evitare che i controlli finiscano sotto le barre del browser.
- Dimensioni touch consigliate almeno 44x44 px; pulsante `RUOTA` più grande.
- Testi leggibili, contrasto adeguato, niente font sottili.
- La schermata di gioco non deve richiedere scroll verticale su uno smartphone standard durante una partita.
- Evitare che il selettore viste, i giocatori o le istruzioni coprano il totem.
- Preferire transizioni rapide, senza animazioni lente che rendano frustrante il turno.
- Prevedere `prefers-reduced-motion`.
- Il gioco deve essere utilizzabile con tastiera su desktop, ma l'esperienza primaria è touch.

---

# 8. Architettura tecnica

## 8.1 Stack consigliato

Usa:

- React + TypeScript.
- Vite.
- Cloudflare Vite plugin (`@cloudflare/vite-plugin`).
- Wrangler.
- CSS Modules o CSS organizzato per componenti; Tailwind è facoltativo, non obbligatorio.
- SVG/Canvas 2D per il renderer del totem.
- Vitest per unit test.
- Playwright per test end-to-end essenziali.
- ESLint e TypeScript strict.
- PWA con manifest e service worker, usando una soluzione compatibile con Vite.

Non usare Next.js: per questo prodotto è sufficiente una SPA React, prevalentemente client-side, e React + Vite si integra direttamente con Cloudflare Workers.

Comando iniziale consigliato se il repository è vuoto:

```bash
npm create cloudflare@latest -- totem --framework=react
```

Adatta poi lo scaffold alla struttura di questo prompt. La configurazione deve usare il Cloudflare Vite plugin e Wrangler, non una configurazione improvvisata.

## 8.2 Cloudflare

- Pubblicare la SPA come Worker con asset statici su Cloudflare Workers.
- Usare `wrangler.jsonc` o la configurazione corrente generata dallo scaffold.
- Conservare l'app giocabile senza backend: motore di gioco, setup, bot e statistiche locali girano nel browser.
- Non creare D1, R2 o Durable Objects finché non esiste una funzione che li richiede.
- Preparare un'interfaccia `GameRepository`/`MatchService` in modo da poter aggiungere in futuro salvataggi cloud e multiplayer.
- Se in una fase successiva si aggiunge multiplayer online in tempo reale, valutare Cloudflare Durable Objects con WebSocket per coordinare lo stato autorevole della stanza; non implementare questa parte nel MVP.
- Non inserire token Cloudflare o altre credenziali nel repository.

## 8.3 GitHub e CI

- Repository GitHub autonomo, nome suggerito `totem-game`.
- `main` deve sempre contenere una versione funzionante.
- Aggiungere `.gitignore`, `README.md`, `LICENSE` solo se l'utente decide la licenza, `.env.example` se necessario.
- Aggiungere GitHub Actions per pull request e push: installazione pulita, lint, typecheck, test, build.
- Configurare il deploy Cloudflare tramite Workers Builds collegato al repository GitHub oppure GitHub Actions con secrets `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID`.
- Non tentare un deploy reale senza autenticazione e autorizzazione dell'utente.
- Documentare in `docs/deployment.md` la connessione GitHub-Cloudflare e i passaggi per il primo deploy.

Script npm minimi:

```json
{
  "dev": "vite",
  "build": "tsc -b && vite build",
  "preview": "vite preview",
  "lint": "eslint .",
  "typecheck": "tsc --noEmit",
  "test": "vitest run",
  "test:watch": "vitest",
  "test:e2e": "playwright test",
  "deploy": "wrangler deploy"
}
```

Adatta gli script allo scaffold effettivo e assicurati che funzionino.

---

# 9. Struttura del codice suggerita

Organizza il codice in moduli chiari, ad esempio:

```text
src/
  app/
    App.tsx
    routes.tsx
  domain/
    model/
      types.ts
      constants.ts
      orientation.ts
      state.ts
    rules/
      alignment.ts
      groups.ts
      legalMoves.ts
      applyMove.ts
      victory.ts
      rulesConfig.ts
    ai/
      evaluation.ts
      moveOrdering.ts
      minimax.ts
      maxN.ts
      exactSolver.ts
      botFactory.ts
  rendering/
    geometry/
      hexPrism.ts
      projections.ts
      cameraPresets.ts
    components/
      TotemRenderer.tsx
      TotemBlock.tsx
      SacredFireBase.tsx
      AnimalEmblem.tsx
  features/
    home/
    setup/
    game/
    rules/
    statistics/
    settings/
  components/
    Button.tsx
    PlayerBadge.tsx
    RotationStepper.tsx
    ViewSelector.tsx
    Modal.tsx
  services/
    localStorage.ts
    gameRepository.ts
  workers/
    bot.worker.ts
  styles/
    tokens.css
    global.css
    game.css
  test/
```

Puoi modificarla se hai una soluzione migliore, ma mantieni la separazione netta tra dominio, AI, rendering e interfaccia.

---

# 10. Salvataggi e PWA

- Salvare preferenze, nome giocatore, statistiche e partite recenti in IndexedDB o localStorage.
- Non salvare credenziali o dati personali non necessari.
- Supportare ripresa di una partita locale interrotta, se possibile.
- Manifest con nome TOTEM, icone, tema coerente e modalità standalone.
- Cache offline dell'app shell, CSS, JS e immagini necessarie.
- Le partite contro bot e pass-and-play devono funzionare offline dopo il primo caricamento.
- Gestire correttamente aggiornamenti della PWA senza perdere una partita in corso.

---

# 11. Test obbligatori

## 11.1 Unit test del motore

Testare almeno:

1. conversione orientamento/rotazione;
2. modulo 6 e normalizzazione;
3. allineamento del blocco inferiore con Fuoco Sacro;
4. allineamento relativo tra blocchi consecutivi;
5. creazione automatica dei lock iniziali;
6. derivazione dei gruppi rigidi;
7. ancoraggio del gruppo al Fuoco Sacro;
8. blocco che non può essere ruotato indipendentemente;
9. gruppo rigido che ruota come unità;
10. fusione di due gruppi durante una rotazione;
11. stop automatico quando il gruppo si ancora alla base;
12. vittoria quando tutti e sei i blocchi risultano collegati;
13. impossibilità di rompere un lock;
14. impossibilità di ruotare il gruppo ancorato;
15. impossibilità di mosse con 0 o più di 30 scatti;
16. obbligo di almeno un nuovo lock nella modalità MVP;
17. riproducibilità del setup a parità di seed.

## 11.2 Test AI

- Ogni bot restituisce sempre una mossa legale.
- Il bot sceglie sempre una vittoria immediata quando disponibile.
- I livelli superiori non devono essere sistematicamente peggiori dei livelli inferiori nei benchmark.
- Testare partite bot-vs-bot per tutti i numeri di giocatori da 2 a 6.
- Controllare che nessuna partita resti bloccata.

## 11.3 Test end-to-end

Con Playwright:

- apertura home;
- avvio nuova partita;
- setup 2 giocatori;
- avvio partita contro bot;
- selezione blocco;
- selezione gruppo;
- scelta rotazioni;
- esecuzione mossa;
- passaggio turno;
- vittoria e schermata finale;
- accesso alle regole;
- responsive in viewport smartphone.

## 11.4 Test visivi

- Verificare che il totem non sia tagliato.
- Verificare che tutti i sei blocchi siano visibili.
- Verificare che la faccia animale resti leggibile.
- Verificare che i controlli non coprano il totem.
- Verificare tutte le viste.
- Verificare che la selezione di un gruppo mostri chiaramente quali blocchi si muoveranno.

---

# 12. Prestazioni e robustezza

- Animazioni fluide su smartphone di fascia media.
- Evitare ricalcoli grafici non necessari.
- Il renderer deve essere derivato dallo stato, non essere la fonte dello stato.
- Il motore AI non deve bloccare l'interfaccia: usare Web Worker per i livelli più alti.
- Gestire doppio tap, conferme ripetute e input durante un'animazione.
- Se la pagina viene ricaricata, recuperare una partita salvata o proporre di riprenderla.
- Gestire errori di storage e indisponibilità offline con messaggi comprensibili.

---

# 13. Roadmap di implementazione

Procedi in questo ordine. Non saltare direttamente alla grafica finale.

## Fase 1 — Fondazioni e verifica delle regole

- Inizializza React + Vite + TypeScript + Cloudflare Vite plugin.
- Crea il modello di stato e il motore puro.
- Implementa setup casuale e transizioni.
- Scrivi gli unit test.
- Esegui l'audit matematico e scrivi `docs/game-balance-report.md`.
- Non proseguire se il motore ha bug o stati non gestiti.

## Fase 2 — Renderer del Totem

- Crea un renderer SVG/Canvas deterministico.
- Disegna sei prismi esagonali con emblemi animali originali.
- Implementa vista frontale, retro, sinistra, destra, alto e assonometrica.
- Implementa hit-testing per selezionare i blocchi.
- Verifica coerenza delle facce e orientamenti in tutte le viste.

## Fase 3 — Interfaccia e partita umana

- Crea home, setup, schermata di gioco, regolamento e fine partita.
- Implementa controlli touch e animazioni delle rotazioni.
- Implementa indicatori di turno e gruppi bloccati.
- Ottimizza il layout smartphone.

## Fase 4 — Bot

- Implementa i cinque livelli.
- Aggiungi Web Worker per i livelli più forti.
- Esegui tornei automatici e benchmark.
- Documenta risultati e differenze tra i livelli.

## Fase 5 — PWA, test e deploy

- Configura PWA e cache offline.
- Completa test unitari ed end-to-end.
- Configura CI GitHub Actions.
- Configura Wrangler e deploy Cloudflare.
- Scrivi README con istruzioni locali e di deploy.
- Esegui `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` e i test e2e disponibili.

---

# 14. Criteri di accettazione

La prima versione è accettabile solo se:

- Si avvia in locale con un comando documentato.
- È giocabile integralmente da smartphone.
- Il totem è grande, centrale e leggibile.
- I sei blocchi sono prismi esagonali, non parallelepipedi quadrati.
- Le viste sono coerenti e non alterano lo stato del gioco.
- Le regole di allineamento e blocco sono implementate nel motore, non simulate solo graficamente.
- Le mosse illegali sono impedite.
- Il giocatore può selezionare e ruotare un blocco/gruppo con gli scatti previsti.
- La vittoria viene rilevata correttamente.
- È possibile giocare contro bot di cinque livelli.
- Il livello dei bot è documentato e supportato da benchmark.
- Le partite locali funzionano offline dopo il primo caricamento.
- I test principali passano.
- Il progetto è pronto per essere collegato a GitHub e pubblicato su Cloudflare.

---

# 15. Come devi lavorare

- Procedi autonomamente, senza fermarti a chiedere conferma per ogni decisione tecnica ordinaria.
- Prima di introdurre dipendenze, valuta se sono realmente necessarie.
- Non creare funzionalità finte o pulsanti senza azione.
- Non usare dati fittizi per dichiarare completati test o benchmark.
- Se un requisito è ambiguo e condiziona la correttezza delle regole, documenta l'assunzione e isola la parte in modo modificabile; non nascondere la scelta.
- Se scopri una contraddizione matematica, fermati su quel punto, crea un test che la dimostri e scrivi una proposta correttiva separata. Non modificare arbitrariamente il regolamento.
- Mantieni il codice leggibile, tipizzato, modulare e commentato dove il ragionamento matematico non è ovvio.
- Dopo ogni fase esegui i test e correggi gli errori prima di passare alla successiva.
- Non fare deploy reale finché non sono disponibili le credenziali Cloudflare e l'utente non ha chiesto di pubblicare.

## Deliverable finali richiesti

1. App TOTEM funzionante.
2. Codice completo in TypeScript.
3. Renderer del totem e viste multiple.
4. Regolamento integrato nell'app.
5. Cinque livelli di bot.
6. Test automatici.
7. `README.md` con istruzioni per avvio, test e build.
8. `docs/game-balance-report.md` con analisi matematica e limiti del regolamento.
9. `docs/bot-benchmark.md` con benchmark reali dei bot.
10. `docs/deployment.md` con istruzioni GitHub/Cloudflare.
11. PWA installabile e giocabile offline.

**Inizia ora: ispeziona il repository e le due immagini in `references/`, poi realizza la Fase 1 prima di passare alle successive.**
