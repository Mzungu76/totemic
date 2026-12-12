# Nota del 12/12 — MAKOKA senza Magie (nucleo + Volo + Balzo)

Dati: `simulations/raw/senzamagie/` (Scintilla, una Luna), `technical/results/exact/ex{4,5}_{magie0,solovolo,solobalzo}.csv`.
Script: `technical/engine/run_senzamagie.sh`.

## Calcolo esatto [A]

| Teste | Regole | Chi vince | Prime mosse vincenti | Chi muove dopo la chiusura dell'apertura vince | Posizioni esplorate (Tre Lune) |
|---|---|---|---|---|---|
| 4 | nucleo + Volo + Balzo | chi inizia | 4 su 20 | 87,7% | 6,4·10⁵ (ufficiale: 1,3·10⁸) |
| 4 | nucleo + Volo | chi inizia | 3 su 20 | 86,7% | 8,9·10⁴ |
| 4 | nucleo + Balzo | chi inizia | 2 su 20 | 84,8% | 5,3·10⁴ |
| 4 | solo nucleo | chi inizia | 2 su 20 | 83,0% | 1,1·10⁴ |
| 5 | nucleo + Volo + Balzo | chi inizia | 2 su 25 | 89,0% | 2,7·10⁷ |
| 5 | nucleo + Volo | chi inizia | 2 su 25 | 87,8% | 8,4·10⁵ |
| 5 | nucleo + Balzo | chi inizia | 1 su 25 | 86,9% | 1,0·10⁶ |
| 5 | solo nucleo | chi inizia | 5 su 25 | 84,8% | 5,7·10⁴ |

## Vantaggio del primo [C] (4 teste, una Luna)

| Giocatori | Senza Magie | Regole ufficiali |
|---|---|---|
| perfetto | 100% (200) | 100% |
| perfetto, 2% d'errori | **89,0%** (1000) | 71,4% |
| perfetto, 5% d'errori | **77,2%** | 57,6% |
| perfetto, 10% d'errori | **64,0%** | 52,8% |
| tattico / ab4 / ab6 | 49–51% | 48–51% |

In Tre Lune senza Magie le Lune sono indipendenti; se *p* è la probabilità che chi inizia una Luna la vinca, chi inizia la partita la vince
con p(1−p) + p³ + p(1−p)²: 81% per p = 0,89, 67% per p = 0,77, 58% per p = 0,64 (calcolo, non simulazione).

## Profondità [C] (400 partite a coppie, una Luna)

| Confronto | 4 teste | 5 teste | 6 teste |
|---|---|---|---|
| ab2 – ab1 | 90% | 87% | 88% |
| ab3 – ab2 | 74% | 73% | 71% |
| ab4 – ab3 | 81% | 79% | 84% |
| ab5 – ab4 | 80% | 76% | 76% |
| ab6 – ab5 | 80% | 81% | 76% |
| ab7 – ab6 | 74% (200) | — | — |
| ab2 – tattico | 50% | 50% | 50% |
| MCTS 1000 – ab4 (100) | **92%** | **94%** | **93%** |

## Forma della partita [C] (auto-gioco ab6)

| Teste | Mezze mosse per Luna | Mosse legali medie | Voli per Luna | Balzi per Luna |
|---|---|---|---|---|
| 4 | 19,6 | 9,5 | 1,3 | 1,1 |
| 5 | 23,3 | 11,5 | 1,6 | 1,5 |
| 6 | 26,4 | 13,4 | 1,6 | 1,8 |

## Dimensione esatta di una Luna [A] (`technical/engine/conta.cpp`, un giocatore di partenza)

| Teste | Regole | Posizioni raggiungibili | di cui in apertura | Partite distinte possibili (tutte, anche assurde) |
|---|---|---|---|---|
| 4 | solo nucleo | 3 917 | 1 327 | 10²⁹ |
| 4 | nucleo + Balzo | 16 867 | 1 327 | 10⁵⁶ |
| 4 | nucleo + Volo | 29 817 | 1 327 | 10⁵⁹ |
| 4 | nucleo + Volo + Balzo | 205 937 | 1 327 | 10¹¹⁵ |
| 5 | solo nucleo | 24 821 | 9 271 | 10⁴⁹ |
| 5 | nucleo + Balzo | 351 371 | 9 271 | 10¹¹³ |
| 5 | nucleo + Volo | 304 721 | 9 271 | 10¹⁰⁹ |
| 5 | **nucleo + Volo + Balzo** | **8 655 071** | 9 271 | 10²⁵³ |

Albero «tipico» (mosse legali medie ^ mezze mosse medie, ab6): 4 teste ~10¹⁹, 5 teste ~10²⁵, 6 teste ~10³⁰ per Luna [C].
6 teste: non contato (memoria); stima per estrapolazione 10⁸–10⁹ posizioni [D].

## Errori con l'oracolo, senza Magie [B] (`technical/results/errori_senzamagie_n{4,5}.csv`)

Quota di mosse che perdono una posizione vinta:

| Teste | Agente | In apertura | Dopo l'apertura |
|---|---|---|---|
| 4 | tattico / ab4 / ab6 | 82% / 82% / 80% | 60% / 59% / 58% |
| 5 | tattico / ab4 / ab6 | 86% / 86% / 85% | 64% / 62% / 61% |

(Con le Magie, 4 teste: ab6 54% in apertura, 27% dopo.)

## Quando si giocano le Magie (regole ufficiali) [C] (`technical/engine/magie_tempo.cpp`)

| Partite | Magie giocate con esattamente 2 legami aperti |
|---|---|
| perfetto contro perfetto, 4 teste | 91% |
| ab6, 4 / 5 / 6 teste | 94% / 93% / 94% |

## Dopo l'apertura il gioco resta aperto? [B/C] (`technical/engine/dopo_apertura.cpp`, 5 teste, una Luna)

| Giocatori | Chi era in vantaggio alla chiusura vince | Partite senza cambi di vantaggio dopo l'apertura | Cambi medi |
|---|---|---|---|
| perfetto | 100% | 100% | 0 |
| perfetto, 2% di mosse a caso | 91% | 91% | 0,1 |
| perfetto, 5% | 82% | 80% | 0,2 |
| perfetto, 10% | 71% | 63% | 0,5 |
| perfetto, 20% | 60% | 42% | 1,0 |
| ab6 / ab4 / tattico | 54% / 50% / 49% | 4% / 3% / 4% | 7,7 / 7,1 / 6,7 |

Posizioni vinte dopo l'apertura: ~9 mosse legali, **1,5 vincenti in media**; **62–67% hanno una sola mossa vincente**.

Alla chiusura dell'apertura (tutti i 3125 totem, 5 teste): chi muove vince l'89,6% se gli uccelli non sono allineati, l'86,6% se lo sono [A].

## Una formula per riconoscere un'apertura favorevole? [A] (`technical/results/chiusure_n5_*.csv`)

Tutti i 3125 totem a fine apertura, 5 teste, senza Magie: chi muove perde in 344. Misure provate (somma, prodotto, somma delle distanze
minime, potenziale pesato per posizione, numero di legami aperti, loro combinazioni e resti modulo 2…7, allineamento degli uccelli,
**l'intera lista ordinata delle distanze**): nessuna migliora la regola «vince chi muove» (89,0%). Conoscendo l'intera lista delle
distanze si riconoscono 4 delle 344 posizioni perdenti. In 128 delle 204 liste di distanze esistono totem vinti e totem persi.
Esempio: 3-1-4-2-1 vince, 4-1-4-2-1 perde (stessa lista di distanze, cambia solo la testa alla base).

## 6 teste senza Magie: calcolo esatto (12/12)

File: `technical/results/exact/ex6_magie0.csv`, `.log` (tabella 2^30 voci, 8 GB).

| Teste | Chi vince (Scintilla) | Prime mosse vincenti | Posizioni esaminate | Chi muove a fine apertura vince |
|---|---|---|---|---|
| 4 | chi inizia | 4 / 20 | — | 548 / 625 = 87,7% |
| 5 | chi inizia | 2 / 25 | 8,6 milioni (34 s) | 2 781 / 3 125 = 89,0% |
| 6 | chi inizia | 4 / 30 (R1+3, R2+3, R3+4, R5+4) | 370 milioni (1 634 s) | 14 132 / 15 625 = 90,4% |

- Da 5 a 6 teste le posizioni da risolvere per una Luna crescono di circa 43 volte.
- La quota di totem di fine apertura vinti da chi muove cresce leggermente (87,7 → 89,0 → 90,4%): a 6 teste l'esito dell'apertura, con gioco perfetto, pesa un po' di più.
- Tre Lune a 6 teste non è risolvibile con questa macchina: la tabella si è riempita oltre 860 milioni di posizioni (messaggio «tabella piena»), quindi servono più di 8 GB.
- Non calcolati a 6 teste: errori dell'oracolo dopo l'apertura e capovolgimenti nelle partite degli agenti (richiedono il risolutore per ogni posizione delle partite).

## Riepilogo dimensioni senza Magie e confronto (12/12)

| | Posizioni (una Luna) | Albero per Luna | Albero partita Tre Lune (2–3 Lune) |
|---|---|---|---|
| 5 teste | 8,66·10⁶ esatto [A] | ~10²⁵ [C] | ~10⁵⁰–10⁷⁵ [D] |
| 6 teste | ≈3,7·10⁸ (posizioni esaminate dal solutore; a 5 teste il solutore ne esamina il 99,5%) [B] | ~10³⁰ [C] | ~10⁶⁰–10⁹⁰ [D] |

Valori di confronto (Allis 1994 e letteratura successiva): tris 10³ / 10⁵; mulino 10¹⁰ / 10⁵⁰; oware 10¹² / 10³²; Forza 4 4,5·10¹² / 10²¹;
dama 5·10²⁰ / 10⁴⁰; Othello 10²⁸ / 10⁵⁸; Hex 11×11 10⁵⁷ / 10⁹⁸; scacchi 10⁴⁴ / 10¹²³; shogi 10⁷¹ / 10²²⁶; go 19×19 10¹⁷⁰ / 10³⁶⁰.

## Regole d'apertura proposte dall'autore (12/12)

- «Chi chiude l'apertura muove ancora» (`_chiude`): l'apertura diventa un gioco di Nim, risolto da una formula XOR verificata sul 100% delle posizioni a 4 e 5 teste (`technical/results/apertura_nim.csv`). Scartata dall'autore.
- «Solo teste davanti al Fuoco» (`_fuoco`): apertura di lunghezza fissa; chi riparte dopo la chiusura è fissato dal numero di teste (vince con gioco perfetto: 4 teste chi inizia, 5 il secondo, 6 chi inizia, 30/30 prime mosse vincenti). Partite tra agenti in `simulations/raw/fuoco/`.
- «Posizioni tutte diverse» (`_distinte`): 120 totem di chiusura a 4 e 5 teste, 15 trappole a 5 teste; sconsigliata.
- **«Solo teste al Fuoco» + «al massimo 1 collegamento in apertura (2 a 6 teste)»** (`technical/engine/trappole.cpp`, `technical/results/trappole/`):
  totem di chiusura 560 (4 teste), 2 560 (5 teste); chi riparte vince 88,9% / 89,5%. Strategie semplici d'apertura (tutto a 5 dal basso o dall'alto, tutto a 1, copia la vicina, scala, valori diversi, lontano dalle vicine): contro un avversario perfetto perdono sempre; contro un avversario a caso valgono quanto il ruolo (7–11% per chi chiude, 87–99% per chi riparte), mentre il gioco perfetto di chi chiude contro un avversario a caso vince l'80–81%. Ultima mossa: le scelte semplici trovano la chiusura vincente nel 20–27% dei casi, come il caso (23–25%). Nessuna classe semplice di totem (valori per posizione, multinsieme, somma, parità, collegamento, forma) è una trappola: la peggiore lascia a chi riparte almeno il 62% a 4 teste e il 68% a 5 teste.
- **Rigirare consentito + limite dei collegamenti** (`RIGIRA=1`, file `*_rigira.csv`; `*_rigira_link9.csv` = regola attuale senza limite):
  vince chi inizia a 4 e 5 teste. La ricetta «girare di 1 scatto la testa più bassa ancora girabile» (attesa a costo minimo) vince
  il 69–74% contro un avversario a caso, in entrambi i ruoli, con o senza limite dei collegamenti; con la regola del Fuoco la stessa
  ricetta vale quanto il ruolo. Contro un avversario perfetto tutte le ricette perdono. Ultima mossa: nessuna scelta semplice batte il caso.
- 6 teste, «solo teste al Fuoco» + al massimo 2 collegamenti: 14 720 totem di chiusura, chi riparte vince 90,7%; vince chi inizia.
  Le stesse ricette valgono quanto il ruolo (chi inizia 87–91%, il secondo 9–13% contro un avversario a caso; 0% contro uno perfetto);
  la chiusura vincente si trova con scelte semplici nel 21–26% dei casi, come il caso (23%). Nessuna classe di totem con almeno 100
  esemplari scende sotto l'81% per chi riparte.

## Apertura dal Fuoco con «nessun collegamento» (12/12/2026)

Regola: solo teste ancora al Fuoco, e nessuna testa girata può fermarsi nella stessa posizione di una vicina già girata
(`LINK=0 trappole`, risultati `technical/results/trappole/*_link0.csv`, classi `technical/analysis/classi_trappole.py`).

- Totem a fine apertura: 320 a 4 teste (625 senza limiti, 560 con al massimo 1 collegamento), 1 280 a 5 (3 125, 2 560). Le posizioni
  raggiungibili nella partita sono le stesse in tutti i casi (204 610 a 4 teste, 8 645 800 a 5: `engine/raggiungibili.cpp`).
- Gioco perfetto: vince chi inizia a 4 teste, il secondo a 5 (come con al massimo 1 collegamento). Chi riparte dopo la chiusura vince
  l'87,5% dei totem a 4 teste, il 90,6% a 5 (88,9% e 89,5% con al massimo 1).
- Ricette semplici (tutto a 5, tutto a 1, copia, scala, valori diversi, lontano dalle vicine): contro un avversario perfetto perdono
  sempre; contro uno a caso valgono quanto il ruolo (6–12% chi chiude, 89–92% chi riparte), come con al massimo 1 collegamento.
- Ultima mossa: le scelte semplici trovano la chiusura vincente nel 28–30% dei casi, quanto il caso (29%); solo «un valore mai usato»
  a 5 teste arriva al 34% (5 punti sopra il caso, poco).
- Classi riconoscibili: nessuna trappola. La classe peggiore per chi riparte (almeno 20 totem a 5 teste) lascia a chi riparte il 71%;
  con al massimo 1 collegamento il 67%. A 4 teste, classi piccole (almeno 10 totem): 50% contro 61%.

## Variante «sciolta»: Volo e Balzo anche da animale allineato (12/12/2026)

Regole: come oggi (Volo solo verso il basso, ogni animale balza una volta per Luna, eccetera), ma un animale allineato può volare o
balzare. Apertura dal Fuoco senza collegamenti, nessuna Magia, una Luna. Calcolo esatto con il motore della valutazione
(`engine/sciolto.cpp`, `engine/trappole.cpp` con `SCIOLTO=1 LINK=0`; risultati in `results/sciolto_n*.txt` e `results/trappole/*_sciolto_link0.csv`).

- **Nessun ciclo né patta**: il solutore si ferma se ritrova una posizione sul proprio cammino; non è mai successo a 4 e 5 teste.
- **Valore dell'apertura invariato**: chi riparte vince l'89,1% (4 teste, prima 87,5%) e il 90,3% (5 teste, prima 90,6%) delle chiusure.
  Con gioco perfetto vince chi inizia a 4 teste e il secondo a 5, come prima.
- **Partite più lunghe**: a 5 teste una Luna perfetta dura 15,5 mezze mosse invece di 11,1 (+40%); a 4 teste 11,3 invece di 8,9.
  Spostamenti per Luna: 4,8 invece di 2,5. Scelte per turno: 14,1 invece di 13,2.
- **La chiusura è meno definitiva**: con un solo collegamento aperto, oggi chi è in vantaggio ha sempre una sola mossa (la rotazione);
  nella variante nel 25% di queste posizioni vince anche uno spostamento (5 teste).
- **Le riserve non dominano il finale**: le posizioni vinte in cui vincono *solo* Volo o Balzo sono il 9–10% a ogni numero di
  collegamenti aperti (oggi 0,5% con 2 aperti, 4–8% con 3–5). Non c'è un picco alla chiusura come per le Magie (Sonno vincente nel
  18–22% delle posizioni con 2 aperti).
- **Il gioco resta più aperto con gli errori**: chi è in vantaggio alla chiusura vince il 77% / 64% / 54% con il 5% / 10% / 20% di
  mosse a caso (oggi 82% / 70% / 58%), 5 teste.
- **Nessuna ricetta d'apertura nuova**: le sette ricette semplici valgono quanto il ruolo (contro un avversario perfetto perdono sempre);
  l'ultima mossa d'apertura non ha scorciatoie (le scelte semplici trovano la chiusura vincente nel 23–35% dei casi, a caso il 30%).
- Non misurato: 6 teste; la Tre Lune (senza Magie le Lune sono indipendenti, quindi conta poco).
