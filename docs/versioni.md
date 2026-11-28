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
Le azioni speciali hanno un'**illustrazione circolare** propria (28/11/2026): **lupo che dorme** con luna e «zzz» per il Sonno, **puma che ringhia** con i fulmini per la Rabbia, **gufo spaventato** per la Paura. File in `src/assets/effects/{sleep,rage,fear}.webp` (ritagliati dall'immagine fornita, sfondo trasparente). Codice: `src/components/EffectIcon.tsx` (`EffectMedal` per sedie, popup, pietre del cerchio degli spiriti e segno vicino al muso; `EFFECT_SRC`).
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
**Una volta a testa** (e **ogni animale si addormenta una sola volta per partita**, da chiunque), al posto di girare, si addormenta un animale a scelta, anche allineato (si tocca la sua testa e nel **cerchio degli spiriti** compare la pietra «Zz»; si conferma toccandola di nuovo o tenendo premuto sulla testa). Il dormiente è **come se non esistesse** per la mossa dell'avversario: non ruota, non conta; le teste si allineano con quella sotto di loro e la testa appena sopra il dormiente non ha nulla sotto (nemmeno il Fuoco): ruota liberamente, ma non fa un giro intero (massimo 5 scatti). Al risveglio i legami si ricalcolano (un legame con lui può essersi rotto). Finché uno dorme nessuno può addormentarne un altro; il totem è finito quando **tutte** le teste sono allineate; **se tutto si allinea alla mossa dell'avversario mentre un animale dorme, il totem è completo solo al risveglio (all'inizio del turno di chi l'ha addormentato) e vince lui** (28/11/2026: prima vinceva chi muoveva; chi gioca alla perfezione non lo permette mai, quindi le misure non cambiano); se l'animale non è allineato, nessuno può finire; chi non ha mosse **salta il turno** (l'animale che dorme si sveglia e muove ancora chi ha appena mosso); mai alla prima mossa.
Disponibile contro i bot (Medio e Difficile lo usano quando serve) e con due persone sullo stesso telefono; anche **online**. Il bot (Maestro con solutore esatto) calcola in un Web Worker, quindi l'interfaccia non si blocca; con la regola della torta sceglie chi inizia dalla tabella del Sonno. Immagini: animale con gli occhi chiusi (tutti e sei) e colori un po' spenti, più «Zz»; procedura in `docs/prompt-occhi-chiusi.md`.
Misure e motivazioni: `docs/modalita-advanced.md` (sezione Sonno), `scripts/lab/sleepLab.ts`, `scripts/lab/sleep2Lab.ts`.

## Rabbia: regole definitive (28/11/2026)
- **L'arrabbiato non si allinea mai**, senza eccezioni. Se ogni rotazione di chi deve muovere allineerebbe l'animale arrabbiato, quel giocatore **non ha mosse legali e perde**.
- **Chiusura scenica**: prima compare la scheda «Senza mosse!» (chi non può muovere e perché), poi il totem si chiude da solo e parte il Makoka. Nel replay l'ultima mossa mostra il totem chiuso e la spiegazione.
- **Stacco**: l'animale allineato che si fa arrabbiare si stacca di uno scatto; se quello scatto lo allineerebbe all'altro vicino o al Fuoco, la Rabbia **non si può usare** su di lui.
- Il Sonno non cambia: chi non ha mosse a causa del Sonno salta il turno, come prima.
- **Misure** (solutore esatto, 4 teste, dopo la prima mossa): chi muove vince 84,6% con la nuova regola contro 84,1% prima; con 5 teste (campione) 84,3%. Due effetti contemporanei (uno per giocatore, tipi diversi) cambiano poco: 84,1% a 4 teste, due effetti attivi nel 3,5% dei turni; **non adottati**.
- Test: `src/domain/test/rage.test.ts` (regola, 3000 partite casuali), `e2e/rage-stuck.spec.ts`.

## Paura (variante di prova «Sonno, Rabbia e Paura»)
Terzo effetto, solo contro i bot o in due sullo stesso telefono (niente punti, niente online). Include Sonno e Rabbia. Versione scelta: «solo rompe».
- **Regola**: una volta per giocatore, al posto della mossa (mai alla prima), solo se non c'è un altro effetto in corso. Una testa (anche allineata, anche ferma al Fuoco) si sposta in verticale in un altro posto **mantenendo il suo orientamento**; le altre scivolano (cadono se sale, si alzano se scende). **Può rompere allineamenti ma non crearne di nuovi** (né con un'altra testa né con il Fuoco); niente spostamenti che non cambiano il totem. L'effetto finisce subito. L'animale spostato conserva il segno «Paura»: ogni animale riceve un solo effetto per partita. La Paura non può chiudere il totem.
- **Interfaccia**: tocca una testa → pietra «Paura» → tocca uno dei posti evidenziati → «Conferma» o tieni premuto. Le teste scivolano con un'animazione; il segno e il nome seguono l'animale. Terza medaglia sotto il nome (a 320/360/412 px stanno dentro lo schermo); popup di spiegazione; didascalie e replay.
- **Dominio**: `SleepState.perm` (posto → animale), `fearMoves`, `canFear`, mosse `{ pos, steps: -2, to }`; il bot (St) tiene la maschera degli animali con effetto e la rimappa a ogni spostamento.
- **Misure di laboratorio** (solutore esatto, 4 teste; Sonno + Rabbia → + Paura «solo rompe»): partita perfetta 35,9 → 45,2 mezzi turni (+26%), scelte per turno 8,1 → 10,2 (+26%), equilibrio invariato (84,6% → 84,2%); chi vede 32 mezzi turni perde il 95,9% contro 82,1%. A 5 teste (campione) 43,6 → 62,5 e 9,5 → 12,5 scelte. Albero di gioco a 6 teste stimato 10¹⁶·⁵ → 10¹⁹·⁷. Confronto con tris, Forza 4, dama, scacchi: vedi la conversazione di lavoro.
- Test: `src/domain/test/fear.test.ts`, `e2e/fear.spec.ts`.

### Correzione (28/11/2026): niente Rabbia sulla base già allineata al Fuoco
La Rabbia stacca di uno scatto l'animale allineato; un allineamento al Fuoco non si rompe, quindi **non si può far arrabbiare la base già allineata al Fuoco** (prima era ammessa senza staccarsi: una mossa «passo» che proteggeva senza costo). Misure con le regole dell'app, 4 teste, dopo la prima mossa: Sonno + Rabbia 84,2% (prima 84,6%), partita perfetta 32,1 mezzi turni (prima 35,9); con la Paura «solo rompe» 83,9% e 43,3 (prima 84,2% e 45,2). Equilibrio invariato; la Paura aggiunge il 35% di profondità invece del 26%.

### Rabbia: regola definitiva sull'applicabilità (28/11/2026)
La Rabbia **non si può usare su un animale che, ruotando di uno scatto, finirebbe allineato in qualsiasi modo** (con la testa sotto, con quella sopra o con il Fuoco; la base già al Fuoco non può staccarsene). Il controllo vale per tutte le teste, allineate o no; l'animale allineato a un vicino si stacca davvero di uno scatto. Lo stallo («senza mosse», sconfitta con la chiusura scenica) resta possibile: per esempio `[0,4,4,4]` con la testa 1 arrabbiata, che si stacca a 5 (e la sua rotazione successiva la allineerebbe alla base).
Misure con le regole dell'app, 4 teste, dopo la prima mossa: Sonno + Rabbia 84,2%, partita perfetta 36,2 mezzi turni; con la Paura «solo rompe» 84,2% e 41,7 (+15%).

### Interfaccia degli spiriti (28/11/2026)
- L'anello è un **esagono**: le pietre dei sei scatti stanno al centro dei lati.
- Le pietre degli effetti (Zz, Grr, Paura) e «annulla» stanno in una colonna in basso a sinistra, fuori dal totem, sempre visibili; passano in alto a sinistra (sotto i messaggi) se l'anello, con le teste basse, le coprirebbe.
- Un solo messaggio di stato alla volta (istruzione della Paura, rabbia o sonno): se c'è, la didascalia dell'ultima mossa non si mostra. Lo spazio riservato ai messaggi sopra il totem cresce se servono più righe (e non si restringe più nella stessa partita), così il totem non finisce sotto i testi.
- Icona della Paura: un volto spaventato (occhi sgranati, sopracciglia alzate, bocca aperta, goccia di sudore).

### Paura: ora anche crea allineamenti (28/11/2026)
Scelta la variante «rompe e crea»: la Paura può **rompere e creare** allineamenti (restano esclusi gli spostamenti che non cambiano il totem). A 4 teste il modello a due varianti dava: partita perfetta 42,7 mezzi turni (+19% sul Sonno + Rabbia), scelte per turno 10,6 (+31%), equilibrio 84,3%; chi vede 32 mezzi turni perde il 91,7% (82,1% senza Paura). È la più libera e la meno profonda delle versioni con Paura, ma la più ricca di scelte.

### Paura: scelta della testa e anteprima (28/11/2026)
Con la Paura attiva (pietra «Paura» dopo aver toccato una testa) **tutte le teste diventano grigie** e compare in basso a sinistra la sola colonna «Paura» + «annulla», senza anello:
1. **Testa?** — si tocca la testa che deve scappare: si illumina normalmente (le altre restano grigie); toccandola di nuovo si torna a scegliere.
2. **Dove?** — si tocca il posto dove metterla: il totem mostra **subito l'anteprima** (la testa scivola nel posto scelto, le altre cadono o salgono, i legami si ricalcolano); si può toccare un altro posto per cambiare, o il posto di partenza per annullare l'anteprima.
3. **Conferma** — la pietra in basso (o «annulla»). Lo stato mostrato è già quello finale: nessun salto.
Codice: `view` in `IncastroScreen.tsx`, `dim` in `RenderBlock`/`campCanvas.ts` (`greyImage`), `dockOnly` in `SpiritRing.tsx`.

## Due azioni per turno (variante di prova, tappa 1: due persone sullo stesso telefono, 28/11/2026)
Regole → «Due azioni per turno» (Gioca → Regole); in due sullo stesso telefono o contro **Facile e Medio** (Difficile e Maestro per ora non si possono scegliere), niente punti, niente online. Include Sonno, Rabbia e Paura.
- **Turno**: due azioni dello stesso giocatore, ognuna una rotazione di un gruppo o un effetto, **al massimo un effetto per turno**. Il banner mostra «azione 1 di 2» / «azione 2 di 2». Se dopo la prima azione non ce n'è una legale per la seconda, il turno finisce.
- **Primo turno della partita**: due rotazioni di un solo scatto ciascuna, niente effetti (con una sola azione sbilancerebbe a favore del secondo).
- **Effetti**: durano per tutto il turno dell'avversario, cioè per entrambe le sue azioni; se si usa un effetto come prima azione vale anche per la propria seconda azione. Gli effetti dell'avversario finiscono alla fine del proprio turno. Resta valido che finché un effetto è attivo nessuno ne usa un altro: chi subisce un effetto non può usarne nel proprio turno.
- **Fine**: se la prima azione completa il totem si vince subito. Se il totem si completa mentre un animale dorme, vince chi lo ha addormentato (anche se è chi muove). Rabbia e Sonno: se all'inizio del turno non ci sono mosse, perde chi ha l'avversario arrabbiato in mezzo / salta il turno (come prima).
- **Dominio**: `SleepState.two/act/effUsed/sleepOwner/angryOwner`; `applyTwo` in `src/domain/interlock/sleep.ts` applica ogni azione come mossa singola senza passare il turno, poi decide se continua chi ha mosso. Replay: nessun giudizio sulle mosse (il solutore è per una azione).
- **Misure** (4 teste, solutore esatto; 5 teste campione; 5-6 teste con bot semplici): errori decisivi con ≥4 aperti 15% → 29-30% (4 teste) e 38% → 48% (5 teste); turni con ≤2 aperti 29-35% → 7-9% con i bot; scelte per turno da ~11-13 a ~120-200; durata in turni -20/-45%, in azioni quasi uguale.
- **Prossime tappe**: bot (Facile e Medio, poi Difficile e Maestro con ricerca sulle mosse composte), partenze equilibrate per la variante, eventuale annullamento della prima azione.
- Test: `src/domain/test/two.test.ts`, `e2e/two-actions.spec.ts`.

### Bot per le due azioni per turno: Facile e Medio (28/11/2026)
`botTwoMove` in `src/domain/interlock/sleep.ts` (chiamata da `botSleepMove` quando la partita è a due azioni): sceglie **una azione alla volta**, cioè due volte per turno.
- **Facile**: chiude il totem se può; altrimenti gira a caso (ogni tanto, l'8%, un effetto).
- **Medio**: chiude il totem anche in due azioni; poi tra le azioni sceglie quelle che non lasciano all'avversario una chiusura **in due rotazioni** (se non ce ne sono, almeno una chiusura immediata); alla prima azione guarda anche la seconda su un campione di 8 mosse. Gli effetti li usa di rado (4%) o quando sono l'unica via sicura.
- **Misure** (4, 5 e 6 teste, 40-60 partite per prova): Medio batte Facile il 98-100%; Medio contro Medio 40-60% (equilibrato); durata Medio contro Medio 21-37 azioni, con 2,7-4,6 effetti a partita; tempo per azione 1-6 ms in media, 130 ms al peggio (a 6 teste).
- Difficile e Maestro in questa variante giocano come il Medio finché non c'è una ricerca sulle mosse composte.
- Test: `src/domain/test/two.test.ts` (bot), `e2e/two-actions.spec.ts` (contro Facile e Medio).

### Medio per le due azioni, versione 2 (28/11/2026)
Dopo la prova a 4 teste («sottovaluta le due azioni»): il Medio ora vede **tutte** le chiusure dell'avversario nel suo turno, anche quelle che passano da un effetto (Sonno, Rabbia o Paura come prima azione) seguito da una rotazione. `turnCanWin(state)` in `src/domain/interlock/sleep.ts` è la versione veloce (senza registro né elenco delle mosse dello stato successivo), verificata contro la ricerca esaustiva su 1.500 posizioni (`two.test.ts`).
- Alla seconda azione, tra le mosse sicure preferisce quelle che gli lasciano una **minaccia di chiusura per il turno dopo**; alla prima azione cerca la chiusura in due azioni, poi guarda un campione di 8 mosse con le loro seconde azioni.
- Misure (4-6 teste): contro un avversario che vede ogni minaccia del turno ma non attacca, il Medio vince l'83-93%; contro il Facile 98-100%; contro se stesso 45-58%. Tempo per azione: 1-6 ms in media, 51 ms al peggio.
