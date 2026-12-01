# Passaggio di consegne (stato al 27/11/2026)

> **01/12/2026: il gioco locale è «Tre giri» (modalità Tre Lune e Scintilla), aquila in cima, Makoka del giorno con gli effetti. Leggere prima `docs/sintesi-2026-12-01.md`: sostituisce le decisioni qui sotto dove sono in contrasto.**
>
> **30/11/2026**: il gioco ha **tre effetti** (Sonno, Rabbia, Inseguimento con gerarchia degli animali), gufo in cima, online allineato (protocollo 5). Vedi l'ultima sezione di `docs/versioni.md`.
>
> **Decisione finale 29/11/2026**: il gioco è il **Classico con Sonno e Rabbia**, unico, con Elo solo sul meglio di tre. Tolte dall'app tutte le altre varianti (Caos/Ordine, Torneo 2, Paura, Fuoco per ultimo). Vedi l'ultima sezione di `docs/versioni.md`. Il codice delle regole di Paura, Fuoco per ultimo, Caos/Ordine e Torneo 2 resta nel motore (`sleep.ts`, `model.ts`) senza nessun punto d'ingresso: da potare in un secondo momento.
>
> **Aggiornamento sera 29/11/2026**: Caos/Ordine annunciati con titolo, suoni e teste grigie; Torneo 2 rifatta; tempo per turno (locale); facce di paura; musica. Vedi `docs/versioni.md`, sezione «Revisione del 29/11/2026 (sera)».
>
> **Aggiornamento 29/11/2026**: le varianti da torneo (Caos e Ordine), la «Versione torneo 2», le misure sugli effetti e lo stato dei bot sono in **`docs/resoconto-torneo.md`**. Il resto di questo documento resta valido.

Sintesi per chi riprende il lavoro in una nuova sessione. Per i dettagli vedere `docs/versioni.md`, `docs/modalita-advanced.md`, `docs/backlog.md`.

## Progetto e regole di lavoro
- **MAKOKA**: gioco da tavolo mobile-first in forma di PWA (React + Vite + TypeScript, Cloudflare Workers + Durable Objects, deploy con Workers Builds). Repository `mzungu76/totemic`, ramo di sviluppo `ccr-ce9528f5-wbkr95`.
- Rispondere sempre **in italiano**.
- Messaggi di commit che finiscono con `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` e `Claude-Session: <url della sessione>`; corpo delle PR che finisce con «🤖 Generated with [Claude Code]» e l'URL della sessione.
- Le **PR le crea l'assistente come bozza** e **le mergia l'utente**; se una PR è già mergiata e restano commit nuovi se ne apre una nuova. Niente segreti nel repository.
- Le regole di base sono protette (`docs/versioni.md`); il Sonno è già nel gioco base. Una regola nuova si propone solo se aumenta molto le variabili mantenendo la stessa semplicità.
- Prima di ogni push: `npx tsc -b` (include `scripts/`: niente parametri nel costruttore, niente variabili inutilizzate), `npx eslint .`, `npx vitest run`, `npx playwright test --trace off`. Cancellare ogni file temporaneo in `e2e/` (la build lo controlla).
- Le PR #1–#18 sono in `main` (o in attesa di merge: controllare con `gh`). Le modifiche che rendono il Sonno gioco base sono in una PR successiva.

## Cosa c'è
- **Gioco**: Nim a incastro (blocchi con 6 orientamenti, si gira un gruppo fino al primo allineamento, vince chi allinea tutto). Partenze equilibrate da tabelle pre-calcolate (`scripts/genStarts.ts`), solver esatto, 4 bot (Facile, Medio, Difficile, Maestro), regola della torta, meglio di tre.
- **Interfaccia e contenuti**: tutorial al primo avvio, Makoka del giorno con condivisione e album, cerchio degli spiriti, fascia del turno, vibrazione, punteggio unificato (Bravura Elo + Costanza), 500 giocatori fittizi «competitor» con editor (`tools/`), classifica.
- **In sospeso**: accesso Google/Apple con punteggi validati dal server, cronologia delle partite e suono, variante misère (priorità bassa), Sciamano in pausa, Makoka del giorno con il Sonno (oggi puzzle classico).

## Ricerca Advanced (`docs/modalita-advanced.md`, `scripts/lab/*.ts`, `npx tsx`)
Provati e misurati con solutori esatti: spostamenti verticali, azioni monouso, blocco a scelta, totem smontato, trascinamento, limiti di scatti, blocchi propri, totem ad albero, Sonno. Solo il Sonno è stato adottato. Gli stati possibili restano circa 6^N: non si arriva a 10^20 senza cambiare l'oggetto fisico.

## Il Sonno (parte del gioco base dal 27/11/2026)
- **Regola finale**: un sonno a testa, ogni animale si addormenta **una sola volta per partita** (da chiunque); al posto di girare; mai alla prima mossa; si usa dal cerchio degli spiriti (tocchi la testa, tocchi la pietra «Zz», confermi toccandola di nuovo o tenendo premuto). Il dormiente è **come se non esistesse** per la mossa dell'avversario: la testa appena sopra non ha nulla sotto (nemmeno il Fuoco) e ruota liberamente, al massimo 5 scatti. Finché uno dorme nessuno può addormentarne un altro. Il totem finisce quando tutte le teste sono allineate. Al risveglio i legami si ricalcolano (la didascalia segnala il legame rotto). Chi non ha mosse salta il turno. Vale ovunque (bot, due persone, online, partita guidata) tranne il Makoka del giorno (puzzle classico). Le partite danno punti come le altre.
- **Codice**: `src/domain/interlock/sleep.ts` (regole, solutore esatto, bot); `model.ts` (`SleepState`, campi del registro); interfaccia in `IncastroScreen.tsx`, `SpiritRing.tsx`, `Seats.tsx`, `HowTo.tsx`, `Replay.tsx`. Il bot calcola in un Web Worker (`src/workers/sleepBot.worker.ts`, `src/services/sleepBotClient.ts`). Online: `src/online/match.ts` e `derive.ts` rigiocano le mosse con il motore del Sonno (`game.sleep`); protocollo 4. Partenze equilibrate: `startClassesSleep.ts` (`npx tsx scripts/genStartsSleep.ts`).
- **Test**: `src/domain/test/sleep.test.ts` (compreso un test di coerenza tra regole e solutore), `e2e/sleep.spec.ts`.
- **Immagini**: animali addormentati con atlanti a occhi chiusi `src/assets/art/*-sleep-atlas.webp`, colori un po' spenti (`sleepyImage`) e «Zz» che fluttua. Procedura: `docs/prompt-occhi-chiusi.md`, `scripts/art/importSleepSheet.py`, `scripts/art/buildSleepAtlas.py`.
- **Facce arrabbiate**: con la Rabbia l'animale cambia faccia (atlanti `src/assets/art/*-rage-atlas.webp`, leggera tinta rossa). Procedura in `docs/facce-arrabbiate.md`.

## Contesto tecnico per le animazioni sulle facce (prossimo obiettivo)
- Il totem è disegnato su **un solo canvas** (`src/rendering/scene/CampScene.tsx`, `campCanvas.ts`). Ogni animale ha un atlante 4×3 con tessere da 352×240 px (`src/assets/art/<animale>-atlas.webp`, 12 viste da 30°, `src/rendering/sprites/blockSprites.ts`). Le zone di tocco sono elementi HTML sopra il canvas.
- A riposo il ridisegno è a 30 fotogrammi al secondo ed esiste il controllo del movimento ridotto: ogni animazione deve rispettarlo e non pesare sulla batteria.
- **Ammiccamento**: gli occhi chiusi di tutti e sei gli animali esistono già per le viste a 0°, 30°, 60°, 300°, 330°; si può alternare la tessera normale con quella a occhi chiusi senza nuove immagini.
- **Respiro** (anche per chi dorme): lenta variazione di scala o posizione della tessera.
- **Il lupo che ringhia** e simili: servono nuovi fotogrammi con la bocca aperta, generati come le tavole degli occhi chiusi (5 viste per animale) e importati con lo script esistente.
