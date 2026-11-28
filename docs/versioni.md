# Versioni del gioco: Classica e Advanced

## Il gioco base: Classico più Sonno
**Dal 27/11/2026 il Sonno fa parte del gioco base** (home → «Gioca», contro i bot e in due sullo stesso telefono): oltre a girare un gruppo di teste si può, una volta a testa, addormentare un animale (regole sotto). Non è più un'opzione.
Il resto del gioco è il **Classico**, che resta bello perché **immediato** e va protetto: una sola azione di base (girare un gruppo), regole spiegabili in un minuto.

- Il Sonno vale **in tutte le modalità di gioco**: contro i bot, in due sullo stesso telefono, nelle **partite online** (protocollo 4: una mossa con 0 scatti addormenta un animale; le stanze salvate prima restano classiche) e nella **partita guidata**. Fa eccezione il **Makoka del giorno**: resta un puzzle con le sole rotazioni (risolto con le regole classiche).
- Le **partenze equilibrate** hanno tabelle dedicate al Sonno (`src/domain/interlock/startClassesSleep.ts`, generate da `scripts/genStartsSleep.ts`); quelle del Classico (`startClasses.ts`) servono al puzzle e alle stanze online vecchie.
- Non si cambiano le regole di base (le rotazioni, i limiti di scatti, la prima mossa di un solo scatto, la torta). Sono permessi correzioni, interfaccia e accessibilità, bilanciamento dei totem di partenza, punteggi e classifica, bot e contenuti.
- Ogni proposta che aggiunge altre azioni, poteri o varianti va nella versione **Advanced**, e si adotta solo se aumenta molto le variabili mantenendo la stessa semplicità.
- **Punteggi**: le partite contro i bot con il Sonno danno punti e bravura come tutte le altre.

## Variante di prova: «Il Fuoco per ultimo»
Opzione nella schermata «Gioca» (Regole → Il Fuoco per ultimo), contro i bot e in due sullo stesso telefono; non cambia il gioco base.
La base non può fermarsi sul Fuoco finché le altre teste non sono tutte allineate: l'unica mossa che la porta sul Fuoco è quella che fa
Makoka (se non c'è nessun'altra mossa, è permessa). Il resto è il gioco base con il Sonno. Codice: `fireLast` in `SleepState`
(`src/domain/interlock/sleep.ts`: mosse, massimo di scatti, solutore e bot); test in `src/domain/test/fireLast.test.ts` e `e2e/firelast.spec.ts`.
Limiti voluti finché è una prova: **non dà punti**, niente regola della torta (le tabelle sono quelle del gioco base), non c'è online né nel
Makoka del giorno. Le partenze sono quelle equilibrate del gioco base: con questa regola chi inizia vince circa il 52% (misura in
`docs/laboratorio-dinamiche.md`).

## Variante di prova: «la Rabbia»
Seconda opzione nella schermata «Gioca» (Regole → Con la Rabbia), contro i bot e in due sullo stesso telefono; non cambia il gioco base. Motivazione e misure: `docs/sintesi-profondita.md` (Sonno + Rabbia: finale 34 volte più grande, profondità 69% → 93%, equilibrio invariato).
Oltre al Sonno, **una volta per giocatore, al posto della mossa**, si fa arrabbiare un animale (dal cerchio degli spiriti: tocchi la testa, tocchi la pietra «Grr», confermi toccandola di nuovo o tenendo premuto). Se l'animale è allineato con un vicino si **stacca subito di uno scatto**. Durante la mossa dell'avversario
l'animale arrabbiato **non può chiudere nessun collegamento** che lo riguarda (con un vicino o, se è la base, con il Fuoco); se questo non lascia nessuna mossa, tutte tornano permesse. Poi passa. **Ogni animale riceve un solo effetto (sonno o rabbia) per partita**, da chiunque, e finché un animale dorme o è arrabbiato nessuno può usare un'altra azione speciale; mai alla prima mossa.
Codice: `rage`, `angry`, `rageUsed` in `SleepState` (`src/domain/interlock/model.ts`), mosse con `steps` −1 (`src/domain/interlock/sleep.ts`: `canRage`, `canRageAnimal`, `rotationMoves` con il divieto, `applySleepMove`); bot: lo stato di ricerca conosce la rabbia; il **Maestro non usa il solutore esatto** (non sta in memoria nel browser): `botRageMove` approfondisce fino a 13 mezzi turni con una memoria delle posizioni e un tetto di 1,8 s (in media 0,7 s) e, se non vede una vittoria forzata, sceglie tra le mosse che non perdono quella che lascia all'avversario meno risposte sicure. Contro il Difficile vince il 90% (era il 70% con la ricerca fissa a 9 mezzi turni), contro il Medio il 95%; il Difficile e gli altri livelli restano com'erano. La replay giudica le mosse con una ricerca limitata a 7 mezzi turni («mossa vincente» = vittoria forzata entro l'orizzonte, «errore» = vittoria forzata mancata o regalata, «nessuna vittoria forzata in vista» altrimenti); test in `src/domain/test/rage.test.ts` e `e2e/rage.spec.ts`.
Limiti voluti finché è una prova: **non dà punti**, niente regola della torta, non c'è online, né nel Makoka del giorno, né nella partita guidata; l'animale arrabbiato è segnalato con un «Grr!» e una fascia, non con un'immagine dedicata (da produrre).

## Icone degli effetti e segni sugli animali
Le azioni speciali hanno un'icona propria, nello stile delle pietre del cerchio degli spiriti (contorno scuro spesso, colori pieni, fondo profondo): **luna crescente con una stellina** su fondo indaco per il Sonno, **tre graffi d'artiglio** su fondo brace per la Rabbia, **due frecce che si rincorrono** su fondo verde acqua per l'Inseguimento (pronta, non ancora usata). Codice: `src/components/EffectIcon.tsx` (`EffectGlyph` per il solo disegno, `EffectMedal` per il medaglione tondo).
Le icone sostituiscono il testo «Zz» e «Grr» nelle pietre del cerchio e sulle sedie (medaglione luminoso se l'effetto è ancora disponibile, grigio e barrato se è già usato). Il testo «Zz» e «Grr!» resta come **indicazione dell'effetto in corso** accanto all'animale e nella fascia di stato.
Ogni animale che ha ricevuto un effetto (sonno o rabbia, il tetto è un effetto per animale) porta un **piccolo medaglione vicino al muso**, che resta per tutta la partita anche dopo che l'effetto è passato (`effectOfAnimal` in `src/domain/interlock/sleep.ts`, `fx` in `SleepState`; `data-testid="fx-<n>"`). Visibile anche nella replay.

## La versione Advanced è separata
La ricerca di profondità (poteri delle teste, spostamenti verticali, ecc.) vive in una modalità **a parte**: motore, regole, schermata di scelta e documentazione
sono distinti da quelli del Classico, e il Classico non ne dipende. I materiali di ricerca sono in `docs/modalita-sciamano.md` (poteri una tantum) e
`docs/modalita-advanced.md` (spostamenti verticali, in corso); gli strumenti di misura in `scripts/lab/`.

Principio per ogni regola Advanced: deve **aggiungere scelte vere** (esiti cambiati, più strade) senza rompere la finitezza della partita (niente cicli infiniti),
la verificabilità con il solutore e l'equilibrio tra i due giocatori.

## Il Sonno (regole)
Fa parte del gioco base (non c'è più l'opzione alla creazione della partita); il codice è separato dal motore classico (`src/domain/interlock/sleep.ts`), che resta per online, puzzle del giorno e partita guidata.
**Una volta a testa** (e **ogni animale si addormenta una sola volta per partita**, da chiunque), al posto di girare, si addormenta un animale a scelta, anche allineato (si tocca la sua testa e nel **cerchio degli spiriti** compare la pietra «Zz»; si conferma toccandola di nuovo o tenendo premuto sulla testa). Il dormiente è **come se non esistesse** per la mossa dell'avversario: non ruota, non conta; le teste si allineano con quella sotto di loro e la testa appena sopra il dormiente non ha nulla sotto (nemmeno il Fuoco): ruota liberamente, ma non fa un giro intero (massimo 5 scatti). Al risveglio i legami si ricalcolano (un legame con lui può essersi rotto). Finché uno dorme nessuno può addormentarne un altro; il totem è finito quando **tutte** le teste sono allineate (anche se una dorme: se non lo è, nessuno può finire); chi non ha mosse **salta il turno** (l'animale che dorme si sveglia e muove ancora chi ha appena mosso); mai alla prima mossa.
Disponibile contro i bot (Medio e Difficile lo usano quando serve) e con due persone sullo stesso telefono; anche **online**. Il bot (Maestro con solutore esatto) calcola in un Web Worker, quindi l'interfaccia non si blocca; con la regola della torta sceglie chi inizia dalla tabella del Sonno. Immagini: animale con gli occhi chiusi (tutti e sei) e colori un po' spenti, più «Zz»; procedura in `docs/prompt-occhi-chiusi.md`.
Misure e motivazioni: `docs/modalita-advanced.md` (sezione Sonno), `scripts/lab/sleepLab.ts`, `scripts/lab/sleep2Lab.ts`.

## Inseguimento (variante di prova «Rabbia e Inseguimento»)
Terza azione animale, solo contro i bot o in due sullo stesso telefono (niente punti, niente online). Include Sonno e Rabbia.
- **Regola**: una volta per giocatore, al posto della mossa (mai alla prima). Una testa gira di almeno 1 scatto con le regole normali (si ferma agli allineamenti); poi un altro gruppo, **con tutte le teste già allineate a lui**, gira in avanti fino ad avere la stessa direzione della prima, **saltando gli allineamenti** lungo la strada. **Non può chiudere il totem** (misurato: con 4 teste sbloccava la chiusura in una mossa nel 29% delle posizioni).
- **Chi può inseguire**: non un gruppo fermo al Fuoco, non chi ha già la stessa direzione, non il gruppo della prima testa (dopo la sua rotazione).
- **Effetto**: la prima testa riceve un effetto (icona «Insegui»), come per Sonno e Rabbia: un animale ne riceve uno solo per partita. Non è possibile usarlo mentre c'è un sonno o una rabbia in corso.
- **Interfaccia**: tocca una testa → scegli gli scatti → pietra «Insegui» → tocca uno dei gruppi evidenziati → «Conferma» o tieni premuto. Terza medaglia sotto il nome; il popup dei badge spiega la regola.
- **Bot**: stesso motore della Rabbia (Maestro con ricerca limitata nel tempo, Difficile a profondità 5). L'Inseguimento aggiunge fino a ~20 mosse per turno finché è disponibile.
- **Non incluso**: il Makoka differito (scartato).
- Test: `src/domain/test/chase.test.ts`, `e2e/chase.spec.ts` (anche sedie a 320/360/412 px).
