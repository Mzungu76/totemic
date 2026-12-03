# TOTEM

> **Tre giri con i gettoni** (decisione del 03/12/2026): nei Tre giri (Tre Lune e Scintilla, contro i bot, in due sullo stesso telefono, online e nel tutorial) ognuno ha **3 effetti per tutta la partita**, ciascuno a scelta un Sonno o una Rabbia, da usare dopo l'apertura al posto di una mossa; gli effetti usati non tornano, tranne **uno in più a testa allo spareggio** (giro 3 sull'1-1, fino a 3). Motivazioni e misure in `docs/analisi-indipendente/07-gettoni-e-spareggio.md`, storia in `docs/versioni.md`. La Paura resta solo nel Makoka del giorno (`docs/effetti-archivio.md`); **Spezza e Sigilla** è fuori dall'app ma il suo codice resta nel repository (`docs/analisi-indipendente/04-spezza-e-sigilla.md`).

> **Il Sonno fa parte del gioco base** (decisione del 27/11/2026): oltre a girare un gruppo, una volta a testa si può addormentare un animale (ogni animale una sola volta per partita). Il Sonno vale ovunque (bot, due persone sullo stesso telefono, partite online, partita guidata) **tranne il Makoka del giorno**, che resta un puzzle con le sole rotazioni. Le altre idee per rendere il gioco più profondo vanno in una versione **Advanced** separata. Vedi `docs/versioni.md`.

> **Stato attuale:** il gioco in app è solo il **Nim a incastro** (home → «Gioca»): regole, misure e bot in `docs/regole-nim-a-incastro.md`. Le varianti precedenti (Nim classico, identità segrete, scommessa, carte) non sono più raggiungibili dall'interfaccia: i motori e le simulazioni restano in `src/domain` e in `docs/` come archivio, le loro schermate sono nella cronologia di git.

Gioco da tavolo digitale mobile-first (PWA) in stile cartoon fumettoso: allinea i **sei blocchi a prisma esagonale** del Totem al **Fuoco Sacro**. Partite contro bot di cinque livelli o in pass-and-play da 2 a 6 giocatori, giocabile offline.

## Avvio rapido

Requisiti: Node.js 22+.

```bash
npm install
npm run dev          # http://localhost:5173
```

| Comando | Cosa fa |
|---|---|
| `npm run dev` | Server di sviluppo (Vite + runtime Workers locale) |
| `npm run build` | Typecheck + build di produzione (PWA in `dist/client`) |
| `npm run preview` | Serve la build di produzione |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript strict |
| `npm test` | Unit test di motore, AI, geometria + audit esaustivo delle regole (Vitest) |
| `npm run test:e2e` | Test end-to-end Playwright sulla build di produzione (offline incluso) |
| `npm run audit:rules` | Rigenera `docs/game-balance-report.md` |
| `npm run bench:bots` | Rigenera `docs/bot-benchmark.md` (tornei bot-vs-bot) |
| `npm run build:preview` | Pagina unica di anteprima (`dist-preview/single`), senza PWA |
| `npm run deploy` | Build + `wrangler deploy` (richiede autorizzazione Cloudflare) |

Il laboratorio bot-vs-bot in-app è su `#/lab`, visibile in sviluppo o aggiungendo `?dev=1` all'URL.

## Regolamento in breve

Ogni blocco ha una sola faccia con l'animale (aquila, lupo, orso, gufo, bisonte, puma). Al proprio turno si tocca un blocco e si sceglie quanti **scatti di 60° in senso orario** ruotarlo, poi si preme **RUOTA**.

1. I blocchi sono **appoggiati**: ruotando un blocco ruotano anche tutti quelli sopra.
2. Due blocchi allineati diventano **solidali** e ruotano solo insieme.
3. Il blocco più basso **si blocca sul Fuoco Sacro** quando si allinea con la base.
4. **Stop all'allineamento**: si ruota da 1 scatto fino all'allineamento, mai oltre.

Vince chi allinea tutto il totem e fa **Makoka**. **Chi inizia lo sceglie il secondo giocatore**, dopo aver guardato il Totem (anche sé stesso). Regolamento illustrato nella sezione **Regole** dell'app.

**Navigazione 3D**: trascina il Totem per farlo girare come un piatto rotante e inclinare la camera; frecce a schermo (una faccia per volta), rotazione automatica, frecce da tastiera e sei preset. Impostazione opzionale per nascondere gli scatti che mancano all'allineamento.

## Risultati dell'analisi

- **TOTEM è matematicamente il gioco del Nim** (`docs/game-balance-report.md`): ogni collegamento mancante è un mucchio di 1-5 scatti e ogni mossa toglie scatti da un solo mucchio. Verificato su tutte le 46 656 posizioni: il solver esatto coincide con il teorema di Bouton.
- **Chi sceglie chi inizia vince sempre con gioco perfetto** (sceglie il lato vincente del Nim): il vantaggio passa dal primo al secondo giocatore, ma richiede di valutare la posizione. Misure nel benchmark.
- La partita **termina sempre** (al più 30 mosse). Con gioco perfetto il primo giocatore vince dall'87,6% dei setup, ma solo il 14,6% delle mosse mantiene il vantaggio: un errore lo consegna all'avversario.
- **Bot** (`docs/bot-benchmark.md`): ordine di forza netto e monotono; il Maestro (L5) gioca la strategia ottima e batte nettamente il livello 4.

## Architettura

```text
src/
  domain/        motore puro TypeScript (nessuna dipendenza da React o DOM)
    model/       tipi, costanti, orientamenti, RNG seedabile, stato, viste
    rules/       kernel di rotazione, allineamenti, gruppi, mosse legali, vittoria
    ai/          rappresentazione compatta, valutazione, alpha-beta/paranoid, Max-n, solver esatti, fabbrica dei bot
    test/        unit test e audit esaustivo
  rendering/     geometria del prisma, proiezioni ortografiche, preset di camera, renderer SVG, arte vettoriale
  features/      home, setup, gioco, accampamento (scena), regole, tutorial, statistiche, impostazioni, laboratorio bot
  components/    pulsanti, avatar, stepper, selettore viste, modale, logo, sfondo, guida
  services/      storage sicuro, GameRepository/MatchService, statistiche, impostazioni, client dei bot
  workers/       Web Worker dei bot e tornei
worker/          Worker Cloudflare minimo (/api/health)
scripts/         audit delle regole, benchmark dei bot, generazione icone
e2e/             test Playwright
docs/            report di bilanciamento, benchmark, deploy
```

- Il motore è l'unica autorità: la UI chiede `simulateMove` (traccia scatto per scatto per l'animazione) e applica `applyMove`; le mosse illegali sono rifiutate dal motore.
- Le sei viste (Fronte, Retro, Sinistra, Destra, Alto, Assonometrica) sono proiezioni dello stesso modello 3D di prismi esagonali; le facce e gli emblemi sono mappati con trasformazioni affini SVG.
- I bot girano in un Web Worker, senza servizi esterni, deterministici a parità di stato e seed.

## Accampamento (scena illustrata)

- La scena (`features/camp`, `rendering/scene/CampScene.tsx`) è disegnata su un unico `<canvas>` (`campCanvas.ts`, con il mondo in `campWorld.ts` e le immagini pre-decodificate in `campImages.ts`): a ogni fotogramma si ridisegna tutto da zero con immagini già in memoria, quindi niente sfarfallii; sopra restano solo gli elementi interattivi in HTML. È in prospettiva: camera ferma all'altezza dell'occhio, il totem al centro di un campo circolare che è il «piatto rotante». Terreno con macchie di colore e d'erba, fuoco, tende, cespugli, sassi, fiori e una corona di pini sul bordo girano tutti insieme al totem; montagne, foresta lontana, nuvole, luna e stelle sono all'infinito e scorrono di conseguenza. Le illustrazioni sono WebP in `src/assets/art`: un atlante per ogni animale (12 viste a passi di 30°, finestra spostata senza mai sostituire l'immagine, così non sfarfalla) e 6 viste per la tenda. I ritagli singoli delle viste stanno in `art-src/`.
- Nuovi fogli di rotazione (3×2): `python3 scripts/art/processSheet.py <foglio.png> <animale> 320` (scrive in `art-src/`; poi `python3 scripts/art/buildAtlas.py` rifà gli atlanti) (viste 0°–300°, con lo scambio 120°/240° dei fogli generati) e `... <foglio.png> <animale> 320 mid` (viste intermedie 30°–330°). Per oggetti di scena con più viste: `scripts/art/processProp.py`. Per il paesaggio (strisce di montagne e foresta, alberi, cespugli, sassi, erba, fiori, nuvole, su sfondo magenta): `python3 scripts/art/processScenery.py <cartella>` (scrive in `src/assets/art/scenery`; le strisce vengono specchiate per ripetersi senza giunzioni).
- Nel gioco il paesaggio si gira con il dito (`features/incastro/useTurntable.ts`): segue il dito, continua per inerzia e si ferma con una molla su una faccia (multiplo di 60°), così le teste non restano a metà tra due viste. L'angolo passa al canvas tramite un riferimento (`yawRef`), senza ridisegnare React a ogni fotogramma. Funziona anche con il mouse e con le frecce della tastiera; sotto una soglia di 8 px è un tocco (seleziona il blocco). Le viste vicine sfumano una nell'altra (teste e tende), e la risoluzione del canvas si abbassa un po' solo mentre gira (e più se i fotogrammi restano lenti). Con il disegno su canvas, in una traccia di 1,5 s di trascinamento i Paint passano da 384 a 13 e i RasterTask da 3750 a 13. Le sei pietre luminose (`ViewStones.tsx`) restano solo nel banco di prova `#/camp`.
- Effetti della scena (`CampScene`): il gruppo scelto brilla; quando due teste si allineano un'onda di luce corre lungo il giunto; quando la base si allinea al Fuoco il fuoco divampa con un'onda calda sul terreno; a fine partita raggi di luce, blocchi che si accendono a ondata dal basso e faville, poi compare il risultato. All'inizio i blocchi cadono uno dopo l'altro e si girano nella posizione di partenza.
- Variante con carte e dado: archiviata. L'UI è stata rimossa; il motore resta in `domain/cards` (con `scripts/cardSim.ts` e `docs/card-variant-simulation.md`) per riprenderlo se serve. Le nuove regole (identità segrete) sono da definire.

## Note

- I riferimenti grafici `references/*.png|jpg` citati nella specifica non erano presenti nel repository: la grafica segue la direzione artistica testuale del prompt. Se vengono aggiunti, è possibile allineare palette e proporzioni.
- Licenza: non ancora definita.
- Deploy: vedi `docs/deployment.md`.

## Nim a incastro

Prova di regola unica per spezzare la matematica del Nim: i blocchi sopra non girano con quello scelto. Regole, misure e bot in `docs/regole-nim-a-incastro.md`; codice in `src/domain/interlock/` e `src/features/incastro/`.

### Cerchio degli spiriti ed effetti magici

- Toccando una testa si apre il **cerchio degli spiriti** (`features/incastro/SpiritRing.tsx`): una pietra runica per ogni scatto possibile, ciano (con ▼) se allinea col blocco sotto, arancione (con ▲) se col sopra, mezza ciano e mezza arancione se allinea in entrambi i versi, grigio ardesia se non allinea; le gemme che allineano hanno un nucleo luminoso che pulsa e un riflesso che ruota piano. Si sceglie toccando una pietra; la pietra scelta porta un segno ↻: **toccandola di nuovo** il gruppo gira (in alternativa, si tiene premuto sulla testa finché l'anello d'oro si chiude). La pietra × annulla. Nessun testo: parlano forme e colori. Quando muove l'avversario (bot o online) non compare nessun cerchio: si illumina d'azzurro il gruppo di teste che muove.
- Gli effetti sono disegnati sul canvas (`rendering/scene/campEffects.ts`): fulmini e onde d'urto quando due teste si allineano, colonna di fuoco quando la base si allinea al Fuoco, tempesta, aurora e raggi sottili per la vittoria, braci e scintilla che risale il totem nella home. Con «riduci movimento» restano solo i lampi di luce. Il banco di prova `#/camp` ha i pulsanti per provarli.

### Makoka, profilo, fine partita e Rivedi

- Il gioco si chiama **Makoka**: «fare Makoka» vuol dire chiudere il totem. La parola compare a lettere intagliate quando una partita finisce (`mk-end` in `IncastroScreen.tsx`), con tre sigilli: Rivedi, Rivincita (o Prossima partita) e Home.
- **Profilo** (`features/profile/profile.tsx`): venti volti e un soprannome (14 caratteri al massimo), salvati in `localStorage` (`totem.profile.v1`), scelti toccando il proprio volto in home. Gli avversari hanno un volto e un nome ciascuno: Lepre Veloce (Facile), Fiume Calmo (Medio), Falco Notturno (Difficile), Nonno Luna Grigia (Maestro). Le immagini stanno in `src/assets/faces` (WebP quadrati, generati nello stile del gioco).
- **Rivedi** (`features/incastro/Replay.tsx`): si rigioca il registro della partita da capo, mossa per mossa, con frecce, Play e una barra con un segno per mossa. L'analisi usa il solutore esatto (`mustWin`, `winningMoves`): ★ mossa vincente, · neutra, ! errore che ha perso la partita (la prima mossa, limitata a uno scatto, non è mai giudicata errore).

### Cerchio degli spiriti: dove arriva la faccia

Le pietre non stanno più sempre negli stessi sei punti: la pietra *k* sta nella direzione verso cui guarderà la testa dopo *k* scatti (direzione attuale + k·60°, verso sinistra di chi guarda), e segue la rotazione del paesaggio. Un puntino luminoso segna dove guarda adesso; le pietre fuori portata non si disegnano, e la × per annullare sta fuori dall'anello, in alto a destra.

### Gioco online

Stanza privata con codice o link, oppure «Trova avversario» (coda con le stesse scelte di altezza e formato). Il server (Cloudflare Worker + Durable Object) salva solo seme, chi inizia e mosse, e controlla ogni mossa con lo stesso motore: vedi `docs/architettura-online.md`. Il Worker si chiama `totemic` (`wrangler.jsonc`) e si pubblica con Workers Builds collegato a GitHub, oppure con i segreti `CLOUDFLARE_API_TOKEN` e `CLOUDFLARE_ACCOUNT_ID` (`docs/deployment.md`). Nell'anteprima incorporata il tasto «Gioca online» non compare, perché lì non c'è un server.

### Come si gioca per immagini e partita guidata

`features/incastro/HowTo.tsx`: cinque schede con disegni (una riga ciascuna), il resto delle regole è nel riquadro «Altre regole». La **partita guidata** (`coach` in `IncastroScreen.tsx`) parte da sola alla prima partita locale, con Nonno Luna Grigia che spiega le prime mosse; si può saltare e si richiama da «Come si gioca → Prova con una partita guidata». In home, chi non ha ancora scelto nome e volto vede il suggerimento sul proprio profilo. Le icone dell'app (testa d'aquila di fronte e titolo) si rigenerano con `node scripts/icons/make.mjs`.

### Installazione dell'app

`src/app/install.ts` raccoglie l'evento `beforeinstallprompt` (Android/Chrome) e il pulsante «Installa l'app» (`InstallButton`) compare solo se si può installare: come icona in alto in home e come pulsante nelle Opzioni. Su iPhone/iPad apre le istruzioni illustrate (Condividi → Aggiungi alla schermata Home). Se l'app è già installata o aperta come app, non compare.

### Regola della torta e Makoka del giorno

- **Regola della torta** (opzione «Chi inizia» nella creazione e nell'atrio online): uno **prepara** il totem (gira le teste, con le stesse regole di partenza di sempre), l'altro **sceglie** se iniziare o lasciare iniziare. Chi prepara ha interesse a un totem equilibrato, perché l'altro prende il lato migliore. Chi prepara si alterna a ogni partita della serie. Contro un bot sceglie il bot (i livelli bassi sbagliano più spesso); online è il server a tenere le fasi `preparing` e `choosing` (`src/online/match.ts`). Schermate in `features/incastro/PieStages.tsx`.
- **Makoka del giorno** (`domain/interlock/puzzle.ts`, `features/puzzle`): un totem a metà partita in cui tocca a te e hai una vittoria forzata, uguale per tutti nello stesso giorno (data UTC). Il solutore esatto (`solve` in `model.ts`) garantisce la soluzione, una sola mossa d'apertura vincente e il numero di mosse del livello (lunedì 3 mosse su 4 blocchi, domenica 9 su 6). Giochi contro il Maestro; stelle: 3 al primo tentativo e nelle mosse giuste, 2 per una delle due cose, 1 se risolto. Risultati e serie di giorni nel browser (`makoka.puzzle.v1`).

