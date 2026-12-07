# Playtest: guida per l'autore (messa in funzione e uso)

Cosa c'è oggi (Fase 1 del piano in `docs/playtest-piano.md`): portale d'iscrizione, area admin, accesso con link, versione playtest
dell'app. Le partite fra tester, i questionari e le statistiche arrivano nelle Fasi 2 e 3.

## Come è fatto
- **Un Worker a parte**, `makoka-playtest` (`playtest/wrangler.jsonc`), con un suo database D1 `makoka-playtest`. Il Worker di produzione
  (`totemic`) e i suoi dati non si toccano.
- Indirizzi (sullo stesso `*.workers.dev` del Worker): `/` portale · `/admin/` area dell'autore · `/gioca/` app dei tester · `/api/pt/…` API.
- Il codice: `playtest/worker/` (Worker), `playtest/migrations/` (schema), `playtest/portal/` (portale e admin), `src/playtest/` (guscio della
  versione playtest dell'app: esiste solo nella build dei tester). Build: `npm run build:playtest` → `dist-playtest/`.
- Le tabelle del D1 le crea il Worker da solo alla prima richiesta (`playtest/migrations/`): non serve nessun comando di migrazione.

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
1. Un tester apre il portale, chiede di partecipare (nome, email, consenso privacy, accettazione dell'accordo) e vede «In attesa».
2. Tu apri `/admin/` → «In attesa» → **Approva**. Compare il **link personale** (con «Copia»): mandalo tu al tester (WhatsApp, email personale).
   Il link in chiaro si vede solo in quel momento (sul server c'è solo l'hash): se lo perdi, «Nuovo link personale» ne crea un altro e il vecchio smette di funzionare.
3. Il tester apre il link: entra nel portale (cookie di 30 giorni) e da lì in `/gioca/`. Al primo ingresso conferma il promemoria di riservatezza.
   Sulla schermata di gioco c'è la fascia «Playtest · Riservato» e il suo codice (es. `T-012`) come filigrana.
4. Puoi **bloccare** (perde subito l'accesso), **sbloccare**, **rifiutare**, **cancellare** (nome ed email spariscono, il codice anonimo resta).
5. «Accettazioni»: chi ha accettato quale versione, quando, da quale IP e browser; export CSV.

## Prove in locale
- `npm run dev:playtest`: costruisce tutto e avvia il Worker con D1 locale su `http://localhost:8787` (l'admin si apre senza Access solo su localhost,
  con `--var DEV_ADMIN:1`; non esiste in produzione).
- `npx vitest run playtest` (Worker intero su SQLite in memoria, controllo del gettone di Access, build pubblica senza tracce del playtest),
  `npm run test:e2e:playtest` (due telefoni e l'admin contro il Worker locale).
