# TOTEM — Audit matematico delle regole e bilanciamento

> Generato da `npm run audit:rules` (scripts/rulesAudit.ts) il 2026-11-23. Verifiche esaustive su tutte le 46.656 posizioni (6⁶ orientamenti) e su 20.000 setup reali. Tempo di calcolo: 1.6 s.

## Regolamento analizzato

1. Ruotando un blocco ruotano anche **tutti i blocchi sopra** (sono appoggiati); quelli sotto restano fermi.
2. Due blocchi allineati diventano **solidali** e ruotano solo insieme.
3. Il blocco più basso **si blocca sul Fuoco Sacro** quando si allinea con la base.
4. Quando un blocco si allinea la **rotazione si ferma**: si sceglie da 1 scatto fino all’allineamento, non oltre. Solo senso orario.
5. Vince chi crea **l’ultimo collegamento** (Totem completo).

Il regolamento precedente (rotazione con fusioni a catena) è stato sostituito: l’audit aveva dimostrato che si vinceva sempre alla prima mossa.

## Sintesi

1. **TOTEM è esattamente il gioco del Nim.** Ruotare il gruppo che parte dal blocco *i* fa girare anche tutti i blocchi sopra, quindi cambia solo il collegamento sotto *i*. Ogni collegamento mancante è un «mucchio» di h = 6 − d scatti (da 1 a 5); una mossa toglie da 1 a h scatti da un solo mucchio; il collegamento nasce quando il mucchio arriva a 0; vince chi svuota l’ultimo mucchio. Verificato su tutte le posizioni: mosse che cambiano più di un collegamento = 0.
2. **La partita termina sempre**: ogni mossa consuma almeno uno scatto e gli scatti non tornano indietro. Durata massima = scatti mancanti (verificato: sì), al più 30 mosse. Posizioni senza mosse: 0. Collegamenti rotti: 0.
3. **Strategia ottimale nota** (teorema di Bouton, 1901): a 2 giocatori chi muove vince se e solo se lo XOR dei mucchi (Nim-somma) è diverso da 0. Il solver esatto, che non usa la formula, concorda in 46.655 posizioni su 46.655.
4. **Vantaggio del primo giocatore**: con gioco perfetto il primo vince da 87.6% dei setup reali (87.5% di tutte le posizioni). È alto, ma la strada vincente è stretta: in media solo il 14.6% delle mosse disponibili mantiene la vittoria, quindi un errore la consegna all’avversario. Tra giocatori umani e bot imperfetti l’esito è aperto (vedi docs/bot-benchmark.md).
5. **Le scelte contano**: nel 87.4% delle posizioni esistono sia mosse vincenti sia perdenti.

## 1. Modello matematico

- Orientamenti `o[i] ∈ {0..5}` (60° per unità, senso orario). Collegamenti relativi `d[0] = o[0] − 0`, `d[i] = o[i] − o[i−1]` (mod 6). Allineato ⇔ `d[i] = 0`.
- Ruotare di uno scatto le posizioni `[lo..5]` cambia solo `d[lo]` (+1): tutti gli altri `d` restano uguali perché i blocchi sopra girano insieme.
- Mucchio `h[i] = 6 − d[i]` per i collegamenti mancanti. La regola «stop all’allineamento» limita la mossa a `1 ≤ k ≤ h[lo]`.
- **Invariante**: in ogni stato `locked[i] ⇔ d[i] = 0`. Lo stato è determinato dagli orientamenti; lo stato vinto è unico (tutti a 0).
- Nessuna riduzione per simmetria: la base fissa rompe le simmetrie rotazionali e l’ordine dal basso quelle di riflessione.

## 2. Verifiche obbligatorie (prompt §4.5)

| Verifica | Risultato |
|---|---|
| Posizioni non finali analizzate | 46.655 |
| Posizioni senza mosse legali | 0 |
| Mosse che cambiano più di un collegamento | 0 |
| Mosse che rompono un collegamento | 0 |
| Durata massima = scatti mancanti in ogni posizione | sì |
| Durata massima possibile di una partita | 30 mosse |
| Mosse legali per posizione (media / max) | 15.0 / 30 |
| Solver esatto = teorema di Bouton | 46655 / 46655 |
| 2 giocatori: vince chi muove, tutte le posizioni | 87.5% |
| 2 giocatori: vince chi muove, setup reali | 87.6% |
| Posizioni in cui una scelta sbagliata cambia l’esito | 87.4% |
| Quota di mosse vincenti quando si è in vantaggio (media) | 14.6% |
| Durata media con gioco perfetto | 13.62 mosse |
| Scatti mancanti al setup (media) | 15.0 |

### Configurazioni iniziali

- Setup già completo: 1 configurazione su 46 656 (tutto a 0): il setup la scarta e rigenera.
- Collegamenti mancanti al setup su 20.000 seed: 1: 0.1%, 2: 0.9%, 3: 5.2%, 4: 20.2%, 5: 39.9%, 6: 33.8%.
- Setup «già decisi» per il secondo giocatore (Nim-somma 0, chi inizia perde con gioco perfetto): 12.4%. Non vengono rigenerati: con gioco perfetto la partita è decisa, ma la strategia richiede calcolo e le partite reali restano aperte.

### Esito per numero di collegamenti mancanti (2 giocatori, gioco perfetto)

| Mancanti | Posizioni | Vince chi muove |
|---|---|---|
| 1 | 30 | 100.0% |
| 2 | 375 | 80.0% |
| 3 | 2500 | 90.4% |
| 4 | 9375 | 85.8% |
| 5 | 18750 | 88.5% |
| 6 | 15625 | 86.9% |

Con 1 collegamento mancante chi muove vince sempre (allinea l’ultimo). Con 2 mancanti vince solo se i due mucchi sono diversi: pareggiandoli, l’avversario resta in svantaggio.

## 3. Più di due giocatori (Max-n esatto con spareggio uniforme)

Probabilità di vittoria per posto nell’ordine di turno, mediata su tutte le posizioni, assumendo che ognuno massimizzi la propria vittoria e scelga a caso tra mosse per lui equivalenti.

| Giocatori | Vittorie per posto (1° / 2° / …) |
|---|---|
| 3 | 69% / 20% / 11% |
| 4 | 49% / 33% / 8% / 11% |
| 5 | 39% / 32% / 11% / 4% / 14% |
| 6 | 32% / 31% / 14% / 5% / 5% / 13% |

Con più di due giocatori il Nim non ha una strategia vincente garantita: chi non può vincere decide chi far vincere (kingmaking). I valori sopra sono un modello neutro, non una previsione. Le partite però sono lunghe (fino a 30 mosse), quindi ognuno muove più volte e l’abilità conta (vedi docs/bot-benchmark.md).

## 3b. Chi inizia lo sceglie il secondo giocatore

Regola dell'app: il giocatore al posto 2 guarda il Totem e sceglie chi muove per primo (anche sé stesso). A 2 giocatori il Nim è risolto: con Nim-somma ≠ 0 vince chi muove per primo, con Nim-somma = 0 vince il secondo. **Chi sceglie, con gioco perfetto, vince sempre**: gli basta scegliere il lato vincente.

Il vantaggio non sparisce: passa dal primo giocatore (87.6% dei setup) al secondo, che sceglie (100% con gioco perfetto). La scelta però richiede di valutare la posizione: contro un avversario che non conosce la strategia l'esito resta aperto. Il benchmark dei bot (docs/bot-benchmark.md) misura quanto pesa in pratica.

## 4. Possibili varianti (non implementate)

- **Ridurre il vantaggio del primo giocatore**: rigenerare i setup con Nim-somma ≠ 0 *e* far scegliere al secondo giocatore chi inizia; oppure partite al meglio di più round alternando chi inizia.
- **Misère** (perde chi completa il Totem): strategia quasi identica al Nim normale, poco interesse aggiunto.
- **Rotazione anche antioraria fino all’allineamento**: mucchi raggiungibili da entrambi i lati; richiede uno studio dedicato per garantire la terminazione.

## 5. Riproducibilità

- `npm run audit:rules` rigenera questo file; `npm test` esegue le stesse verifiche (`src/domain/test/audit.test.ts`).
- Il setup usa un generatore seedabile (mulberry32): a parità di seed la configurazione è identica.
