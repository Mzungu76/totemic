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

## Ipotesi scartata: due azioni per turno (28/11/2026)
Provata in app (due persone e bot Facile/Medio) e **scartata**: non è piaciuta giocandola. Rimossa dal codice con tre revert (PR #31-#33 annullate). Restano le misure di laboratorio come riferimento: a 6 teste, con il Sonno, portava il 99% degli errori decisivi con ≥4 collegamenti aperti (contro il 60%) e dimezzava il finale meccanico (21% dei turni con ≤2 aperti contro 40%), ma con circa 14 volte le scelte per turno (da ~11 a ~120-200) e partenze da riequilibrare (`docs/laboratorio-dinamiche.md`, sezione «Due azioni per turno»; misure del 28/11 a 4-6 teste nella conversazione di lavoro). Non riproporre senza un modo di ridurre le scelte per turno.

### Rabbia sulla base allineata al Fuoco (28/11/2026)
**Il Fuoco è un allineamento come gli altri**: la base allineata al Fuoco, fatta arrabbiare, **si stacca di uno scatto** (come un animale allineato a un vicino) e il legame con il Fuoco si rompe. Resta valida la regola generale: la Rabbia non si può usare su un animale che, ruotando di uno scatto, finirebbe allineato (con la testa sotto, con quella sopra o con il Fuoco). Misure a 4 teste (solutore esatto, dopo la prima mossa): Sonno + Rabbia 84,2% e 33,6 mezzi turni di partita perfetta (36,2 con la base esclusa); con la Paura 84,2% e 42,9 (41,7). Equilibrio invariato.

## Variante da torneo (29/11/2026)
Opzione di prova (contro i bot e in due sullo stesso telefono, **da 4 a 6 teste**, non dà punti): **elimina il totem casuale e la regola della torta**. Giocano insieme Sonno, Rabbia e Paura, anche in apertura (mai alla prima mossa della partita).

**Regole**
- Il totem parte **tutto allineato al Fuoco** (tutte le teste a 0).
- **Caos** (la prima fase, l'apertura): a turno si ruota **una testa da sola** (da 1 a 5 scatti, anche la prima mossa), **senza oltrepassare il Fuoco**: ogni testa può fare al massimo un giro, da 0 fino a fermarsi sul Fuoco. Si può anche allinearla a un'altra testa. Nessun incollaggio e **nessun Makoka** finché almeno una testa non è mai stata mossa.
- Il Caos finisce quando **tutte le teste hanno lasciato il Fuoco** (`SleepState.open`: giro compiuto da ogni animale, 0–6). Da lì inizia l'**Ordine** (la seconda fase): si gioca con le regole normali (gruppi incollati, rotazione fino al primo allineamento, Makoka); gli allineamenti presenti in quel momento diventano legami.
- Effetti in apertura: **Sonno** (la testa che dorme non gira per la mossa dell'avversario), **Rabbia** (stacca di uno scatto una testa allineata, e quello scatto conta nel suo giro; non si può su una testa già ferma sul Fuoco; l'arrabbiata non può chiudere allineamenti), **Paura** (la testa porta con sé il suo giro).
- Chi inizia: a sorte la prima partita, poi chi ha perso (meglio di tre).

**Perché la barriera del Fuoco.** Senza, le teste già disallineate si possono ruotare all'infinito e la partita è patta a ogni altezza (nessuno vuole completare il disallineamento). Con la barriera la partita è finita.

**Misure (gioco base, senza effetti, solutore esatto)**: con la partenza fissa il **secondo giocatore vince con gioco perfetto** a 3, 4, 5 e 6 teste (qualsiasi prima mossa del primo perde). È un risultato teorico: con bot imperfetti il primo vince il 39–59% (Facile, Medio, Difficile), solo Maestro contro Maestro è 0% senza effetti e 8–42% con gli effetti (campioni piccoli). Il divario di abilità resta quello del gioco con partenza casuale (Difficile contro Medio 78–93%). Libro del vincitore a 6 teste: ~94.000 posizioni (apertura + gioco normale). Durata media dei bot con effetti: apertura 6–10 mosse, partita 12–41 mezzi turni. Con i giocatori che alternano i posti l'equità torna: il vantaggio è solo teorico.

**Bot.** Facile: casuale (ogni tanto un effetto in apertura). Medio e Difficile: ricerca a 3 e 5 mezzi turni sull'apertura vista come gioco a parte, con le posizioni di passaggio valutate dal solutore del gioco base. Maestro: soluzione esatta dell'apertura. In apertura i bot (tranne il Facile) **non usano gli effetti**: li tengono per il gioco normale, dove il calcolo è molto più forte e tiene conto degli effetti.

**Codice**: `src/domain/interlock/sleep.ts` (`inOpening`, `openingMoves`, `openTurns`, rotazione in apertura in `applySleepMove`, Rabbia con giro), `src/domain/interlock/opening.ts` (`createTournamentGame`, `botOpeningMove`, `botAnyMove`), `IncastroScreen.tsx` (opzione «Variante da torneo», gruppo = una testa, nessun collare, messaggi «Apertura» e «Apertura finita»), `Replay.tsx`. Test: `src/domain/test/opening.test.ts`, `e2e/tournament.spec.ts`.

### Caos e Ordine (29/11/2026)
Le due fasi hanno un nome nell'app: **Caos** (si disallinea il totem) e **Ordine** (si gioca con i legami). Il nome compare accanto al titolo della partita («Partita singola · Caos»), nel banner «Caos · mancano N teste…», nel messaggio «Inizia l'Ordine» alla fine del Caos e in «Rivedi». La partenza casuale resta disponibile come modalità più veloce (regole normali, senza Caos).

## Peso degli effetti nel finale (29/11/2026)
Misura esatta (solutore con gli effetti; tutte le posizioni con 2, 3 o 4 collegamenti aperti, chi muove ha tutti gli effetti disponibili e anche l'avversario). A 4 e 5 teste; a 6 teste il solutore finisce la memoria (limite del laboratorio, non del gioco).

| | 2 aperti (4 / 5 teste) | 3 aperti | 4 aperti |
|---|---|---|---|
| chi muove vince, gioco base | 80% / 80% | 84% / 84% | 85% |
| con tutti gli effetti | 82% / 82% | 84% / 84% | 84% |
| esiste una mossa vincente **Sonno** | **22% / 18%** | 1% / 0% | 0% |
| esiste una mossa vincente Rabbia | 3% / 2% | 0% | 0% |
| esiste una mossa vincente Paura | 5% / 2% | 5% / 4% | 1% |
| vince **solo con un effetto** | **9% / 7%** | 0% | 0% |
| il Sonno da solo cambia l'esito rispetto al base | 13% / 12% | 7% / 7% | 17% |
| aggiungere la Rabbia cambia l'esito | 17% / 14% | 15% / 12% | 22% |
| aggiungere la Paura cambia l'esito | 0% / 0% | 2% / 1% | 5% |

- **Sonno: devastante solo con 2 collegamenti aperti.** In quel momento è una mossa vincente nel 18–22% delle posizioni, sempre con una vittoria rapida (entro 3 mezzi turni), e in 7–9% è l'unica risorsa che vince. Con 3 o più aperti non vince mai subito (0–1%).
- **Rabbia: pochi colpi diretti** (2–3% al massimo) ma cambia l'esito nel 12–22% delle posizioni, per metà a favore e per metà a sfavore di chi muove: è uno strumento di tempo e di difesa, non una mossa che vince.
- **Paura: poco nel finale, di più prima.** 0–5% nel finale; il suo contributo marginale cresce con i collegamenti aperti (0% con 2, 1–2% con 3, 5% con 4).
- Nel complesso gli effetti spostano il vantaggio di chi muove di 0–3 punti: il finale resta deciso soprattutto dal calcolo, tranne il caso dell'ultimo scatto con il Sonno.

## Versione torneo 2 (29/11/2026)
Nuova opzione «Versione torneo 2» (4–6 teste, contro i bot o in due sullo stesso telefono, non dà punti): **Caos e Ordine** come nella variante da torneo (che resta com'è, con le regole attuali degli effetti), con tre cambi alle regole degli effetti. Tutti e tre sono misurati con il solutore esatto a 4 teste (posizioni con 2, 3 e 4 collegamenti aperti).

**Regole**
- **Effetti contemporanei.** Si può giocare un effetto anche se ce n'è già uno in corso (sonno o rabbia dell'avversario): la propria mossa mette fine a quello precedente. Resta un solo effetto per animale per partita e un effetto di ogni tipo per giocatore. Non si può più vincere per blocco totale se chi è bloccato ha ancora un effetto da giocare.
- **Rabbia di gruppo.** Se la testa scelta è in un gruppo incollato si arrabbia **tutto il gruppo**, che resta unito (nessuno stacco); nella mossa dell'avversario nessuna delle teste arrabbiate può chiudere collegamenti. Una testa sola funziona come prima (stacco di uno scatto se è allineata; non si può se ruotando si allineerebbe). Tutte le teste del gruppo ricevono l'effetto. Nessuna garanzia: chi non ha mosse legali (e nessun effetto da giocare) perde, come prima. In Caos la Rabbia agisce su una testa sola.
- **Paura che dà il controllo di una testa.** Si sceglie una testa; non si può se, ruotando di uno scatto, si allineerebbe (la paura finirebbe subito: stessa regola della Rabbia). La testa **ruota subito di uno scatto** (e quindi si stacca da un eventuale allineamento) e passa sotto il controllo di chi l'ha impaurita: **solo lui può girarla, di uno scatto per turno, al posto di una mossa**; l'avversario non può muoverla. La paura **finisce quando la testa si allinea** (con un'altra testa o con il Fuoco: per mano di chiunque), oppure se l'avversario gioca **la propria Paura per toglierla** (può invece usarla su un'altra testa: allora due teste sono impaurite, ognuna al servizio di chi l'ha impaurita). Un altro effetto non si può giocare su una testa impaurita (un effetto per animale). In Caos lo scatto conta nel giro della testa e non oltrepassa il Fuoco.

**Misure** (4 teste, motore esatto; effetti contemporanei, Rabbia di gruppo e Sonno sempre attivi):

| Collegamenti aperti | 2 | 3 | 4 |
|---|---|---|---|
| Chi muove vince, **con** la Paura | 80% | 85% | 85% |
| Il vincitore cambia rispetto a «senza Paura» | **19%** | **19%** | **23%** |
| La Paura è una mossa vincente | 15% | 13% | 8% |
| Mosse legali per turno | 16 | 18 | 19 |
| Vinte chiuse in ≤3 mezzi turni | 25% | 0% | 0% |

La Paura di prima (le teste vicine si allineavano all'inizio del turno, annullabile) cambiava il vincitore in quasi nessuna posizione (0–7%): l'avversario poteva toglierla senza conseguenze. Con il controllo della testa pesa a ogni numero di collegamenti aperti, non rompe l'equilibrio (80–85%) e non chiude le partite prima. Senza effetti contemporanei Sonno e Rabbia diventano troppo forti a 2 aperti (27% e 37% di mosse vincenti). Scartati dopo la misura: Rabbia R4 (vicini arrabbiati + rotazione libera: fino al 99% a chi muove), R5/P5 (rotazione libera: più chiuse e 5–10 volte le mosse), Rabbia a due mosse (94% a 2 aperti), Paura di gruppo, Paura che si accoda e Paura che allinea con scatto ritardato (poco peso). Non misurato: 5 e 6 teste (il solutore con questi stati non finisce).

**Bot.** Il Caos è quello della variante da torneo. Nell'Ordine usano il solutore compatto `v2.ts` (le stesse regole di `applySleepMove`, verificate su partite casuali da `v2.test.ts`): Facile casuale (ogni tanto un effetto); Medio, Difficile e Maestro cercano a 3, 5 e 9 mezzi turni con un tetto ai nodi (approfondimento iterativo); il Maestro è esatto a 4 teste. In Caos i bot non usano gli effetti (il Facile ogni tanto) e non tolgono mai una Paura; nell'Ordine il solutore considera la Paura (attivare, girare la testa impaurita, togliere). «Rivedi» non dà giudizi sulle mosse della versione 2.

**Codice**: `SleepState.v2/angryAll/frightened` e i log `paura`/`fearEnd` in `model.ts`; regole in `sleep.ts` (`canCancelFear`, `dropFear`, `frightenedAt`, Paura `steps` −2 / −3); `v2.ts`; `createTournamentGame(n, starter, v2)` in `opening.ts`; interfaccia in `IncastroScreen.tsx` (pietra «Paura», banner della testa impaurita, tasto «Togli la paura»), `Seats.tsx` (aiuto degli effetti), `Replay.tsx`. Test: `src/domain/test/v2.test.ts`, `e2e/tournament.spec.ts`.

## Revisione del 29/11/2026 (sera): fasi annunciate, Torneo 2 semplificata, tempo per turno

### Caos e Ordine: annuncio e colori (tutte le varianti da torneo)
- **Errore corretto**: in Caos una testa mossa **non può mai tornare a 0°** (verso il Fuoco). Il giro massimo di una testa è **5 scatti** (`OPEN_MAX` in `sleep.ts`; prima era 6, cioè un giro intero fino a 0°). Vale anche per lo stacco della Rabbia. Il Caos finisce comunque quando tutte le teste hanno lasciato il Fuoco.
- **Arrivo del totem**: nelle varianti da torneo le teste arrivano **già orientate verso il Fuoco** (nel gioco normale arrivano girate a caso), poi si impilano con il solito leggero rimbalzo.
- **Annuncio**: finita la preparazione compare un titolo grande al centro, **«CAOS»** (scuote), con il suono del Caos; il gioco resta fermo per 1,7 secondi. Alla fine del Caos compare allo stesso modo **«ORDINE»**, con il suo suono. Nessuna delle due compare nelle altre modalità.
- **Teste grigie**: in Caos le teste **mai mosse sono grigie**; dopo il primo movimento (anche con la Rabbia o la Paura) la testa prende i suoi colori. Finito il Caos tornano tutte a colori. Vale anche in «Rivedi». Una testa allineata resta segnalata dalla linea gialla di sempre.
- **Test**: `opening.test.ts` (giro massimo 5), `e2e/tournament.spec.ts` (annuncio, passaggio da Caos a Ordine).

### Versione torneo 2: cosa è cambiato
1. **Niente effetti contemporanei**: gli effetti funzionano come nella variante da torneo normale (mai due insieme, un solo effetto per animale).
2. **Rabbia**: colpisce la **testa scelta e un solo vicino a scelta** (sopra o sotto; se ce n'è uno solo, è lui) e le due **ruotano subito di uno scatto** (vedi «Seconda revisione»). Nessuna delle due può chiudere collegamenti nella mossa dell'avversario. Interfaccia: tocca la testa, la pietra «Grr», conferma; se i vicini possibili sono due compaiono illuminati e si tocca quello voluto. Mossa: `{ pos, steps: -1, to: vicino }`.
3. **Paura**: come la Paura normale (la testa scappa in verticale dove si vuole mantenendo l'orientamento, le altre scivolano; può rompere e creare allineamenti) **più il blocco**: la testa spostata **non gira per tutta la mossa dell'avversario**; si sblocca quando tocca di nuovo a chi l'ha spaventata (`SleepState.frightened`, ora «bloccata»). Un gruppo che contiene una testa bloccata non gira. La testa mostra la **faccia impaurita** (sotto) e «Aah!».
4. **Tolto**: la Paura «a controllo» (rotazione di uno scatto per turno), l'annullamento con la propria Paura, la Rabbia di gruppo e gli effetti contemporanei. Il vecchio solutore `v2.ts` è stato tolto: la Torneo 2 usa il solutore compatto comune (`St` in `sleep.ts`), validato contro il motore da `v2.test.ts`. **Le misure del 29/11 sulla vecchia Torneo 2 non valgono più** e le nuove regole non sono state misurate.
5. **Bot della Torneo 2**: stessi livelli della variante da torneo (vedi «Seconda revisione»).

### Facce di paura
`art-src/fear/<animale>-<angolo>.png` e `src/assets/art/<animale>-fear-atlas.webp` (stessa procedura delle facce arrabbiate: `importSleepSheet.py … fear`, poi `buildSleepAtlas.py fear`). Ordine di lettura delle tavole (come per la Rabbia, perché il generatore le ha impaginate allo stesso modo): Puma 30,300,60,0,330 · Gufo 30,60,300,0,330 · Orso 0,300,330,60,30 · Bisonte (bbox) 30,60,300,0,330 · Lupo (scala 1,085) 30,0,60,300,330 · Aquila (bbox, scale 1,138/1,094/1,11/1,009/0,987) 60,0,300,30,330. Le direzioni dei volti sono state controllate contro le viste originali; la distinzione 30°/60° (e 300°/330°) è a occhio come per la Rabbia: se una vista intermedia gira dalla parte sbagliata basta riordinare e reimportare. Sono usate dalla testa bloccata (Torneo 2); `campCanvas.ts` le disegna con una tinta pallida leggera (`SCARE_TINT_FACE`) invece della sola tinta.

### Tempo per turno (tutte le partite locali)
Scelta alla creazione: **Libero** (come prima), **30 s**, **1 min**, **2 min**, **5 min**, valida per l'intera serie. L'orologio (pillola sotto il turno, rossa negli ultimi 10 secondi, tick negli ultimi 5) riparte a ogni turno e si ferma durante la preparazione del totem, l'annuncio di Caos/Ordine e la fine partita. Se scade, **il turno passa all'avversario** senza mossa (mossa speciale `PASS_STEPS`, `passTurn` in `model.ts`; nel registro `timeout`; in «Rivedi» «ha finito il tempo»). Chi dormiva si sveglia e le rabbie/blocchi finiscono come dopo una mossa dell'avversario. Vale anche per il bot (che gioca in pochi ms e non arriva al limite). **Non ancora per le partite online** (serve l'orologio sul server, anti-abuso: vedi backlog). Per i test: `localStorage totem.secretTimeMs`. Punti Elo: nessuna differenza per ora (da valutare).

### Suoni e musica
`src/services/audio.ts`: tutto sintetizzato con WebAudio (nessun file). Effetti: Caos, Ordine, tick, tempo scaduto. Musica di sottofondo: una per home/opzioni/classifica, una per la partita (cambia con la schermata). Il contesto audio nasce al primo tocco. In Opzioni ci sono gli interruttori «Effetti sonori» e «Musica di sottofondo» (`Settings.sound`, `Settings.music`). Le tracce sono provvisorie: si possono sostituire con file veri sostituendo `schedule()`.

### Seconda revisione (29/11/2026, notte): Rabbia che ruota, bot, temi musicali
- **Torneo 2, Rabbia**: le due teste arrabbiate **ruotano entrambe di uno scatto** subito (come un blocco solo: se erano allineate fra loro restano allineate, ma si staccano dalle teste vicine e dal Fuoco). Non si può se, ruotando, le due teste si allineerebbero con una vicina o con il Fuoco; in Caos lo scatto conta nel giro di ciascuna e serve che ne abbiano ancora uno (`rageRotation` in `sleep.ts`). Vale solo per la Torneo 2: la Rabbia della variante da torneo normale è rimasta com'era.
- **Bot della Torneo 2**: il bot generico sul motore è stato tolto; ora il solutore compatto `St` supporta la Torneo 2 (`v2`, `an2`, `fz`), quindi Torneo 2 e variante da torneo usano gli stessi bot. Il test `v2.test.ts` confronta il solutore con il motore su partite casuali (Rabbia di coppia, Paura con blocco).
- **Scala dei bot nelle varianti da torneo** (`scripts/botLadder.ts`, partite bot contro bot, Caos + Ordine con effetti, 24 partite per coppia, posti e chi inizia alternati). Previsione di `docs/regole-nim-a-incastro.md`: Medio–Facile ≈ 90%, Difficile–Medio ≈ 85%, Maestro–Difficile ≈ 85–95%.

| Variante | Teste | Medio–Facile | Difficile–Medio | Maestro–Difficile |
|---|---|---|---|---|
| Torneo | 4 | 100% | 92% | 100% |
| Torneo | 5 | 100% | 83% → **100%** | 88% → **79%** |
| Torneo | 6 | 100% | 75% → **100%** | 96% → **88%** |
| Torneo 2 | 4 | 100% | 88% | 96% |
| Torneo 2 | 5 | 96% | 79% → **96%** | 92% → **92%** |
| Torneo 2 | 6 | 100% | 63% → **100%** | 100% → **100%** |

(Le frecce dicono prima e dopo il potenziamento del Difficile.) Il problema era il Difficile: a 5 e 6 teste cercava solo 5 mezzi turni e batteva il Medio il 63–83%. Ora **nelle varianti da torneo il Difficile usa la ricerca con approfondimento e tetto di tempo** (fino a 7 mezzi turni, 350 ms) che prima aveva solo il Maestro, con la scelta della mossa che lascia all'avversario meno risposte sicure («pressione»). Il Maestro cerca fino a 13 mezzi turni (tetto 1,8 s; esatto a 4 teste). Tempi misurati: Medio 1–4 ms, Difficile mediamente 40–80 ms (al massimo 2,8 s a freddo), Maestro 150–300 ms (al massimo 2,5 s). Campioni piccoli (±10–15 punti): la scala è rispettata, ma conviene rimisurare con più partite. Facile, Medio e i bot del gioco normale non sono cambiati.
- **Temi musicali**: `public/audio/tema-iniziale.mp3` (app, 1,5 MB) e `public/audio/tema-partita.mp3` (partita, 4,3 MB), ricodificati dai file originali (112 kbps stereo e 80 kbps mono) e non messi nella cache offline. Si passa da uno all'altro con una dissolvenza; i temi sintetizzati sono stati tolti, gli effetti (Caos, Ordine, tempo) restano sintetizzati.

## Decisione del 29/11/2026 (sera tardi): il gioco è «Classico con Sonno e Rabbia»
La versione scelta è il **Classico con Sonno e Rabbia** (senza Paura): due effetti, una volta a testa e al posto di girare. **È l'unico gioco dell'app**: sono state tolte dall'interfaccia la scelta delle regole, «Il Fuoco per ultimo», «Sonno, Rabbia e Paura», la «Variante da torneo» (Caos e Ordine) e la «Versione torneo 2». Le sezioni precedenti di questo file restano come storia delle prove e delle misure (compresa la Rabbia: regole definitive del 28/11, sopra).
*(Nota: per un momento, nella stessa sessione, l'app era stata portata a Sonno e Paura per un equivoco; è stata rimessa a Sonno e Rabbia. Il codice della Paura resta nel motore ma senza nessun punto d'ingresso.)*

- **Tornei, punti ed Elo**: si usa questa versione **solo al meglio di tre**. `awardSeries` (`progressStore.ts`) non dà né punti né Elo per le partite singole (allenamento).
- **Partenza**: totem casuale valido, prima mossa di un solo scatto, oppure **regola della torta** (uno prepara, l'altro sceglie chi inizia). Tabelle delle partenze rigenerate con la Rabbia (`scripts/genStartsSleep.ts`, 3–5 teste): con gioco perfetto chi inizia vince il **43,2% (3 teste), 47,8% (4), 50,5% (5)**. A 6 teste il solutore esatto con la Rabbia supera il limite delle mappe: partenza casuale e regola della torta, nessuna tabella.
- **Bot** (`scripts/botLadder.ts gioco …`, bot contro bot, partenze casuali valide, 30 partite per coppia, posti alternati; previsione di `regole-nim-a-incastro.md`: Medio–Facile ≈ 90%, Difficile–Medio ≈ 85%, Maestro–Difficile ≈ 85–95%):

| Teste | Medio–Facile | Difficile–Medio | Maestro–Difficile |
|---|---|---|---|
| 4 | 97% | 100% | 100% |
| 5 | 97% | 97% | 93% |
| 6 | 97% | 87% | 87% |

  Facile 1 mezzo turno (casuale, prende la vittoria immediata), Medio 3 mezzi turni, **Difficile** ricerca con approfondimento fino a 5 mezzi turni (tetto 200 ms) con scelta della mossa che lascia all'avversario meno risposte sicure, **Maestro** soluzione **esatta a 3–4 teste** e, da 5 teste, ricerca con approfondimento fino a 15 mezzi turni (tetto 2,5 s: l'esatto a 5 teste impiega 3–5 s a freddo e 200 MB, a 6 supera il limite delle mappe). Con parametri più alti per il Difficile (7 mezzi turni, 350 ms) la scala si appiattiva: Maestro–Difficile 73% e 67% a 5 e 6 teste. Tempi: Medio 1 ms, Difficile 2–6 ms in media, Maestro 2–360 ms in media (massimo ~2,6 s). Campioni piccoli (±10–15 punti).

### Misure con 300 partite e Maestro non infallibile (29/11/2026, notte)
Scala dei bot con **300 partite per coppia** (margine circa ±3 punti), Sonno e Rabbia, posti alternati:

| Teste | Medio–Facile | Difficile–Medio | Maestro–Difficile |
|---|---|---|---|
| 4 | 99% | 89% | 98% |
| 5 | 98% | 91% | 97% |
| 6 | 98% | 87% | 90% |

Previsione: ≈ 90%, ≈ 85%, ≈ 85–95%. **Il Maestro è fortissimo ma non infallibile**: a ogni mossa (tranne la prima) con probabilità 4% (`MAESTRO_SLIP` in `sleep.ts`) gioca la mossa che avrebbe scelto il Difficile, una svista da giocatore forte e non una mossa a caso. I numeri di sopra sono già con questa svista. Contro un giocatore migliore del Difficile il Maestro vincerà meno: la svista è il margine di speranza e si regola con quella costante.

### Due scale di punteggio (29/11/2026)
- **Bravura ufficiale**: cambia **solo** con le serie al meglio di tre contro altri giocatori (online). È quella che conta nel punteggio di classifica (la sola bravura: la costanza è a parte), visibile a tutti.
- **Allenamento (simulato)**: cambia con le serie al meglio di tre contro i bot (Facile 800, Medio 1.200, Difficile 1.500, Maestro 2.100) e con il Makoka del giorno. Serve a capire a che punto si è; **non conta in classifica**. Compare nella schermata della classifica («Allenamento (simulato)») e nei messaggi dopo una serie («Allenamento +N»).
- `Progress.rating` (ufficiale) e `Progress.training` in `progressStore.ts`. Chi aveva dati salvati prima: la vecchia bravura (che veniva da bot e Makoka del giorno) diventa l'allenamento e quella ufficiale riparte da 1.000.
- Limite: la bravura ufficiale è ancora salvata nel browser e dichiarata dal client; la convalida con il server e gli account resta da fare (`docs/classifica-elo.md`).

## Il gioco: Classico con Sonno, Rabbia e Inseguimento (30/11/2026)
Dopo le prove sul finale (`docs/laboratorio-dinamiche.md`, sezioni del 29–30/11) si aggiunge agli altri due effetti l'**Inseguimento**, un terzo effetto monouso. **Il gioco ha ora tre effetti** (Sonno, Rabbia, Inseguimento), una volta a testa e al posto di girare, mai alla prima mossa e uno alla volta; ogni animale riceve un solo effetto per partita. Vale in locale e online (protocollo 5: prima l'online aveva solo il Sonno).

**Inseguimento (regola definitiva).** Monouso per giocatore, al posto della mossa, mai alla prima mossa, un effetto alla volta:
1. Si tocca la testa **inseguitrice A** (riceve l'effetto, colorata; le altre diventano grigie; non può essere un animale che ha già ricevuto un effetto). **Solo l'inseguitore riceve l'effetto.**
2. Si tocca un'altra testa **sopra A** nella gerarchia (dalla base: orso, bisonte, lupo, puma, aquila, gufo; la testa in cima non può inseguire nessuno: ruota solo lei).
3. Appaiono gli anelli spirito sulle due teste e il giocatore sceglie le **due rotazioni (1–5 ciascuna)**: ogni testa ruota **da sola**, può spezzare o creare allineamenti e anche completare il totem (vittoria).
4. Mossa: `{ pos: A, steps: -4, to: B (-1 se in cima), r: [k1, k2] }`. Nel registro `chase: { first, second, r }`.
- **Con 3 teste non ci sono effetti** (classico puro); gli effetti valgono da 4 teste in su.
- **Gufo in cima al posto dell'aquila** (`TOTEM_ORDER` in `constants.ts`): l'ordine di ferocia è orso, bisonte, lupo, puma, aquila, gufo.
- **Perché**: con due aperti la chiusura è obbligata (a 5 teste, regole classiche: 250 posizioni, 200 vinte e 50 perse per chi muove); con rotazioni libere di due teste l'Inseguimento permette di vincere prima (chiudibili 150/250 a 2 aperti, 450/1250 a 3, 125/3125 a 4; 5 teste, classico).
- **Misura (lab, 4 teste, tre effetti)**: chi inizia vince 39%; partita perfetta 32,7 mezzi turni; profondità 97 / 92; scelte per turno 10,0 (contro 8,6); mezzi turni con ≤2 aperti 40% (contro 46%); ultimo errore decisivo a ≤2 / 3 / ≥4 aperti 17 / 52 / 31%; 12,3 mezzi turni giocati. Senza gerarchia: 10,7 scelte e 43% a ≤2 aperti.
- **Tabelle delle partenze** rigenerate con la regola definitiva (`scripts/genStartsSleep.ts`, ora 4–5 teste): con gioco perfetto chi inizia vince il **44,4% a 4 teste, 49,3% a 5** (la scelta della partenza dalle tabelle compensa; a 6 teste nessuna tabella, partenza casuale e regola della torta).
- **Bot** (`scripts/botLadder.ts`, regola definitiva, 40 partite per coppia, ±7–10 punti): Medio–Facile 100% a 4/5/6 teste; Difficile–Medio 88% (4), 95% (5), 65% (6); Maestro–Difficile 70% (4), **90% (5)**, 73% (6). Tempi per mossa del Maestro: media 0,9 s / 1,7 s / 3,1 s, massimo 5,2 s / 6,7 s / 14,7 s. **A 6 teste i bot sono lenti (Difficile fino a 10 s, Maestro fino a 15 s) e meno forti**: le combinazioni dell'Inseguimento sono migliaia per posizione. Per l'Elo ufficiale conviene 4–5 teste.
- **Icona** provvisoria (`src/assets/effects/chase.webp`, disegnata a codice): da sostituire con un'illustrazione come le altre.
- Interfaccia: pietra «Insegui», terza medaglia sulla sedia, anteprima del totem dopo le due rotazioni, tocco della testa che scappa tra quelle illuminate; test `e2e/chase.spec.ts`, `src/domain/test/chase.test.ts` (compreso il confronto tra solutore compatto e motore).

## Caos e Ordine: secondo gioco, con la doppia mossa di chiusura (30/11/2026)
Un **secondo gioco**, scelto nella schermata di avvio («Gioco: Con gli effetti / Caos e Ordine»); il gioco con Sonno, Rabbia e Inseguimento resta com'è. Il meglio di tre rimane un formato indipendente dal gioco, con gli stessi punti. Disponibile contro i bot e in due sullo stesso telefono (non online: protocollo da estendere).
- **Nessun effetto.** Il totem parte tutto allineato al Fuoco (3–6 teste); niente totem casuale e niente regola della torta. Inizia a sorte la prima partita, poi chi ha perso.
- **Caos** (`IState.caos.open[pos]` = scatti dal Fuoco, 0..5): a turno si ruota **una testa da sola**, da 1 a 5 scatti in totale per testa, **mai di nuovo a 0°**; nessun incollaggio e nessun Makoka. Finisce quando tutte le teste hanno lasciato il Fuoco. Le teste mai mosse sono grigie; titoli «CAOS» e «ORDINE» (con i suoni) e banner.
- **Ordine**: il classico (gruppi incollati, rotazione fino al primo allineamento, base sul Fuoco, Makoka a 0).
- **Doppia mossa di chiusura, la «Caccia» (solo nell'Ordine, sempre disponibile, senza limiti d'uso)**: parte del gioco è accorgersene, quindi **l'app non la suggerisce mai** (nessun banner, nessuna stella sul passo vincente, nessuna doppia automatica). Gesto: con il cerchio di una testa aperto si tocca **un'altra testa** (fuori dal suo gruppo) e si apre anche il suo cerchio (riclic per toglierlo). Sulle due teste compaiono i numeri **1** (si muove per prima) e **2**; si scelgono gli scatti di tutte e due e si lancia con il pulsante **«Caccia»** (sempre presente quando ci sono due cerchi; si conferma anche toccando di nuovo la pietra scelta del secondo). La risoluzione è **alternata a vista**: prima gira la 1, una pausa, poi la 2 (`playHunt`). Le due rotazioni sono mosse classiche di seguito: il primo cerchio ha il limite classico, il secondo mostra sempre 1–5 senza indizi e la sua validità si verifica solo alla conferma, dopo la prima (con i gruppi ricalcolati). **Solo se insieme chiudono il totem** vince chi ha giocato; altrimenti compare «Azione non possibile», non si gioca niente, il totem resta com'era e il turno (con il suo tempo) resta di chi ha provato. Nel motore: `IMove.then` (seconda rotazione), `DOUBLE_FAIL`, `doubleMoves`/`caosMoves` (solo per bot e «Rivedi»); il registro porta `move.then` e `double`. Dopo che è stata giocata la didascalia la racconta.
- **Codice**: `model.ts` (`inCaos`, `caosLeft`, `groupFor`, `movesFor`/`maxStepsFor` che conoscono il Caos, `createCaosGame`, `closingMove`), `caosBot.ts` (solutore esatto in tabelle, 6^n × 2 stati, e bot a profondità limitata: Facile vede 2 mezzi turni e ragiona il 10% delle volte, Medio 3 mezzi turni all'85%, Difficile 8 mezzi turni al 97%, Maestro esatto al 98,5%; chi ragiona non regala mai una vittoria entro il suo orizzonte; la doppia la vedono con probabilità 15/50/90/100%). Scala (`scripts/caosLadder.ts`, 300 partite, si alterna chi inizia): Medio–Facile 71–76%, Difficile–Medio 82–89%, **Maestro–Difficile 96–97%**, Maestro–Facile 100% a 4–6 teste. Mossa più lenta: Maestro ≈0,9 s (la prima, poi le tabelle sono piene), Difficile ≈0,2 s a 6 teste., `IncastroScreen.tsx` e `Replay.tsx` (opzione, titoli, grigio, banner). Test: `src/domain/test/caos.test.ts`, `e2e/caos.spec.ts`. Laboratorio: `scripts/lab/chaosDoppia.ts`.
- **Misura (gioco perfetto, partenza fissa, chi inizia = primo)**: senza doppia mossa vince il primo a 3, 4, 5 e 6 teste; **con la doppia mossa a 3 teste vince il secondo, da 4 a 6 il primo**. Posizioni dell'Ordine in cui la doppia decide: 94, 243, 674, 1365 (3–6 teste). Nota: la vecchia misura «con il Caos vince sempre il secondo» (resoconto del torneo) era precedente alla correzione del giro massimo a 5 scatti.
## Variante di prova «Due giri» (30/11/2026)
Nuova scelta **Regole** nella schermata iniziale: «Con gli effetti» (il gioco attuale, predefinito) oppure **«Due giri (prova)»**. Motore in `src/domain/interlock/laps.ts`, agganciato a `sleep.ts` con il campo `sleep.laps` (giri completati per testa); test in `src/domain/test/laps.test.ts` e `e2e/laps.spec.ts`.

- **Regole.** Classico senza effetti, ma ogni testa deve fare due giri. Avanzamento c = 6·giri + orientamento, da 0 a 12. Il totem **parte allineato sul Fuoco**. **Apertura**: finché una testa è ancora sul Fuoco, ogni mossa gira una sola testa, da sola, di 1–5 scatti, senza superare il Fuoco (niente allineamenti). Poi si gioca il classico: due teste si allineano solo con lo stesso avanzamento (stesso orientamento e stesso giro), una rotazione di 1–5 scatti si ferma al primo allineamento con un vicino che sta davanti; la base si ferma davanti al Fuoco a ogni fine giro (6 e 12) e a 6 riparte; ogni testa si ferma a 12. Vince chi porta l'ultima testa a 12. Prima mossa libera; niente regola della torta; nessun punteggio (partite di prova).
- **Aspetto.** Le teste partono con i colori un po' desaturati (`lapImage` in `campImages.ts`) e tornano a colori normali al primo scatto oltre il Fuoco (avanzamento 7 o più); ferme davanti al Fuoco a fine primo giro (avanzamento 6) restano desaturate. Nessun segno a parte per le teste arrivate (tolta la tinta calda della prima versione).
- **Bot (dal 01/12/2026).** «Perfetti con errori plausibili»: tutti i livelli usano il solutore esatto (13^n stati in tabelle tipizzate; a 6 teste circa 5 s alla prima mossa, nel Web Worker), ma a ogni mossa sbagliano con probabilità 70% (Facile), 35% (Medio), 15% (Difficile), 4% (Maestro, mai alla prima mossa). L'errore è una mossa a caso tra quelle che non lasciano all'avversario il totem da completare subito; chiudono sempre il totem se possono e, in posizione persa, resistono il più a lungo possibile (`LAPS_BOT_ERRORS` in `laps.ts`). Prima: ricerca a 1/3/5 mezzi turni, troppo debole (il Medio non vedeva i finali).
- **Misure (soluzione esatta, motore indipendente; i test le ricontrollano).** Dal totem allineato vince chi inizia con gioco perfetto: 3 teste (gira il lupo di 2), 4 teste (puma, aquila o gufo di 5), 5 teste (lupo di 1), 6 teste (bisonte di 1 o puma di 4). Tra giocatori che sbagliano il 15% delle mosse chi inizia vince il 54–60%. Se in apertura una testa potesse superare il Fuoco vincerebbe sempre il secondo (strategia «la stessa testa, 6 − k»): per questo il limite.

## Variante di prova «Mix» (01/12/2026)
Quarta scelta **Regole**: «Mix (prova)», da 4 a 6 teste. Motore in `src/domain/interlock/mix.ts` (agganciato a `sleep.ts` con `sleep.mix`); test in `src/domain/test/mix.test.ts` e `e2e/mix.spec.ts`.

- **Regole.** Come i Due giri (totem allineato, apertura a teste singole che non superano il Fuoco, prima mossa libera, due giri, allineamento solo con un vicino davanti, colori pieni dal primo scatto oltre il Fuoco), con tre differenze: (1) al primo passaggio del Fuoco una testa sola lo supera senza fermarsi, base compresa; un blocco di teste allineate si ferma davanti al Fuoco (avanzamento 6), dove le teste non sono mai allineate: il blocco si scioglie e ogni testa riparte da sola; (2) chi chiude il primo giro, cioè porta l'ultima testa (o l'ultimo blocco) **sul Fuoco o oltre** (tutte le teste ad avanzamento 6 o più; fino al 01/12 serviva superarlo, 7 o più), vince il Sonno (una volta, al posto di girare; l'animale che dorme non c'è per la mossa dell'avversario, divide il totem e sopra di lui non c'è limite dal basso); (3) completare il totem con un animale addormentato è valido. Chi non ha mosse salta il turno.
- **Misure prima dell'implementazione** (soluzione esatta e 20.000 partite con il 15% di errori): chi inizia vince il 57% / 52% / 51% a 4 / 5 / 6 teste (Due giri: 60% / 55% / 53%); errori decisivi nel finale a ≤2 collegamenti 29% / 21% / 17%; mosse per turno 8,9 / 11,2 / 13,1; durata 18 / 24 / 29 mezzi turni. Chi vince il Sonno vince il 71–73% delle partite, ma chi non lo usa mai perde solo 4–5 punti: conta soprattutto il passaggio. Dal totem allineato vince chi inizia: 4 teste lupo o gufo di 5, 5 teste lupo, puma o aquila di 2, 6 teste orso o gufo di 1.
- **Sonno sul Fuoco (01/12/2026).** Con la nuova regola (2), soluzione esatta e 20.000 partite con il 15% di errori: chi inizia vince il 56,5% / 54,1% / 46,7% a 4 / 5 / 6 teste; chi vince il Sonno vince il 79,9% / 77,1% / 74,7% delle partite e lo usa nel 75–82% delle partite; mosse per turno 10,0 / 11,9 / 13,5. Con gioco perfetto vince chi inizia a 4 teste (lupo o gufo di 2, in 33 mezzi turni) e a 5 teste (puma di 2, in 45), il secondo a 6 teste.
- **Effetti degli allineamenti (01/12/2026).** Nei Due giri e nel Mix l'onda di luce sul giunto (e il Fuoco) partiva solo a volte: mancava quando a creare l'allineamento era la mossa che chiude l'apertura (l'ultima testa che lascia il Fuoco), circa una partita su tre. Ora l'effetto parte esattamente quando la mossa crea un collegamento ai bordi del gruppo; nei Due giri resta anche l'effetto del Fuoco quando la base si ferma a fine primo giro (nel Mix non si ferma). Test: `src/domain/test/lapsGlue.test.ts`.
- **Popup del premio.** Quando qualcuno vince il Sonno, a rotazione finita compare un popup (`RewardPopup.tsx`): il medaglione del Sonno scende ruotando e si posa con un rimbalzo, con qualche «z» che sale. Il gioco (turno, bot, orologio) si ferma finché non si tocca «Ok»; se il Sonno lo vince il bot il popup si chiude da solo dopo 2,8 s. Il componente riceve la lista degli effetti tra cui scegliere (oggi solo il Sonno): con più effetti i medaglioni diventano bottoni e la scelta torna a chi lo apre. Per i test: `localStorage totem.secretMix` (avanzamento di partenza, es. «5,12,12,12»).
- **Bot.** Come nei Due giri: tutti i livelli usano il solutore esatto compatto (circa 0,5 s a 5 teste e 6 s a 6 teste alla prima mossa, nel Web Worker) con errori plausibili al 70% / 35% / 15% / 4% (`MIX_BOT_ERRORS` in `mix.ts`). Misure (bot contro bot, 4–5 teste): ogni livello batte il precedente il 69–78% delle volte (con i vecchi bot 85–95%, ma partendo da livelli molto deboli); il nuovo Medio batte il vecchio Difficile il 57–60%.


## Variante di prova «Speed» (01/12/2026)
Quinta scelta **Regole**: «Speed (prova)», da 4 a 6 teste. Motore in `src/domain/interlock/laps.ts` con l'opzione `speed` (campo `sleep.speed`, `withSpeed` in `sleep.ts`); test in `src/domain/test/speed.test.ts` e `e2e/speed.spec.ts`.

- **Regole.** Come i Due giri (totem allineato sul Fuoco, apertura a teste singole che non raggiungono il Fuoco, prima mossa libera, allineamento solo con un vicino davanti, base che si ferma al Fuoco, arrivo a 12, nessun effetto), con due differenze: (1) **nessun limite di scatti** per mossa: un gruppo gira fin dove le regole lo fermano; (2) nel primo giro **tutte le teste**, sole o in blocco, si fermano davanti al Fuoco (avanzamento 6); lì non sono allineate tra loro (il blocco si scioglie) e ognuna **riparte subito**, da sola, senza aspettare le altre. Il limite di scatti conta solo nel secondo giro: nel primo una testa non può comunque fare più di 5 scatti. Dal Fuoco una testa può fare tutto il secondo giro in una mossa: nel cerchio degli spiriti c'è la pietra 6 (giro intero), nel punto di partenza; l'animazione segue l'avanzamento, così il giro intero si vede.
- **Misure prima dell'implementazione** (soluzione esatta e 20.000 partite con il 15% di errori; i test ricontrollano i valori esatti). Con gioco perfetto vince il secondo a 4 teste (40 mezzi turni), chi inizia a 5 (qualsiasi testa di 5, in 43) e a 6 (seconda o quinta testa di 1, in 61). Chi inizia vince il 44,7% / 53,4% / 51,3% a 4 / 5 / 6 teste; partita 18,4 / 21,9 / 28,3 mezzi turni (secondo giro 7,1 / 8,1 / 8,7); chi chiude il primo giro perde il 69% / 66% / 60%; errori decisivi 1,1 / 1,4 / 1,9 a partita. Con le teste che restavano allineate al Fuoco il secondo giro durava 1,5 mezzi turni (un blocco fermo lì lo faceva in una mossa) e chi chiudeva il primo giro perdeva l'81–86%: per questo il blocco si scioglie.
- **Bot.** Come nei Due giri: solutore esatto con errori plausibili (70% / 35% / 15% / 4%). Scala misurata (bot contro bot, 4.000 partite per coppia, posti alternati, 4 / 5 / 6 teste): Medio–Facile 70% / 72% / 71%, Difficile–Medio 73% / 72% / 72%, Maestro–Difficile 78% / 77% / 79%, come nel Mix. «Rivedi» giudica le mosse con il solutore esatto fino a 5 teste.

## Variante di prova «Speed con effetti» (01/12/2026)
Sesta scelta **Regole**: «Speed con effetti (prova)», da 4 a 5 teste. Motore in `src/domain/interlock/speedfx.ts` (gruppi di Speed con l'animale che dorme come muro: `mixGroups` con l'opzione `speed`), agganciato a `sleep.ts` con `sleep.sfx` (`withSpeedFx`, `isSpeedFx`); test in `src/domain/test/speedfx.test.ts` e `e2e/speedfx.spec.ts`.

- **Regole.** Speed (scatti liberi, nel primo giro tutte le teste si fermano davanti al Fuoco e lì ripartono da sole) più gli effetti:
  1. ognuno parte con un **Sonno**, che si usa solo dopo la chiusura del primo giro (tutte le teste davanti al Fuoco o oltre);
  2. chi chiude il primo giro sceglie, in un popup, se **tenere il Sonno** o **scambiarlo con l'Inseguimento**;
  3. ogni effetto si usa una volta, al posto di una mossa, mai mentre un animale dorme. Sonno come nel Mix (l'animale non c'è per la mossa dell'avversario, divide il totem; sopra di lui nessun limite dal basso). Inseguimento: una testa non arrivata gira da sola di quanti scatti vuole (fino all'arrivo), poi una testa sopra di lei non arrivata (obbligatoria se c'è) gira da sola. Completare il totem con un animale addormentato è valido; chi non ha mosse salta il turno.
- **Perché così** (misure nello scratchpad, `speedfx.cpp` e `speedfx2.cpp`). In Speed chi chiude il primo giro vince solo il 32–39%. Un effetto in più solo a chi chiude lo porta al 65–79% in tutte le forme provate (scelta tra quattro effetti, effetto aggiunto alla mossa, da usare subito, con limiti di scatti): dopo il primo giro la partita si decide su chi deve muovere, e un'azione in più vale quasi sempre la vittoria. Con un Sonno a testa usabile da subito chi chiude vince il 68–71% e l'equilibrio tra chi inizia e chi risponde peggiora (i Sonni si spendono nel primo giro). Con i Sonni solo dal secondo giro e il premio come scambio: chi chiude vince il 58% / 52% / 51% a 4 / 5 / 6 teste, chi inizia il 44% / 53% / 47%; la scelta è vera (Inseguimento nel 59–79% dei casi). Rabbia e Paura, provate come premio, non sono quasi mai la scelta giusta: per questo non ci sono.
- **Valori esatti** (i test li ricontrollano): vince il secondo a 4 teste (42 mezzi turni), chi inizia a 5 teste (3 prime mosse vincenti su 25, 47 mezzi turni), il secondo a 6 teste (64).
- **Bot.** Solutore esatto con errori plausibili (70% / 35% / 15% / 4%), anche per la scelta del premio (annunciata con il popup, che si chiude da solo). Scala (400 partite per coppia, 4 / 5 teste): Medio–Facile 70% / 71%, Difficile–Medio 72% / 70%, Maestro–Difficile 80% / 81%. A 6 teste il solutore impiega circa 25 s sul computer (sul telefono molto di più): per questo la variante si gioca da 4 a 5 teste.
- **Interfaccia.** Popup di scelta del premio (`RewardPopup` con due medaglioni), sedie con il Sonno (e l'Inseguimento per chi l'ha scelto), cerchi dell'Inseguimento con scatti fino all'arrivo, «Rivedi» senza giudizi.

## Variante di prova «Tre giri» (01/12/2026)
Settima scelta **Regole**: «Tre giri (prova)», da 4 a 6 teste. Motore in `src/domain/interlock/sleep.ts` (`withRounds`, `isRounds`, `afterRound`, `roundStarter`, bot dell'apertura `roundsOpeningBot`) sul gioco con effetti già esistente; test in `src/domain/test/rounds.test.ts` e `e2e/rounds.spec.ts`.

- **Regole.**
  - La partita è al meglio di tre giri: chi completa il totem vince il giro e un punto, e chi arriva a 2 punti vince la partita.
  - Ogni giro parte dal totem allineato sul Fuoco, con l'apertura a teste singole: finché una testa non si è mai mossa, si gira una testa sola, senza tornare al Fuoco (al massimo 5 scatti in tutto). Poi si gioca il classico: 1–5 scatti, le teste allineate restano unite, la rotazione si ferma al primo allineamento.
  - Ognuno ha **Sonno, Rabbia e Paura** (uno ciascuno) per tutta la partita: gli effetti usati non tornano. Si usano al posto di una mossa, uno alla volta, da subito (non alla prima mossa, come nel gioco base).
  - Il giro successivo lo inizia **chi ha perso**.
- **Chi inizia il giro successivo** (bot contro bot, 4–5 teste, Medio e Difficile, 60–120 partite per caso: campioni piccoli). Il primo giro lo vince chi lo inizia il 44–55% delle volte. Il vincitore del primo giro resta favorito anche nel secondo:
  - se il secondo giro lo inizia chi ha vinto il primo, il vincitore del primo vince anche il secondo il 73–77% delle volte (Difficile);
  - se lo inizia chi ha perso, lo vince il 62–78% (62% a 4 teste);
  - si arriva al terzo giro nel 22–62% delle partite (meno spesso con i bot più forti).

  Si è scelto «inizia chi ha perso», che compensa di più a 4 teste. Da rimisurare con più partite.
- **Bot.** Nell'apertura una regola semplice (la ricerca dei bot non conosce l'apertura): solo rotazioni, e chi ragiona (30% / 65% / 85% / 96% delle volte) non chiude l'apertura lasciando all'avversario un totem da completare subito. Dopo l'apertura gioca il bot del gioco con effetti, che punta a vincere il giro.
- **Interfaccia.**
  - La pillola in alto mostra il giro e il punteggio.
  - A fine giro c'è un popup con il punteggio e chi inizia il giro successivo («Ok»; si chiude da solo se il giro l'ha vinto il bot), più il lampo del Fuoco.
  - In apertura il tocco su una testa apre il suo cerchio (prima l'interfaccia usava le regole classiche e diceva «allineato al Fuoco»); niente collari; un avviso spiega la testa che ha già fatto il giro massimo.
  - «Rivedi» scrive chi vince ogni giro.

## Il gioco è «Tre giri» (01/12/2026)
**Le partite locali (contro i bot e in due sullo stesso telefono) sono solo «Tre giri».** Il menu Regole non c'è più. Sono stati eliminati, codice compreso:
- il «Gioco attuale» locale, con il totem casuale e la regola della torta (`PieStages` non è più usata);
- Caos e Ordine nel menu (il motore di Caos resta in `model.ts`/`caosBot.ts`, non raggiungibile dal menu);
- le varianti di prova Due giri, Mix, Speed e Speed con effetti (`laps.ts`, `mix.ts`, `speedfx.ts` e i loro test).

Online, tutorial e Makoka del giorno restano sul gioco classico come prima. Gli effetti (Sonno, Rabbia, Paura, Inseguimento, popup del premio `RewardPopup`) restano tutti nel codice. Per i test automatici degli effetti sul gioco classico c'è l'aggancio `localStorage totem.secretClassic = 1`. L'altezza va da 4 a 6 teste (gli effetti valgono da 4).

Con Tre giri come gioco principale le serie contro i bot danno di nuovo punti (prima, come variante di prova, no).

**Effetti degli allineamenti nei Tre giri.** Mancavano in due casi:
- la mossa che chiude l'apertura (l'ultima testa che lascia il Fuoco), in quasi ogni giro (242 casi su 300 partite casuali);
- l'allineamento con un animale che dormiva e si sveglia dopo la mossa (11 casi).

Ora l'effetto parte per ogni collegamento che compare ai bordi del gruppo mosso, come i collari (`withGlueEffects` in `sleep.ts`; test in `rounds.test.ts`).

## L'aquila torna in cima (01/12/2026)
Il totem torna all'ordine originale, dalla base alla cima: orso, bisonte, lupo, puma, gufo, **aquila** (`TOTEM_ORDER` in `constants.ts`). Con meno teste si tolgono quelle in basso, quindi l'aquila resta sempre in cima. Nell'Inseguimento (online) l'aquila in cima non insegue nessuno. Testi e test aggiornati.

## Modalità Tre Lune e Scintilla; Makoka del giorno con gli effetti (01/12/2026)
- **Modalità** al posto del formato (il «meglio di tre partite» non c'è più):
  - **Tre Lune**, la normale: al meglio di tre giri. È l'unica che dà punti e classifica.
  - **Scintilla**: un giro solo, chi lo vince vince la partita; senza punti.

  Nel codice: `withRounds(g, target)` (`rounds.target` = 1 per Scintilla) e la scelta `mode-lune` / `mode-scintilla` (`totem.incastro.mode.v2`).
- **Makoka del giorno con gli effetti**, dal 2 dicembre 2026:
  - quali giorni: martedì Sonno, giovedì Paura, venerdì Rabbia, sabato Sonno e Paura (4 teste); gli altri giorni restano classici;
  - l'enigma è «vinci in 2–3 mosse»: con le sole rotazioni non si vince così presto, la prima mossa giusta è una sola e la soluzione usa davvero un effetto;
  - finite le mosse senza vincere, l'enigma non è risolto (`PuzzleCtx.strict`).

  Generatore in `puzzle.ts` (`FX_PLAN`, `puzzleGame`, `fxPuzzleSolution`), con il solutore esatto del gioco con effetti (pochi millisecondi; il primo enigma del sabato circa 2 s). Con tre effetti insieme il calcolo arrivava a 4,5 s, per questo il sabato ne ha due.
- Sintesi completa della sessione: `docs/sintesi-2026-12-01.md`.

## Online e classifica con la Tre Lune; via Caos e Inseguimento; bot che conoscono l'apertura (02/12/2026)
- **Online = Tre giri** (protocollo 6): si sceglie altezza (4–6) e modalità (Tre Lune o Scintilla); stanza e «Trova avversario» accoppiano
  solo chi ha fatto le stesse scelte. Il totem parte allineato, gli effetti sono Sonno, Rabbia e Paura, la rivincita la inizia chi ha perso.
  Le stanze salvate con la versione precedente si chiudono. Corretto un errore: online la Paura non veniva mandata al server.
- **Elo/bravura**: quella ufficiale viene solo dalla Tre Lune online; contro i bot solo la Tre Lune conta come allenamento. Il **Makoka del
  giorno non tocca più la bravura** (dà solo esperienza e segna il giorno attivo).
- **Eliminati Caos e Inseguimento**, codice compreso (motore, bot, interfaccia, regole, test, icona). Il gioco classico resta solo per i test
  automatici (`totem.secretClassic`) e per il Makoka del giorno classico, con Sonno e Rabbia; la tabella delle partenze del classico
  (`startClassesSleep.ts`) è stata rigenerata senza Inseguimento.
- **Tutorial** (partita guidata): una Scintilla da 4 teste contro Lepre Veloce, comincia il giocatore. I fumetti spiegano l'apertura (una testa
  alla volta, nessuno vince finché una testa resta sul Fuoco, attenzione a chi la chiude), gli allineamenti dopo l'apertura, gli effetti (uno
  ciascuno per tutta la partita) e l'obiettivo (giro e Tre Lune).
- **Bot nell'apertura**: prima una regola semplice e mai effetti. Ora il bot risolve l'apertura per intero (gli stati sono al massimo 6^n) e
  giudica il totem che si ottiene chiudendola: a 4 teste con il solutore esatto, a 5–6 con la ricerca limitata (2 mezzi turni; il Maestro 3)
  e, se non basta, con una stima. Misura esatta a 4 teste: nell'**84%** dei totem che chiudono l'apertura (effetti ancora in mano) vince chi
  muove dopo, quindi l'apertura è una lotta a non doverla chiudere. Gli effetti in apertura si usano solo se cambiano chi dovrà chiuderla.
- **Bot nei giri**: gli effetti valgono per tutta la partita, quindi se perdere il giro non chiude la partita il bot non difende con gli
  effetti un giro già perso e non li spende «per varietà».
- Misura (Difficile contro Difficile, Tre Lune, 40 partite per seme): il bot nuovo batte quello di prima 48/80 a 4 teste e 45/80 a 5 teste
  (`scripts/lab/botDuelTreLune.ts`).- **Chi inizia il giro successivo** (bot nuovi, Difficile contro Difficile, `scripts/lab/lap2Starter.ts`):

  | Teste | Chi inizia un giro lo vince | Giro 2 vinto da chi ha vinto il giro 1, se inizia chi ha perso | … se inizia chi ha vinto |
  |---|---|---|---|
  | 4 | 77/120 (64%) | 44/60 (73%) | 42/60 (70%) |
  | 5 | 46/120 (38%) | 44/60 (73%) | 26/60 (43%) |
  | 6 | 37/60 (62%) | 29/60 (48%) | — |

  Con il Medio: a 4 teste chi inizia vince 37/60, a 5 teste 28/60. Iniziare un giro conviene con 4 e 6 teste e **svantaggia con 5** (la
  parità delle teste decide chi è costretto a chiudere l'apertura). «Inizia chi ha perso» va bene a 4 e 6 teste, ma a 5 favorisce chi ha già
  vinto. A 4 teste il vincitore del primo giro resta favorito comunque: chi perde il primo giro di solito ha speso più effetti (2,4 contro 1,4).
  Proposta per l'utente: **chi ha perso il giro sceglie chi inizia il successivo** (equa a ogni altezza). Per ora la regola non cambia.



## Spezza e Sigilla al posto degli effetti (02/12/2026)
Nei Tre giri (locale, online, tutorial) non ci sono più Sonno, Rabbia e Paura: al loro posto la regola **Spezza e Sigilla**, scelta dall'utente
dopo l'analisi in `docs/analisi-indipendente/` (rapporti 03 e 04).
- **Regola.** Dopo l'apertura, al posto della rotazione normale, si può girare un gruppo partendo da una sua testa a metà, oppure staccarlo dal
  Fuoco: girano quella testa e le teste incollate sopra, quelle sotto restano ferme; senso orario, 1–5 scatti, stop al primo allineamento con
  la testa sopra. Il giunto spezzato riceve un **sigillo**: lì non si spezza più fino alla fine del giro; a ogni giro i sigilli si tolgono.
- **Motore.** `sleep.ts`: `withRounds` senza effetti, `spezza`/`seals` nello stato, `splitInfo`, `sealedJoints`, mossa `steps: −3` con
  `to` = scatti (`isSplitMove`). Verificato con il laboratorio C++: stessi stati raggiungibili (21.391 a 4 teste, 253.451 a 5).
- **Bot.** `spezzaBot.ts`: Facile/Medio/Difficile a 2/3/5 mezzi turni con sviste, Maestro esatto fino a 5 teste e approfondimento progressivo
  (1,5 s) a 6. Scala misurata: Maestro–Difficile 20/20 (4 teste) e 10/10 (6), Difficile–Medio 20/20 e 17/20, Medio–Facile 18/20 (4 teste).
- **Interfaccia.** Toccando una testa a metà gruppo (o la base ferma sul Fuoco) il cerchio degli spiriti propone la rottura; il giunto
  sigillato ha accanto un cartello rotondo di divieto (crepa barrata) che fluttua piano; la rottura ha un lampo viola con crepa e schegge
  (`fx-break`). «Come si gioca», tutorial e «Rivedi» aggiornati (giudizio delle mosse esatto fino a 5 teste).
- **Online.** Protocollo 7; le stanze salvate con gli effetti si chiudono.

## Teste in lite: la rottura non si annulla subito (02/12/2026)
Problema notato dall'utente: dopo una rottura l'avversario poteva rimettere subito il pezzo com'era (due mosse a vuoto). Misura esatta (laboratorio
`variant.cpp`): succedeva nel 29–41% delle rotture e, dopo rottura e ricomposizione, il valore della posizione restava identico nel 100% dei casi.
- **Regola.** Le due teste ai lati del giunto appena spezzato (dal Fuoco, la sola base) sono **in lite**: nella mossa dell'avversario non si
  possono riallineare. Se l'avversario non ha altre mosse, salta il turno. Poi la lite finisce.
- **Effetto misurato** (ricerca esatta e simulazioni, 4–6 teste): ricomposizioni immediate 0; rotture che vincono dal 13–16% al 15–19%; errori
  decisivi in apertura dal 33–35% al 29% (AB5); equilibrio invariato (ε = 2%: 61,9% a 4 teste, 50,9% a 6); partite più lunghe del 5–10%.
- **Interfaccia.** Le teste in lite mostrano la faccia della Rabbia con una tinta comune e un «Grr!» dello stesso colore (un colore per giunto:
  rosso, viola, nero, arancio, verde acqua, blu). Didascalia, avviso al tocco, «Come si gioca» e tutorial.
- **Codice.** `sleep.hot` (giunto appena spezzato), `feuds`, `FEUD_COLORS` in `sleep.ts`; bot in `spezzaBot.ts`; tinta in `campImages.ts`
  (`tintedImage`). Test in `rounds.test.ts` (nessuna rottura si annulla subito) ed `e2e/rounds.spec.ts`.

## Ritorno al gioco base classico (02/12/2026)
Su richiesta dell'utente, nell'app i Tre giri (Tre Lune e Scintilla: contro i bot, in due sullo stesso telefono, online e nel tutorial) tornano
al **gioco base classico senza effetti**: apertura a teste singole, poi gruppi incollati che girano insieme, stop al primo allineamento, base
ancorata al Fuoco. Niente Sonno, Rabbia e Paura, niente Spezza e Sigilla.
- **Spezza e Sigilla non è cancellata**: motore (`withSpezza`, `splitMoves`, `sealedJoints`, `hot`/teste in lite in `sleep.ts`), bot
  (`spezzaBot.ts`, che gioca anche il gioco base quando `spezza` è spento), grafica (cartello di divieto, `fx-break`, tinta delle teste in lite)
  e test di motore (`rounds.test.ts`) restano nel repository. Per riattivarla basta applicare `withSpezza` dopo `withRounds` e riportare i testi.
- **Bot.** Il gioco base usa lo stesso bot compatto (Maestro esatto a ogni altezza: senza Spezza gli stati sono pochi, 1.966 a 4 teste e
  12.426 a 5). Scala dei livelli controllata: 4 teste Difficile–Medio 19/20; 6 teste Difficile–Medio 10/10, Medio–Facile 20/20, Facile–livello 0 19/20.
- **Online.** Protocollo 8, stanze con `rules: 'classico'`; quelle salvate con Spezza o con gli effetti si chiudono.
- **Effetti**: ancora solo nel Makoka del giorno; documentazione in `docs/effetti-archivio.md`.

## Tre giri con i gettoni: 3 effetti per la partita, +1 allo spareggio (03/12/2026)
Su richiesta dell'autore, dopo le analisi 05–07 (`docs/analisi-indipendente/07-gettoni-e-spareggio.md`), i Tre giri (Tre Lune e Scintilla:
contro i bot, in due sullo stesso telefono, online e nel tutorial) tornano ad avere gli effetti, con una regola nuova.
- **Regola.**
  - Ognuno ha **3 gettoni per tutta la partita**. Ogni gettone è, a scelta, un **Sonno** o una **Rabbia** (le regole dei due effetti non cambiano; niente Paura).
  - I gettoni si usano solo **dopo l'apertura**, al posto di una mossa, uno alla volta. Ogni animale riceve al massimo un effetto **per giro**.
  - Gli effetti usati non tornano a fine giro. Fa eccezione lo **spareggio** (giro 3 sull'1-1): **+1 gettone a testa**, fino a 3. Nella Scintilla i 3 gettoni valgono per l'unico giro.
- **Perché** (misure nel rapporto 07). Con la ricarica a ogni giro mancava la strategia tra i giri; senza ricarica lo spareggio rischiava di giocarsi a secco. Il gettone dello spareggio garantisce un finale con almeno un effetto (100% dei finali, rimonte nel finale 31% tra esperti) e lascia un vantaggio a chi ha risparmiato (69%) senza decidere da solo. Il merito resta (esperto contro medio 86%). Con 4 gettoni il merito calava (76%). La regola «a parità vince chi ha usato meno effetti» è stata provata e scartata: anti-climax, patte, sacrificio del primo giro.
- **Codice.** `withRounds(g, target, tokens = TOKENS)`, `tok`/`tokG` in `SleepState`, `TIEBREAK_REFILL`, `tokensLeft`, `fxBudgetSpent` (bot che dosano i gettoni tra i giri), registro `lapRefill`. `withRounds(…, 0)` resta il gioco base senza effetti (test).
- **Interfaccia.** Accanto al nome, le icone di Sonno e Rabbia con il numero di gettoni (tocco: spiegazione). Pietre «Zz» e «Grr» nel cerchio dopo l'apertura, popup di fine giro con gli effetti in mano e l'annuncio della ricarica, «Come si gioca», tutorial, «Rivedi» (giudizio con la ricerca limitata del gioco con la Rabbia).
- **Online.** Protocollo 9, stanze con `rules: 'gettoni'`; quelle salvate con le regole di prima si chiudono.

## Orologio come agli scacchi (03/12/2026)
Il «Tempo per turno» (30 s–5 min, allo scadere il turno passava all'avversario) è sostituito da un **orologio di partita a testa**.
- **Come funziona.** Ognuno ha un tempo per tutta la partita (tutti i giri). Scorre mentre sceglie la mossa e si ferma quando la fa; non scorre durante gli annunci di fine giro, l'introduzione e la revisione. **Chi lo esaurisce perde la partita.** I due orologi sono sempre visibili sotto il banner del turno (quello di chi deve muovere è in evidenza; sotto i 30 s diventa rosso e pulsa, e per il giocatore ci sono i tic sotto i 10 s).
- **Contro un bot** il suo orologio scorre ma non può farlo perdere (i tempi di calcolo del bot non sono tempo di riflessione).
  Dall'08/12/2026 i bot del Volo usano l'orologio per dosare quanto pensano: il tempo del loro livello (Lepre 0,15 s, Fiume 0,6 s, Falco
  2,5 s, Luna Grigia 6 s), ma al più un quindicesimo di quello che resta (`thinkMs` in `voloBot.ts`). Dalla stessa data tengono le Magie per
  le Lune successive invece di spenderle subito (misure in `docs/laboratorio.md`, «I bot sprecano le Magie»).
  Dall'08/12/2026 (sera) Falco e Luna Grigia giocano l'apertura e, quando il calcolo finisce nel tempo della mossa, il resto della Luna col
  gioco esatto, usando i dati della valutazione indipendente: a 4 teste Luna Grigia non sbaglia più (misure in `docs/laboratorio.md`, «I bot
  con i dati della valutazione indipendente»).
- **Ritmi** (secondi per mossa): Lampo 6, Rapido 12, Normale 25, Comodo 45, oppure Libero. Il tempo a testa è ritmo × mosse tipiche a testa per una partita completa (4 teste: 24, 5: 30, 6: 34; misurate con i bot, circa il 90° percentile, spareggio compreso; Scintilla 45%), arrotondato a 15 s. Esempi per Normale: 4 teste 10:00, 5 teste 12:30, 6 teste 14:15; per Rapido 4 teste 4:45. La schermata di avvio mostra il tempo risultante.
- **Effetto collaterale utile.** Il vecchio «passo per scadenza» (analisi 01, § 10) era una mossa gratuita a disposizione di chi lascia scadere il tempo, e favoriva chi la scopriva; ora scadere significa perdere, quindi quell'uso scompare.
- **Codice.** `matchTimeMs`, orologi in `Play` (`bankRef`, `flagRef`), `data-testid` `chess-clock`, `clock-0`, `clock-1`; `passTurn` resta nel motore ma non è più usato dall'orologio. Chiave di memoria `totem.incastro.time.v2` (il vecchio valore non si applica più).
- **Limite.** Solo partite locali; online resta senza orologio (richiede un orologio sul server, vedi `docs/backlog.md`).

## Restyle «notte» e app online (04–05/12/2026)
Nessuna regola del gioco cambia, tranne la Paura negli enigmi. Cambiano i nomi, l'aspetto e il modo di giocare online.
- **Nomi.** Un giro si chiama **Luna** (Tre Lune, Scintilla), gli effetti sono le **Magie** (3 per la partita, Sonno o Rabbia), il Maestro è
  **Luna Grigia**. Gli spiriti del campo: Lepre Veloce, Fiume Calmo, Falco Notturno, Luna Grigia.
- **Paura tolta dagli enigmi.** Il Makoka del giorno usa solo Sonno e Rabbia (martedì Sonno, giovedì e venerdì Rabbia, sabato tutti e due).
- **Online prima di tutto.** GIOCA apre «Contro una persona» (coda), «Con un amico» (stanza con link), «Allenati» (contro gli spiriti, non
  conta) e «Impara».
- **Account, amici, classifica.** `PlayersDO`: account anonimo (id, segreto di cui il server salva solo l'hash, codice amico), amici e sfide,
  bravura ufficiale calcolata solo dal server con le partite Tre Lune online, classifica «Mondo» e «Amici» (`docs/architettura-online.md`,
  `docs/classifica-elo.md`).
- **Aspetto.** Stile «notte al campo» (`src/components/night.tsx`, `src/styles/night.css`); home con il totem che si muove da solo e il nome
  MAKOKA che compare in verticale lettera per lettera (scossa, vibrazione) e poi svanisce; effetti delle Magie sul canvas anche in partita.
- **Orecchie davanti.** Maschere per atlante (`scripts/art/earMasks.py`, `src/assets/art/ears/`): orecchie, corna e piume si ridisegnano
  davanti alla testa di sopra.
- **«Come si gioca» nuovo.** Cinque schede da scorrere e sezioni apribili (Lune, Magie, preparazione, strategia), con la partita guidata.
- **Anteprima della Rabbia.** Scelta la testa, la scena mostra subito l'effetto: «Si stacca di 1 scatto» se è allineata, «Resta ferma: la
  testa non è allineata» altrimenti (la regola è invariata).
- **Soprannomi filtrati.** `checkNickname` ora si applica nel profilo (un soprannome offensivo non si salva) e sul server
  (`publicNick`: diventa «Giocatore» in classifica, tra gli amici e nelle stanze).

## Il Volo è ufficiale; orologio e abbandono online (07/12/2026)
Decisioni dell'autore (D. Mansetti) del 07/12/2026.
- **Volo in ogni partita.** Dopo l'apertura, al posto di una mossa, l'Aquila o il Gufo, se non sono allineati, scendono in un posto più basso
  (mai al posto dell'altro uccello); le teste in mezzo salgono di un posto. Si vola anche nel Sonno e nella Rabbia (l'uccello che dorme non
  vola; la testa che dorme, se scavalcata, sale con le altre; il volo non può allineare la testa arrabbiata). Gli uccelli scendono soltanto:
  i voli finiscono da soli, nessuna patta. A ogni Luna il totem torna com'era. Vale contro gli spiriti, in due sullo stesso telefono, online
  (protocollo 10, stanze con `rules: 'volo'`), nella partita guidata e nel **Makoka del giorno dal 09/12/2026** (i giorni prima restano
  identici; doveva essere l'08/12, ma quel giorno molti telefoni avevano ancora la versione di prima e l'enigma senza Volo, quindi l'8 è
  rimasto quello). Non c'è più la scelta «Regole: Ufficiali/Volo». Misure: `docs/laboratorio.md` («Ufficiale + uccelli in giù · si vola nel Sonno»).
  Codice: `withRounds(g, target, tokens, volo = true)` in `src/domain/interlock/sleep.ts`; `volo = false` resta solo per test e misure del
  gioco di prima.
- **Makoka del giorno con il Volo.** `VOLO_FROM` in `src/domain/interlock/puzzle.ts`. Gli uccelli possono essere già scesi (posti a caso,
  `perm`), volano anche quelli del Maestro e la linea perfetta contiene almeno un volo. Il solutore esatto del Sonno (`sleepSolve`) conosce il
  Volo (maschera degli uccelli `bd`), verificato contro le regole dell'app in `src/domain/test/volo.test.ts`. Con il Volo il solutore a 6
  teste è troppo lento per un telefono (3,4 s su un PC), quindi gli enigmi restano a 4–5 teste: domenica 5 teste in 8 mosse. Con le Magie si
  vince in 2–4 mosse (con 3 gli enigmi possibili erano pochi e si sarebbero ripetuti). L'enigma calcolato si ricorda nel browser
  (`totem.puzzleCache.v1`). Il Maestro degli enigmi usa il solutore esatto (`botSleepMove`); nelle partite a Lune resta `voloBotMove`.
- **Orologio online** (prima solo locale). Ritmo unico per la classifica: **3, 4 o 5 minuti a testa con 4, 5 o 6 teste** (metà nella
  Scintilla) **più 3 secondi a mossa**. Lo tiene il server (`MatchCore`, `clockBaseMs`, `CLOCK_INC_MS` in `src/online/protocol.ts`): scorre
  per chi deve muovere, con un margine all'inizio della partita (6 s), dopo ogni Luna (4 s) e dopo ogni mossa (0,8 s, la rete). **Chi lo
  finisce perde la partita.** L'allarme della stanza controlla la scadenza anche se nessuno manda messaggi; il client lo fa solo scorrere.
- **Abbandono online.** «Abbandona» (menu della partita, con conferma) e l'assenza oltre 90 secondi valgono una **sconfitta** (anche per la
  bravura). Se chi lascia (o finisce il tempo) **non ha ancora fatto 2 mosse**, la partita è **annullata**: nessuno perde o guadagna punti.
  Gli abbandoni si contano (`PlayersDO`, tabella `played`): chi ne ha 2 nelle ultime 10 partite aspetta 30 secondi in più in coda, chi ne ha 3
  o più un minuto (`queueDelayMs` in `src/online/players.ts`).
- **Regolamento** v1.1 (PDF) aggiornato con queste regole.

## Il Balzo è ufficiale (12/12/2026)

- **Balzo in ogni partita** (con il Volo; senza Volo, per le sessioni del playtest, non c'è). Dopo l'apertura, al posto di una mossa, un animale di
  terra sveglio e non allineato si scambia con la testa subito sopra o sotto (anche un uccello), mantenendo gli orientamenti. Una volta per Luna per
  animale: chi ha già balzato resta fermo (segno a sinistra) e gli altri lo scavalcano. Il Volo lo sposta come le altre teste. Non può allineare
  la testa arrabbiata; non costa Magie. `withRounds(..., volo, balzo = volo)` in `src/domain/interlock/sleep.ts`; le prove sono in
  `src/domain/test/balzo.test.ts` e `e2e/balzo.spec.ts`. Le misure sono in `game-analysis/valutazione-2026-12-08` (variante «balzosalto»).
- **Protocollo 12** (`rules: 'balzo'`): le stanze online aperte con il protocollo 11 si chiudono; la mossa del Balzo è `steps −6` con `to`.
- **Bot.** Il libro d'apertura e le tabelle esatte valgono solo senza Balzo: con il Balzo i bot giocano con la ricerca. Da ricalcolare.
- **Playtest.** Le statistiche contano anche i Balzi (`balzi`). Le partite già archiviate si rigiocano come prima.
- **Allenamento.** L'opzione «Balzo in prova» non c'è più. Le lezioni guidate non hanno il Balzo.

## Apertura «dal Fuoco» nelle partite senza Magie (12/12/2026)

- **Regola** (solo partite senza Magie: sessioni del playtest e stanze online con `magie: 0`). In apertura si gira solo una testa **ancora
  davanti al Fuoco**, una volta, di 1–5 scatti; fra le teste già girate si può creare **al massimo un collegamento** (due teste vicine
  nella stessa posizione), **due a 6 teste**. L'apertura dura una mossa per testa. Il gioco ufficiale con le Magie e le lezioni non cambiano.
- **Perché.** Con l'apertura libera i giocatori (e i bot) rimandano la chiusura girando di poco le teste già mosse: la ricetta «1 scatto alla
  volta sulla testa più bassa» batte un avversario che gioca a caso il 70–74% delle volte senza leggere il totem. E chi rigira fino a 5
  scatti arriva a totem quasi tutti allineati (5-5-5-5-4 è una trappola), con pochi collegamenti aperti e la partita già decisa. Con la
  nuova apertura nessuna delle ricette provate vale più del proprio ruolo, non ci sono classi di totem riconoscibili come trappole e le
  chiusure restano 560 / 2 560 / 14 720 (4 / 5 / 6 teste). Con gioco perfetto vince chi inizia a 4 e 6 teste, il secondo a 5: si sa in
  anticipo chi riparte dopo la chiusura (alternare chi inizia). Misure: `game-analysis/valutazione-2026-12-11/reports/senza_magie.md`.
- **Codice.** `SleepState.fireOpen`, `withRounds(..., fireOpen)` e `openingSteps`/`fireOpenLinks` in `src/domain/interlock/sleep.ts`; il
  modello compatto del bot (`spezzaBot.ts`) conosce la regola; l'anello degli scatti nasconde quelli vietati (`SpiritRing` `blocked`); il
  messaggio «ha già girato» (`openingTurned`). Prove in `src/domain/test/fireOpen.test.ts`.
- **Protocollo 13**: i client con il protocollo 12 si fermano («aggiorna la pagina»). Le partite senza Magie già archiviate dal playtest con
  l'apertura di prima possono non rigiocarsi nelle statistiche (Lune contate come mancanti).

## Bot nell'apertura «dal Fuoco»: correzione del blocco e tabelle esatte (12/12/2026)

- **Il problema.** Dopo l'unione di #144 (bot «Senza Magie» col motore del laboratorio) e #146 (apertura dal Fuoco) i bot delle partite
  senza Magie giocavano l'apertura col motore del laboratorio, che non conosce la nuova regola: giravano teste già girate (spesso di 5
  scatti) o superavano il limite dei collegamenti. L'app rifiutava la mossa e il bot restava fermo col suo orologio che scorreva. Con mosse a
  caso del giocatore, 32 risposte su 112 non erano legali (`scripts/lab/fireBotFuzz.ts`).
- **Correzione.** In apertura dal Fuoco il bot gioca con `fireOpening.ts`: valore esatto di ogni totem di chiusura senza Magie, con Volo e
  Balzo (`fireOpeningTables.ts`, generate da `scripts/solver/makeFireTables.py` col motore della valutazione: chi muove dopo la chiusura
  vince 548/625 a 4 teste, 2 781/3 125 a 5, 14 132/15 625 a 6), e a ritroso l'apertura (al più 6^n stati). Quando il livello non usa la mossa esatta
  (`FIRE_BOOK` = 0 / 0,5 / 0,9 / 1) gioca il modello compatto, che conosce la regola. Prima il modello compatto giudicava le chiusure col gioco
  base, senza Volo e Balzo.
- **Misura** (`scripts/lab/fireOpeningStudy.ts`, 5 teste, 200 aperture per livello): con una posizione vinta la tiene Lepre il 70%, Fiume
  l'81%, Falco il 96%, Luna Grigia il 100% (a 6 teste 81%, 88%, 98%, 100%); scatti scelti distribuiti fra 1 e 5; pochi millisecondi a mossa. Nessuna mossa non legale su 1 132
  posizioni d'apertura a 4, 5 e 6 teste, a ogni livello.
- **Rete di sicurezza** (`sleepBotClient.ts`). Una mossa del bot non legale si sostituisce con una legale (con un avviso in console), e se il
  worker non risponde entro 20 s (45 s per Luna Grigia) si riavvia e il bot gioca comunque: la partita non si blocca più per un errore del bot.

## Apertura «dal Fuoco»: nessun collegamento (12/12/2026)

- **Regola.** Nell'apertura dal Fuoco (partite senza Magie) fra le teste già girate **non si può creare nessun collegamento**, a ogni altezza
  (prima: al più 1, 2 a 6 teste). In una frase: in apertura due teste vicine non possono guardare dalla stessa parte. Ogni partita parte con
  tutti i collegamenti aperti. Chiusure possibili 320 / 1 280 / 5 120 (4 / 5 / 6 teste).
- **Misure** (4 e 5 teste, calcolo esatto, `game-analysis/valutazione-2026-12-11/reports/senza_magie.md`): dopo l'apertura si raggiungono
  le stesse posizioni di prima (204 610 / 8 645 800); nessuna ricetta d'apertura vale più del proprio ruolo; l'ultima mossa non ha
  scorciatoie; nessuna classe di totem è una trappola (la peggiore lascia a chi riparte il 71% a 5 teste). Chi riparte vince l'87,5% / 90,6%
  delle chiusure. Con gioco perfetto vince chi inizia a 4 teste, il secondo a 5. 6 teste non calcolate.
- **Codice.** `fireOpenLinks` = 0 (`sleep.ts`), modello compatto (`spezzaBot.ts`) e apertura esatta del bot (`fireOpening.ts`). Le tabelle
  delle chiusure non cambiano. Bot (5 teste, 1 000 decisioni per livello): con una posizione vinta la tiene Lepre il 75%, Fiume l'83%,
  Falco il 96%, Luna Grigia il 100%; nessuna mossa non legale su 968 posizioni a 4, 5 e 6 teste.
- **Protocollo 14**: i client con il protocollo 13 si fermano («aggiorna la pagina»).

## Variante libera e bot senza Magie ricalibrati (12/12/2026)

- **Variante libera** (in prova, solo partite senza Magie: allenamento con «Regole: Libera», sessioni del playtest con «Variante libera»,
  stanze online del playtest con `libera: true`). Come «Senza Magie» (apertura dal Fuoco senza collegamenti, Volo e Balzo), ma aquila e
  gufo volano e gli animali di terra balzano **anche quando sono allineati**. Tutti gli altri limiti restano (Volo solo verso il basso,
  un Balzo per animale per Luna). Nessun ciclo né patta (calcolo esatto a 4 e 5 teste). Misure:
  `game-analysis/valutazione-2026-12-11/reports/senza_magie.md`, «Variante sciolta». Codice: `SleepState.libera`,
  `withRounds(..., libera)`, `voloMoves`/`balzoMoves` in `sleep.ts`; `LabRules.shiftAligned` e `LIBERA_RULES` per i bot.
  Protocollo online 15.
- **Il problema dei bot.** Dopo l'apertura, a 5 e 6 teste, i bot senza Magie cercavano senza valutazione (la ricerca vedeva solo le
  vittorie sicure entro l'orizzonte): Luna Grigia teneva il 55% delle posizioni vinte a 5 teste, il 10% con tutti i collegamenti aperti
  (quanto a caso). Misura: `scripts/lab/senzaBotStudy.ts 5 0 vecchio`.
- **Bot nuovo** (`senzaBot.ts`). Tabelle esatte di tutta la Luna a 4 e 5 teste (`senzaTables.ts`, generate dal motore della valutazione:
  `tabella_dump.cpp` → `scripts/solver/makeSenzaTables.py`; 5 teste 180–195 KB compressi, scaricate dal worker solo quando servono), per le
  regole attuali e la variante libera; a 6 teste i finali esatti (`senzaEndgame.ts`, posizioni con al più 3 collegamenti aperti) e una
  ricerca a profondità crescente che si ferma su di loro. Da una posizione persa il bot gioca la mossa più difficile da punire (meno
  risposte vincenti all'avversario). Apertura dal Fuoco: tabelle delle chiusure per entrambe le varianti.
- **Livelli** (`SENZA_ERR`): probabilità di una mossa a caso 25% Lepre, 12% Fiume, 5% Falco, 0 Luna Grigia; la stessa scala nell'apertura.
  A 4–5 teste Luna Grigia gioca perfetto. Lune fra livelli (5 teste, 200 per coppia, `scripts/lab/senzaLevels.ts`): Luna Grigia batte
  Falco il 70%, Fiume l'84%, Lepre il 97%; Falco batte Fiume il 65% e Lepre l'83%; Fiume batte Lepre l'82% (variante libera: 73%, 85%,
  99%, 66%, 85%, 76%).
