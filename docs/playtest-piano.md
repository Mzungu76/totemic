# Playtest fra persone: programma dei lavori (07/12/2026, aggiornato la sera)

Documento di partenza per la sessione che costruirà il sistema di playtest. Contiene le decisioni già prese con l'autore, l'architettura
scelta, le fasi con i criteri di accettazione e i punti del codice esistente da cui partire. Prima di iniziare leggere anche
`docs/passaggio-di-consegne.md` (regole di lavoro) e `docs/architettura-online.md` (server di gioco).

> **Stato del gioco da cui si parte (07/12/2026)** — vedi `docs/versioni.md`, ultima sezione:
> - il **Volo è una regola ufficiale** (`withRounds(g, target, tokens, volo = true)`); `volo = false` è il gioco di prima;
> - online c'è l'**orologio del server** (3/4/5 min con 4/5/6 teste, metà nella Scintilla, +3 s a mossa; chi lo finisce perde) e
>   l'**abbandono** («Abbandona» o 90 s di assenza = sconfitta; prima di 2 mosse partita annullata; attesa in coda per chi abbandona spesso);
> - protocollo online **10**; la fine partita è in `MatchView.end` (`reason: 'makoka' | 'timeout' | 'resign' | 'forfeit'`, `quitter`, `void`);
> - il repository è **privato** e i minuti di GitHub Actions sono finiti: la CI non gira, le prove si fanno in locale prima di ogni push.

## Obiettivo

L'autore (D. Mansetti) vuole far provare il gioco a un **gruppo selezionato di persone**, che giocano **fra loro** (niente bot), danno una
**valutazione** dopo un certo numero di partite e lasciano **statistiche complete** consultabili ed esportabili. Il sistema di playtest è
**separato dall'app pubblica**: un portale a sé per iscrizioni e gestione, e l'app pubblica non mostra mai un pulsante, un link o una
schermata del playtest (e non ne contiene il codice).

## Decisioni già prese (dall'autore)

| Tema | Decisione |
|---|---|
| Dominio | **Nessun dominio proprio** per ora: si usano gli indirizzi `*.workers.dev`. |
| Email | **Resend** per i link di accesso. **Attenzione**: senza un dominio verificato Resend manda email solo all'indirizzo del titolare dell'account (mittente `onboarding@resend.dev`). Quindi finché non c'è un dominio l'invio ai tester non funziona: vedi «Accesso senza dominio» sotto. Da dire all'autore all'inizio, proponendo di comprare un dominio (circa 10 €/anno, anche su Cloudflare Registrar). |
| Iscrizione | **Libera**: chiunque abbia il link del portale chiede l'iscrizione; l'autore **approva** (o rifiuta) dall'area admin. |
| Profilo | **Separato** dall'app pubblica: bravura, progressi e dati del tester non si mescolano con quelli dei giocatori normali. |
| Questionario | **Lo decide l'autore per ogni sessione**; l'idea è «dopo N partite» (N impostabile, per esempio ogni 3 partite). |
| Lingua | Tutto in italiano, stile dell'app (vetro scuro, oro, carattere Lilita One per i titoli, Nunito per il testo). |

## Architettura

```
                              ┌── /            portale: iscrizione, accesso, area del tester (sessioni, partite giocate)
Worker «makoka-playtest» ─────┼── /admin       area dell'autore (protetta da Cloudflare Access)
(stesso repository,           ├── /gioca/      la versione playtest dell'app (stesso codice dell'app, compilata con VITE_PLAYTEST=1)
 wrangler a parte)            └── /api/pt/...  API: iscrizioni, accesso, sessioni, coda e stanze fra tester, questionari, statistiche
         │
         ├── D1 «makoka-playtest»: tester, sessioni, partite, mosse, risposte, segnalazioni (SQL, comodo per le analisi e l'export)
         └── Durable Object propri (stesse classi del gioco online, istanze separate): stanze e coda dei tester
```

- **Un Worker nuovo**, `makoka-playtest`, con una sua configurazione (`playtest/wrangler.jsonc` o simile) e un suo deploy. I dati di
  produzione (`totemic`) non si toccano: le stanze dei tester sono istanze separate delle stesse classi (`MatchDO`, `LobbyDO`) con binding
  del nuovo Worker.
- **Portale**: una piccola SPA a parte (per esempio `playtest/portal/`, React + Vite come l'app), che riusa stili e componenti «notte»
  (`src/components/night.tsx`, `src/styles/night.css`).
- **App dei tester**: la stessa app, compilata con `VITE_PLAYTEST=1` e `base: '/gioca/'`. Tutto il codice del playtest sta dietro
  `import.meta.env.VITE_PLAYTEST === '1'`, così la build pubblica lo elimina (verificare con una ricerca nei file di `dist/` che nella build
  pubblica non restino testi o percorsi del playtest; aggiungere un test che lo controlla).
  - Nella versione playtest: niente coda pubblica, niente classifica pubblica, niente bot nel menu GIOCA (l'allenamento contro gli spiriti
    si può lasciare, ma le statistiche contano solo le partite fra tester). GIOCA apre «Partita di playtest» (coda dei tester della
    sessione attiva) e «Con un tester» (stanza privata con codice).
  - In alto una piccola fascia «Playtest · Sessione N» per non confondersi con l'app pubblica.
- **Admin**: protetta con **Cloudflare Access** sul percorso `/admin*` e `/api/pt/admin/*` (accesso con codice via email solo per
  l'indirizzo dell'autore; gratuito fino a 50 utenti; si attiva dalla dashboard del Worker anche su `workers.dev`). Il Worker verifica
  comunque l'intestazione `Cf-Access-Jwt-Assertion` sulle API admin (non fidarsi solo del percorso).
- **Segreti** (chiave Resend, eventuale chiave di firma dei gettoni): solo come secret del Worker (`wrangler secret put`), mai nel
  repository.

### Accesso dei tester

- **Con dominio + Resend**: il tester scrive la sua email nel portale e riceve un **link magico** (gettone casuale, valido 15 minuti, monouso;
  sul server solo l'hash). Il link apre una sessione (cookie `HttpOnly`, `Secure`, `SameSite=Lax`, durata 30 giorni) valida sia per il
  portale sia per `/gioca/` (stessa origine: un solo cookie).
- **Accesso senza dominio** (da fare comunque, serve finché non c'è il dominio e come riserva): all'approvazione l'admin vede un
  **link d'accesso personale** del tester (lungo, revocabile, rigenerabile) con il pulsante «Copia», e lo manda lui a mano (WhatsApp, email
  personale). Aprendo il link si ottiene lo stesso cookie. L'invio via Resend si attiva da solo quando c'è la chiave e un mittente
  verificato (variabile `MAIL_FROM`).
- Ogni tester ha anche un **account di gioco** separato (come quelli di `PlayersDO`, ma nel D1 del playtest): nome e volto scelti nel
  portale o al primo ingresso in `/gioca/`.

## Riservatezza e diritti dell'autore

Richiesta dell'autore: tutelarsi il più possibile sulla segretezza del gioco in prova e sul suo diritto d'autore. **Il testo definitivo va
fatto rivedere a un legale**: qui c'è cosa costruire e una bozza di partenza.

### Cosa costruire
- **Accordo di riservatezza e condizioni del playtest** accettati all'iscrizione: una casella non preselezionata (separata da quella della
  privacy) che apre il testo completo. Senza accettazione non ci si iscrive.
- **Versioni del testo**: tabella `terms` (versione, testo, data). Per ogni tester si salvano versione accettata, data e ora, indirizzo IP e
  user agent (tabella `acceptances`). Se il testo cambia, al primo accesso il tester deve riaccettare la nuova versione prima di giocare.
  Dall'admin si vede e si esporta chi ha accettato cosa e quando.
- **Promemoria nell'app dei tester**: al primo ingresso in `/gioca/` una schermata breve («Il gioco è riservato: non condividere
  immagini, video o regole») da confermare; la fascia «Playtest» in alto riporta «Riservato».
- **Filigrana**: nella versione playtest il codice del tester (per esempio `T-012`) compare in modo leggero e fisso sulla schermata di
  gioco. Se una cattura dello schermo finisce in giro, si sa da chi viene. Va detto nell'accordo.
- **Indicizzazione**: portale e `/gioca/` con `noindex, nofollow` (meta e intestazione `X-Robots-Tag`) e un `robots.txt` che esclude tutto.
- **Avviso di copyright**: «© 2026 D. Mansetti. Tutti i diritti riservati.» in fondo al portale e nella versione playtest. Nell'app
  pubblica c'è già (07/12/2026): «un gioco di D. Mansetti» in home, credito e copyright in «Come si gioca», meta `author` in `index.html`.
- **Data certa** dei materiali: preparati il 07/12/2026 il regolamento v1.1 (PDF), l'archivio dei materiali e il testo della PEC a se
  stesso con le impronte SHA-256 (fuori dal repository, consegnati all'autore). Restano possibili il deposito SIAE dell'opera inedita o una
  marca temporale. Per il nome «Makoka» si può valutare la registrazione del marchio (UIBM o EUIPO).
- **Limite da spiegare all'autore**: il diritto d'autore protegge l'espressione (testi del regolamento, grafica, nome, codice), non la
  meccanica di gioco in sé; per questo contano l'accordo di riservatezza (vincola i tester) e il marchio (protegge il nome).

### Bozza delle condizioni (da far rivedere a un legale)
1. **Opera dell'autore.** Makoka (nome, regole, meccaniche, grafica, testi, software e ogni materiale del playtest) è un'opera di D.
   Mansetti, che ne detiene tutti i diritti. La partecipazione non trasferisce al tester alcun diritto o licenza, salvo l'uso personale per
   il playtest.
2. **Riservatezza.** Il tester tiene riservato tutto ciò che vede del gioco: non lo divulga, non pubblica né condivide con terzi
   immagini, video, registrazioni, regole o descrizioni, e non lo usa per altri scopi, durante il playtest e per 3 anni dopo la fine (o
   finché l'autore non rende pubblico il gioco in quella forma).
3. **Niente copie.** Il tester non copia, riproduce, modifica, decompila o sviluppa giochi derivati dalle regole o dai materiali del
   playtest.
4. **Suggerimenti.** Idee, proposte e commenti dati durante il playtest possono essere usati liberamente dall'autore, senza compenso e
   senza obbligo di citazione; il tester rinuncia a rivendicarli.
5. **Filigrana e dati di gioco.** Il tester sa che la schermata di gioco riporta il suo codice di tester e che partite, tempi e risposte
   vengono registrati per lo studio del gioco (vedi informativa privacy).
6. **Esclusione.** In caso di violazione l'autore può escludere il tester e chiedere il risarcimento del danno.
7. **Gratuità e volontarietà.** La partecipazione è volontaria e gratuita, e si può lasciare in qualsiasi momento; gli obblighi di
   riservatezza restano.
8. **Legge e foro.** Legge italiana; foro competente da indicare con il legale (per i consumatori vale il foro del consumatore).

## Dati (D1)

Schema iniziale (migrazioni in `playtest/migrations/`):

- `testers` (id, email unica, nome, volto, stato `pending|approved|rejected|blocked`, consenso privacy con data, note dell'admin, creato,
  ultimo accesso)
- `access_tokens` (hash, tester, tipo `magic|personal`, scade, usato, revocato)
- `sessions` (id, titolo, descrizione, inizio, fine, **regole** in JSON, `survey_every` = N partite, questionario, attiva)
  - regole: altezza (4–6), modalità (Tre Lune / Scintilla), Magie (0–3), Volo sì/no (sì = ufficiale), orologio (minuti a testa e secondi
    a mossa, o le regole ufficiali), eventuali altre opzioni del motore. Servono per le prove A/B (per esempio con e senza Volo, o due ritmi).
- `surveys` (id, titolo, domande in JSON: scala 1–5, scelta singola, testo libero)
- `games` (id, sessione, stanza, tester 0, tester 1, regole, chi inizia, vincitore, Lune, motivo di fine `makoka|abbandono|tempo`, inizio,
  fine). Il motivo di fine si prende da `MatchView.end`: `makoka`, `timeout`, `resign`, `forfeit`, più `void` (partita annullata)
- `moves` (partita, numero, giocatore, mossa in JSON, millisecondi di riflessione) oppure le mosse in JSON dentro `games` (più semplice;
  scegliere in base alle query della dashboard)
- `answers` (id, tester, sessione, partita dopo cui è comparso, numero di partite giocate fino a lì, risposte in JSON, commento, creato)
- `reports` (id, tester, partita, mossa, testo, creato): il pulsante «Segnala» durante la partita
- `terms` (versione, testo, data) e `acceptances` (tester, versione, data, IP, user agent): vedi «Riservatezza e diritti dell'autore».
- Privacy: nelle statistiche e negli export i tester compaiono con un codice anonimo (`T-012`); l'email solo nell'anagrafica. Dall'admin
  si può cancellare un tester (le partite restano con il codice anonimo).

## Fasi

### Fase 1: portale, iscrizioni, accesso, app dei tester — **fatta (07/12/2026)**
> Messa in funzione e uso: `docs/playtest-guida.md`. Scelte fatte nell'implementazione:
> - il Worker crea da solo le tabelle (migrazioni come moduli TypeScript in `playtest/migrations/`, applicate da `ensureSchema`): il primo deploy non ha passi manuali;
> - portale e admin con percorsi a hash (`#/entra/GETTONE`): il gettone del link non va mai al server nell'indirizzo; il link magico si consuma con una POST (non con la GET, che gli antivirus delle email aprono);
> - la sessione dopo l'iscrizione è «di richiesta» (vede solo lo stato); per giocare serve una sessione «piena» da un link (personale o magico); chi riscrive un'email già iscritta non ottiene nulla e non scopre chi è iscritto;
> - il link personale in chiaro si vede una sola volta (si salva l'hash): l'admin lo copia all'approvazione o lo rigenera (il vecchio si revoca);
> - cancellare un tester lo anonimizza (la riga resta per il codice `T-nnn`);
> - nella build playtest: niente coda pubblica, classifica, amici, laboratorio né sincronizzazione dell'account pubblico (`ONLINE_AVAILABLE` è falso); barra: Del giorno, Impara, Album, Profilo; l'allenamento contro gli spiriti resta;
> - la build pubblica non contiene tracce del playtest: lo prova `playtest/test/public-build.test.ts`.
> - Prove: `npx vitest run playtest` e `npm run test:e2e:playtest`.
> - Da fare dall'autore: i passi in «Cosa deve fare l'autore» (Access, testi legali, Resend se ci sarà un dominio).

- Worker `makoka-playtest` con D1, build del portale e build playtest dell'app serviti dallo stesso Worker.
- Portale: pagina di presentazione (cos'è Makoka, cosa si chiede ai tester, privacy), modulo d'iscrizione (nome, email, consenso privacy,
  accettazione dell'accordo di riservatezza con versione salvata),
  stato della richiesta, accesso (link magico o link personale), area del tester.
- Admin: elenco delle richieste, approva/rifiuta/blocca, link personale da copiare, invio email (quando c'è Resend con mittente
  verificato).
- `/gioca/`: entra solo un tester approvato con cookie valido e con l'ultima versione dell'accordo accettata; altrimenti una pagina che
  rimanda al portale. Promemoria di riservatezza al primo ingresso, filigrana con il codice del tester, `noindex`, avviso di copyright.
- **Accettazione**: un tester si iscrive, l'admin lo approva, il tester entra con il link e vede l'app di playtest; un non approvato non
  entra; la build pubblica non contiene nulla del playtest (test automatico); e2e del flusso con il Worker locale (`vite preview` esegue
  Worker e D1 in locale).

### Fase 2: sessioni, partite fra tester, archivio — **fatta (08/12/2026)**
> Uso: `docs/playtest-guida.md`, «Sessioni e partite fra tester». Scelte fatte nell'implementazione:
> - `MatchConfig` (protocollo 11) ha le opzioni `magie`, `volo`, `clockS`, `incS`; `MatchCore` le applica (`cleanConfig`). Il server pubblico
>   passa sempre da `officialConfig`, che le toglie: in produzione si gioca con le regole ufficiali, qualunque cosa mandi il client;
> - la stanza segna l'ora del server di ogni mossa (`at`) e l'inizio della partita: da lì i tempi di riflessione;
> - il Worker del playtest usa gli stessi Durable Object dell'app con dei ganci (`PtMatchDO`, `PtLobbyDO` in `playtest/worker/rooms.ts`): chi si
>   collega lo dice il Worker (cookie del tester), non il client; le regole arrivano dalla sessione, non dal client; la coda è per sessione;
> - a fine partita la stanza scrive nel D1 (`pt_games`, chiave unica stanza-partita): mosse, chi le ha fatte, orari, regole, esito, chi ha
>   abbandonato, annullata. Tabelle in `playtest/migrations/0002_sessioni.ts`;
> - l'attesa per chi abbandona usa le partite del playtest (stesse soglie dell'app), si accende o si spegne per sessione;
> - nella build dei tester il percorso `online` c'è ma mostra solo le sessioni del playtest (niente account, bravura pubblica, amici); i bot restano;
> - prove: test di `MatchCore` con le nuove opzioni, `playtest/test/play.test.ts` (sessioni, accesso, intestazioni, archivio, attesa),
>   e2e con due telefoni e l'admin (`npm run test:e2e:playtest`).

- Admin: crea e modifica le sessioni (regole, date, N del questionario), ne attiva una o più.
- Online fra tester: coda della sessione attiva e stanze private, con le **regole della sessione**. Oggi il protocollo online
  (`src/online/protocol.ts`, `MatchConfig`, versione 10) ha solo altezza e modalità: aggiungere le opzioni (Magie, Volo, orologio, …) e
  alzare `PROTOCOL_VERSION`; `MatchCore` (`src/online/match.ts`: `startState`, `clockBaseMs`, `restore` che chiude le stanze con regole
  diverse da `rules: 'volo'`) e il motore (`withRounds` in `src/domain/interlock/sleep.ts`) le applicano. Il server di produzione deve
  continuare a funzionare come oggi (regole di default = ufficiali).
- Abbandoni fra tester: stesse regole dell'app (sconfitta, annullo prima di 2 mosse). L'attesa in coda per chi abbandona spesso usa i dati
  del playtest (non `PlayersDO`): si può tenere o spegnere per sessione.
- A fine partita la stanza scrive la partita nel D1 (una volta sola, chiave stanza-partita come per i risultati di `PlayersDO`), con mosse e
  tempi di riflessione.
- **Accettazione**: due tester nella stessa sessione si trovano in coda e giocano con le regole della sessione; la partita compare
  nell'archivio con tutte le mosse; test di `MatchCore` con le nuove opzioni; e2e con due browser.

### Fase 3: tutte le partite, questionari, segnalazioni, statistiche — **fatta (08/12/2026)**
Progetto: `docs/superpowers/specs/2026-12-08-playtest-fase3-design.md`; piano: `docs/superpowers/plans/2026-12-08-playtest-fase3.md`.
- Codice del tester con un numero casuale da 1 a 999, all'iscrizione, mai riusato. Partite fra tester anche con le regole ufficiali (senza
  sessione): le sessioni sono l'eccezione.
- Tutte le partite registrate: contro i tester (stanza), contro gli spiriti e in due sullo stesso telefono (dall'app, rigiocate dal
  server; `POST /api/pt/games`, chiave unica `client_id`).
- Questionari obbligatori a 1, 3 e 10 partite completate per contesto (tester contro tester: rapido, principale, tenuta; contro uno
  spirito: controllo rapido, questionario sul bot, tenuta), domande fisse e versionate nel codice, bozza salvata, server che rifiuta coda e
  stanze finché non sono inviati. Il campo «Questionario ogni N partite» delle sessioni non si usa più.
- «Segnala» nel menu della partita.
- Scheda «Statistiche» (descrittive, per regole e tipo di avversario) ed export CSV di partite, mosse, risposte, segnalazioni.
- Dati: migrazioni `0003_numero`, `0004_fase3` (`pt_games` con avversario, spirito, versione dell'app, `client_id`, `abandoned`;
  `testers.experience`; `pt_answers`; `pt_reports`).
- Portale: pagina di benvenuto con il totem animato della home dell'app e «Diventa playtester» (08/12/2026), poi la pagina di iscrizione. Citazione
  facoltativa dei tester (nome o nickname; idonei con 30 partite completate e il questionario dopo la 30ª; migrazione `0005_citazione`, export CSV delle
  citazioni). Questionario `veterano` dopo la 30ª partita (tutti i contesti insieme).
- Note libere dei tester dopo la 20ª partita completata (volontarie, per tipo, 5 al giorno, lette dall'admin e in CSV; migrazione `0006_note`).
- App di prova installabile sul telefono (manifest + service worker senza cache, rientro con il link personale dal modulo di `/gioca/entra`).
- Non fatto, di proposito: questionari modificabili dall'admin, voti totali, test statistici, tornei fra bot nell'admin.

## Cosa deve fare l'autore (da guidare passo passo)
1. Creare l'account Resend e la chiave; inserirla come secret del Worker (`RESEND_API_KEY`) dalla dashboard di Cloudflare. Con un dominio:
   verificarlo su Resend e impostare `MAIL_FROM`.
2. Creare il database D1 `makoka-playtest` (o lasciare che lo crei il primo deploy) e collegare il nuovo Worker a Workers Builds (come in
   `docs/deployment.md`, con il comando di build e la configurazione del Worker di playtest).
3. Attivare Cloudflare Access per `/admin*` con la propria email.
4. Scrivere il testo della privacy (si può partire da una bozza: dati raccolti, scopo, durata, cancellazione) e far rivedere a un legale
   privacy e condizioni del playtest (bozza in «Riservatezza e diritti dell'autore»).
5. Mandare la PEC con regolamento v1.1 e materiali (già preparata) e valutare la registrazione del marchio «Makoka».
6. Con il repository privato, controllare che l'app GitHub di Cloudflare (Workers Builds) abbia accesso al repository, sia per `totemic` sia
   per il nuovo Worker di playtest.

## Regole di lavoro
Le stesse di `docs/passaggio-di-consegne.md`: italiano, ramo di sessione e PR verso `main`, niente segreti nel repository, niente modifiche
alle regole del gioco senza l'autore. Prima di ogni push typecheck (`npx tsc -b --noEmit`), lint, `npx vitest run` e gli e2e toccati.
L'app pubblica non deve cambiare comportamento: gli e2e esistenti devono restare verdi.
