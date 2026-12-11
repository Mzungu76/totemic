---
title: "MAKOKA — Magia Caccia, variante 1 «ruota e poi un altro»"
subtitle: "Confronto con le regole del 07/12/2026: calcolo esatto e 28.500 partite simulate"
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

| Teste | Agente | Partite distinte | Vince chi inizia % | IC 95% | p (test binomiale) | 1ª Luna vinta da chi la inizia % | Lune 2–3 vinte da chi le inizia (perdente della precedente) %, IC 95% | Partite alla 3ª Luna % | Rimonte (perde la 1ª Luna, vince) % | Mezzi turni |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | Casuale | 400 | 52,8 | 47,9–57,6 | 0,294 | 50,0 | 51,2 (47,2–55,1) | 52 | 26 | 33 |
| 4 | Greedy | 400 | 50,5 | 45,6–55,4 | 0,881 | 48,0 | 50,6 (46,8–54,5) | 59 | 38 | 64 |
| 4 | Tattico (AB3) | 400 | 50,0 | 45,1–54,9 | 1,000 | 55,8 | 60,9 (57,2–64,6) | 64 | 29 | 21 |
| 4 | MCTS 1000 | 200 | 48,5 | 41,7–55,4 | 0,724 | 50,5 | 51,1 (45,6–56,7) | 55 | 30 | 27 |
| 4 | MCTS 5000 | 100 | 47,0 | 37,5–56,7 | 0,617 | 52,0 | 57,9 (50,3–65,2) | 64 | 33 | 24 |
| 4 | AB4 | 200 | 47,5 | 40,7–54,4 | 0,525 | 48,5 | 52,8 (47,3–58,3) | 59 | 34 | 27 |
| 4 | AB6 | 100 | 52,0 | 42,3–61,5 | 0,764 | 50,0 | 55,2 (47,5–62,6) | 63 | 36 | 28 |
| 4 | Perfetto ε=20% | 100 | 60,0 | 50,2–69,1 | 0,057 | 62,0 | 42,0 (34,1–50,4) | 38 | 18 | 47 |
| 4 | Perfetto ε=5% | 100 | 66,0 | 56,3–74,5 | 0,002 | 71,0 | 44,5 (36,5–52,9) | 37 | 13 | 61 |
| 4 | Perfetto | 100 | 100,0 | 96,3–100,0 | < 0,001 | 100,0 | 54,0 (45,7–62,1) | 37 | 0 | 83 |
| 5 | Casuale | 400 | 50,2 | 45,4–55,1 | 0,960 | 46,2 | 50,7 (46,7–54,6) | 51 | 26 | 40 |
| 5 | Greedy | 400 | 54,0 | 49,1–58,8 | 0,121 | 50,0 | 50,6 (46,6–54,5) | 56 | 34 | 70 |
| 5 | Tattico (AB3) | 400 | 50,7 | 45,9–55,6 | 0,803 | 45,5 | 57,9 (54,1–61,6) | 65 | 35 | 26 |
| 5 | MCTS 1000 | 200 | 48,5 | 41,7–55,4 | 0,724 | 51,5 | 58,5 (53,0–63,7) | 62 | 30 | 35 |
| 5 | MCTS 5000 | 100 | 55,0 | 45,2–64,4 | 0,368 | 49,0 | 55,4 (47,8–62,8) | 66 | 40 | 32 |
| 5 | AB4 | 200 | 44,5 | 37,8–51,4 | 0,137 | 46,5 | 54,5 (49,2–59,8) | 65 | 40 | 38 |
| 5 | AB6 | 100 | 47,0 | 37,5–56,7 | 0,617 | 51,0 | 64,4 (57,0–71,1) | 74 | 36 | 34 |
| 6 | Casuale | 400 | 47,0 | 42,2–51,9 | 0,250 | 51,0 | 52,4 (48,4–56,4) | 51 | 22 | 46 |
| 6 | Greedy | 400 | 50,7 | 45,9–55,6 | 0,803 | 49,2 | 46,3 (42,3–50,2) | 54 | 36 | 77 |
| 6 | Tattico (AB3) | 400 | 50,2 | 45,4–55,1 | 0,960 | 49,8 | 59,5 (55,7–63,1) | 66 | 34 | 31 |
| 6 | MCTS 1000 | 200 | 54,5 | 47,6–61,3 | 0,229 | 50,0 | 56,4 (50,9–61,7) | 60 | 31 | 44 |
| 6 | MCTS 5000 | 100 | 49,0 | 39,4–58,7 | 0,920 | 52,0 | 46,8 (39,1–54,6) | 56 | 39 | 39 |
| 6 | AB4 | 200 | 50,0 | 43,1–56,9 | 1,000 | 53,0 | 58,6 (53,4–63,6) | 78 | 51 | 58 |
| 6 | AB6 | 50 | 52,0 | 38,5–65,2 | 0,888 | 54,0 | 62,6 (52,4–71,9) | 82 | 50 | 43 |


## Scintilla

| Teste | Agente | Partite distinte | Vince chi inizia % | IC 95% | p (test binomiale) | Mezzi turni | Chi chiude l'apertura vince % |
|---|---|---|---|---|---|---|---|
| 4 | Casuale | 400 | 49,2 | 44,4–54,1 | 0,803 | 14 | 50 |
| 4 | Greedy | 400 | 49,0 | 44,1–53,9 | 0,726 | 27 | 48 |
| 4 | AB4 | 200 | 45,0 | 38,3–51,9 | 0,179 | 10 | 0 |
| 4 | AB6 | 100 | 54,0 | 44,3–63,4 | 0,484 | 11 | 0 |
| 4 | Perfetto ε=5% | 100 | 73,0 | 63,6–80,7 | < 0,001 | 16 | 9 |
| 4 | Perfetto | 100 | 100,0 | 96,3–100,0 | < 0,001 | 19 | 0 |
| 5 | Casuale | 400 | 49,0 | 44,1–53,9 | 0,726 | 17 | 51 |
| 5 | Greedy | 400 | 43,0 | 38,2–47,9 | 0,006 | 30 | 47 |
| 5 | AB4 | 200 | 49,0 | 42,2–55,9 | 0,832 | 15 | 6 |
| 5 | AB6 | 100 | 44,0 | 34,7–53,8 | 0,271 | 13 | 0 |
| 6 | Casuale | 400 | 49,2 | 44,4–54,1 | 0,803 | 19 | 48 |
| 6 | Greedy | 400 | 51,7 | 46,9–56,6 | 0,516 | 33 | 47 |
| 6 | AB4 | 200 | 49,0 | 42,2–55,9 | 0,832 | 23 | 20 |
| 6 | AB6 | 50 | 46,0 | 33,0–59,6 | 0,672 | 15 | 0 |


## Scala tra agenti

| Teste | Agente A | Agente B | Partite | Punteggio di A % | IC 95% | p |
|---|---|---|---|---|---|---|
| 4 | Casuale | Greedy | 100 | 0,0 | 0,0–3,7 | < 0,001 |
| 4 | Casuale | MCTS 1000 | 100 | 0,0 | 0,0–3,7 | < 0,001 |
| 4 | Greedy | Tattico (AB3) | 100 | 0,0 | 0,0–3,7 | < 0,001 |
| 4 | Greedy | MCTS 1000 | 100 | 34,0 | 25,5–43,7 | 0,002 |
| 4 | Tattico (AB3) | MCTS 1000 | 100 | 83,0 | 74,5–89,1 | < 0,001 |
| 4 | Tattico (AB3) | AB4 | 100 | 9,0 | 4,8–16,2 | < 0,001 |
| 4 | Tattico (AB3) | AB6 | 100 | 0,0 | 0,0–3,7 | < 0,001 |
| 4 | MCTS 1000 | MCTS 5000 | 100 | 26,0 | 18,4–35,4 | < 0,001 |
| 4 | MCTS 1000 | AB4 | 100 | 4,0 | 1,6–9,8 | < 0,001 |
| 4 | MCTS 5000 | AB4 | 100 | 12,0 | 7,0–19,8 | < 0,001 |
| 4 | MCTS 5000 | AB6 | 100 | 0,0 | 0,0–3,7 | < 0,001 |
| 4 | AB4 | AB6 | 100 | 7,0 | 3,4–13,7 | < 0,001 |
| 4 | Perfetto ε=20% | AB4 | 100 | 23,0 | 15,8–32,2 | < 0,001 |
| 4 | Perfetto ε=20% | AB6 | 100 | 16,0 | 10,1–24,4 | < 0,001 |
| 4 | Perfetto ε=5% | AB6 | 100 | 64,0 | 54,2–72,7 | 0,007 |
| 4 | Perfetto ε=5% | Perfetto ε=20% | 100 | 78,0 | 68,9–85,0 | < 0,001 |
| 4 | Perfetto | AB6 | 100 | 100,0 | 96,3–100,0 | < 0,001 |
| 4 | Perfetto | Perfetto ε=20% | 100 | 97,0 | 91,5–99,0 | < 0,001 |
| 4 | Perfetto | Perfetto ε=5% | 100 | 75,0 | 65,7–82,5 | < 0,001 |
| 5 | Casuale | Greedy | 100 | 0,0 | 0,0–3,7 | < 0,001 |
| 5 | Casuale | MCTS 1000 | 100 | 0,0 | 0,0–3,7 | < 0,001 |
| 5 | Greedy | Tattico (AB3) | 100 | 0,0 | 0,0–3,7 | < 0,001 |
| 5 | Greedy | MCTS 1000 | 100 | 53,0 | 43,3–62,5 | 0,617 |
| 5 | Tattico (AB3) | MCTS 1000 | 100 | 84,0 | 75,6–89,9 | < 0,001 |
| 5 | Tattico (AB3) | AB4 | 100 | 12,0 | 7,0–19,8 | < 0,001 |
| 5 | Tattico (AB3) | AB6 | 100 | 1,0 | 0,2–5,4 | < 0,001 |
| 5 | MCTS 1000 | MCTS 5000 | 100 | 21,0 | 14,2–30,0 | < 0,001 |
| 5 | MCTS 1000 | AB4 | 100 | 1,0 | 0,2–5,4 | < 0,001 |
| 5 | MCTS 5000 | AB4 | 100 | 5,0 | 2,2–11,2 | < 0,001 |
| 5 | MCTS 5000 | AB6 | 100 | 1,0 | 0,2–5,4 | < 0,001 |
| 5 | AB4 | AB6 | 100 | 5,0 | 2,2–11,2 | < 0,001 |
| 6 | Casuale | Greedy | 100 | 0,0 | 0,0–3,7 | < 0,001 |
| 6 | Casuale | MCTS 1000 | 100 | 0,0 | 0,0–3,7 | < 0,001 |
| 6 | Greedy | Tattico (AB3) | 100 | 0,0 | 0,0–3,7 | < 0,001 |
| 6 | Greedy | MCTS 1000 | 100 | 71,0 | 61,5–79,0 | < 0,001 |
| 6 | Tattico (AB3) | MCTS 1000 | 100 | 88,0 | 80,2–93,0 | < 0,001 |
| 6 | Tattico (AB3) | AB4 | 100 | 16,0 | 10,1–24,4 | < 0,001 |
| 6 | Tattico (AB3) | AB6 | 100 | 6,0 | 2,8–12,5 | < 0,001 |
| 6 | MCTS 1000 | MCTS 5000 | 100 | 26,0 | 18,4–35,4 | < 0,001 |
| 6 | MCTS 1000 | AB4 | 100 | 3,0 | 1,0–8,5 | < 0,001 |
| 6 | MCTS 5000 | AB4 | 100 | 3,0 | 1,0–8,5 | < 0,001 |
| 6 | MCTS 5000 | AB6 | 100 | 1,0 | 0,2–5,4 | < 0,001 |
| 6 | AB4 | AB6 | 100 | 23,0 | 15,8–32,2 | < 0,001 |


## Rating di Bradley–Terry

| Teste | Agente | Elo (Casuale = 0) | IC 95% bootstrap |
|---|---|---|---|
| 4 | Casuale | 0 | 0–0 |
| 4 | Greedy | 1.514 | 1.494–1.536 |
| 4 | Tattico (AB3) | 1.979 | 1.918–2.053 |
| 4 | MCTS 1000 | 1.683 | 1.639–1.728 |
| 4 | MCTS 5000 | 1.895 | 1.808–1.983 |
| 4 | AB4 | 2.342 | 2.270–2.451 |
| 4 | AB6 | 2.594 | 2.519–2.688 |
| 4 | Perfetto ε=20% | 2.269 | 2.183–2.378 |
| 4 | Perfetto ε=5% | 2.669 | 2.580–2.784 |
| 4 | Perfetto | 2.964 | 2.867–3.106 |
| 5 | Casuale | 0 | 0–0 |
| 5 | Greedy | 1.640 | 1.615–1.675 |
| 5 | Tattico (AB3) | 2.078 | 2.029–2.153 |
| 5 | MCTS 1000 | 1.671 | 1.637–1.708 |
| 5 | MCTS 5000 | 1.908 | 1.836–1.983 |
| 5 | AB4 | 2.418 | 2.348–2.524 |
| 5 | AB6 | 2.901 | 2.766–3.140 |
| 6 | Casuale | 0 | 0–0 |
| 6 | Greedy | 1.709 | 1.678–1.754 |
| 6 | Tattico (AB3) | 2.124 | 2.047–2.210 |
| 6 | MCTS 1000 | 1.620 | 1.599–1.644 |
| 6 | MCTS 5000 | 1.800 | 1.734–1.866 |
| 6 | AB4 | 2.392 | 2.310–2.500 |
| 6 | AB6 | 2.601 | 2.494–2.734 |

Vantaggio di chi inizia stimato nel modello: 4 teste 21 Elo (IC 12…32); 5 teste 8 Elo (IC -5…26); 6 teste 1 Elo (IC -13…14).


## Profondità di calcolo

| Teste | Confronto | Partite | Vince il più profondo % | IC 95% | ms per mossa (più profondo) | nodi per mossa (più profondo) |
|---|---|---|---|---|---|---|
| 4 | AB2 contro AB1 | 100 | 100,0 | 96,3–100,0 | 0,53 | 633 |
| 4 | AB3 contro AB2 | 100 | 100,0 | 96,3–100,0 | 1,64 | 2.043 |
| 4 | AB4 contro AB3 | 100 | 99,0 | 94,6–99,8 | 9,40 | 16.686 |
| 4 | AB5 contro AB4 | 100 | 70,0 | 60,4–78,1 | 30,85 | 44.856 |
| 4 | AB6 contro AB5 | 100 | 92,0 | 85,0–95,9 | 163,79 | 256.045 |
| 5 | AB2 contro AB1 | 100 | 100,0 | 96,3–100,0 | 1,20 | 979 |
| 5 | AB3 contro AB2 | 100 | 100,0 | 96,3–100,0 | 3,41 | 3.221 |
| 5 | AB4 contro AB3 | 100 | 91,0 | 83,8–95,2 | 23,67 | 37.257 |
| 5 | AB5 contro AB4 | 100 | 74,0 | 64,6–81,6 | 102,88 | 118.117 |
| 5 | AB6 contro AB5 | 100 | 93,0 | 86,3–96,6 | 562,55 | 758.780 |
| 6 | AB2 contro AB1 | 100 | 100,0 | 96,3–100,0 | 3,17 | 1.500 |
| 6 | AB3 contro AB2 | 100 | 100,0 | 96,3–100,0 | 10,30 | 5.577 |
| 6 | AB4 contro AB3 | 100 | 89,0 | 81,4–93,7 | 80,42 | 90.870 |
| 6 | AB5 contro AB4 | 100 | 55,0 | 45,2–64,4 | 349,96 | 265.786 |
| 6 | AB6 contro AB5 | 100 | 86,0 | 77,9–91,5 | 2.286,92 | 2.168.264 |


## Restricted play

| Teste | Agente ristretto (contro AB4 completo) | Partite | Punteggio del ristretto % | IC 95% | p | Mezzi turni |
|---|---|---|---|---|---|---|
| 4 | AB4 senza Volo | 200 | 49,0 | 42,2–55,9 | 0,832 | 27 |
| 4 | AB4 senza Magie | 200 | 1,0 | 0,3–3,6 | < 0,001 | 23 |
| 4 | AB4 senza Sonno | 200 | 50,5 | 43,6–57,4 | 0,944 | 27 |
| 4 | AB4 senza Rabbia | 200 | 47,5 | 40,7–54,4 | 0,525 | 27 |
| 4 | AB4 senza Caccia | 200 | 8,5 | 5,4–13,2 | < 0,001 | 42 |
| 4 | AB4 solo rotazioni | 200 | 1,5 | 0,5–4,3 | < 0,001 | 23 |
| 4 | AB4 rotazioni di 1 scatto | 200 | 0,0 | 0,0–1,9 | < 0,001 | 32 |
| 4 | AB4 rotazioni ≤ 2 scatti | 200 | 3,0 | 1,4–6,4 | < 0,001 | 34 |
| 5 | AB4 senza Volo | 200 | 44,0 | 37,3–50,9 | 0,104 | 37 |
| 5 | AB4 senza Magie | 200 | 4,0 | 2,0–7,7 | < 0,001 | 36 |
| 5 | AB4 senza Sonno | 200 | 51,5 | 44,6–58,3 | 0,724 | 39 |
| 5 | AB4 senza Rabbia | 200 | 50,0 | 43,1–56,9 | 1,000 | 38 |
| 5 | AB4 senza Caccia | 200 | 15,5 | 11,1–21,2 | < 0,001 | 52 |
| 5 | AB4 solo rotazioni | 200 | 2,5 | 1,1–5,7 | < 0,001 | 31 |
| 5 | AB4 rotazioni di 1 scatto | 200 | 0,0 | 0,0–1,9 | < 0,001 | 41 |
| 5 | AB4 rotazioni ≤ 2 scatti | 200 | 10,5 | 7,0–15,5 | < 0,001 | 47 |
| 6 | AB4 senza Volo | 100 | 42,0 | 32,8–51,8 | 0,133 | 55 |
| 6 | AB4 senza Magie | 100 | 8,0 | 4,1–15,0 | < 0,001 | 55 |
| 6 | AB4 senza Sonno | 100 | 47,0 | 37,5–56,7 | 0,617 | 60 |
| 6 | AB4 senza Rabbia | 100 | 49,0 | 39,4–58,7 | 0,920 | 57 |
| 6 | AB4 senza Caccia | 100 | 20,0 | 13,3–28,9 | < 0,001 | 68 |
| 6 | AB4 solo rotazioni | 100 | 11,0 | 6,3–18,6 | < 0,001 | 51 |
| 6 | AB4 rotazioni di 1 scatto | 100 | 0,0 | 0,0–3,7 | < 0,001 | 59 |
| 6 | AB4 rotazioni ≤ 2 scatti | 100 | 11,0 | 6,3–18,6 | < 0,001 | 67 |


## Errori decisivi (4 teste)

| Agente | Mosse giudicate | Errori decisivi | Errori ogni 100 mosse | di cui in apertura % |
|---|---|---|---|---|
| Casuale | 13302 | 4357 | 32,8 | 50 |
| Greedy | 25552 | 11032 | 43,2 | 20 |
| Tattico (AB3) | 8466 | 2440 | 28,8 | 100 |
| MCTS 1000 | 5349 | 1267 | 23,7 | 84 |
| MCTS 5000 | 2443 | 581 | 23,8 | 88 |
| AB1 | 0 | 0 | — | — |
| AB2 | 0 | 0 | — | — |
| AB3 | 0 | 0 | — | — |
| AB4 | 6887 | 1263 | 18,3 | 100 |
| AB5 | 0 | 0 | — | — |
| AB6 | 7547 | 641 | 8,5 | 99 |
| Perfetto ε=20% | 12233 | 524 | 4,3 | 64 |
| Perfetto ε=5% | 13507 | 168 | 1,2 | 54 |
| Perfetto | 15725 | 0 | 0,0 | — |


## Scelte lungo le partite (4 teste)

| Partite di | Fase | Posizioni | Mosse legali (media) | Chi muove vince % | Mosse vincenti (media, se vince) | Una sola mossa vincente % | Al più 2 % |
|---|---|---|---|---|---|---|---|
| Casuale | apertura | 2599 | 14,0 | 70 | 5,5 | 29 | 46 |
| Casuale | gioco | 4105 | 19,7 | 67 | 12,0 | 28 | 38 |
| Greedy | apertura | 2742 | 13,9 | 69 | 5,6 | 31 | 45 |
| Greedy | gioco | 9854 | 42,3 | 74 | 30,7 | 7 | 11 |
| AB6 | apertura | 4161 | 12,5 | 61 | 4,6 | 39 | 53 |
| AB6 | gioco | 1771 | 35,0 | 59 | 26,0 | 3 | 10 |
| Perfetto | apertura | 3939 | 12,2 | 50 | 5,4 | 42 | 55 |
| Perfetto | gioco | 11867 | 38,1 | 51 | 5,5 | 38 | 46 |


## Aperture

| Teste | Agente | Partite | Prime mosse diverse | Entropia prima mossa (bit) | Massimo possibile (bit) | Coppie di mosse diverse | Entropia prime due (bit) | Prima mossa più frequente |
|---|---|---|---|---|---|---|---|---|
| 4 | Casuale | 400 | 20 | 4,27 | 4,32 | 232 | 7,68 | 1+3 (7%) |
| 4 | Greedy | 400 | 20 | 4,27 | 4,32 | 232 | 7,68 | 1+3 (7%) |
| 4 | Tattico (AB3) | 400 | 20 | 4,28 | 4,32 | 229 | 7,65 | 1+3 (7%) |
| 4 | MCTS 1000 | 200 | 20 | 4,25 | 4,32 | 156 | 7,19 | 0+5 (9%) |
| 4 | MCTS 5000 | 100 | 19 | 4,19 | 4,32 | 88 | 6,39 | 2+2 (9%) |
| 4 | AB4 | 200 | 20 | 4,23 | 4,32 | 154 | 7,15 | 1+3 (9%) |
| 4 | AB6 | 100 | 20 | 4,20 | 4,32 | 89 | 6,40 | 0+2 (9%) |
| 4 | Perfetto ε=20% | 100 | 15 | 2,82 | 4,32 | 33 | 3,99 | 0+5 (28%) |
| 4 | Perfetto ε=5% | 100 | 7 | 2,15 | 4,32 | 16 | 3,01 | 0+5 (31%) |
| 4 | Perfetto | 100 | 4 | 1,99 | 4,32 | 8 | 2,76 | 3+5 (30%) |
| 5 | Casuale | 400 | 25 | 4,59 | 4,64 | 293 | 8,08 | 2+3 (6%) |
| 5 | Greedy | 400 | 25 | 4,59 | 4,64 | 293 | 8,08 | 2+3 (6%) |
| 5 | Tattico (AB3) | 400 | 25 | 4,61 | 4,64 | 281 | 8,00 | 2+4 (5%) |
| 5 | MCTS 1000 | 200 | 25 | 4,56 | 4,64 | 170 | 7,34 | 2+3 (7%) |
| 5 | MCTS 5000 | 100 | 25 | 4,44 | 4,64 | 91 | 6,44 | 3+3 (9%) |
| 5 | AB4 | 200 | 25 | 4,56 | 4,64 | 167 | 7,30 | 1+5 (6%) |
| 5 | AB6 | 100 | 23 | 4,34 | 4,64 | 92 | 6,47 | 4+5 (8%) |
| 6 | Casuale | 400 | 30 | 4,84 | 4,91 | 307 | 8,15 | 2+2 (6%) |
| 6 | Greedy | 400 | 30 | 4,84 | 4,91 | 307 | 8,15 | 2+2 (6%) |
| 6 | Tattico (AB3) | 400 | 30 | 4,87 | 4,91 | 321 | 8,24 | 3+4 (5%) |
| 6 | MCTS 1000 | 200 | 30 | 4,85 | 4,91 | 185 | 7,49 | 0+2 (5%) |
| 6 | MCTS 5000 | 100 | 30 | 4,69 | 4,91 | 96 | 6,56 | 5+3 (8%) |
| 6 | AB4 | 200 | 30 | 4,84 | 4,91 | 179 | 7,43 | 3+4 (6%) |
| 6 | AB6 | 50 | 20 | 4,16 | 4,91 | 49 | 5,60 | 4+4 (10%) |


## Albero di gioco per partita intera

| Modalità | Teste | Partite di | Partite | Mezzi turni per partita | Mosse legali medie | log10 per Luna (media) | log10 partita (media) | mediana | 90° percentile |
|---|---|---|---|---|---|---|---|---|---|
| Tre Lune | 4 | Casuale | 400 | 33 | 18,6 | 14 | 35 | 35 | 47 |
| Tre Lune | 4 | Greedy | 400 | 64 | 35,5 | 34 | 88 | 86 | 123 |
| Tre Lune | 4 | Tattico (AB3) | 400 | 21 | 20,9 | 9 | 25 | 26 | 31 |
| Tre Lune | 4 | MCTS 1000 | 200 | 27 | 21,2 | 12 | 30 | 30 | 40 |
| Tre Lune | 4 | MCTS 5000 | 100 | 24 | 21,3 | 11 | 28 | 29 | 35 |
| Tre Lune | 4 | AB4 | 200 | 27 | 16,1 | 11 | 29 | 31 | 37 |
| Tre Lune | 4 | AB6 | 100 | 28 | 18,3 | 12 | 32 | 34 | 39 |
| Tre Lune | 4 | Perfetto ε=20% | 100 | 47 | 18,2 | 21 | 49 | 46 | 71 |
| Tre Lune | 4 | Perfetto ε=5% | 100 | 61 | 21,3 | 29 | 68 | 58 | 115 |
| Tre Lune | 4 | Perfetto | 100 | 83 | 27,1 | 43 | 103 | 63 | 192 |
| Tre Lune | 5 | Casuale | 400 | 40 | 23,3 | 18 | 45 | 45 | 59 |
| Tre Lune | 5 | Greedy | 400 | 70 | 44,0 | 39 | 101 | 99 | 142 |
| Tre Lune | 5 | Tattico (AB3) | 400 | 26 | 27,2 | 12 | 32 | 35 | 41 |
| Tre Lune | 5 | MCTS 1000 | 200 | 35 | 25,5 | 16 | 41 | 40 | 54 |
| Tre Lune | 5 | MCTS 5000 | 100 | 32 | 24,8 | 14 | 38 | 39 | 49 |
| Tre Lune | 5 | AB4 | 200 | 38 | 29,5 | 18 | 49 | 42 | 88 |
| Tre Lune | 5 | AB6 | 100 | 34 | 23,6 | 15 | 40 | 42 | 48 |
| Tre Lune | 6 | Casuale | 400 | 46 | 27,8 | 22 | 54 | 54 | 71 |
| Tre Lune | 6 | Greedy | 400 | 77 | 54,4 | 46 | 117 | 114 | 160 |
| Tre Lune | 6 | Tattico (AB3) | 400 | 31 | 37,1 | 16 | 42 | 44 | 53 |
| Tre Lune | 6 | MCTS 1000 | 200 | 44 | 29,9 | 20 | 53 | 52 | 71 |
| Tre Lune | 6 | MCTS 5000 | 100 | 39 | 26,8 | 19 | 48 | 48 | 63 |
| Tre Lune | 6 | AB4 | 200 | 58 | 57,8 | 31 | 87 | 88 | 137 |
| Tre Lune | 6 | AB6 | 50 | 43 | 30,5 | 19 | 54 | 54 | 64 |
| Scintilla | 4 | Casuale | 400 | 14 | 19,6 | 15 | 15 | 14 | 20 |
| Scintilla | 4 | Greedy | 400 | 27 | 36,1 | 37 | 37 | 35 | 59 |
| Scintilla | 4 | AB4 | 200 | 10 | 15,9 | 11 | 11 | 11 | 13 |
| Scintilla | 4 | AB6 | 100 | 11 | 18,8 | 12 | 12 | 12 | 14 |
| Scintilla | 4 | Perfetto ε=5% | 100 | 16 | 15,6 | 17 | 17 | 16 | 19 |
| Scintilla | 4 | Perfetto | 100 | 19 | 14,2 | 19 | 19 | 18 | 19 |
| Scintilla | 5 | Casuale | 400 | 17 | 25,1 | 19 | 19 | 18 | 27 |
| Scintilla | 5 | Greedy | 400 | 30 | 44,8 | 43 | 43 | 41 | 67 |
| Scintilla | 5 | AB4 | 200 | 15 | 27,1 | 18 | 18 | 14 | 35 |
| Scintilla | 5 | AB6 | 100 | 13 | 21,3 | 15 | 15 | 15 | 17 |
| Scintilla | 6 | Casuale | 400 | 19 | 31,1 | 24 | 24 | 23 | 32 |
| Scintilla | 6 | Greedy | 400 | 33 | 55,5 | 51 | 51 | 46 | 85 |
| Scintilla | 6 | AB4 | 200 | 23 | 52,2 | 35 | 35 | 19 | 76 |
| Scintilla | 6 | AB6 | 50 | 15 | 25,4 | 18 | 18 | 18 | 21 |


## Costo degli agenti

| Teste | Agente | ms per mossa (circa) | nodi per mossa (circa) |
|---|---|---|---|
| 4 | Casuale | 0,001 | 19 |
| 4 | Greedy | 0,401 | 35 |
| 4 | Tattico (AB3) | 1,243 | 1.488 |
| 4 | MCTS 1000 | 9,220 | 6.268 |
| 4 | MCTS 5000 | 40,626 | 29.078 |
| 4 | AB4 | 6,867 | 10.656 |
| 4 | AB6 | 146,750 | 222.190 |
| 4 | Perfetto ε=20% | 0,028 | 20 |
| 4 | Perfetto ε=5% | 0,025 | 22 |
| 4 | Perfetto | 0,027 | 28 |
| 5 | Casuale | 0,001 | 24 |
| 5 | Greedy | 0,685 | 43 |
| 5 | Tattico (AB3) | 2,532 | 2.414 |
| 5 | MCTS 1000 | 12,530 | 7.836 |
| 5 | MCTS 5000 | 64,244 | 37.448 |
| 5 | AB4 | 22,945 | 35.461 |
| 5 | AB6 | 595,534 | 784.715 |
| 6 | Casuale | 0,001 | 28 |
| 6 | Greedy | 1,501 | 53 |
| 6 | Tattico (AB3) | 6,524 | 4.453 |
| 6 | MCTS 1000 | 18,452 | 9.039 |
| 6 | MCTS 5000 | 104,718 | 45.518 |
| 6 | AB4 | 87,860 | 102.879 |
| 6 | AB6 | 2.066,374 | 2.061.407 |

