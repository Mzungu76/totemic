# Playtest Fase 3 (e aggiunte alla #108) — piano di lavoro

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** registrare tutte le partite dei tester, questionari obbligatori a 1/3/10 partite per contesto, «Segnala», statistiche descrittive ed export; numero casuale del tester; gioco fra tester con le regole ufficiali senza sessioni.

**Architecture:** Worker «makoka-playtest» (D1, migrazioni TS) + Durable Object delle partite (fase 2) + app dei tester (`VITE_PLAYTEST=1`, codice in `src/playtest/` e nei rami `TESTER_BUILD`). Domande fisse e versionate in un modulo condiviso; il server decide quale questionario è dovuto e blocca coda e stanze; l'app blocca l'allenamento.

**Tech Stack:** TypeScript, React, Cloudflare Workers + D1 + Durable Objects, vitest (D1 su `node:sqlite`), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-08-playtest-fase3-design.md`

## Global Constraints
- Codice tester: `T-` + numero 1–999 a tre cifre (`T-007`), estratto all'iscrizione fra i liberi, mai riusato.
- Calendario: 1, 3, 10 partite completate (non annullate, non lasciate a metà) per tester e contesto; `locale` non conta.
- Contesto = regole (`ufficiali` | `s<id>`) + avversario (`tester` | `spirito:<0..3>` | `locale`).
- Scala: 1 Per niente d'accordo … 5 Completamente d'accordo, più N.V.; N.V. e mancanti non sono voti.
- Questionari obbligatori: senza invio non si inizia un'altra partita (server: coda e stanze → 409 `questionario`).
- La build pubblica non contiene tracce del playtest (`playtest/test/public-build.test.ts`); l'app pubblica non cambia comportamento.
- Testi in italiano, neutri rispetto al genere; nessun dato personale oltre al codice nelle statistiche e negli export.
- Prima di ogni push: `npx tsc -b --noEmit`, lint, `npx vitest run`, e2e toccati con `--trace off`.

## Review Focus
1. Due tester che finiscono la stessa partita: ognuno ha il suo questionario dovuto; la rivincita resta bloccata finché entrambi non inviano (test in Task 6).
2. Questionario chiuso a metà e app ricaricata: le risposte salvate ricompaiono e il blocco resta (Task 6).
3. Partita contro uno spirito inviata due volte (rete instabile): una sola riga (`client_id` unico) (Task 3).
4. Numeri esauriti (999 tester): iscrizione rifiutata con messaggio, nessun numero doppio (Task 1).
5. Partita fra tester annullata (meno di 2 mosse) o lasciata: non fa scattare il calendario (Task 5).

---

## Parte 1 — nella PR #108

### Task 1: Numero casuale del tester
**Files:** Create `playtest/migrations/0003_numero.ts`; Modify `playtest/migrations/index.ts`, `playtest/worker/db.ts`, `api.ts`, `admin.ts`, `play.ts`, `sessions.ts`; Test `playtest/test/worker.test.ts`, `play.test.ts`.

**Interfaces — Produces:** `testerCode(num: number): string`; `pickNumber(db: D1Database, rand: () => number): Promise<number | null>` (null = esauriti); colonna `testers.num INTEGER UNIQUE`.

- [ ] Test: iscrizione → `/api/pt/me` dà `code` che corrisponde a `/^T-\d{3}$/` e il numero è in 1–999; 50 iscrizioni → 50 codici distinti; con `rand` fisso che cade su un numero occupato si prende il successivo libero; con tutti i 999 occupati (inserimento diretto) l'iscrizione risponde 503 `numeri_esauriti`.
- [ ] Migrazione 0003: `ALTER TABLE testers ADD COLUMN num INTEGER`, `CREATE UNIQUE INDEX idx_testers_num ON testers(num)`; i tester esistenti ricevono un numero alla prima `ensureSchema` (passo in `apply` dopo le migrazioni: per ogni riga con `num IS NULL`, `pickNumber`).
- [ ] `pickNumber`: legge i numeri usati, estrae `1 + floor(rand()*999)`, se occupato scorre al successivo libero (circolare).
- [ ] Tutti i punti che mostrano il codice usano `num` (le query delle partite uniscono `testers` per avere `num`).
- [ ] Verifica: `npx vitest run playtest` verde. Commit.

### Task 2: Contro un tester con le regole ufficiali, senza sessioni
**Files:** Modify `playtest/worker/play.ts`, `src/features/online/OnlineScreen.tsx`; Test `playtest/test/play.test.ts`, `e2e-playtest/playtest.spec.ts`.

**Interfaces — Produces:** `POST /api/rooms` e `GET /api/queue/ws` senza `session` → regole `officialConfig(config del client)`, stanza con `session: null`; coda con chiave `ufficiali-<altezza>-<modalità>`. `GET /api/pt/play` → `{ code, sessions }` (anche vuoto). Nell'atrio dei tester la prima scelta è «Regole ufficiali» (`sid = 0`) con i selettori di teste e modalità.

- [ ] Test worker: stanza senza sessione → corpo `{ room, config: {height, mode}, session: null, origin: 'room' }` (le opzioni extra del client sono tolte); coda senza sessione → intestazione `x-pt-config` con le regole ufficiali scelte e `x-pt-session` assente.
- [ ] `PtLobbyDO.keyFor` usa `ufficiali-…` quando la sessione manca; `PtMatchDO.created` accetta `session: null`.
- [ ] Atrio: `TesterHub` mostra sempre `Hub`; scelta «Regole ufficiali» + sessioni; con «Regole ufficiali» si vedono i selettori di teste e modalità.
- [ ] e2e: due tester senza sessioni giocano con le regole ufficiali e la partita compare nell'archivio con «Regole ufficiali».
- [ ] Verifica completa (typecheck, lint, vitest, e2e playtest e `e2e/online.spec.ts`). Commit e push sulla #108.

## Parte 2 — Fase 3 (PR nuova)

### Task 3: Partite contro gli spiriti e in due sullo stesso telefono nel D1
**Files:** Create `playtest/migrations/0004_fase3.ts`, `playtest/worker/games.ts`; Modify `playtest/worker/play.ts` (rotte), `rooms.ts` (`opponent: 'tester'`); Test `playtest/test/games.test.ts`.

**Interfaces — Produces:**
- Colonne `pt_games`: `opponent TEXT NOT NULL DEFAULT 'tester'`, `bot INTEGER`, `bot_label TEXT`, `bot_params TEXT`, `app_version TEXT`, `client_id TEXT UNIQUE`, `abandoned INTEGER NOT NULL DEFAULT 0`; `testers.experience TEXT`; tabelle `pt_answers`, `pt_reports` (spec «Dati»).
- `POST /api/pt/games` corpo `LocalGame = { clientId: string; opponent: 'spirito' | 'locale'; bot?: 0|1|2|3; botLabel?: string; botParams?: Record<string, number>; appVersion: string; session: number | null; config: MatchConfig; starter: 0|1; moves: MoveRec[]; at: number[]; startedAt: number; endedAt: number; abandoned: boolean }` → `{ ok: true, id }` o 400 `partita_non_valida`.
- `contextOf(g: { session: number | null; opponent: string; bot: number | null }): string` → `ufficiali:tester`, `s3:spirito:2`, …

- [ ] Test: partita valida (mosse generate con `sleepMoves` fino alla fine) → registrata con vincitore calcolato dal server; mosse illegali → 400; stesso `clientId` due volte → una riga; sessione non aperta → regole ufficiali rifiutate se diverse; `abandoned` → `reason = 'abandon'`, nessun vincitore.
- [ ] `games.ts`: rigioca con `startState` + `applySleepMove`, controlla legalità con `sleepMoves`, calcola esito e Lune.
- [ ] Verifica vitest. Commit.

### Task 4: L'app manda le partite contro gli spiriti e in due; allenamento con le regole della sessione
**Files:** Create `src/playtest/games.ts` (coda d'invio); Modify `src/features/incastro/IncastroScreen.tsx` (aggancio di fine partita solo con `TESTER_BUILD`), schermata di scelta dell'allenamento (scelta regole: ufficiali o sessione aperta); Test `src/playtest/games.test.ts`, e2e playtest.

**Interfaces — Consumes:** `POST /api/pt/games` (Task 3). **Produces:** `queueGame(g: LocalGame): void`, `flushGames(): Promise<void>` (localStorage `makoka.pt.games.v1`, riprova a ogni avvio e a `online`).

- [ ] Test unitario: senza rete la partita resta in coda; al ritorno della rete parte una volta; risposta 400 → scartata (non ritenta all'infinito).
- [ ] Il codice del playtest entra solo con `TESTER_BUILD` (la build pubblica resta senza tracce).
- [ ] e2e: un tester gioca contro Lepre Veloce fino alla fine; l'archivio admin mostra la partita «contro Lepre Veloce».
- [ ] Commit.

### Task 5: Questionari: domande, calendario, API, blocco nel server
**Files:** Create `src/playtest/surveys.ts` (domande e versioni, condiviso), `playtest/worker/surveys.ts`; Modify `play.ts` (blocco 409 su coda e stanze); Test `playtest/test/surveys.test.ts`.

**Interfaces — Produces:**
- `SurveyId = 'rapido' | 'principale' | 'tenuta' | 'bot-rapido' | 'bot' | 'bot-tenuta'`; `SURVEYS: Record<SurveyId, { version: number; title: string; items: Item[] }>`, `Item = { id: string; kind: 'scale' | 'choice' | 'text'; text: string; options?: string[]; area?: string; required: boolean }`. Testi: skill «playtest-questionnaire» A, B (1–16 scala, 17–26 aperte/scelte), C, F3, F1+F2, F + C3/C6.
- `dueSurvey(db, testerId): Promise<{ survey: SurveyId; context: string; afterGame: number; played: number } | null>` — conta le partite completate per contesto; soglie 1→rapido/bot-rapido, 3→principale/bot, 10→tenuta/bot-tenuta; il più recente non inviato, i precedenti `saltato`.
- `GET /api/pt/survey` → dovuto + bozza; `PUT /api/pt/survey` salva bozza; `POST /api/pt/survey` invia (valida: tutte le `required` presenti, valori nelle opzioni) → 200 o 400.
- Esperienza: domanda in testa al primo questionario se `testers.experience` è vuoto.

- [ ] Test: dopo 1 partita fra tester → `rapido`; inviato → nulla fino alla 3ª → `principale`; partite annullate e `locale` non contano; contesti separati (ufficiali, sessione, ogni spirito); arretrati → solo il più recente; invio incompleto → 400; con questionario dovuto `POST /api/rooms` e coda → 409 `questionario`.
- [ ] Commit.

### Task 6: Questionario nell'app, obbligatorio
**Files:** Create `src/playtest/Survey.tsx` (+ stili in `src/playtest/playtest.css`); Modify punti di inizio partita (allenamento, coda, stanza, rivincita) con `TESTER_BUILD`; Test e2e playtest.

**Interfaces — Consumes:** API del Task 5, `SURVEYS`. **Produces:** `useSurveyGate(): { due: Due | null; open: () => void }`; foglio a pagine (una per area), barra di avanzamento, salvataggio a ogni risposta (`PUT`).

- [ ] e2e: a fine prima partita compare il rapido; senza inviarlo «Allenati», «Cerca un tester» e «Rivincita» riaprono il questionario; ricaricando le risposte ci sono ancora; inviato, si gioca.
- [ ] e2e (Review Focus 1): due tester, rivincita: chi ha inviato aspetta l'altro.
- [ ] Commit.

### Task 7: Segnala
**Files:** Modify menu della partita (`IncastroScreen.tsx`, solo `TESTER_BUILD`), `play.ts` (`POST /api/pt/report`); Test `playtest/test/surveys.test.ts`, e2e.

**Interfaces — Produces:** `POST /api/pt/report { kind: 'regola' | 'comando' | 'effetto' | 'errore' | 'connessione' | 'altro'; text: string (1–500); game: string; move: number; context: string }`.

- [ ] Test: tipo fuori elenco o testo vuoto → 400; salvata con codice e contesto. e2e: dal menu, invio, conferma.
- [ ] Commit.

### Task 8: Statistiche ed export
**Files:** Create `playtest/worker/stats.ts`, `playtest/portal/src/AdminStats.tsx`; Modify `admin.ts`, `Admin.tsx` (scheda «Statistiche»), `AdminPlay.tsx` (togli «Questionario ogni N partite»); Test `playtest/test/stats.test.ts`, e2e admin.

**Interfaces — Produces:** `GET /api/pt/admin/stats?block=ufficiali|s<id>` → per sottoblocco (`tester`, `spirito:<n>`, `locale`): partite, tester attivi, durata (mosse, minuti: mediana e min–max), Lune per partita, vittorie di chi inizia `{ wins, games }`, Magie e voli per partita, tempi di riflessione (mediana), abbandoni, tempi scaduti, annullate; divisione per teste e modalità; questionari per domanda `{ n, dist: [5], nv, missing, median }`; risposte aperte; segnalazioni per tipo. CSV: `/api/pt/admin/export/{partite,mosse,risposte,segnalazioni}.csv` (`;`, BOM, `csvCell`).

- [ ] Test: dati preparati → conteggi esatti, N.V. fuori dalla mediana, `locale` separato, mediana su scala ordinale; CSV con intestazioni e una riga per mossa.
- [ ] Scheda con testo fisso «I numeri descrivono, non dimostrano…»; misure del laboratorio come testo dai documenti.
- [ ] Commit.

### Task 9: Documenti e chiusura
- [ ] `docs/playtest-guida.md` (uso di questionari, Segnala, statistiche), `docs/playtest-piano.md` (Fase 3 fatta, scelte), `docs/passaggio-di-consegne.md`.
- [ ] Verifica completa, push, PR nuova verso `main`.
