# TOTEM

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
| `npm run deploy` | Build + `wrangler deploy` (richiede autorizzazione Cloudflare) |

Il laboratorio bot-vs-bot in-app è su `#/lab`, visibile in sviluppo o aggiungendo `?dev=1` all'URL.

## Regolamento in breve

Ogni blocco ha una sola faccia con l'animale (aquila, lupo, orso, gufo, bisonte, puma). Al proprio turno si tocca un blocco (si seleziona il suo **gruppo rigido**), si scelgono da 1 a 30 **scatti di 60° in senso orario** e si preme **RUOTA**. Un blocco è allineato quando la sua faccia guarda come quella del blocco sotto (il primo: verso il Fuoco Sacro); gli allineamenti diventano **collegamenti permanenti**, i gruppi si fondono durante la rotazione e il gruppo legato al Fuoco Sacro non si muove più. Ogni mossa deve creare almeno un collegamento. Vince chi completa il Totem. Regolamento completo e illustrato nella sezione **Regole** dell'app.

## Risultati dell'analisi (da leggere)

- **Il regolamento base si vince sempre alla prima mossa**: ruotando il gruppo in cima con abbastanza scatti, questo raccoglie tutti i blocchi prima di ancorarsi. È dimostrato e verificato su tutte le 46 656 posizioni (`docs/game-balance-report.md`). Il regolamento base resta il predefinito, come da specifica.
- È disponibile la **variante sperimentale «Aggancio singolo»** (`stopOnFirstLock`: la rotazione si ferma al primo nuovo collegamento), selezionabile nel setup: niente vittorie immediate, partite di ~4,6 mosse, scelte che contano. Primo giocatore favorito (70,8% con gioco perfetto a 2 giocatori).
- **Bot** (`docs/bot-benchmark.md`, 2000 partite per coppia): nella variante l'ordine di forza è monotono (L1 25% → L5 68% di punteggio complessivo); L4 e L5 si equivalgono nello scontro diretto. Con il regolamento base i livelli 2-5 sono indistinguibili. A 5-6 giocatori conta soprattutto l'ordine di turno.

## Architettura

```text
src/
  domain/        motore puro TypeScript (nessuna dipendenza da React o DOM)
    model/       tipi, costanti, orientamenti, RNG seedabile, stato, viste
    rules/       kernel di rotazione, allineamenti, gruppi, mosse legali, vittoria
    ai/          rappresentazione compatta, valutazione, alpha-beta/paranoid, Max-n, solver esatti, fabbrica dei bot
    test/        unit test e audit esaustivo
  rendering/     geometria del prisma, proiezioni ortografiche, preset di camera, renderer SVG, arte vettoriale
  features/      home, setup, gioco, regole, tutorial, statistiche, impostazioni, laboratorio bot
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

## Note

- I riferimenti grafici `references/*.png|jpg` citati nella specifica non erano presenti nel repository: la grafica segue la direzione artistica testuale del prompt. Se vengono aggiunti, è possibile allineare palette e proporzioni.
- Licenza: non ancora definita.
- Deploy: vedi `docs/deployment.md`.
