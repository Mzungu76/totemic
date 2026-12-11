---
title: "MAKOKA — Magia Caccia, variante 1 «ruota e poi un altro»"
subtitle: "Confronto con le regole del 07/12/2026: calcolo esatto e {{N_PARTITE}} partite simulate"
date: "11 dicembre 2026"
---

# Sintesi

La Caccia è una **terza Magia** accanto a Sonno e Rabbia. Chi la gioca sceglie un animale qualsiasi, di terra o d'aria, e ruota il suo
gruppo con una rotazione normale; poi, se vuole, ruota un altro gruppo che non contiene l'animale cacciato. Per il resto valgono le regole
delle Magie di oggi: 3 Magie per partita, +1 sull'1-1, mai in apertura, al posto della mossa, ogni animale al massimo una Magia per Luna,
nessuna Magia per l'avversario nella mossa successiva. Se una delle due rotazioni completa il totem, chi caccia vince la Luna. È stata
misurata con lo stesso motore e gli stessi agenti delle altre varianti, con un piano di simulazioni ridotto (§2). **Non è stata
implementata nell'app.** Classi di affidabilità come nel rapporto principale (A dimostrato, B probabile, C indizio, D ipotesi, E parere).

**Risultato principale: la Caccia è troppo forte. Diventa la mossa che decide quasi ogni Luna, e Sonno e Rabbia perdono ogni ruolo.**

1. **La Luna diventa una corsa alla Caccia** (A). A 4 teste chi inizia una Luna la vince con gioco perfetto in 9–15 mezzi turni se ha
   almeno una Magia; oggi servono circa 100 mezzi turni. Chi chiude l'apertura, con 2 o 3 Magie a testa, perde **sempre**: l'avversario
   completa il totem con una Caccia (oggi perde nell'87% dei casi).
2. **Sonno e Rabbia diventano inutili** (A a 4 teste, C a 5 e 6). Con gioco perfetto chi rinuncia al Sonno o alla Rabbia, e anche al
   Volo, vince lo stesso. Tra i programmi AB4 e AB6 giocano 3–5 Cacce per partita e quasi nessun Sonno o Rabbia (0–0,3 per partita,
   oggi circa 6). Un AB4 senza Sonno o senza Rabbia vince il 47–52% delle partite: nessuna differenza. Senza Caccia vince l'8–20%.
3. **Partite molto più brevi** (C). Una Tre Lune tra AB6 dura 28, 34 e 43 mezzi turni a 4, 5 e 6 teste, contro 80, 84 e 88 di oggi; una
   Scintilla 11–15 mezzi turni, contro 41–56.
4. **Il vantaggio di chi inizia ricompare tra giocatori forti** (C). I giocatori quasi perfetti (5% di mosse casuali) vincono il 66% delle
   partite quando iniziano la Tre Lune e il 73% nella Scintilla, contro il 56% e il 48% di oggi. Tra i programmi più deboli resta
   l'equilibrio.
5. **Più rimonte tra programmi, nessuna con gioco perfetto** (A, C). Tra Greedy, AB3, AB4 e AB6 chi perde la prima Luna vince la partita
   nel 29–38%, 34–40% e 34–51% dei casi a 4, 5 e 6 teste (oggi 28–36%, 21–24%, 9–16%). Con gioco perfetto invece, a 4 teste, chi perde la
   prima Luna non vince mai la partita, qualunque sia il numero di Magie (oggi può, se ne ha di più).

**Cosa resta buono.** La singola Luna ha più posizioni (5,9 milioni contro 1,27 a 4 teste) e meno posizioni decise da una sola mossa
nella Scintilla (24% contro 29%). Il Volo e i passi lunghi restano necessari a chi non ha più Magie. Il margine per l'errore di un
giocatore casuale è simile a oggi.

**In sintesi.** Come regola da aggiungere al gioco di oggi la Caccia 1 **non è consigliabile**: concentra il gioco su una sola Magia,
rende inutili le altre due e accorcia le Lune a una manciata di mosse. Se l'idea di una Magia di movimento interessa, va resa più debole
(§7).

# 1. Le regole confrontate

| Elemento | Regole attuali | **Caccia 1** |
|---|---|---|
| Magie disponibili | Sonno, Rabbia | **Sonno, Rabbia, Caccia** |
| Risorsa del giocatore | 3 Magie per partita, +1 sull'1-1 | **uguale** |
| Limiti delle Magie | mai in apertura, al posto della mossa, una per animale per Luna, nessuna Magia subito dopo una Magia | **uguali** |
| Effetto della Caccia | — | **rotazione normale del gruppo dell'animale cacciato, poi (facoltativa) rotazione normale di un altro gruppo** |
| Vittoria | completare il totem | **anche con la prima o la seconda rotazione della Caccia** |

La seconda rotazione non può contenere l'animale cacciato. Ogni rotazione si ferma al primo allineamento, come una rotazione normale.

# 2. Metodo

- **Stesso motore**, con la variante attivata da `MAKOKA_VAR=caccia1` (`technical/engine/makoka.hpp`). Il motore genera ogni Caccia come
  una mossa sola (animale, rotazione, eventuale seconda rotazione) ed elimina i doppioni che portano alla stessa posizione. Prima delle
  misure:
  - le regole attuali e le quattro varianti già misurate sono state ricalcolate: il solutore dà risultati **identici** a prima;
  - un controllo indipendente (`technical/engine/checkcaccia.cpp`) su 15.000 partite casuali a 4, 5 e 6 teste ha verificato 76.794
    Cacce (56.672 con la seconda rotazione) e 291.434 combinazioni legali: nessun errore. Ogni Caccia consuma una Magia, nessuna
    Magia segue subito una Magia, e il motore offre tutte e sole le combinazioni consentite.
- **Calcolo esatto**: `technical/engine/run_caccia_exact.sh caccia1`, uscite in `technical/results/variante_caccia1/`.
- **Simulazioni, con un piano ridotto** (`technical/engine/run_caccia_sims.sh`, uscite in `simulations/variante_caccia1/`). Con la Caccia
  ogni posizione offre più mosse e gli agenti di ricerca pensano da 10 a 230 volte più a lungo (AB6 a 6 teste: circa 2 secondi per mossa
  contro 9 millesimi). Rispetto alle altre varianti:
  - **AB8 non gioca**; AB6 gioca 100 partite per serie (50 distinte nell'autogioco a 6 teste), MCTS 5000 100;
  - il **restricted play** usa AB4 invece di AB6. Per un confronto alla pari le stesse partite sono state rigiocate con AB4 e le regole
    attuali (`technical/engine/run_riferimento_ab4.sh`, uscite in `simulations/riferimento_ab4/`);
  - gli altri tornei, i semi e gli agenti sono quelli delle altre varianti.
  Tutte le partite sono state rigiocate da `technical/engine/tree` con la Caccia attiva: ogni mossa è legale e ogni vincitore coincide con
  quello registrato. Senza la Caccia attiva le stesse partite vengono scartate tutte, segno che la Caccia vi compare davvero.
- **Agenti di ricerca (AB)**: stessa valutazione di oggi (le Magie rimaste valgono 30 punti l'una).

# 3. Risultati esatti (classe A a 4 teste, A/B a 5 e 6)

| | Regole attuali | **Caccia 1** |
|---|---|---|
| Chi vince con gioco perfetto, Scintilla: 4 / 5 / 6 teste | chi inizia / chi inizia / chi inizia | **chi inizia / chi risponde / chi inizia** |
| Chi vince con gioco perfetto, Tre Lune: 4 / 5 teste | chi inizia / chi inizia | **chi inizia / chi inizia** |
| Tre Lune a 6 teste | chi inizia (solo l'esito) | **non calcolata**: in 2 ore 2 caselle della terza Luna, entrambe vinte da chi inizia |
| Prime mosse vincenti: Tre Lune / Scintilla, 4 teste | 1 su 20 / 3 su 20 | **4 su 20 / 4 su 20** (le stesse quattro: una testa qualsiasi ruotata di 5 scatti) |
| Prime mosse vincenti, Scintilla a 5 teste | 3 su 25 | **0 su 25** |
| Durata della Luna perfetta, 4 teste (mezzi turni) | 101 | **13** |
| Chi perde la prima Luna può vincere la partita? (4 teste) | sì, se ha più Magie | **no, mai** |
| Posizioni di una Luna, 4 teste | 1,27 milioni | **5,92 milioni** |
| Posizioni della Scintilla: 5 / 6 teste | — / — | **37,6 / 263,3 milioni** |
| Posizioni per la partita, 4 teste | 15,8 milioni | **19,3 milioni** |
| Mosse possibili per posizione (Luna, 4 teste) | circa 10 | **15,9** |
| Posizioni vinte con una sola mossa vincente: Luna / Scintilla, 4 teste | 19,6% / 29% | **16,7% / 24,2%** |
| Posizioni vinte in cui vince solo una Magia (Scintilla, 4 teste) | — | **18,9%** |
| Chi chiude l'apertura lascia all'avversario un totem vinto (4 teste, 3 / 2 / 1 / 0 Magie) | 87% | **100% / 100% / 88,5% / 86,7%** |

**La tabella delle Lune** (4 teste, chi inizia la Luna la vince?) è quasi uniforme: chi inizia vince sempre se ha almeno una Magia, e la
Luna finisce in 9–15 mezzi turni. Chi inizia senza Magie perde in 10 mezzi turni se l'avversario ne ha almeno una; vince in 73 se
nessuno dei due ne ha. Per questo chi perde la prima Luna non vince mai la partita: se perde anche la seconda ha perso; se la vince, la
terza Luna la inizia l'avversario, che dopo la ricarica dell'1-1 ha sempre almeno una Magia e quindi la vince. Con le regole attuali chi ha più Magie può rimontare.

**Restricted play esatto.**

| Luna a 4 teste, chi inizia rinuncia a… | Regole attuali | **Caccia 1**, 3 Magie | **Caccia 1**, 1 Magia | **Caccia 1**, 0 Magie |
|---|---|---|---|---|
| Volo | perde | **vince lo stesso** | **vince lo stesso** | perde |
| Sonno | perde | **vince lo stesso** | **vince lo stesso** | — |
| Rabbia | perde | **vince lo stesso** | **vince lo stesso** | — |
| Caccia | — | perde | perde | — |
| tutte le Magie, solo rotazioni, passi lunghi | perde | perde | perde | perde |

Con la Caccia a disposizione Sonno, Rabbia e perfino il Volo non servono più a chi inizia: la Caccia li sostituisce. Il Volo torna
indispensabile solo quando le Magie sono finite. A 5 teste, dove con gioco perfetto vince chi risponde, il calcolo è ancora in corso: per
ora chi risponde vince anche senza Volo, senza Sonno o senza Rabbia, e perde senza Magie.

# 4. Partite tra programmi

## 4.1 Vantaggio di chi inizia (C)

Tra gli agenti imperfetti chi inizia vince circa la metà delle partite, come oggi: 1 serie su 33 è significativa al 5% (Greedy nella
Scintilla a 5 teste: 43% per chi inizia, $p = 0{,}006$), quanto ci si aspetta per caso. Fanno eccezione i **giocatori quasi perfetti**:

| Chi inizia vince, 4 teste | Regole attuali | **Caccia 1** |
|---|---|---|
| Perfetto con il 5% di mosse casuali, Tre Lune | 56,5% ($p = 0{,}08$) | **66%** ($p = 0{,}002$) |
| Perfetto con il 20% di mosse casuali, Tre Lune | 52% | **60%** ($p = 0{,}06$) |
| Perfetto con il 5% di mosse casuali, Scintilla | 48,5% | **73%** ($p < 0{,}001$) |

Nel modello di Bradley–Terry il vantaggio della prima mossa vale 21 Elo a 4 teste (IC 12…32; oggi 5, IC −6…16), 8 a 5 teste (−5…26) e
1 a 6 (−13…14). Con la Caccia, più si gioca bene, più conta iniziare.

## 4.2 Rimonte e terza Luna (C)

![Lune 2 e 3 vinte da chi le inizia](figures/confronto_rimonte.png)

| Agenti di ricerca (Greedy, AB3, AB4, AB6), 4 / 5 / 6 teste | Regole attuali | **Caccia 1** |
|---|---|---|
| Rimonte (perde la prima Luna e vince la partita) | 28–36 / 21–24 / 9–16% | **29–38 / 34–40 / 34–51%** |
| Chi vince la prima Luna vince la partita | 64–72 / 76–78 / 84–91% | **62–71 / 60–66 / 49–66%** |
| Partite che arrivano alla terza Luna | 47–51 / 38–42 / 17–28% | **59–64 / 56–74 / 54–82%** |
| Lune 2–3 vinte da chi le inizia (ha perso la precedente) | 40–46 / 38–42 / 21–32% | **51–61 / 51–64 / 46–63%** |
| Rimonte dei giocatori quasi perfetti (ε = 5% / 20%, 4 teste) | 25,5 / 23% | **13 / 18%** |

Tra i programmi le rimonte sono molto più frequenti, soprattutto a 5 e 6 teste, e la terza Luna diventa la norma. Non è un segno di
maggiore profondità strategica: i programmi perdono le Lune soprattutto per errori in apertura (§4.5), e chi inizia una Luna con una
Magia in mano ha un forte vantaggio. Tra i giocatori quasi perfetti, invece, le rimonte diminuiscono, in accordo con il calcolo esatto.

## 4.3 Durata e uso delle meccaniche (C)

| AB6 contro AB6, 4 / 5 / 6 teste | Regole attuali | **Caccia 1** |
|---|---|---|
| Mezzi turni per partita (Tre Lune) | 80 / 84 / 88 | **28 / 34 / 43** |
| Mezzi turni per Luna (Scintilla) | 41 / 52 / 56 | **11 / 13 / 15** |
| Voli per partita (Tre Lune) | 5,3 / 5,1 / 5,1 | **0,3 / 0,3 / 0,9** |
| Sonno + Rabbia per partita (Tre Lune) | 6,4 / 6,2 / 5,9 | **0,0 / 0,0 / 0,2** |
| Cacce per partita (Tre Lune) | — | **4,2 / 4,5 / 5,0** |
| AB4: Sonno + Rabbia / Cacce per partita | 6,0 / 5,8 / 5,6 e — | **0,1–0,3 e 3,3 / 3,9 / 4,9** |

Gli agenti di ricerca spendono quasi tutte le Magie in Cacce. Solo Greedy, che guarda una mossa avanti, usa ancora Sonno e Rabbia (2,5–2,7
per partita) e gioca partite lunghe (64–77 mezzi turni). A gioco perfetto la Scintilla a 4 teste dura in media 19 mezzi turni (oggi 114).

## 4.4 Restricted play tra agenti (C)

![Restricted play con AB4](figures/confronto_restricted.png)

| AB4 ristretto contro AB4 completo, % vittorie a 4 / 5 / 6 teste | Regole attuali | **Caccia 1** |
|---|---|---|
| senza Volo | 47 / 49,5 / 45 | **49 / 44 / 42** |
| senza Sonno | 51,5 / 49 / 53 | **50,5 / 51,5 / 47** |
| senza Rabbia | 44 / 49,5 / 52 | **47,5 / 50 / 49** |
| senza Caccia | — | **8,5 / 15,5 / 20** |
| senza Magie | 2,5 / 3 / 6 | **1 / 4 / 8** |
| solo rotazioni | 4,5 / 3,5 / 8 | **1,5 / 2,5 / 11** |
| rotazioni ≤ 2 scatti | 0,5 / 0 / 0 | **3 / 10,5 / 11** |
| rotazioni di 1 scatto | 0 / 0 / 0 | **0 / 0 / 0** |

- **La Caccia è la Magia decisiva**: senza, AB4 vince solo l'8,5–20% (tutti $p < 0{,}001$). Rinunciare a Sonno o a Rabbia non cambia nulla,
  come con le regole attuali tra agenti AB4; ma qui lo conferma anche il calcolo esatto (§3).
- **I passi lunghi pesano un po' meno**: con rotazioni fino a 2 scatti AB4 vince ancora il 3–11%, perché la Caccia compensa con due
  rotazioni in una mossa.

## 4.5 Errori decisivi (4 teste, giudice esatto)

| Errori decisivi ogni 100 mosse (autogioco, Tre Lune) | Regole attuali | **Caccia 1** |
|---|---|---|
| Casuale | 29,4 | **32,8** |
| Greedy | 20,5 | **43,2** |
| AB4 | 17,1 | **18,3** |
| AB6 | 16,6 | **8,5** |
| Perfetto con il 20% di mosse casuali | 5,4 | **4,3** |
| Perfetto con il 5% di mosse casuali | 1,6 | **1,2** |

Il valore di AB4 con le regole attuali viene dalle partite di riferimento (§2). Per AB4 e AB6 il 99–100% degli errori decisivi cade in
apertura: dopo l'apertura chi ha una Caccia trova quasi sempre la vittoria. Greedy invece sbaglia più del doppio di oggi; un'ipotesi (D) è che, guardando una sola mossa avanti,
non veda la Caccia dell'avversario e gli lasci vittorie in due rotazioni. La partita si decide soprattutto in apertura e nel saper non lasciare
una Caccia vincente all'avversario.

## 4.6 Scala di forza e profondità (C)

- La **scala** resta ordinata ma è più corta: a 4 teste il Perfetto è a 2.964 punti dal Casuale (oggi 3.350).
- **Il Perfetto batte AB6 in tutte le 100 partite**; il Perfetto con il 5% di mosse casuali batte AB6 nel 64%.
- **Nella catena di profondità** ogni AB batte quello di un livello sotto: 70–100% a 4 teste, 74–100% a 5, 55–100% a 6.
- **Costo**: AB6 impiega 147, 596 e 2.066 millesimi per mossa a 4, 5 e 6 teste (oggi 2, 6 e 9). Un bot di ricerca per l'app costerebbe
  molto di più.

## 4.7 Varietà delle aperture

Gli agenti di ricerca giocano le aperture quasi uniformemente (4,2–4,9 bit), come oggi. Il **giocatore perfetto** a 4 teste usa 4 prime
mosse (una testa qualsiasi ruotata di 5 scatti) con 1,99 bit di entropia (oggi 1 mossa, Puma di 4 scatti, 0 bit).

## 4.8 Albero di gioco per partita intera (C)

| Tre Lune, $\log_{10}$ medio per partita, 4 / 5 / 6 teste | Regole attuali | **Caccia 1** |
|---|---|---|
| AB4 e AB6 | 75–76 / 84–88 / 93–97 | **29–32 / 40–49 / 54–87** |
| Greedy | 68 / 78 / 88 | **88 / 101 / 117** |
| Casuale | 47 / 57 / 68 | **35 / 45 / 54** |
| Perfetto (solo 4 teste) | 190 | **103** |

Ogni posizione offre più mosse, ma le partite tra giocatori forti sono così brevi che l'albero si riduce di circa 40 ordini di grandezza
a 4 teste, e il gioco perfetto passa da 190 a 103. Solo Greedy, che gioca partite lunghe, produce alberi più grandi di oggi.

# 5. Regolamento (E)

**Regole nuove:** la Caccia e le sue due rotazioni, con il divieto di ruotare due volte l'animale cacciato. Nessuna regola sparisce.

**Effetto sulla complessità del regolamento.** Il regolamento si allunga di un paragrafo e il giocatore deve valutare molte più mosse: la
Caccia moltiplica le combinazioni, da circa 10 a 16 mosse per posizione a 4 teste e oltre 20 a 5 teste. In compenso Sonno e Rabbia, che
restano nel regolamento, non servono più a chi gioca bene: è complessità senza effetto sul gioco, il contrario di ciò che si cerca
semplificando.

# 6. Bilancio

| Aspetto | Regole attuali | Caccia 1 | Giudizio |
|---|---|---|---|
| Semplicità delle regole | 2 Magie | 3 Magie, una con due rotazioni | ↓ (E) |
| Ruolo di Sonno e Rabbia | decisivi a gioco perfetto | **inutili** con gioco perfetto e tra programmi | ↓↓ (A, C) |
| Durata di una Luna perfetta (4 teste) | 101 mezzi turni | **13** | ↓↓ (A) |
| Ricchezza della Luna (posizioni, una sola mossa vincente) | 1,27 milioni, 19,6% | 5,92 milioni, 16,7% | ↑ (A) |
| Peso dell'apertura | importante | **decisiva**: chi chiude l'apertura perde sempre con 2–3 Magie | ↓ (A) |
| Vantaggio di chi inizia tra giocatori forti | 56,5% (ε = 5%) | **66%**, Scintilla 73% | ↓ (C) |
| Rimonte con gioco perfetto (4 teste) | possibili con più Magie | **impossibili** | ↓ (A) |
| Rimonte tra programmi | 9–36% | 29–51% | ↑ ma per errori in apertura (C) |
| Margine per l'errore (Casuale, 4 teste) | 29 | 33 | ≈ (C) |
| Lunghezza della scala di forza (4 teste) | 3.350 Elo | 2.964 | ↓ (C) |
| Costo di un bot di ricerca | basso | 70–230 volte più alto | ↓ (C) |

# 7. Giudizio

La Caccia 1 cambia il gioco più di tutte le varianti misurate finora, e in peggio. Due rotazioni in una mossa bastano quasi sempre a
completare il totem: chi ha una Caccia e la prima mossa dopo l'apertura vince, e la Luna si chiude in una decina di mosse. Sonno e Rabbia,
che oggi sono il cuore tattico del gioco, diventano superflui; con gioco perfetto anche il Volo serve solo a Magie finite. Tra giocatori
forti torna un vantaggio netto per chi inizia, e chi perde la prima Luna non ha modo di rimontare.

Indicazioni, da verificare con persone:

- **Non adottare la Caccia 1 così com'è.**
- Se interessa una Magia di movimento, le leve per indebolirla sono: vietare che la Caccia completi il totem (la vittoria arriva solo
  alla mossa successiva); limitare la seconda rotazione a un solo scatto; contarla come due Magie; oppure consentirla una sola volta per
  partita. **Nessuna di queste è stata misurata.**
- La **Caccia 2** (due rotazioni dello stesso gruppo) è la prossima misura; ci si può aspettare un effetto simile ma più debole, perché
  non permette di sistemare due gruppi diversi.

# Appendice — Tabelle complete della variante

Generate dagli stessi script del rapporto principale (`MAKOKA_SET=variante_caccia1`). I valori delle regole attuali sono nel rapporto
principale (§7–11) e, per il restricted play con AB4, in `simulations/riferimento_ab4/`.

## Vantaggio di chi inizia, Tre Lune

{{tab_selfplay}}

## Scintilla

{{tab_scintilla}}

## Scala tra agenti

{{tab_ladder}}

## Rating di Bradley–Terry

{{tab_bt}}

## Profondità di calcolo

{{tab_depth}}

## Restricted play

{{tab_restricted}}

## Errori decisivi (4 teste)

{{tab_errori}}

## Scelte lungo le partite (4 teste)

{{tab_scelte}}

## Aperture

{{tab_aperture}}

## Albero di gioco per partita intera

{{tab_albero_partita}}

## Costo degli agenti

{{tab_costo}}
