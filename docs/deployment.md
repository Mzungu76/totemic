# Deploy di Makoka su Cloudflare

Makoka è una SPA React + Vite pubblicata come **Worker con asset statici** su Cloudflare Workers, configurata con `@cloudflare/vite-plugin` e Wrangler (`wrangler.jsonc`). La partita locale gira nel browser; il gioco online usa tre Durable Object (stanza, coda e giocatori): vedi `architettura-online.md`. Non servono database né storage a parte.

## Cosa viene pubblicato

- `dist/client/`: la PWA (HTML, JS, CSS, font, icone, `sw.js`, `manifest.webmanifest`).
- `dist/totemic/`: il Worker (`worker/index.ts`) con i Durable Object `MatchDO`, `LobbyDO` e `PlayersDO`.
- Le navigazioni sconosciute ricadono su `index.html` (`not_found_handling: single-page-application`).

Prima del deploy è possibile una verifica senza credenziali:

```bash
npm run build
npx wrangler deploy --dry-run
```

## Opzione A — Workers Builds (consigliata)

Cloudflare compila e pubblica a ogni push, senza segreti nel repository.

1. Pubblica il repository su GitHub (es. `totemic`), con `main` sempre funzionante.
2. Dashboard Cloudflare → **Workers & Pages** → **Create** → **Import a repository** e scegli il repository.
3. Impostazioni di build:
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
   - Root directory: `/`
4. Salva: ogni push su `main` produce un deploy in produzione; i branch possono avere URL di anteprima.
5. Il nome del Worker deve coincidere con `name` in `wrangler.jsonc` (`totemic`).

## Opzione B — GitHub Actions

Il workflow `.github/workflows/deploy.yml` pubblica a ogni push su `main` (o manualmente) **solo se** sono configurati i secrets:

| Secret | Dove trovarlo |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Dashboard → My Profile → API Tokens → modello «Edit Cloudflare Workers» |
| `CLOUDFLARE_ACCOUNT_ID` | Dashboard → Workers & Pages → colonna destra |

GitHub → repository → Settings → Secrets and variables → Actions → **New repository secret**. Senza secrets il job termina senza pubblicare. Usa una sola delle due opzioni per non pubblicare due volte.

## Primo deploy manuale (dal tuo computer)

```bash
npm ci
npx wrangler login      # apre il browser per l'autorizzazione
npm run deploy          # build + wrangler deploy
```

Wrangler stampa l'URL `https://totemic.<sottodominio>.workers.dev`. Per un dominio personalizzato: Worker → Settings → Domains & Routes.

## PWA e aggiornamenti

- Il Service Worker (Workbox, generato da `vite-plugin-pwa`) mette in cache l'app shell al primo caricamento: dopo, le partite locali funzionano offline.
- Modalità `prompt`: quando esce una nuova versione l'app mostra «Nuova versione disponibile — Aggiorna». Non si ricarica da sola, e la partita in corso è comunque salvata dopo ogni mossa.

## Sicurezza

- Nessun token o credenziale nel repository: solo secrets di GitHub o l'integrazione Workers Builds.
- Nessun D1 o R2. I Durable Object (SQLite) tengono lo stato delle stanze e dei giocatori; le migrazioni `v1` (stanze e coda) e `v2`
  (giocatori) in `wrangler.jsonc` li creano al primo deploy. Dei segreti dei giocatori si salva solo l'hash.
- Il Worker controlla ogni mossa con il motore: un client modificato non può barare né fare mosse fuori turno.

## Il playtest (Worker separato)

Il playtest fra persone è un secondo Worker, `makoka-playtest` (`playtest/wrangler.jsonc`), con un database D1 proprio: non tocca `totemic` né i suoi dati.
Build `npm run build:playtest`, deploy `npx wrangler deploy -c playtest/wrangler.jsonc`. Messa in funzione (Cloudflare Access sull'admin, Resend,
testi legali) in `docs/playtest-guida.md`.
