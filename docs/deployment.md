# Deploy di TOTEM su Cloudflare

TOTEM è una SPA React + Vite pubblicata come **Worker con asset statici** su Cloudflare Workers, configurata con `@cloudflare/vite-plugin` e Wrangler (`wrangler.jsonc`). Non servono database né storage: motore, bot e statistiche girano nel browser.

## Cosa viene pubblicato

- `dist/client/`: la PWA (HTML, JS, CSS, font, icone, `sw.js`, `manifest.webmanifest`).
- `dist/totem_game/`: il Worker minimo (`worker/index.ts`), che risponde solo a `/api/health`.
- Le navigazioni sconosciute ricadono su `index.html` (`not_found_handling: single-page-application`).

Prima del deploy è possibile una verifica senza credenziali:

```bash
npm run build
npx wrangler deploy --dry-run
```

## Opzione A — Workers Builds (consigliata)

Cloudflare compila e pubblica a ogni push, senza segreti nel repository.

1. Pubblica il repository su GitHub (es. `totem-game`), con `main` sempre funzionante.
2. Dashboard Cloudflare → **Workers & Pages** → **Create** → **Import a repository** e scegli il repository.
3. Impostazioni di build:
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
   - Root directory: `/`
4. Salva: ogni push su `main` produce un deploy in produzione; i branch possono avere URL di anteprima.
5. Il nome del Worker deve coincidere con `name` in `wrangler.jsonc` (`totem-game`).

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

Wrangler stampa l'URL `https://totem-game.<sottodominio>.workers.dev`. Per un dominio personalizzato: Worker → Settings → Domains & Routes.

## PWA e aggiornamenti

- Il Service Worker (Workbox, generato da `vite-plugin-pwa`) mette in cache l'app shell al primo caricamento: dopo, le partite locali funzionano offline.
- Modalità `prompt`: quando esce una nuova versione l'app mostra «Nuova versione disponibile — Aggiorna». Non si ricarica da sola, e la partita in corso è comunque salvata dopo ogni mossa.

## Sicurezza

- Nessun token o credenziale nel repository: solo secrets di GitHub o l'integrazione Workers Builds.
- Nessun D1, R2 o Durable Object finché una funzione non li richiede. Per un futuro multiplayer online in tempo reale il punto di partenza naturale è un Durable Object per stanza con WebSocket; l'interfaccia `MatchService` / `GameRepository` (`src/services/gameRepository.ts`) è il punto di estensione.
