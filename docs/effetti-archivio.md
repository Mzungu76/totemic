# Archivio: gli effetti dei Tre giri (Sonno, Rabbia, Paura)

> **Aggiornamento 03/12/2026.** Sonno e Rabbia sono tornati nei Tre giri con la regola dei **gettoni**: 3 per la partita, ciascuno Sonno o
> Rabbia, dopo l'apertura, +1 allo spareggio (`docs/versioni.md`, `docs/analisi-indipendente/07-gettoni-e-spareggio.md`). Dal 04/12/2026 gli
> effetti si chiamano **Magie** e la **Paura non esiste più**, nemmeno negli enigmi: questo documento resta solo come memoria.

Dal 2 dicembre 2026 i Tre giri (Tre Lune e Scintilla: contro i bot, in due sullo stesso telefono, online e nel tutorial) si giocano **senza
effetti**: prima con la regola **Spezza e Sigilla**, poi (stesso giorno) con il **gioco base classico** (`docs/versioni.md`). Questo documento
conserva tutto ciò che serve per ricostruire gli effetti, se un giorno si vorranno di nuovo. **Il codice degli effetti non è stato cancellato**:
resta nel motore ed è ancora in uso nel Makoka del giorno (enigmi con effetti) e nei test automatici del gioco classico (`totem.secretClassic`).

## 1. Regole com'erano nei Tre giri (versione 01/12–02/12/2026)

- Ognuno ha **un Sonno, una Rabbia e una Paura per tutta la partita**: gli effetti usati non tornano nei giri successivi.
- Si usano **al posto di una mossa**, dalla seconda mossa della partita in poi (anche in apertura), **uno alla volta** (non mentre un altro
  effetto è attivo). Ogni animale riceve **al massimo un effetto per giro**.
- **Sonno**: l'animale non gira e fa da **muro** per la sola mossa dell'avversario: non si allinea con nessuno; la parte sopra di lui non ha
  limiti dal basso (al massimo 5 scatti). Si sveglia all'inizio del turno di chi l'ha addormentato e i legami si ricalcolano. Se l'avversario
  allinea tutto mentre dorme, il totem si completa al risveglio e **vince il giro chi l'ha addormentato**.
- **Rabbia**: se l'animale è «allineato» (uguale a un vicino o, la base, a 0) si **stacca di uno scatto**; nella mossa dell'avversario nessun
  collegamento che lo riguarda può chiudersi. Non si usa se lo scatto lo allineerebbe ad altro (il controllo vale anche per teste non allineate).
  Se l'avversario resta senza mosse legali **perde il giro**.
- **Paura**: l'animale **cambia posto** nel totem mantenendo la direzione, gli altri scivolano; la mossa deve cambiare davvero il totem.
- Chi non ha mosse salta il turno (possibile solo con il Sonno).
- Particolarità in apertura (dal codice): la Rabbia considera allineate le teste uguali, quindi su una testa ancora a 0 accanto ad altre a 0 la
  stacca di uno scatto (conta come uscita dal Fuoco).

Testi completi per i giocatori: «Come si gioca» (`src/features/incastro/HowTo.tsx`, sezioni «Makoka del giorno: il Sonno / la Rabbia / la Paura»).

## 2. Dove sta il codice

| Parte | File | Cosa cercare |
|---|---|---|
| Stato | `src/domain/interlock/model.ts` | `SleepState` (`sleeper`, `used`, `slept`, `fx`, `rage`, `angry`, `rageUsed`, `fear`, `fearUsed`, `perm`) |
| Regole | `src/domain/interlock/sleep.ts` | `withSleep`, `canSleep`, `canRage`, `canRageAnimal`, `detachAligns`, `canFear`, `fearMoves`, `sleepActions`, `awakeGroups` (muro del Sonno), `applySleepMoveCore` (rami `steps` 0 / −1 / −2, `finish` con salto del turno e sconfitta per Rabbia) |
| Codifica delle mosse | `IMove` | `steps` 0 = Sonno, −1 = Rabbia, −2 = Paura con `to` = posto |
| Solutore esatto e bot | `sleep.ts` | `stOf`, `succ`, `solveSt`, `sleepSolve`, `botSleepMoveBase`, `botRageMove`, `roundsOpeningBot` + `openingChoice` (bot dell'apertura), `MAESTRO_SLIP` |
| Interfaccia | `src/features/incastro/IncastroScreen.tsx`, `SpiritRing.tsx`, `Seats.tsx`, `src/components/EffectIcon.tsx` | pietre «Zz», «Grr», «Paura» nel cerchio; segni sulle sedie; anteprima della Paura; didascalie |
| Makoka del giorno | `src/domain/interlock/puzzle.ts` | `FX_PLAN`, `puzzleGame`, `fxPuzzleSolution` |
| Test | `src/domain/test/sleep.test.ts`, `rage.test.ts`, `fear.test.ts`, `puzzle.test.ts`; `e2e/sleep.spec.ts`, `rage.spec.ts`, `rage-stuck.spec.ts`, `effect-marks.spec.ts` | i test e2e usano il gioco classico con `localStorage totem.secretClassic = 1` |
| Online (protocollo 6) | `src/online/protocol.ts`, `match.ts` | `MoveRec` con `steps` 0/−1/−2 e `to`; dal protocollo 7 le stanze con gli effetti si chiudono (dal protocollo 8 resta aperto solo `rules: 'classico'`) |

## 3. Come riattivarli nei Tre giri

1. In `withRounds` (`sleep.ts`) tornare a `withSleep({ ...g, o: … }, false, true, true, false)` e togliere `used: [true, true]`.
   (`withSpezza` aggiunge Spezza e Sigilla: le due regole si possono tenere insieme, ma la combinazione non è stata misurata.)
2. In `botSleepMove` la prima riga manda al bot compatto (`spezzaBot.ts`) i Tre giri senza effetti: con gli effetti torna il bot degli effetti.
3. Online: alzare `PROTOCOL_VERSION` e decidere come segnare le stanze (`rules` in `match.ts`).
4. Ripristinare i testi del tutorial (`COACH_TEXT.effects` in `IncastroScreen.tsx`) e di «Come si gioca», e i test di `rounds.test.ts` /
   `e2e/rounds.spec.ts` (la versione con gli effetti è nella storia di git, commit `616d59d`).

## 4. Misure sugli effetti (per decidere se riportarli)

- `docs/analisi-indipendente/01-analisi-scientifica.html`: valore esatto (vince chi inizia in tutte le configurazioni), restricted play,
  tornei tra agenti, exploit del timer.
- `docs/analisi-indipendente/02-rapporto-conclusivo.md`: chi ha più effetti a inizio giro vince il giro (22/22 a ogni altezza); con gioco
  perfetto il primo giro si sacrifica nel 77% delle partite; effetti in apertura marginali.
- `docs/analisi-indipendente/03-senza-effetti-e-finale.md`: confronto con il gioco senza effetti; gli effetti tengono vivo il finale (anche i
  giocatori forti sbagliano lì), la variante «tre effetti rinnovati a ogni giro» toglie il conteggio tra i giri (49,5–53,7% a chi inizia).
- Storia delle varianti di effetti provate: `docs/modalita-advanced.md`, `docs/laboratorio-dinamiche.md`, `docs/sintesi-profondita.md`,
  `docs/versioni.md`.
