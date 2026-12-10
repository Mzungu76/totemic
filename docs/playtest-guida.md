# Playtest: guida per l'autore (messa in funzione e uso)

Cosa c'è oggi (Fasi 1 e 2 del piano in `docs/playtest-piano.md`): portale d'iscrizione, area admin, accesso con link, versione playtest
dell'app, sessioni di gioco con regole proprie, partite fra tester e archivio delle partite. I questionari e le statistiche arrivano nella Fase 3.

## Come è fatto
- **Un Worker a parte**, `makoka-playtest` (`playtest/wrangler.jsonc`), con un suo database D1 `makoka-playtest`. Il Worker di produzione
  (`totemic`) e i suoi dati non si toccano.
- Indirizzi (sullo stesso `*.workers.dev` del Worker): `/` portale · `/admin/` area dell'autore · `/gioca/` app dei tester · `/api/pt/…` API.
- Il codice: `playtest/worker/` (Worker), `playtest/migrations/` (schema), `playtest/portal/` (portale e admin), `src/playtest/` (guscio della
  versione playtest dell'app: esiste solo nella build dei tester). Build: `npm run build:playtest` → `dist-playtest/`.
- Le tabelle del D1 le crea il Worker da solo alla prima richiesta (`playtest/migrations/`): non serve nessun comando di migrazione.
- Le partite fra tester usano gli stessi Durable Object dell'app (`worker/match-do.ts`, `worker/lobby-do.ts`) con i ganci del playtest
  (`playtest/worker/rooms.ts`): stesse regole di gioco, orologio e abbandoni, ma le regole le decide la sessione e a fine partita la stanza
  scrive la partita nel D1. Il primo deploy li crea da solo (`durable_objects` e `migrations` in `playtest/wrangler.jsonc`).

## Messa in funzione (una volta)
1. **Primo deploy.** In locale: `npx wrangler login`, poi `npm run deploy:playtest`. Wrangler crea da solo il database D1 e stampa l'indirizzo
   `https://makoka-playtest.<sottodominio>.workers.dev`. Con Workers Builds: nuovo progetto collegato al repository, comando di build
   `npm run build:playtest`, comando di deploy `npx wrangler deploy -c playtest/wrangler.jsonc` (l'app GitHub di Cloudflare deve avere accesso al
   repository privato, anche per questo Worker).
2. **Cloudflare Access sull'admin** (obbligatorio: senza, l'admin resta chiuso).
   - Dashboard Cloudflare → Zero Trust → Access → Applications → Add → Self-hosted. Domini: l'indirizzo `workers.dev` del Worker, con i
     percorsi `/admin` e `/api/pt/admin` (due righe nella stessa applicazione).
   - Policy «Allow»: solo la tua email, accesso con codice via email (One-time PIN). È gratuito fino a 50 utenti.
   - Dall'applicazione copia **Application Audience (AUD) Tag**; il **dominio del team** è `nome.cloudflareaccess.com` (Zero Trust → Settings).
   - `ACCESS_TEAM_DOMAIN` e `ACCESS_AUD` stanno in `vars` di `playtest/wrangler.jsonc` (non sono segreti; le variabili inserite a mano nella dashboard
     vengono cancellate da un deploy automatico, i Secret no). Facoltativa `ADMIN_EMAIL` come Secret: il Worker accetta solo quell'email, anche se la
     policy cambiasse. Il Worker controlla comunque firma, scadenza, audience ed emittente del gettone.
3. **Email (facoltativa).** Il link magico per email parte solo con `RESEND_API_KEY` (secret) e `MAIL_FROM` (mittente verificato su Resend).
   **Senza un dominio verificato Resend scrive solo all'indirizzo del titolare dell'account**, quindi per i tester non serve: finché non c'è un dominio
   (circa 10 € l'anno, anche su Cloudflare Registrar) si usa il link personale qui sotto. Il portale si accorge da solo se l'invio è attivo.
4. **Testi.** Apri `/admin/` → «Condizioni»: il testo dell'accordo di riservatezza è una **bozza**; fallo rivedere a un legale e pubblica la
   versione definitiva (chi ha accettato la precedente dovrà riaccettare). Rivedi anche l'informativa sulla privacy (`playtest/portal/src/Portal.tsx`,
   sezione «Privacy»), pure di partenza.

## Come si usa
1. Un tester apre il portale: la pagina di benvenuto ha il totem animato della home dell'app e il pulsante **Diventa playtester**; da lì si arriva alla
   pagina di iscrizione (cosa si chiede, nome, email, citazione facoltativa, consenso privacy, accettazione dell'accordo) e poi a «In attesa».
2. Tu apri `/admin/` → «In attesa» → **Approva**. Compare il **link personale** (con «Copia»): mandalo tu al tester (WhatsApp, email personale).
   Il link in chiaro si vede solo in quel momento (sul server c'è solo l'hash): se lo perdi, «Nuovo link personale» ne crea un altro e il vecchio smette di funzionare.
3. Il tester apre il link: entra nel portale (cookie di 30 giorni) e da lì in `/gioca/`. Al primo ingresso conferma il promemoria di riservatezza.
   Sulla schermata di gioco c'è la fascia «Playtest · Riservato» e il suo codice (es. `T-012`) come filigrana.
4. Puoi **bloccare** (perde subito l'accesso), **sbloccare**, **rifiutare**, **cancellare** (nome ed email spariscono, il codice anonimo resta).
5. «Accettazioni»: chi ha accettato quale versione, quando, da quale IP e browser; export CSV.
6. **Citazione.** All'iscrizione (e poi dalla sua area, quando vuole) il tester può scegliere di essere citato, se Makoka sarà pubblicato, nella pagina dei
   playtester: con il nome o con un nickname, con il testo esatto da mostrare (2–40 caratteri, senza email né indirizzi web). Di default nessuno è citato:
   è un consenso a parte, revocabile, citato nell'informativa privacy. Si è **idonei** con almeno `CREDIT_MIN_GAMES` partite completate (oggi **30**, in
   `playtest/worker/credit.ts`, stessa definizione dei questionari) **e** con il questionario dopo la 30ª partita inviato (esce solo dopo i questionari dovuti
   dei singoli contesti, quindi «tutti i questionari fatti»; quelli saltati perché superati da uno più recente non contano). Nell'admin ogni tester
   mostra la scelta, le partite, se il questionario c'è e se è idoneo; **Statistiche → CSV citazioni** elenca solo chi ha chiesto di essere citato.
   Cancellando un tester sparisce anche la citazione. Prima di pubblicare l'elenco va riletto: vale la scelta di quel momento.
7. **Questionario dopo la 30ª partita** (`veterano@1`, `src/playtest/surveys.ts`): per chi ha giocato molto. Conta le partite completate di tutti i contesti
   insieme (non il singolo contesto); è obbligatorio come gli altri e arriva dopo gli eventuali questionari dovuti dei contesti. Ripete con le stesse parole le
   domande di tenuta c4, c5, c6, c8 (strategia più efficace, vantaggio di chi inizia, ripetitività, voglia di giocare: si confronta com'era alla 10ª), e
   aggiunge padronanza (scelte migliorate, modo di giocare proprio, capire perché si perde, situazioni nuove), peso di Magie e Volo, differenza fra persone e
   spiriti, scomodità residue dell'app, gioco fuori dal playtest, e domande aperte che chiedono di descrivere, non di proporre soluzioni. Nelle Statistiche
   compare nelle ufficiali come riquadro «Dopo trenta partite (tutti i contesti)».
8. **Note dei tester** (`worker/notes.ts`, tabella `pt_notes`, migrazione `0006_note`): dopo 20 partite completate il tester trova nella sua area uno spazio
   libero e volontario (non è un questionario: niente scale, nessun obbligo). Ogni nota ha un tipo (osservazione, proposta, domanda) e fino a 1500 caratteri;
   al massimo 5 al giorno; il tester le vede, modifica e cancella. L'admin le legge nella scheda Statistiche, raggruppate per codice, e le scarica in CSV
   (`note`). Sono impressioni singole: una proposta non diventa una modifica delle regole senza altri riscontri (decide l'autore). Cancellare un tester
   cancella anche le sue note.
9. **Installazione sul telefono** (`playtest/vite.app.config.ts`, `playtest/pwa-register.ts`, `playtest/worker/index.ts`): l'app di prova si può installare come
   l'app pubblica (nome «Makoka Playtest», icona propria, schermo intero, scope `/gioca/`). Android/Chrome: «Installa l'app» nel riquadro «Playtest · Riservato»
   (e nel Profilo) oppure il menu ⋮; iPhone/Safari: Condividi → «Aggiungi alla schermata Home». La scheda «Installa l'app sul telefono» dell'area del tester lo spiega.
   - **Niente cache, di proposito.** Il service worker (`/gioca/sw.js`) non mette nulla in cache: serve solo perché il telefono permetta l'installazione. Ogni richiesta
     passa ancora dal controllo dell'accesso, quindi un tester bloccato perde subito il gioco e gli aggiornamenti arrivano da soli. Conseguenza: l'app installata
     **non si apre senza connessione** (le partite giocate senza rete si salvano e partono appena torna, ma l'app deve poter partire).
   - Pubblici (senza sessione) solo manifest, service worker e icone: il telefono che crea l'app non manda i cookie. Tutto il resto di `/gioca/` resta riservato.
   - **Rientro dall'icona.** Su iPhone l'app installata non ha la sessione di Safari: la pagina «Accesso riservato» ha un modulo (`POST /gioca/entra`, senza JavaScript)
     dove si incolla il link personale (intero o solo il gettone) e si entra. Vale anche in un browser qualunque.

### Sessioni e partite fra tester
1. `/admin/` → «Sessioni» → **Nuova sessione**: nome, nota per i tester, regole (Tre Lune o Scintilla, 4–6 teste, Magie a testa da 0 a 3,
   Volo sì o no, orologio ufficiale, senza orologio o personalizzato con minuti e secondi in più a mossa), date di inizio e fine
   (facoltative) e se chi abbandona spesso aspetta in coda. Spunta **Attiva** e salva.
   Le regole valgono per le partite che iniziano dopo: chi sta già giocando finisce con le regole con cui ha cominciato.
2. I tester, dall'app: **Gioca → Contro un tester**. Scelgono **Regole ufficiali** (teste e modalità a scelta, coda divisa per teste e
   modalità) o una delle sessioni aperte (regole della sessione; se ce n'è una aperta è già scelta), poi **Cerca un tester** oppure
   **Crea una stanza** e mandano il codice a un altro tester, che lo scrive in «Hai un codice?». Senza sessioni restano le regole ufficiali. **Allenati** (contro gli spiriti, o in due sullo stesso telefono) resta sempre.
3. Abbandoni come nell'app: chi lascia o resta assente perde; prima delle due mosse la partita è annullata. Con «Attesa per chi abbandona»
   accesa, chi ha lasciato due delle ultime dieci partite del playtest aspetta 30 secondi in coda, con tre un minuto.
4. «Partite» (o il pulsante «Partite» di una sessione; il filtro «Regole ufficiali» mostra le partite senza sessione): l'archivio, con data, tester (codici anonimi), mosse, durata ed esito. **Mosse** apre la
   partita: chi ha fatto ogni mossa, la mossa e il tempo di riflessione (dalla mossa prima, o dall'inizio della partita).
5. Una sessione si spegne con **Spegni** (o finisce da sola alla data di fine): i tester non la vedono più, l'archivio resta.

### Partite registrate, questionari, Segnala, statistiche (Fase 3)
1. **Tutte le partite** dei tester finiscono nell'archivio: contro un tester (le scrive la stanza), contro gli spiriti e in due sullo
   stesso telefono (le manda l'app a fine partita o quando la si lascia; senza rete le tiene e le manda appena può). Il server rigioca le
   mosse con il motore e scarta quelle che non tornano. In «Allenati», se ci sono sessioni aperte, si può scegliere di allenarsi con le
   regole di una sessione.
2. **Questionari obbligatori**, con un calendario fisso: dopo 1, 3 e 10 partite completate per contesto (regole + avversario: contro un
   tester; contro ciascuno spirito). Le partite in due sullo stesso telefono, annullate o lasciate a metà non contano. A fine partita il
   questionario non si apre di scatto: la scheda di fine mostra, dopo il risultato, un invito («Compila ora»); il foglio si apre quando il tester lo
   chiede, o quando prova a iniziare un'altra partita. Si può chiudere e riprendere (le risposte si salvano mentre si compila), ma finché non è inviato non si gioca: né
   allenamento, né coda, né stanza, né rivincita. Le domande sono fisse e versionate nel codice (`src/playtest/surveys.ts`, testi dalla
   skill «playtest-questionnaire»); l'esperienza con i giochi strategici si chiede una volta sola. Se più questionari sono rimasti indietro
   si propone il più recente e gli altri risultano «saltati».
3. **Segnala**: nel menu della partita (allenamento e online). Tipo (regola non chiara, non trovo come fare la mossa, non si capisce cosa è
   successo, errore dell'app, connessione, altro) e una frase; si salva con la partita, il numero della mossa e il contesto.
4. `/admin/` → **Statistiche**: scegli le regole (le ufficiali o una sessione); dentro, un riquadro per tipo di avversario (contro un
   tester, contro ciascuno spirito, in due sullo stesso telefono). Per le partite: numero, tester, mosse e minuti (mediana, minimo e
   massimo), Lune, «vince chi inizia» come conteggio («3 su 6»), Magie e voli, tempi di riflessione, lasciate a metà, tempi scaduti,
   abbandoni, annullate; divise per teste e modalità quando ce n'è più di una. Durata, mosse, Lune e «vince chi inizia» contano solo le
   partite finite sul totem. Per i questionari: risposte valide, distribuzione 1–5, N.V., mancanti e mediana (se i due valori centrali
   differiscono si scrive l'intervallo, es. «2–4»: niente medie su una scala); le risposte aperte con codice, contesto e partite giocate;
   le segnalazioni per tipo. Sotto le regole ufficiali, le misure del laboratorio (bot contro bot) copiate dai documenti.
   I numeri descrivono, non dimostrano: con pochi tester valgono i conteggi.
5. **CSV** (dalla scheda Statistiche): partite, mosse (una riga per mossa, con il tempo di riflessione), risposte (una riga per domanda),
   segnalazioni. Separatore `;`, codifica UTF-8 con BOM: si aprono in un foglio di calcolo.

## Prove in locale
- `npm run dev:playtest`: costruisce tutto e avvia il Worker con D1 locale su `http://localhost:8787` (l'admin si apre senza Access solo su localhost,
  con `--var DEV_ADMIN:1`; non esiste in produzione).
- `npx vitest run playtest` (Worker intero su SQLite in memoria, controllo del gettone di Access, build pubblica senza tracce del playtest),
  `npm run test:e2e:playtest` (due telefoni e l'admin contro il Worker locale; c'è anche una partita fra due tester dalla coda di una sessione,
  che poi si ritrova nell'archivio).
