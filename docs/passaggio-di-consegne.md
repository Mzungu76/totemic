# Passaggio di consegne (stato al 05/12/2026)

Sintesi per chi riprende il lavoro in una nuova sessione. La storia completa delle regole è in `docs/versioni.md`; le sintesi precedenti
(`docs/sintesi-2026-12-01.md` e le versioni passate di questo file nella storia di git) sono superate.

## Progetto e regole di lavoro
- **MAKOKA**: gioco da tavolo mobile-first in forma di PWA (React + Vite + TypeScript; Cloudflare Workers + Durable Objects; deploy con
  Workers Builds a ogni merge su `main`). Repository `mzungu76/totemic`.
- Rispondere sempre **in italiano**, con tono diretto.
- Si lavora su un ramo di sessione e si apre una PR verso `main`; il merge si fa solo con il via dell'utente (o quando l'utente chiede di
  «portare in app»), dopo il check `verify` verde. Niente segreti nel repository.
- Commit e PR finiscono con le righe di attribuzione della sessione. Niente nome del modello in commit, PR o codice.
- Le regole del gioco sono decise dall'autore: una modifica di regola si propone con le misure (solutori e partite simulate), non si fa di
  propria iniziativa.
- Prima di ogni push: `npx tsc -b --noEmit`, `npx eslint .` (la CI controlla tutto il repository), `npx vitest run`,
  `npx playwright test --trace off` (circa 12 minuti). Instabili sotto carico ma buoni da soli: `rage-stuck.spec.ts`, `puzzle.spec.ts`,
  `sleep.spec.ts` «partita completa contro il bot». Cancellare ogni file temporaneo in `e2e/`.
- Non lanciare prettier sui file esistenti (righe lunghe volute).

## Lavori aperti
- **Playtest fra persone** (portale separato, iscrizioni, partite fra tester, questionari, statistiche): programma completo in
  `docs/playtest-piano.md`. **Fasi 1, 2 e 3 fatte** (portale, iscrizioni, admin, accesso, versione playtest dell'app, sessioni con regole
  proprie, partite fra tester anche con le regole ufficiali, tutte le partite registrate, questionari obbligatori a 1/3/10 partite,
  «Segnala», statistiche ed export CSV; guida in `docs/playtest-guida.md`).

## Il gioco oggi
Riassunto delle regole nel `README.md`; testi per i giocatori in «Come si gioca»: quattro livelli, quattro partite vere con regole incrementali (`src/features/learn/levels.ts` per le regole e i testi, `LearnScreen.tsx` per il percorso; la partita è `Play` con `lesson`, Luna Grigia guida e a fine partita si passa al livello dopo o si rigioca; progresso in `settings.learnDone/learnOpen`), e nel regolamento ufficiale illustrato (`public/regolamento/index.html`, aperto dall'app e servito anche in `/gioca/regolamento/`).
- **Tre Lune** (al meglio di tre, l'unica che dà bravura ufficiale) e **Scintilla** (una Luna). Totem di 4, 5 o 6 teste, aquila in cima.
- **Apertura** a teste singole, poi gruppi allineati che girano insieme, stop al primo allineamento, base ferma sul Fuoco.
  Nelle partite senza Magie (playtest, dal 12/12/2026) l'apertura è «dal Fuoco»: solo teste ancora al Fuoco, al più 1 collegamento (2 a 6
  teste); vedi `docs/versioni.md`.
- **Magie** (prima si chiamavano «effetti» o «gettoni»): 3 per la partita, ciascuna Sonno o Rabbia, dopo l'apertura, +1 allo spareggio
  (`docs/analisi-indipendente/07-gettoni-e-spareggio.md`). **La Paura non esiste più**, nemmeno negli enigmi.
- **Makoka del giorno**: «vinci in N mosse» contro Luna Grigia; martedì Sonno, giovedì e venerdì Rabbia, sabato tutti e due, gli altri
  giorni solo rotazioni (`FX_PLAN` in `src/domain/interlock/puzzle.ts`).
- **Nomi**: un giro è una **Luna**, gli effetti sono le **Magie**, il Maestro è **Luna Grigia** (non più «Nonno Luna Grigia»).

## L'app oggi (restyle «notte», 04–05/12/2026)
- **Online prima di tutto**: GIOCA apre «Contro una persona» (coda, conta per la classifica), «Con un amico», «Allenati» (contro gli
  spiriti, non conta) e «Impara». I bot servono per allenarsi.
- **Stile**: vetro scuro, oro = tu, azzurro = avversario; componenti in `src/components/night.tsx`, stili in `src/styles/night.css`.
- **Home** (`features/home`): totem che si muove da solo (`homeShow.tsx`), nome MAKOKA che compare lettera per lettera con scossa e
  vibrazione e poi svanisce.
- **Partita**: barre dei giocatori con le Magie (si possono anche trascinare sulla testa), effetti delle Magie sul canvas (`MagicFx.tsx`,
  gli stessi della home), anteprima della Rabbia (la testa si stacca di uno scatto prima di confermare, oppure «Resta ferma»).
- **Account, amici, classifica**: `PlayersDO` sul server (`worker/players-do.ts`), client in `src/services/account.ts`. Dettagli in
  `docs/architettura-online.md` e `docs/classifica-elo.md`.
- **Accessibilità**: axe senza violazioni su tutte le schermate; «riduci animazioni» ferma ogni animazione continua; test in
  `e2e/responsive.spec.ts` su quattro formati.

## Laboratorio delle regole
Pagina nascosta `#/lab` (codice d'accesso, motore separato in `src/lab/`): versioni di regolamento, partite di prova, analisi esatta,
partite tra bot e confronto. Dettagli e procedura per portare una regola nell'app: `docs/laboratorio.md`.

## Punti aperti
Vedi `docs/backlog.md`. I principali: orologio nelle partite online, vista iniziale degli enigmi (alcuni partono con le teste di schiena),
accesso con Google/Apple per tenere l'account su più dispositivi.

## Note tecniche utili
- Il totem è disegnato su **un solo canvas** (`src/rendering/scene/campCanvas.ts`); i `div` dei blocchi in `CampScene.tsx` sono vuoti e servono
  solo per i tocchi e le etichette: l'ordine di disegno delle teste si cambia nel canvas, non con lo `z-index`.
- Atlanti 4×3, tessere 352×240 (`src/rendering/sprites/blockSprites.ts`); maschere delle orecchie in `src/assets/art/ears/`
  (`python3 scripts/art/earMasks.py` le rigenera se cambiano gli atlanti).
- Test e2e: `vite preview` esegue anche il Worker e i Durable Object in locale; prima di lanciarli chiudere eventuali `vite preview`
  avviati a mano (`pkill -f "vite preview"`). Gli agganci solo per i test (es. `totem.secretBotDelay`, `totem.secretSeed`) sono in
  `localStorage`.
