# MAKOKA

*Un gioco di D. Mansetti. © 2026 D. Mansetti. Tutti i diritti riservati.*

Gioco da tavolo digitale mobile-first (PWA): un totem di teste di animali sopra il Fuoco, da allineare a turno. Chi allinea tutto il
totem «fa **Makoka**» e vince la Luna. Si gioca **online contro persone vere** (coda o amici); contro gli spiriti del campo (i bot) ci si
allena. Le partite locali funzionano anche offline.

> **Stato al 05/12/2026.** Per riprendere il lavoro leggere prima `docs/passaggio-di-consegne.md` (stato, decisioni, come si lavora);
> la storia delle regole e delle versioni è in `docs/versioni.md`.

## Il gioco in breve

- **Totem**: 4, 5 o 6 teste sopra il Fuoco. Dalla base alla cima: orso, bisonte, lupo, puma, gufo, **aquila** (con meno teste si tolgono
  quelle in basso: l'aquila è sempre in cima). Ogni testa guarda in una di 6 direzioni; un giro è fatto di scatti da 60°, in senso orario.
- **Tre Lune** (la modalità normale; con **6 teste e contro una persona** è l'unica partita che vale per la bravura Elo e la classifica, le altre danno esperienza): al meglio di tre Lune; chi completa il totem vince la Luna, chi ne
  vince due vince la partita. **Scintilla**: una Luna sola.
- **Ogni Luna** parte con tutte le teste rivolte al Fuoco.
  - **Apertura**: finché ogni testa non si è mossa almeno una volta, si gira una testa sola (1–5 scatti, senza tornare al Fuoco); non si
    allinea niente.
  - **Poi**: due teste vicine con la stessa direzione sono **allineate** e girano insieme; la base allineata al Fuoco non si muove più;
    ogni rotazione si ferma al primo allineamento.
  - La Luna dopo la inizia chi ha perso.
- **Magie**: 3 a testa per tutta la partita, ciascuna a scelta **Sonno** o **Rabbia**, al posto di girare, solo dopo l'apertura; ogni
  animale ne riceve al massimo una per Luna. Allo spareggio (1-1) ognuno ne riceve una in più, fino a 3.
  - **Sonno**: l'animale non gira e fa da muro per la mossa dell'avversario (la testa sopra gira libera, al massimo 5 scatti). Se
    l'avversario completa il totem mentre dorme, la Luna è di chi l'ha addormentato.
  - **Rabbia**: se la testa è allineata si stacca di uno scatto (altrimenti resta ferma); per la mossa dell'avversario non può allinearsi
    con nessuno. Non si usa se lo scatto la allineerebbe ad altro. Se l'avversario resta senza mosse, perde la Luna.
- **Volo** (dal 07/12/2026, in ogni partita): dopo l'apertura, al posto di una mossa, l'Aquila o il Gufo, se non sono allineati, scendono
  in un posto più basso (mai al posto dell'altro uccello); le teste in mezzo salgono di un posto. Si vola anche nel Sonno e nella Rabbia.
- **Online**: orologio a testa (3/4/5 minuti con 4/5/6 teste, +3 s a mossa; chi lo finisce perde). «Abbandona» o 90 s di assenza = sconfitta;
  prima di 2 mosse la partita è annullata. Chi abbandona spesso aspetta di più in coda.
- **Makoka del giorno**: un enigma al giorno, uguale per tutti, «vinci in N mosse» contro Luna Grigia; martedì con il Sonno, giovedì e
  venerdì con la Rabbia, sabato con tutti e due, gli altri giorni solo rotazioni. Dal 09/12/2026 si vola anche negli enigmi.

Il regolamento per i giocatori è nell'app: il regolamento completo e i quattro livelli di «Come si gioca» (`src/features/learn`), partite vere con regole incrementali.

## Avvio rapido

Requisiti: Node.js 22+.

```bash
npm install
npm run dev          # http://localhost:5173 (Vite + Worker e Durable Object in locale)
```

| Comando | Cosa fa |
|---|---|
| `npm run dev` | Server di sviluppo |
| `npm run build` | Typecheck + build di produzione (PWA in `dist/client`, Worker in `dist/totemic`) |
| `npm run preview` | Serve la build di produzione, Worker compreso |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript strict |
| `npm test` | Unit test (Vitest): motore, bot, enigmi, punteggi, server dei giocatori |
| `npm run test:e2e` | Test end-to-end Playwright sulla build di produzione (online compreso: due browser contro il Worker vero) |
| `npm run build:preview` | Pagina unica di anteprima (`dist-preview/single`), senza PWA e senza online |
| `npm run deploy` | Build + `wrangler deploy` (vedi `docs/deployment.md`) |

Il banco di prova della scena è su `#/camp`; il laboratorio bot-vs-bot è visibile in sviluppo o con `?dev=1`.

## L'app

Stile «notte al campo»: pannelli di vetro scuro, oro = tu, azzurro = l'avversario. Barra in basso: **Del giorno**, **Classifica**,
**GIOCA** (al centro), **Amici**, **Profilo**.

| Schermata | Dove | Cosa c'è |
|---|---|---|
| Home | `features/home` | Solo il totem, che si muove da solo (giri delle teste, Sonno e Rabbia con i loro effetti). All'apertura il nome **MAKOKA** compare in verticale, una lettera per testa, poi svanisce. GIOCA apre il foglio: **Contro una persona** (coda, conta per la classifica), **Con un amico** (stanza con link), **Allenati** (contro gli spiriti), «Prima volta? Impara in un minuto». |
| Partita | `features/incastro` | Totem sul canvas, cerchio degli spiriti, barre dei giocatori con le Magie, fine Luna e fine partita, «Rivedi» con l'analisi, orologio (online sempre, contro gli spiriti facoltativo), «Abbandona» online, «Come si gioca». |
| Online | `features/online` | Coda «Trova avversario», stanze private con codice o link, messaggi rapidi, rivincita. |
| Del giorno | `features/puzzle` | Makoka del giorno, calendario del mese (album delle stelle), cartolina da condividere. |
| Classifica | `features/progress/BoardScreen.tsx` | Stagione = mese. «Mondo»: giocatori veri (dal server) e spiriti del campo; «Amici»: tu e i tuoi amici. Scheda «Tu» con posizione e punti che mancano; lista in tre viste (primi 10, intorno a te, tutti con ricerca). Traguardi delle serie. Le regole del punteggio sono nella pagina a parte `features/progress/ScoreScreen.tsx` (`#/punteggio`). |
| Amici | `features/friends` | Codice amico, aggiunta per codice o link `#/friends/CODICE`, chi è in linea, sfide (con l'avviso a chi la riceve). |
| Profilo | `features/profile` | Volto (40) e soprannome, grado, opzioni, installazione. |
| Impara | `features/learn` | Sei scene animate e la partita guidata con Luna Grigia. |

Gli spiriti del campo (bot): **Lepre Veloce** (Facile), **Fiume Calmo** (Medio), **Falco Notturno** (Difficile), **Luna Grigia** (Maestro).

## Architettura

```text
src/
  domain/
    interlock/   il gioco: model.ts (rotazioni, solutore), sleep.ts (Lune, apertura, Magie, bot), puzzle.ts (Makoka del giorno)
    progress/    punti, gradi, serie, bravura, costanza (parametro a parte), spiriti del campo
    rating/      Elo e filtro dei soprannomi
    (model, rules, ai, cards, …: motori delle prime varianti, in archivio)
  rendering/     scena su canvas (scene/campCanvas.ts, campImages.ts, campEffects.ts), sprite delle teste, geometria
  features/      schermate (vedi la tabella sopra)
  components/    componenti «notte» (night.tsx), effetti delle Magie (MagicFx.tsx), modali
  online/        protocollo, logica pura delle stanze (match.ts) e dei giocatori (players.ts)
  services/      account sul server (account.ts), impostazioni, archiviazione, vibrazione, bot in Web Worker
worker/          Worker Cloudflare: index.ts (instradamento), match-do.ts (stanza), lobby-do.ts (coda), players-do.ts (giocatori)
scripts/         generatori (partenze, enigmi, arte: scripts/art/*.py), benchmark, laboratorio
e2e/             test Playwright
docs/            vedi sotto
```

- Il motore è l'unica autorità: l'interfaccia chiede le mosse legali e applica le mosse con il motore; online il server rigioca e controlla
  ogni mossa con lo stesso codice (`docs/architettura-online.md`).
- **Scena**: un solo `<canvas>` ridisegnato da immagini già decodificate (niente sfarfallii). Ogni animale ha un atlante 4×3 di viste da 30°
  (`src/assets/art/<animale>-atlas.webp`) più le varianti (sonno, rabbia, battito di ciglia, pose). Le **maschere delle orecchie**
  (`src/assets/art/ears/`, generate da `scripts/art/earMasks.py`) fanno stare orecchie, corna e piume davanti alla testa di sopra.
- **Account senza registrazione**: alla prima apertura il browser riceve dal server un id, un segreto e un codice amico; la bravura
  ufficiale la calcola solo il server, con i risultati delle partite Tre Lune online (`docs/classifica-elo.md`).
- Con «riduci animazioni» (opzione o impostazione di sistema) non resta nessuna animazione continua.

## Documentazione

**Attuale**
- `docs/passaggio-di-consegne.md`: stato, decisioni prese, punti aperti, come si lavora.
- `docs/versioni.md`: storia delle regole e delle versioni (l'ultima sezione è lo stato attuale).
- `docs/laboratorio.md`: la pagina nascosta per provare regolamenti nuovi (`#/lab`).
- `docs/architettura-online.md`, `docs/classifica-elo.md`, `docs/progressione.md`, `docs/campo.md`, `docs/deployment.md`, `docs/backlog.md`.
- `docs/analisi-indipendente/`: le analisi su cui si basano le regole attuali (gettoni e spareggio: rapporto 07).
- Procedure per l'arte: `docs/prompt-occhi-chiusi.md`, `docs/facce-arrabbiate.md`; script in `scripts/art/`.

**Archivio** (regole e ricerche superate, tenute per memoria): `docs/regole-nim-a-incastro.md`, `docs/effetti-archivio.md`,
`docs/modalita-advanced.md`, `docs/modalita-sciamano.md`, `docs/laboratorio-dinamiche.md`, `docs/resoconto-*.md`,
`docs/sintesi-*.md`, `docs/regole-identita-segrete.md`, `docs/identita-segrete-simulazione.md`, `docs/regole-scommessa.md`,
`docs/card-variant-simulation.md`, `docs/game-balance-report.md`, `docs/bot-benchmark.md` (questi ultimi due riguardano il primo gioco, il
Nim con i blocchi solidali), `README_PRIMA_DI_INIZIARE.md` e `PROMPT_CLAUDE_CODE_TOTEM.md` (la specifica iniziale).

## Note

- Licenza: non ancora definita.
- Le icone dell'app si rigenerano con `node scripts/icons/make.mjs`.
