# TOTEM — Audit matematico delle regole e bilanciamento

> Report generato automaticamente da `npm run audit:rules` (scripts/rulesAudit.ts) il 2026-11-23. Tutti i numeri provengono da questa esecuzione: verifiche esaustive su tutte le 46.656 posizioni (6⁶ orientamenti) e simulazioni con seed fissi. Tempo di calcolo: 6.0 s.

## Sintesi

1. **Il motore è corretto e la partita termina sempre.** Con `mustCreateLockPerMove = true` ogni posizione non finale ha almeno una mossa legale (stati senza mosse: 0), ogni mossa legale crea almeno un collegamento (violazioni: 0), nessun collegamento si rompe (violazioni: 0) e la durata massima di una partita è 6 mosse, sempre ≤ ai collegamenti mancanti.
2. **Il regolamento base è strategicamente degenere: chi muove per primo vince sempre alla prima mossa.** Vittoria immediata disponibile nel 100.0% delle posizioni. Non è un'ipotesi statistica: è dimostrato (vedi §3) e verificato su tutte le posizioni dal test `audit.test.ts › CONTRADDIZIONE DOCUMENTATA`.
3. **Il regolamento base NON è stato modificato.** L'app lo usa come predefinito, come richiesto. È disponibile, separata e dichiarata come sperimentale, la variante **«Aggancio singolo»** (`stopOnFirstLock = true`): vittorie immediate nel 0.2% delle posizioni, partite di 4.62 mosse in media con gioco perfetto, scelte che contano nel 61.2% delle posizioni.
4. **Il bilanciamento non è perfetto nemmeno nella variante:** a due giocatori con gioco perfetto il primo giocatore vince da 70.8% delle posizioni iniziali. Con giocatori reali (e bot imperfetti) il vantaggio è minore: vedi docs/bot-benchmark.md.

## 1. Modello matematico verificato

- Orientamenti `o[i] ∈ {0..5}` (60° per unità, senso orario). Collegamenti relativi `d[0] = o[0] − 0`, `d[i] = o[i] − o[i−1]` (mod 6). Allineato ⇔ `d[i] = 0`.
- Ruotare di uno scatto il gruppo rigido `[lo..hi]` cambia solo i due collegamenti di confine: `d[lo] += 1`, `d[hi+1] −= 1`. I collegamenti interni restano 0.
- **Invariante** verificata: in ogni stato raggiunto `locked[i] ⇔ d[i] = 0`. Lo stato logico è quindi determinato dai soli orientamenti; lo stato vinto è unico (tutti a 0).
- Il collegamento sotto un gruppo non ancorato si allinea entro 5 scatti: con la regola di progressione **non esistono stalli** e una «rotazione a vuoto» di 360° è impossibile.
- Nessuna riduzione per simmetria: la base fissa a 0° rompe la simmetria rotazionale e l’ordine dal basso rompe quella di riflessione.

## 2. Verifiche obbligatorie (prompt §4.5)

| Verifica | base | base5 | single |
|---|---|---|---|
| Posizioni non finali analizzate | 46.655 | 46.655 | 46.655 |
| Posizioni senza mosse legali | 0 | 0 | 0 |
| Mosse legali che non creano collegamenti | 0 | 0 | 0 |
| Mosse che rompono un collegamento | 0 | 0 | 0 |
| Durata massima di una partita (mosse) | 6 | 6 | 6 |
| Durata ≤ collegamenti mancanti in ogni stato | sì | sì | sì |
| Mosse distinte per posizione (media / max) | 24.2 / 56 | 15.8 / 26 | 5.0 / 6 |
| Posizioni con vittoria immediata | 100.0% | 10.5% | 0.2% |
| 2 giocatori: vince chi muove (gioco perfetto) | 100.0% | 86.8% | 70.8% |
| Posizioni in cui una scelta sbagliata cambia l’esito | 99.9% | 86.7% | 61.2% |
| Durata media con gioco perfetto (mosse) | 1.00 | 3.10 | 4.62 |

Legenda: **base** = Regolamento base (prompt §3.5): fusione e prosecuzione, 30 scatti; **base5** = Base con limite di 5 scatti per mossa; **single** = Variante sperimentale «Aggancio singolo» (stop al primo lock).

Il limite di 5 scatti (base5) non crea stalli (0 posizioni senza mosse) ma lascia una vittoria immediata nel 10.5% delle posizioni e un vantaggio del primo giocatore del 86.8%: attenua il problema senza risolverlo. Limiti inferiori a 5 scatti creano posizioni senza mosse legali, perché un collegamento può richiedere fino a 5 scatti per allinearsi.

### Configurazioni iniziali

- Setup completamente allineato: 1 configurazione su 46 656 (tutti gli orientamenti a 0). Il setup la scarta e rigenera (verificato da `engine.test.ts`).
- Configurazioni iniziali senza mosse: 0 (vedi tabella).
- Distribuzione dei collegamenti mancanti al setup su 20 000 seed: 1 mancanti: 0.1%, 2 mancanti: 0.9%, 3 mancanti: 5.2%, 4 mancanti: 20.2%, 5 mancanti: 39.9%, 6 mancanti: 33.8%.
- Il sorteggio del primo giocatore (2 giocatori) assegna il primo turno al posto 1 nel 49.6% dei seed.

### Esito per numero di collegamenti mancanti (2 giocatori, gioco perfetto)

| Mancanti | Posizioni | Vittoria immediata (base) | Vince chi muove (base) | Vittoria immediata (single) | Vince chi muove (single) |
|---|---|---|---|---|---|
| 1 | 30 | 100.0% | 100.0% | 100.0% | 100.0% |
| 2 | 375 | 100.0% | 100.0% | 20.0% | 20.0% |
| 3 | 2500 | 100.0% | 100.0% | 0.0% | 96.0% |
| 4 | 9375 | 100.0% | 100.0% | 0.0% | 45.6% |
| 5 | 18750 | 100.0% | 100.0% | 0.0% | 87.2% |
| 6 | 15625 | 100.0% | 100.0% | 0.0% | 63.2% |

## 3. Contraddizione: il regolamento base si risolve alla prima mossa

**Teorema.** Nel regolamento base (fusione e prosecuzione, fino a 30 scatti, ancoraggio che ferma la rotazione) da ogni posizione non finale chi muove vince immediatamente selezionando il gruppo in cima e ruotandolo di 30 scatti.

**Dimostrazione.** Il gruppo G che contiene il blocco più alto non ha vicini sopra. Se G non è ancorato, il suo collegamento inferiore aumenta di 1 a ogni scatto e si allinea entro 5 scatti: G si fonde con il gruppo sottostante. Se quel gruppo era ancorato, tutti i blocchi sono ora collegati al Fuoco Sacro: vittoria. Altrimenti il gruppo fuso contiene ancora il blocco più alto, non ha vicini sopra e continua a ruotare. Ogni fusione costa al massimo 5 scatti e i collegamenti mancanti sono al massimo 6, quindi bastano 5 × 6 = 30 scatti: esattamente il limite del regolamento. ∎

Esempio: orientamenti `[3, 1, 4, 0, 2, 5]` (dal basso). Ruotando il blocco in cima di 30 scatti la rotazione si ferma dopo 19 scatti con tutti i collegamenti bloccati: Totem completo.

Conseguenze verificate: (a) a qualsiasi numero di giocatori vince sempre il primo; (b) i bot di livello 2-5 sono indistinguibili (vincono tutti alla prima mossa); (c) la partita tra umani dura una mossa appena un giocatore scopre la strategia «blocco in cima, tanti scatti».

## 4. Proposta correttiva separata (non applicata al regolamento base)

**Variante «Aggancio singolo»** — `stopOnFirstLock = true`: la rotazione termina allo scatto in cui si crea il primo nuovo collegamento (se nello stesso scatto si allineano entrambi i confini, si creano entrambi). Resta invariato tutto il resto: senso orario, 1-30 scatti, obbligo di creare un collegamento, gruppi rigidi, ancoraggio.

- Terminazione garantita (≤ 6 mosse), nessuno stallo (0 posizioni senza mosse).
- Vittorie immediate: 0.2% delle posizioni (contro 100.0%).
- Durata media con gioco perfetto: 4.62 mosse.
- Le scelte contano: nel 61.2% delle posizioni esistono sia mosse vincenti sia perdenti.
- 2 giocatori, gioco perfetto: chi muove vince da 70.8% delle posizioni. È un vantaggio del primo giocatore reale ma non assoluto; con 1 collegamento mancante chi muove vince sempre, con 2 mancanti senza vittoria immediata perde sempre.

Si attiva in **Nuova partita → Regole della partita → Aggancio singolo (sperimentale)**. Nell’app è sempre etichettata come sperimentale.

Ulteriori varianti da valutare in playtest (non implementate):
- compensazione del secondo giocatore (es. il secondo giocatore sceglie l’orientamento iniziale di un blocco);
- limite di scatti inferiore a 5 con una regola di «passo» quando non esistono mosse legali (senza il passo produce stalli);
- vittoria assegnata a chi crea il collegamento con il Fuoco Sacro dell’ultimo gruppo, anziché a chi completa il Totem.

## 5. Più di due giocatori (Max-n esatto con spareggio uniforme)

Probabilità di vittoria per posizione nell’ordine di turno, mediata su tutte le posizioni, assumendo che ogni giocatore massimizzi la propria vittoria e scelga a caso tra mosse per lui equivalenti.

| Giocatori | Base | Aggancio singolo |
|---|---|---|
| 3 | 100% / 0% / 0% | 46% / 37% / 17% |
| 4 | 100% / 0% / 0% / 0% | 51% / 13% / 12% / 24% |
| 5 | 100% / 0% / 0% / 0% / 0% | 22% / 3% / 14% / 30% / 30% |
| 6 | 100% / 0% / 0% / 0% / 0% / 0% | 0% / 3% / 15% / 33% / 35% / 14% |

Con più giocatori il risultato dipende molto da come gli sconfitti «scelgono» chi far vincere (kingmaking): lo spareggio uniforme è un modello neutro, non una previsione.

**Limite strutturale con molti giocatori.** Una partita dura al massimo 6 mosse (in media 4.62 con gioco perfetto nella variante), quindi con N giocatori ognuno muove al più ⌈6/N⌉ volte: a 5-6 giocatori quasi tutti muovono una volta sola e l’esito dipende soprattutto dall’ordine di turno. Con 6 giocatori il primo può vincere solo alla prima mossa (vittoria immediata: 0.2% delle posizioni nella variante). Il benchmark dei bot conferma che a 5-6 giocatori l’abilità conta poco (docs/bot-benchmark.md). Possibile correttivo da sperimentare: partite «al meglio di N round» con punteggio, oppure più blocchi per partite con molti giocatori.

## 6. Variante `mustCreateLockPerMove = false` (solo simulatore)

Senza obbligo di progresso sono ammesse anche rotazioni che non creano collegamenti. Ci si aspettava la comparsa di cicli: **i dati e una dimostrazione mostrano il contrario.**

| Misura | Base | Aggancio singolo |
|---|---|---|
| Grafo delle posizioni aciclico (DFS esaustiva su 46 656 stati) | sì | sì |
| Durata massima possibile di una partita (mosse) | 105 | 105 |
| Analisi retrograda 2 giocatori: vinte / perse / patta infinita | 46655 / 0 / 0 | 40148 / 6507 / 0 |
| Simulazione: partite concluse con vittoria | 500/500 | 500/500 |
| Simulazione: partite fermate dal limite di 200 mosse | 0 | 0 |
| Simulazione: durata media (mosse) | 14.6 | 24.9 |
| Simulazione: partite con posizioni ripetute | 0/500 | 0/500 |

Simulazione: 500 partite a 2 giocatori per regolamento, con giocatori casuali che nel 90% dei casi scelgono una mossa «di attesa» (senza nuovi collegamenti) quando esiste.

**Perché non ci sono cicli.** Sia `x_k` la rotazione totale accumulata dal blocco k (cresce soltanto: la rotazione è oraria). Finché nessun collegamento nuovo si crea, `d[0] = d₀[0] + x_0` cresce di 1 a ogni scatto del blocco 0 e si allineerebbe entro 5 scatti, quindi `x_0 ≤ 5`; per induzione anche ogni `x_k` è limitato. Tornare a una posizione già vista richiederebbe `x_k ≡ 0 (mod 6)` per ogni blocco mosso, cioè un giro completo che porta un collegamento a 0 e lo blocca: impossibile senza cambiare l’insieme dei collegamenti, che cresce soltanto. Quindi ogni partita termina anche senza la regola di progressione.

Conclusione: la regola `mustCreateLockPerMove = true` **non serve per la terminazione** ma riduce la durata massima (da 105 / 105 a 6 mosse) e le mosse di pura attesa. L’app la mantiene attiva come richiesto; la variante `false` resta disponibile solo nel simulatore.

## 7. Riproducibilità

- `npm run audit:rules` rigenera questo file.
- `npm test` esegue le stesse verifiche esaustive (`src/domain/test/audit.test.ts`).
- Il setup usa un generatore seedabile (mulberry32): a parità di seed la configurazione è identica.
