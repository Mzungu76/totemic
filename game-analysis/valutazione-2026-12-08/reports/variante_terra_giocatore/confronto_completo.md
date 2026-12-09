---
title: "MAKOKA — Variante «una volta per giocatore»"
subtitle: "Confronto con le regole del 07/12/2026 e con le tre varianti già misurate: calcolo esatto e 46.400 partite simulate"
date: "9 dicembre 2026"
---

# Sintesi

La variante «una volta per giocatore» è la variante «terra» con un limite diverso. Non ci sono Magie: Sonno e Rabbia sono capacità degli
animali di terra. Cade il limite condiviso «ogni animale una volta per Luna, chiunque lo usi»: **in ogni Luna ciascun giocatore può
addormentare oppure arrabbiare ciascun animale di terra una volta**, quindi ogni animale si usa al massimo 2 volte per Luna, una per
giocatore. Ogni Luna riparte con tutti gli animali. È stata misurata con lo stesso motore, gli stessi agenti, gli stessi semi e lo stesso
numero di partite degli altri quattro regolamenti. **Non è stata implementata nell'app.** Classi di affidabilità come nel rapporto
principale (A dimostrato, B probabile, C indizio, D ipotesi, E parere).

**Risultato principale.** È il regolamento che rende la **singola Luna** più ricca dei cinque misurati, ma non aggiunge strategia tra le Lune.

1. **Sonno e Rabbia diventano il cuore del gioco** (C). Sono le capacità più usate dei cinque regolamenti (8,5, 12,9 e 17,4 usi per
   partita tra AB6 a 4, 5 e 6 teste; oggi circa 6). Un agente che rinuncia a entrambi vince il 3%, 2% e 0% delle partite: come oggi,
   e molto meno che nella variante «terra» (29–40%).
2. **Il gioco è meno tagliente** (A). Nella Luna a 4 teste le posizioni vinte con una sola mossa vincente sono il 18%, contro il 46% della
   variante «terra» e il 20% di oggi. A 5 teste sono il 10,5% (40% nella variante «terra»).
3. **Il margine per l'errore è come oggi** (C). A 4 teste il giocatore casuale fa 29 errori decisivi ogni 100 mosse (29 oggi, 40 nella
   variante «terra»), e la scala di forza è lunga quasi come oggi (3.195 Elo dal Casuale al Perfetto, oggi 3.350).
4. **A 5 teste, con gioco perfetto, vince chi risponde** (A). È l'unico caso tra le 15 combinazioni di regolamento e altezza misurate.
   Nessuna delle 25 prime mosse vince, nella Scintilla e nella Tre Lune. Tra programmi imperfetti non si vede (chi inizia vince il 41–54%).
5. **L'albero di gioco è il più grande dei cinque regolamenti** (C), soprattutto a 5 e 6 teste: le partite tra programmi forti sono le più
   lunghe e ogni posizione offre più mosse.

**Cosa costa.**

- **Nessuna strategia tra le Lune** (A). Come nella variante «terra», le Lune sono indipendenti. Con gioco perfetto chi perde la prima Luna
  non può più vincere la partita. Tra programmi le rimonte restano al livello della variante «terra» (20–33%), sotto la variante
  «una volta a partita» (30–44%).
- **Più cose da ricordare** (E). Ogni giocatore deve sapere quali animali ha già usato nella Luna in corso: 2, 3 o 4 segnalini a testa,
  da azzerare a ogni Luna.
- **Il calcolo completo della Scintilla a 6 teste non entra in 13 GB di memoria.** È noto solo l'esito: vince chi inizia.

**In sintesi.** Come regola per **una Luna** questa variante supera la variante «terra» su quasi tutto e si avvicina alle regole attuali
senza Magie da contare. Per la **Tre Lune** resta preferibile la variante «una volta a partita», che conserva la decisione tra le Lune (§7).

# 1. I cinque regolamenti

| Elemento | Regole attuali | Variante «terra» | Via intermedia | Una volta a partita | **Una volta per giocatore** |
|---|---|---|---|---|---|
| Su quali animali Sonno e Rabbia | qualsiasi testa | solo di terra | solo di terra | solo di terra | **solo di terra** |
| Risorsa del giocatore | 3 Magie per partita | nessuna | 3 Magie per partita | ogni animale di terra una volta per partita | **ogni animale di terra una volta per Luna** |
| Limite condiviso per Luna | ogni animale una volta, chiunque lo usi | uguale | uguale | uguale | **nessuno: al massimo 2 usi per animale, uno per giocatore** |
| Spareggio sull'1-1 | +1 Magia, fino a 3 | niente | +1 Magia, fino a 3 | niente | **niente (ogni Luna riparte da capo)** |
| Effetti di Sonno e Rabbia, Volo | regolamento del 07/12/2026 | identici | identici | identici | **identici** |

Animali di terra: Lupo e Puma a 4 teste, più Bisonte a 5, più Orso a 6. Restano le regole di oggi: Sonno e Rabbia si usano al posto della
mossa, mai in apertura, e mai mentre un altro effetto è attivo. Se addormento il Lupo, in questa Luna non posso più usarlo, né per il Sonno
né per la Rabbia; l'avversario invece può usarlo, anche subito dopo.

# 2. Metodo

- **Stesso motore**, con la variante attivata da `MAKOKA_VAR=terragiocatore` (`technical/engine/makoka.hpp`). Per ogni giocatore il
  motore tiene l'elenco degli animali di terra ancora usabili nella Luna, e lo rimette pieno a ogni nuova Luna. Prima delle misure:
  - le regole attuali e le tre varianti già misurate sono state ricalcolate: il solutore dà risultati **identici** a prima;
  - un controllo indipendente (`technical/engine/checkgiocatore.cpp`) su 60.000 partite casuali a 4, 5 e 6 teste segue l'identità di ogni
    animale attraverso i Voli. Su 667.253 usi di Sonno e Rabbia non ha trovato errori: nessun giocatore ha riusato un animale nella stessa
    Luna, nessun uccello è stato addormentato o arrabbiato, e il motore ha sempre offerto gli usi consentiti (4,2 milioni di verifiche).
    In 261.721 casi lo stesso animale è stato usato da entrambi i giocatori nella stessa Luna: la regola nuova entra davvero in gioco.
- **Calcolo esatto**: `technical/engine/run_terragiocatore_exact.sh`, uscite in `technical/results/variante_terra_giocatore/`. Dato che
  le Lune sono indipendenti, per la Tre Lune a 5 e 6 teste basta il calcolo su richiesta (`matchlazy`): servono solo due caselle.
- **Simulazioni**: `technical/engine/run_terragiocatore_sims.sh` ripete tornei, agenti, semi e numeri di partite degli altri regolamenti
  (46.400 partite, uscite in `simulations/variante_terra_giocatore/`). Tutte le partite sono state rigiocate da
  `technical/engine/tree`: ogni mossa è legale e ogni vincitore coincide con quello registrato.
- **Agenti di ricerca (AB).** La loro valutazione premia gli usi ancora disponibili nella Luna (30 punti per uso), come premia le Magie
  con le regole attuali.

# 3. Risultati esatti (classe A a 4 teste, A/B a 5 e 6)

| | Attuali | «Terra» | Intermedia | A partita | **Per giocatore** |
|---|---|---|---|---|---|
| Chi vince con gioco perfetto, 4 e 6 teste | chi inizia | chi inizia | chi inizia | chi inizia | **chi inizia** |
| Chi vince con gioco perfetto, 5 teste | chi inizia | chi inizia | chi inizia | chi inizia | **chi risponde** (Scintilla e Tre Lune) |
| Prime mosse vincenti, Tre Lune a 4 teste | 1 su 20 | 4 su 20 | 4 su 20 | 3 su 20 | **3 su 20** |
| Prime mosse vincenti, Scintilla: 4 / 5 teste | 3 su 20 / 3 su 25 | 4 su 20 / 1 su 25 | 4 su 20 / 1 su 25 | 4 su 20 / 1 su 25 | **3 su 20 / 0 su 25** |
| Chi perde la prima Luna può vincere la partita? | sì, se ha più Magie | no | sì, se ha più Magie | sì, secondo gli animali che restano | **no** |
| Durata della prima Luna perfetta, 4 teste (mezzi turni) | 101 | 91 | 91 | 77 | **73** |
| Posizioni di una Luna, 4 teste | 1,27 milioni | 0,08 milioni | 0,08 milioni (*) | 0,14 milioni (*) | **0,32 milioni** |
| Posizioni per la partita: 4 / 5 teste | 15,8 / ≥ 58,8 milioni | 0,32 / 8,2 milioni | 3,1 / ≥ 18,1 milioni | 2,2 / ≥ 43,8 milioni | **1,3 / ≥ 16,4 milioni** |
| Stato del calcolo a 6 teste | solo l'esito (26 min) | tutte le posizioni (17 min) | solo l'esito (11 min) | solo l'esito (112 min) | **solo l'esito (13 min); la Scintilla completa non entra in 13 GB** |
| Posizioni vinte con una sola mossa vincente (Luna, 4 teste) | 19,6% | 46,1% | 37,3% | 34,2% | **18,1%** |
| Chi chiude l'apertura lascia all'avversario un totem vinto (4 teste) | 87% | 88% | 88% | 88% | **86%** |
| Restricted play esatto (togliere Volo, Sonno e Rabbia, Sonno, Rabbia, passi lunghi) | chi è ristretto perde | chi è ristretto perde | chi è ristretto perde | chi è ristretto perde | **chi è ristretto perde** (4 e 5 teste) |

(*) Prima Luna della partita: le Lune successive partono con risorse diverse e hanno altre posizioni.

**Una Luna più ricca.** Con il limite per giocatore la Luna a 4 teste ha 4 volte le posizioni della variante «terra». Le posizioni in cui
una sola mossa vince scendono dal 46% al 18%: chi è in vantaggio ha in media più strade per vincere, e un errore costa meno spesso la
Luna. Nel 98% delle posizioni vinte almeno una rotazione vince (92% nella variante «terra»).

**Le Lune sono indipendenti.** Ogni Luna riparte con tutti gli animali, quindi la Tre Lune è la ripetizione della stessa Luna, come nella
variante «terra». Con gioco perfetto chi inizia una Luna la vince (a 5 teste chi risponde); chi perde la prima Luna non può più vincere la
partita. Le tabelle esatte tra le Lune lo confermano: a 4 teste chi inizia la seconda Luna (dopo aver perso la prima) perde la partita, e la
terza Luna, che riparte con tutti gli animali, è vinta da chi l'inizia.

**5 teste: vince chi risponde.** È il primo caso, tra tutti i regolamenti e le altezze misurate, in cui il gioco perfetto favorisce il
secondo giocatore. Il calcolo della Scintilla completa (16,4 milioni di posizioni) e quello su richiesta della Tre Lune concordano, e
con il restricted play esatto ogni meccanica resta indispensabile anche per chi risponde. Per il gioco tra persone il segno del vantaggio
conta poco, perché tra programmi imperfetti non si vede (§4.1). Per un'app con un bot perfetto conta: a 5 teste il bot vincerebbe sempre
quando risponde.

# 4. Partite tra programmi

## 4.1 Vantaggio di chi inizia (C)

In tutti e cinque i regolamenti, per ogni agente imperfetto e a ogni altezza, chi inizia vince circa la metà delle partite. Nella
variante una sola serie su 39 è significativa al 5% (AB6 nella Scintilla a 4 teste: 59% per chi inizia, $p = 0{,}013$): con 39 confronti è
quanto ci si aspetta per caso. Nel modello di Bradley–Terry il vantaggio della prima mossa vale 2 Elo a 4 teste (IC −6…14), −6 a 5
(−18…6) e 5 a 6 (−8…17). A 5 teste il vantaggio esatto di chi risponde non si vede tra programmi: AB8 è quello che ci va più vicino
(41% per chi inizia, $p = 0{,}09$).

## 4.2 Rimonte e terza Luna (C)

![Lune 2 e 3 vinte da chi le inizia in quattro regolamenti](figures/confronto_rimonte.png)

| Agenti di ricerca (Greedy, AB3, AB4, AB6, AB8), 4 / 5 / 6 teste | Attuali | «Terra» | Intermedia | A partita | **Per giocatore** |
|---|---|---|---|---|---|
| Rimonte (perde la prima Luna e vince la partita) | 28–36 / 15–24 / 9–16% | 24–33 / 22–27 / 20–27% | 22–26 / 30–35 / 25–39% | 35–41 / 30–44 / 37–40% | **21–33 / 24–27 / 20–31%** |
| Chi vince la prima Luna vince la partita | 64–72 / 76–85 / 84–91% | 67–76 / 73–78 / 73–80% | 74–78 / 66–71 / 61–75% | 59–65 / 56–70 / 60–63% | **67–79 / 73–76 / 69–80%** |
| Partite che arrivano alla terza Luna | 47–53 / 32–42 / 17–28% | 50–57 / 47–52 / 47–53% | 48–57 / 48–55 / 45–51% | 52–57 / 46–58 / 51–55% | **48–52 / 49–54 / 47–56%** |
| Lune 2–3 vinte da chi le inizia (ha perso la precedente) | 40–46 / 37–42 / 21–32% | 49–52 / 48–54 / 48–53% | 48–58 / 44–50 / 41–45% | 44–48 / 42–45 / 42–46% | **47–51 / 48–53 / 50–52%** |

Il grafico mostra quattro regolamenti (la via intermedia è nella tabella): attuali, «terra», «una volta a partita» e «una volta per
giocatore».

- Le rimonte sono come nella variante «terra»: senza una risorsa che passa da una Luna all'altra, chi ha perso una Luna non ha niente in
  più per la successiva. Rispetto a oggi sono un po' meno frequenti a 4 teste e più frequenti a 5 e 6.
- Chi inizia una Luna dopo averne persa una la vince circa metà delle volte: le Lune sono davvero indipendenti.
- I giocatori quasi perfetti (ε = 5–20%) rimontano nel 16–22% delle partite.

## 4.3 Durata e uso delle meccaniche (C)

| AB6 contro AB6, 4 / 5 / 6 teste | Attuali | «Terra» | Intermedia | A partita | **Per giocatore** |
|---|---|---|---|---|---|
| Mezzi turni per partita (Tre Lune) | 80 / 84 / 88 | 61 / 73 / 85 | 76 / 87 / 95 | 65 / 83 / 105 | **83 / 118 / 156** |
| Mezzi turni per Luna (Scintilla) | 41 / 52 / 56 | 23 / 30 / 35 | 30 / 40 / 48 | 30 / 40 / 48 | **33 / 47 / 60** |
| Voli per partita (Tre Lune) | 5,3 / 5,1 / 5,1 | 3,3 / 3,4 / 3,9 | 4,7 / 4,2 / 4,0 | 4,1 / 4,3 / 4,4 | **4,6 / 5,0 / 4,9** |
| Sonno + Rabbia per partita (Tre Lune) | 6,4 / 6,2 / 5,9 | 5,1 / 7,5 / 9,9 | 4,9 / 6,2 / 6,3 | 3,6 / 5,3 / 7,1 | **8,5 / 12,9 / 17,4** |
| Quota di Sonno | 62% / 60% / 53% | 59% / 56% / 55% | 60% / 53% / 52% | 63% / 53% / 47% | **69% / 59% / 54%** |

Le partite sono le più lunghe dei cinque regolamenti a 5 e 6 teste, e Sonno e Rabbia sono usati più che in tutti gli altri: con il limite
per giocatore ogni Luna offre il doppio degli usi della variante «terra». A 6 teste una partita tra AB6 dura in media 156 mezzi turni,
quasi il doppio di oggi: per il gioco tra persone va verificato che non diventi troppo lunga.

## 4.4 Restricted play tra agenti (C)

![Restricted play in quattro regolamenti](figures/confronto_restricted.png)

| AB6 ristretto contro AB6 completo, % vittorie a 4 / 5 / 6 teste | Attuali | «Terra» | Intermedia | A partita | **Per giocatore** |
|---|---|---|---|---|---|
| senza Volo | 45 / 49 / 51 | 56 / 54 / 52 | 53 / 53 / 52 | 50 / 47 / 54 | **52 / 49 / 49** |
| senza Sonno | 42 / 50 / 46 | 37 / 44 / 45 | 32 / 35 / 44 | 35 / 36 / 52 | **14 / 31 / 43** |
| senza Rabbia | 45 / 44 / 50 | 51 / 45 / 43 | 41 / 43 / 43 | 52 / 48 / 38 | **48 / 47 / 39** |
| senza Sonno né Rabbia | 3 / 6 / 4 | 29 / 33 / 40 | 3 / 4 / 4 | 20 / 9 / 7 | **3 / 2 / 0** |
| solo rotazioni | 5 / 6 / 6 | 26 / 34 / 30 | 2 / 3 / 4 | 22 / 9 / 4 | **2 / 0,5 / 1** |
| rotazioni di 1 o 2 scatti | 0–1 | 0–1 | 0–1 | 0 | **0** |

- **Sonno e Rabbia sono decisivi a ogni altezza**, come oggi e più che in ogni altra variante: senza, AB6 vince al massimo il 3%.
- **Il Sonno è la capacità più importante**, soprattutto a 4 teste: senza Sonno AB6 vince solo il 14% (31% a 5 teste, 43% a 6; tutti
  $p < 0{,}001$ tranne 6 teste, $p = 0{,}06$). Nessun altro regolamento rende una singola capacità così pesante.
- **La Rabbia pesa a 6 teste** (39%, $p = 0{,}002$); a 4 e 5 teste non ha effetto misurabile.
- **Il Volo** tra agenti resta sostituibile (49–52%).
- A gioco perfetto ogni meccanica resta indispensabile (A, §3).

## 4.5 Errori decisivi (4 teste, giudice esatto)

Partite di ciascun agente contro sé stesso (Tre Lune); ogni mossa giudicata dall'oracolo esatto del rispettivo regolamento.

| Errori decisivi ogni 100 mosse | Attuali | «Terra» | Intermedia | A partita | **Per giocatore** |
|---|---|---|---|---|---|
| Casuale | 29,4 | 40,0 | 39,4 | 32,3 | **28,8** |
| Greedy | 20,5 | 31,9 | 29,2 | 22,9 | **19,4** |
| AB6 | 16,6 | 27,6 | 26,0 | 19,1 | **15,1** |
| AB8 | 18,4 | 25,1 | 23,2 | 19,5 | **11,2** |
| Perfetto con il 20% di mosse casuali | 5,4 | 5,3 | 5,6 | 5,2 | **4,3** |
| Perfetto con il 5% di mosse casuali | 1,6 | 1,6 | 1,5 | 1,6 | **1,5** |

Il margine per l'errore è il più largo dei cinque regolamenti: tutti gli agenti sbagliano meno spesso che con le regole attuali. È
coerente con il §3: con più strade per vincere, una mossa imprecisa cambia meno spesso l'esito.

## 4.6 Scala di forza e profondità (C)

- La **scala** resta lunga e ordinata (tabelle in appendice). A 4 teste il Perfetto è a 3.195 punti dal Casuale: la più lunga delle
  quattro varianti, vicina ai 3.350 di oggi (variante «terra» 2.554, via intermedia 2.404, «una volta a partita» 3.029).
- **AB8 è più forte di MCTS 5000** a ogni altezza nel modello di Bradley–Terry (di 758, 810 e 1.271 Elo).
- **Nella catena di profondità** ogni AB batte quello di un livello sotto (52–100%, fino a 9 mezzi turni); l'unica eccezione è AB7
  contro AB6 a 4 teste (51,5%, nessuna differenza).
- **Anomalia: nel confronto diretto AB6 batte AB8** (62,5%, 72% e 75% a 4, 5 e 6 teste, tutti $p < 0{,}001$), e AB4 pareggia con AB8
  a 4 e 5 teste. Negli altri quattro regolamenti succede il contrario: AB6 vince solo il 7–44% contro AB8. Per questo AB6 ha un Elo più
  alto di AB8 a ogni altezza. La causa non è stata trovata. Due indizi: a 4 teste, giudicati dall'oracolo esatto, i due fanno lo
  stesso numero di errori decisivi in queste partite (16 ogni 100 mosse); a 5 e 6 teste AB8 usa Sonno e Rabbia più spesso di AB6
  (6,8 contro 5,6 e 9,3 contro 7,0 per partita). Un'ipotesi da verificare (D): la valutazione degli AB premia gli usi ancora disponibili,
  ma qui a fine Luna non valgono più niente, e la ricerca più profonda ne risente in modo diverso. La scala tra gli AB di questa variante va
  quindi letta con cautela. I risultati esatti (§3) e il giudice esatto (§4.5) non dipendono dagli agenti.

## 4.7 Varietà delle aperture

Gli agenti di ricerca giocano le aperture quasi uniformemente in tutti i regolamenti (4,2–4,9 bit). Il **giocatore perfetto** a 4 teste usa
3 prime mosse con 1,58 bit di entropia, come nella variante «una volta a partita» (oggi 1 sola mossa e 0 bit; variante «terra» e via
intermedia 4 mosse e 1,99 bit). A 5 teste il giocatore perfetto che inizia non ha mosse vincenti (A).

## 4.8 Albero di gioco per partita intera (C)

| Tre Lune, $\log_{10}$ medio per partita, 4 / 5 / 6 teste | Attuali | «Terra» | Intermedia | A partita | **Per giocatore** |
|---|---|---|---|---|---|
| Programmi forti (Greedy, AB4, AB6, AB8) | 68–76 / 73–88 / 84–97 | 48–54 / 64–78 / 82–106 | 54–66 / 72–82 / 84–96 | 48–56 / 66–77 / 88–103 | **65–73 / 99–111 / 134–156** |
| Casuale | 47 / 57 / 68 | 38 / 55 / 72 | 38 / 52 / 65 | 35 / 51 / 68 | **43 / 66 / 92** |
| Perfetto (solo 4 teste) | 190 | 153 | 144 | 136 | **146** |

A 4 teste l'albero è vicino a quello di oggi; a 5 e 6 teste è il più grande dei cinque regolamenti, molto sopra gli altri (a 6 teste
oltre gli scacchi, ≈ 123, nella stima di Allis). Il motivo sono le partite più lunghe e le mosse in più offerte da Sonno e Rabbia.

# 5. Regolamento (E)

**Regole che spariscono rispetto a oggi:** il numero di Magie (3), il loro conteggio, la ricarica sull'1-1, il limite condiviso «una
volta per animale e per Luna».

**Regole che restano:** gli effetti di Sonno e Rabbia con le loro eccezioni; un solo effetto attivo alla volta; mai in apertura.

**Regole nuove:** la distinzione terra/aria; «in ogni Luna ciascuno di voi può usare ogni animale di terra una volta».

**Effetto sulla complessità del regolamento.** La regola si dice in una frase e non ha eccezioni per lo spareggio. Rispetto alla
variante «terra» chiede un po' più di memoria: ognuno deve sapere quali animali ha già usato nella Luna in corso. In un gioco fisico
bastano 2, 3 o 4 segnalini a testa da girare quando si usa un animale e da rimettere a ogni Luna; nell'app un'icona per giocatore. Che
sia più facile da seguire del contatore di Magie va misurato con persone (proposta A2 del rapporto).

# 6. Bilancio

| Aspetto | Attuali | «Terra» | Intermedia | A partita | Per giocatore | Giudizio (per giocatore) |
|---|---|---|---|---|---|---|
| Semplicità delle regole | Magie, conteggio, ricarica | nessun conteggio | come oggi + terra/aria | usi per partita | usi per Luna | ↑ rispetto a oggi (E) |
| Ricchezza della singola Luna (una sola mossa vincente, 4 teste) | 20% | 46% | 37% | 34% | **18%** | ↑ (A) |
| Peso di Sonno e Rabbia | decisivi | opzione tattica | decisivi | decisivi a 5–6 teste | **decisivi a ogni altezza** | ↑ (C) |
| Margine per l'errore (Casuale, 4 teste) | 29 | 40 | 39 | 32 | **29** | ≈ oggi (C) |
| Lunghezza della scala di forza (4 teste) | 3.350 Elo | 2.554 | 2.404 | 3.029 | **3.195** | ≈ (C) |
| Strategia tra le Lune | le Magie | assente | come oggi | quali animali conservare | **assente** | ↓ (A) |
| Rimonte (4 / 5 / 6 teste) | 28–36 / 15–24 / 9–16% | 24–33 / 22–27 / 20–27% | 22–26 / 30–35 / 25–39% | 35–41 / 30–44 / 37–40% | **21–33 / 24–27 / 20–31%** | ≈ «terra» (C) |
| Durata (AB6, Tre Lune a 6 teste) | 88 mezzi turni | 85 | 95 | 105 | **156** | ↓ da verificare (C) |
| Chi vince con gioco perfetto | chi inizia | chi inizia | chi inizia | chi inizia | **chi risponde a 5 teste** | ≈ (A) |
| Resistenza al gioco al computer | 6 teste solo l'esito | risolvibile a ogni altezza | 6 teste solo l'esito | 6 teste solo l'esito | **6 teste solo l'esito** | (A) |
| Equilibrio tra chi inizia e chi risponde | ≈ 50% | ≈ 50% | ≈ 50% | ≈ 50% | ≈ 50% | ≈ (C) |

# 7. Giudizio

Togliere il limite condiviso per Luna cambia molto la variante «terra». La **singola Luna** diventa la più ricca dei cinque regolamenti:
meno posizioni decise da una sola mossa, margine per l'errore e scala di forza come oggi, Sonno e Rabbia decisivi a ogni altezza, il
Sonno più importante che in qualsiasi altro regolamento. È anche la regola più semplice tra quelle che mantengono queste qualità: niente
Magie da contare, una frase sola.

Non cambia invece la **Tre Lune**: le Lune restano indipendenti, come nella variante «terra», e la partita è la somma di tre Lune uguali.
La decisione tra le Lune, che il rapporto considera un merito del gioco di oggi, sparisce; le rimonte restano al livello della variante
«terra». Le partite a 5 e 6 teste diventano molto lunghe.

Indicazioni, da verificare con persone prima di qualsiasi scelta:

- **Scintilla**: è la candidata più forte dei cinque regolamenti. Conviene provarla nel playtest (proposta A2) contro le regole attuali.
- **Tre Lune**: resta preferibile la variante «una volta a partita». Le due regole si possono combinare: «in ogni Luna ciascuno usa ogni
  animale una volta» per la Scintilla, «in tutta la partita ciascuno usa ogni animale una volta» per la Tre Lune. Così ogni modalità ha
  la regola che la rende migliore, ma le regole da imparare diventano due. **La combinazione non è stata calcolata**: nella Tre Lune
  «una volta a partita» conserva il limite condiviso per Luna, che qui cade; prima di proporla va misurata.
- **5 teste**: se si usa un bot perfetto, va detto al giocatore che a questa altezza chi risponde vince sempre contro il bot.
- **Agenti**: prima di usare questa variante per bot o classifiche va capita l'anomalia tra AB6 e AB8 (§4.6).
- **Durata**: a 6 teste le partite tra programmi sono quasi il doppio di oggi; il playtest deve misurare la durata reale.
- **Classifica online**: vale la proposta B1 del rapporto.

# Appendice — Tabelle complete della variante

Generate dagli stessi script del rapporto principale (`MAKOKA_SET=variante_terra_giocatore`). I valori degli altri regolamenti sono nel
rapporto principale (§7–11) e in `reports/variante_terra/`, `reports/variante_terra_magie/` e `reports/variante_terra_partita/`.

## Vantaggio di chi inizia, Tre Lune

| Teste | Agente | Partite distinte | Vince chi inizia % | IC 95% | p (test binomiale) | 1ª Luna vinta da chi la inizia % | Lune 2–3 vinte da chi le inizia (perdente della precedente) %, IC 95% | Partite alla 3ª Luna % | Rimonte (perde la 1ª Luna, vince) % | Mezzi turni |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | Casuale | 400 | 50,0 | 45,1–54,9 | 1,000 | 51,5 | 48,3 (44,3–52,3) | 47 | 23 | 47 |
| 4 | Greedy | 400 | 52,2 | 47,4–57,1 | 0,395 | 53,0 | 49,6 (45,6–53,6) | 50 | 25 | 76 |
| 4 | Tattico (AB3) | 400 | 49,8 | 44,9–54,6 | 0,960 | 48,8 | 48,1 (44,2–52,1) | 52 | 31 | 58 |
| 4 | MCTS 1000 | 200 | 45,5 | 38,7–52,4 | 0,229 | 44,5 | 46,8 (41,2–52,5) | 48 | 26 | 55 |
| 4 | MCTS 5000 | 100 | 56,0 | 46,2–65,3 | 0,271 | 50,0 | 44,4 (36,6–52,6) | 44 | 24 | 53 |
| 4 | AB4 | 400 | 50,5 | 45,6–55,4 | 0,881 | 50,0 | 47,1 (43,1–51,2) | 48 | 26 | 82 |
| 4 | AB6 | 200 | 53,5 | 46,6–60,3 | 0,358 | 53,0 | 51,3 (45,7–57,0) | 49 | 21 | 83 |
| 4 | AB8 | 100 | 50,0 | 40,4–59,6 | 1,000 | 57,0 | 46,7 (39,0–54,6) | 52 | 33 | 76 |
| 4 | Perfetto ε=20% | 200 | 46,0 | 39,2–52,9 | 0,289 | 54,0 | 47,4 (41,8–53,2) | 46 | 22 | 74 |
| 4 | Perfetto ε=5% | 200 | 48,5 | 41,7–55,4 | 0,724 | 52,0 | 37,4 (31,8–43,3) | 32 | 16 | 103 |
| 4 | Perfetto | 200 | 100,0 | 98,1–100,0 | < 0,001 | 100,0 | 54,5 (48,6–60,3) | 38 | 0 | 147 |
| 5 | Casuale | 400 | 45,2 | 40,4–50,1 | 0,064 | 47,5 | 50,5 (46,5–54,5) | 48 | 21 | 66 |
| 5 | Greedy | 400 | 54,0 | 49,1–58,8 | 0,121 | 55,5 | 53,2 (49,2–57,1) | 54 | 26 | 109 |
| 5 | Tattico (AB3) | 400 | 48,5 | 43,6–53,4 | 0,582 | 50,0 | 49,6 (45,6–53,6) | 49 | 24 | 74 |
| 5 | MCTS 1000 | 200 | 46,0 | 39,2–52,9 | 0,289 | 45,0 | 48,6 (43,0–54,3) | 48 | 24 | 74 |
| 5 | MCTS 5000 | 100 | 43,0 | 33,7–52,8 | 0,193 | 49,0 | 49,7 (41,9–57,5) | 53 | 30 | 74 |
| 5 | AB4 | 400 | 50,7 | 45,9–55,6 | 0,803 | 52,2 | 48,9 (44,9–52,9) | 49 | 26 | 119 |
| 5 | AB6 | 200 | 51,5 | 44,6–58,3 | 0,724 | 45,5 | 51,6 (46,0–57,2) | 53 | 27 | 118 |
| 5 | AB8 | 100 | 41,0 | 31,9–50,8 | 0,089 | 40,0 | 47,7 (39,8–55,6) | 49 | 27 | 107 |
| 6 | Casuale | 400 | 50,7 | 45,9–55,6 | 0,803 | 50,7 | 50,6 (46,6–54,6) | 50 | 24 | 88 |
| 6 | Greedy | 400 | 49,2 | 44,4–54,1 | 0,803 | 52,8 | 50,4 (46,4–54,4) | 50 | 24 | 141 |
| 6 | Tattico (AB3) | 400 | 54,5 | 49,6–59,3 | 0,080 | 50,2 | 49,6 (45,6–53,6) | 50 | 25 | 91 |
| 6 | MCTS 1000 | 200 | 52,5 | 45,6–59,3 | 0,525 | 54,0 | 49,0 (43,3–54,7) | 48 | 24 | 94 |
| 6 | MCTS 5000 | 100 | 53,0 | 43,3–62,5 | 0,617 | 56,0 | 46,5 (38,6–54,7) | 44 | 21 | 87 |
| 6 | AB4 | 400 | 46,0 | 41,2–50,9 | 0,121 | 45,8 | 51,7 (47,8–55,7) | 50 | 23 | 158 |
| 6 | AB6 | 200 | 50,0 | 43,1–56,9 | 1,000 | 50,5 | 52,2 (46,7–57,7) | 56 | 31 | 156 |
| 6 | AB8 | 100 | 56,0 | 46,2–65,3 | 0,271 | 50,0 | 50,3 (42,4–58,3) | 47 | 20 | 137 |


## Scintilla

| Teste | Agente | Partite distinte | Vince chi inizia % | IC 95% | p (test binomiale) | Mezzi turni | Chi chiude l'apertura vince % |
|---|---|---|---|---|---|---|---|
| 4 | Casuale | 400 | 47,0 | 42,2–51,9 | 0,250 | 20 | 51 |
| 4 | Greedy | 400 | 50,5 | 45,6–55,4 | 0,881 | 30 | 49 |
| 4 | AB4 | 400 | 47,2 | 42,4–52,1 | 0,294 | 33 | 51 |
| 4 | AB6 | 200 | 59,0 | 52,1–65,6 | 0,013 | 33 | 52 |
| 4 | Perfetto ε=5% | 200 | 51,5 | 44,6–58,3 | 0,724 | 54 | 52 |
| 4 | Perfetto | 100 | 100,0 | 96,3–100,0 | < 0,001 | 82 | 32 |
| 5 | Casuale | 400 | 51,7 | 46,9–56,6 | 0,516 | 27 | 53 |
| 5 | Greedy | 400 | 50,2 | 45,4–55,1 | 0,960 | 43 | 52 |
| 5 | AB4 | 400 | 50,5 | 45,6–55,4 | 0,881 | 48 | 43 |
| 5 | AB6 | 200 | 54,0 | 47,1–60,8 | 0,289 | 47 | 48 |
| 6 | Casuale | 400 | 50,0 | 45,1–54,9 | 1,000 | 35 | 52 |
| 6 | Greedy | 400 | 49,2 | 44,4–54,1 | 0,803 | 57 | 46 |
| 6 | AB4 | 400 | 47,8 | 42,9–52,6 | 0,395 | 64 | 48 |
| 6 | AB6 | 200 | 47,5 | 40,7–54,4 | 0,525 | 60 | 50 |


## Scala tra agenti

| Teste | Agente A | Agente B | Partite | Punteggio di A % | IC 95% | p |
|---|---|---|---|---|---|---|
| 4 | Casuale | Greedy | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 4 | Casuale | MCTS 1000 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 4 | Greedy | Tattico (AB3) | 200 | 1,5 | 0,5–4,3 | < 0,001 |
| 4 | Greedy | MCTS 1000 | 200 | 45,5 | 38,7–52,4 | 0,229 |
| 4 | Tattico (AB3) | MCTS 1000 | 200 | 94,0 | 89,8–96,5 | < 0,001 |
| 4 | Tattico (AB3) | AB4 | 200 | 1,0 | 0,3–3,6 | < 0,001 |
| 4 | Tattico (AB3) | AB6 | 200 | 3,0 | 1,4–6,4 | < 0,001 |
| 4 | MCTS 1000 | MCTS 5000 | 200 | 33,0 | 26,9–39,8 | < 0,001 |
| 4 | MCTS 1000 | AB4 | 200 | 6,0 | 3,5–10,2 | < 0,001 |
| 4 | MCTS 5000 | AB4 | 200 | 4,5 | 2,4–8,3 | < 0,001 |
| 4 | MCTS 5000 | AB6 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 4 | AB4 | AB6 | 200 | 17,5 | 12,9–23,4 | < 0,001 |
| 4 | AB4 | AB8 | 200 | 48,0 | 41,2–54,9 | 0,621 |
| 4 | AB6 | AB8 | 200 | 62,5 | 55,6–68,9 | < 0,001 |
| 4 | Perfetto ε=20% | AB4 | 200 | 7,5 | 4,6–12,0 | < 0,001 |
| 4 | Perfetto ε=20% | AB6 | 200 | 5,0 | 2,7–9,0 | < 0,001 |
| 4 | Perfetto ε=20% | AB8 | 200 | 7,0 | 4,2–11,4 | < 0,001 |
| 4 | Perfetto ε=5% | AB6 | 200 | 55,0 | 48,1–61,7 | 0,179 |
| 4 | Perfetto ε=5% | AB8 | 200 | 50,0 | 43,1–56,9 | 1,000 |
| 4 | Perfetto ε=5% | Perfetto ε=20% | 200 | 79,5 | 73,4–84,5 | < 0,001 |
| 4 | Perfetto | AB8 | 200 | 100,0 | 98,1–100,0 | < 0,001 |
| 4 | Perfetto | Perfetto ε=20% | 200 | 100,0 | 98,1–100,0 | < 0,001 |
| 4 | Perfetto | Perfetto ε=5% | 200 | 92,5 | 88,0–95,4 | < 0,001 |
| 5 | Casuale | Greedy | 200 | 0,5 | 0,1–2,8 | < 0,001 |
| 5 | Casuale | MCTS 1000 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 5 | Greedy | Tattico (AB3) | 200 | 0,5 | 0,1–2,8 | < 0,001 |
| 5 | Greedy | MCTS 1000 | 200 | 53,5 | 46,6–60,3 | 0,358 |
| 5 | Tattico (AB3) | MCTS 1000 | 200 | 93,0 | 88,6–95,8 | < 0,001 |
| 5 | Tattico (AB3) | AB4 | 200 | 2,0 | 0,8–5,0 | < 0,001 |
| 5 | Tattico (AB3) | AB6 | 200 | 0,5 | 0,1–2,8 | < 0,001 |
| 5 | MCTS 1000 | MCTS 5000 | 200 | 43,0 | 36,3–49,9 | 0,056 |
| 5 | MCTS 1000 | AB4 | 200 | 2,0 | 0,8–5,0 | < 0,001 |
| 5 | MCTS 5000 | AB4 | 200 | 8,5 | 5,4–13,2 | < 0,001 |
| 5 | MCTS 5000 | AB6 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 5 | AB4 | AB6 | 200 | 10,5 | 7,0–15,5 | < 0,001 |
| 5 | AB4 | AB8 | 200 | 44,5 | 37,8–51,4 | 0,137 |
| 5 | AB6 | AB8 | 200 | 72,0 | 65,4–77,8 | < 0,001 |
| 6 | Casuale | Greedy | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 6 | Casuale | MCTS 1000 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 6 | Greedy | Tattico (AB3) | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 6 | Greedy | MCTS 1000 | 200 | 67,0 | 60,2–73,1 | < 0,001 |
| 6 | Tattico (AB3) | MCTS 1000 | 200 | 97,0 | 93,6–98,6 | < 0,001 |
| 6 | Tattico (AB3) | AB4 | 200 | 0,5 | 0,1–2,8 | < 0,001 |
| 6 | Tattico (AB3) | AB6 | 200 | 0,5 | 0,1–2,8 | < 0,001 |
| 6 | MCTS 1000 | MCTS 5000 | 200 | 45,0 | 38,3–51,9 | 0,179 |
| 6 | MCTS 1000 | AB4 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 6 | MCTS 5000 | AB4 | 200 | 3,5 | 1,7–7,0 | < 0,001 |
| 6 | MCTS 5000 | AB6 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 6 | AB4 | AB6 | 200 | 3,5 | 1,7–7,0 | < 0,001 |
| 6 | AB4 | AB8 | 200 | 40,0 | 33,5–46,9 | 0,006 |
| 6 | AB6 | AB8 | 200 | 75,0 | 68,6–80,5 | < 0,001 |


## Rating di Bradley–Terry

| Teste | Agente | Elo (Casuale = 0) | IC 95% bootstrap |
|---|---|---|---|
| 4 | Casuale | 0 | 0–0 |
| 4 | Greedy | 1.642 | 1.622–1.663 |
| 4 | Tattico (AB3) | 2.117 | 2.068–2.167 |
| 4 | MCTS 1000 | 1.706 | 1.674–1.733 |
| 4 | MCTS 5000 | 1.845 | 1.787–1.898 |
| 4 | AB4 | 2.545 | 2.449–2.655 |
| 4 | AB6 | 2.698 | 2.607–2.807 |
| 4 | AB8 | 2.603 | 2.508–2.713 |
| 4 | Perfetto ε=20% | 2.231 | 2.132–2.353 |
| 4 | Perfetto ε=5% | 2.639 | 2.551–2.752 |
| 4 | Perfetto | 3.195 | 3.086–3.353 |
| 5 | Casuale | 0 | 0–0 |
| 5 | Greedy | 1.027 | 818–1.741 |
| 5 | Tattico (AB3) | 1.471 | 1.263–2.215 |
| 5 | MCTS 1000 | 1.051 | 846–1.769 |
| 5 | MCTS 5000 | 1.149 | 933–1.905 |
| 5 | AB4 | 1.878 | 1.659–2.669 |
| 5 | AB6 | 2.179 | 1.954–2.979 |
| 5 | AB8 | 1.959 | 1.737–2.742 |
| 6 | Casuale | 0 | 0–0 |
| 6 | Greedy | 1.778 | 1.753–1.807 |
| 6 | Tattico (AB3) | 2.333 | 2.267–2.435 |
| 6 | MCTS 1000 | 1.685 | 1.669–1.705 |
| 6 | MCTS 5000 | 1.743 | 1.683–1.806 |
| 6 | AB4 | 2.894 | 2.748–3.099 |
| 6 | AB6 | 3.273 | 3.117–3.490 |
| 6 | AB8 | 3.014 | 2.863–3.210 |

Vantaggio di chi inizia stimato nel modello: 4 teste 2 Elo (IC -6…14); 5 teste -6 Elo (IC -18…6); 6 teste 5 Elo (IC -8…17).


## Profondità di calcolo

| Teste | Confronto | Partite | Vince il più profondo % | IC 95% | ms per mossa (più profondo) | nodi per mossa (più profondo) |
|---|---|---|---|---|---|---|
| 4 | AB2 contro AB1 | 200 | 100,0 | 98,1–100,0 | 0,02 | 137 |
| 4 | AB3 contro AB2 | 200 | 99,0 | 96,4–99,7 | 0,04 | 224 |
| 4 | AB4 contro AB3 | 200 | 97,0 | 93,6–98,6 | 0,15 | 844 |
| 4 | AB5 contro AB4 | 200 | 95,0 | 91,0–97,3 | 0,39 | 1.942 |
| 4 | AB6 contro AB5 | 200 | 71,0 | 64,4–76,8 | 1,06 | 5.510 |
| 4 | AB7 contro AB6 | 200 | 51,5 | 44,6–58,3 | 2,35 | 10.869 |
| 4 | AB8 contro AB7 | 200 | 76,5 | 70,2–81,8 | 5,72 | 26.112 |
| 4 | AB9 contro AB8 | 200 | 79,0 | 72,8–84,1 | 12,35 | 46.833 |
| 5 | AB2 contro AB1 | 200 | 100,0 | 98,1–100,0 | 0,05 | 218 |
| 5 | AB3 contro AB2 | 200 | 99,5 | 97,2–99,9 | 0,10 | 355 |
| 5 | AB4 contro AB3 | 200 | 99,0 | 96,4–99,7 | 0,40 | 1.628 |
| 5 | AB5 contro AB4 | 200 | 96,5 | 93,0–98,3 | 1,09 | 3.715 |
| 5 | AB6 contro AB5 | 200 | 79,0 | 72,8–84,1 | 3,18 | 12.206 |
| 5 | AB7 contro AB6 | 200 | 59,5 | 52,6–66,1 | 8,28 | 26.007 |
| 5 | AB8 contro AB7 | 200 | 72,0 | 65,4–77,8 | 23,18 | 72.765 |
| 5 | AB9 contro AB8 | 200 | 93,0 | 88,6–95,8 | 67,73 | 145.009 |
| 6 | AB2 contro AB1 | 200 | 100,0 | 98,1–100,0 | 0,06 | 308 |
| 6 | AB3 contro AB2 | 200 | 100,0 | 98,1–100,0 | 0,14 | 502 |
| 6 | AB4 contro AB3 | 200 | 98,5 | 95,7–99,5 | 0,56 | 2.506 |
| 6 | AB5 contro AB4 | 200 | 99,0 | 96,4–99,7 | 1,61 | 6.192 |
| 6 | AB6 contro AB5 | 200 | 78,5 | 72,3–83,6 | 5,59 | 21.781 |
| 6 | AB7 contro AB6 | 200 | 66,0 | 59,2–72,2 | 15,89 | 49.729 |
| 6 | AB8 contro AB7 | 200 | 75,0 | 68,6–80,5 | 48,02 | 158.569 |
| 6 | AB9 contro AB8 | 200 | 94,0 | 89,8–96,5 | 160,83 | 347.950 |


## Restricted play

| Teste | Agente ristretto (contro AB6 completo) | Partite | Punteggio del ristretto % | IC 95% | p | Mezzi turni |
|---|---|---|---|---|---|---|
| 4 | AB6 senza Volo | 400 | 52,5 | 47,6–57,3 | 0,342 | 83 |
| 4 | AB6 senza Magie | 400 | 2,8 | 1,5–4,9 | < 0,001 | 49 |
| 4 | AB6 senza Sonno | 400 | 14,2 | 11,2–18,0 | < 0,001 | 77 |
| 4 | AB6 senza Rabbia | 400 | 48,0 | 43,1–52,9 | 0,453 | 79 |
| 4 | AB6 solo rotazioni | 400 | 1,8 | 0,9–3,6 | < 0,001 | 50 |
| 4 | AB6 rotazioni di 1 scatto | 400 | 0,0 | 0,0–1,0 | < 0,001 | 60 |
| 4 | AB6 rotazioni ≤ 2 scatti | 400 | 0,0 | 0,0–1,0 | < 0,001 | 64 |
| 5 | AB6 senza Volo | 400 | 49,2 | 44,4–54,1 | 0,803 | 118 |
| 5 | AB6 senza Magie | 400 | 2,0 | 1,0–3,9 | < 0,001 | 58 |
| 5 | AB6 senza Sonno | 400 | 31,2 | 26,9–36,0 | < 0,001 | 123 |
| 5 | AB6 senza Rabbia | 400 | 47,2 | 42,4–52,1 | 0,294 | 108 |
| 5 | AB6 solo rotazioni | 400 | 0,5 | 0,1–1,8 | < 0,001 | 58 |
| 5 | AB6 rotazioni di 1 scatto | 400 | 0,0 | 0,0–1,0 | < 0,001 | 81 |
| 5 | AB6 rotazioni ≤ 2 scatti | 400 | 0,2 | 0,0–1,4 | < 0,001 | 86 |
| 6 | AB6 senza Volo | 200 | 49,0 | 42,2–55,9 | 0,832 | 156 |
| 6 | AB6 senza Magie | 200 | 0,0 | 0,0–1,9 | < 0,001 | 62 |
| 6 | AB6 senza Sonno | 200 | 43,0 | 36,3–49,9 | 0,056 | 165 |
| 6 | AB6 senza Rabbia | 200 | 39,0 | 32,5–45,9 | 0,002 | 133 |
| 6 | AB6 solo rotazioni | 200 | 1,0 | 0,3–3,6 | < 0,001 | 61 |
| 6 | AB6 rotazioni di 1 scatto | 200 | 0,0 | 0,0–1,9 | < 0,001 | 102 |
| 6 | AB6 rotazioni ≤ 2 scatti | 200 | 0,0 | 0,0–1,9 | < 0,001 | 108 |


## Errori decisivi (4 teste)

| Agente | Mosse giudicate | Errori decisivi | Errori ogni 100 mosse | di cui in apertura % |
|---|---|---|---|---|
| Casuale | 24945 | 7179 | 28,8 | 43 |
| Greedy | 45277 | 8793 | 19,4 | 43 |
| Tattico (AB3) | 44766 | 8075 | 18,0 | 54 |
| MCTS 1000 | 37396 | 6426 | 17,2 | 58 |
| MCTS 5000 | 21172 | 3169 | 15,0 | 63 |
| AB1 | 2449 | 773 | 31,6 | 49 |
| AB2 | 7499 | 1518 | 20,2 | 52 |
| AB3 | 10431 | 1637 | 15,7 | 52 |
| AB4 | 81367 | 12197 | 15,0 | 49 |
| AB5 | 13599 | 2080 | 15,3 | 49 |
| AB6 | 179580 | 27090 | 15,1 | 48 |
| AB7 | 14228 | 2181 | 15,3 | 50 |
| AB8 | 56227 | 6272 | 11,2 | 52 |
| AB9 | 6633 | 943 | 14,2 | 56 |
| Perfetto ε=20% | 48117 | 2090 | 4,3 | 28 |
| Perfetto ε=5% | 55534 | 815 | 1,5 | 16 |
| Perfetto | 58523 | 0 | 0,0 | — |


## Scelte lungo le partite (4 teste)

| Partite di | Fase | Posizioni | Mosse legali (media) | Chi muove vince % | Mosse vincenti (media, se vince) | Una sola mossa vincente % | Al più 2 % |
|---|---|---|---|---|---|---|---|
| Casuale | apertura | 2562 | 13,9 | 70 | 5,0 | 21 | 50 |
| Casuale | gioco | 6658 | 7,9 | 64 | 4,7 | 30 | 44 |
| Greedy | apertura | 2568 | 14,0 | 71 | 5,1 | 21 | 50 |
| Greedy | gioco | 12039 | 7,1 | 58 | 4,1 | 32 | 46 |
| AB6 | apertura | 2674 | 14,0 | 71 | 4,9 | 22 | 51 |
| AB6 | gioco | 14666 | 7,8 | 56 | 4,4 | 32 | 46 |
| Perfetto | apertura | 2738 | 13,9 | 50 | 6,6 | 31 | 41 |
| Perfetto | gioco | 25762 | 10,9 | 50 | 2,8 | 60 | 72 |


## Aperture

| Teste | Agente | Partite | Prime mosse diverse | Entropia prima mossa (bit) | Massimo possibile (bit) | Coppie di mosse diverse | Entropia prime due (bit) | Prima mossa più frequente |
|---|---|---|---|---|---|---|---|---|
| 4 | Casuale | 400 | 20 | 4,27 | 4,32 | 232 | 7,68 | 1+3 (7%) |
| 4 | Greedy | 400 | 20 | 4,27 | 4,32 | 232 | 7,68 | 1+3 (7%) |
| 4 | Tattico (AB3) | 400 | 20 | 4,28 | 4,32 | 229 | 7,65 | 1+3 (7%) |
| 4 | MCTS 1000 | 200 | 20 | 4,24 | 4,32 | 146 | 7,06 | 0+4 (10%) |
| 4 | MCTS 5000 | 100 | 20 | 4,21 | 4,32 | 87 | 6,36 | 2+2 (10%) |
| 4 | AB4 | 400 | 20 | 4,28 | 4,32 | 229 | 7,65 | 1+3 (7%) |
| 4 | AB6 | 200 | 20 | 4,23 | 4,32 | 151 | 7,11 | 1+3 (9%) |
| 4 | AB8 | 100 | 20 | 4,20 | 4,32 | 88 | 6,40 | 0+2 (9%) |
| 4 | Perfetto ε=20% | 200 | 18 | 2,58 | 4,32 | 49 | 4,19 | 0+4 (33%) |
| 4 | Perfetto ε=5% | 200 | 6 | 1,71 | 4,32 | 19 | 2,97 | 0+4 (36%) |
| 4 | Perfetto | 200 | 3 | 1,58 | 4,32 | 7 | 2,66 | 2+5 (36%) |
| 5 | Casuale | 400 | 25 | 4,59 | 4,64 | 293 | 8,08 | 2+3 (6%) |
| 5 | Greedy | 400 | 25 | 4,59 | 4,64 | 293 | 8,08 | 2+3 (6%) |
| 5 | Tattico (AB3) | 400 | 25 | 4,61 | 4,64 | 281 | 8,00 | 2+4 (5%) |
| 5 | MCTS 1000 | 200 | 25 | 4,50 | 4,64 | 172 | 7,35 | 4+3 (6%) |
| 5 | MCTS 5000 | 100 | 24 | 4,38 | 4,64 | 94 | 6,52 | 4+4 (9%) |
| 5 | AB4 | 400 | 25 | 4,61 | 4,64 | 281 | 8,00 | 2+4 (5%) |
| 5 | AB6 | 200 | 25 | 4,56 | 4,64 | 167 | 7,30 | 1+5 (6%) |
| 5 | AB8 | 100 | 23 | 4,34 | 4,64 | 92 | 6,47 | 4+5 (8%) |
| 6 | Casuale | 400 | 30 | 4,84 | 4,91 | 307 | 8,15 | 2+2 (6%) |
| 6 | Greedy | 400 | 30 | 4,84 | 4,91 | 307 | 8,15 | 2+2 (6%) |
| 6 | Tattico (AB3) | 400 | 30 | 4,87 | 4,91 | 321 | 8,24 | 3+4 (5%) |
| 6 | MCTS 1000 | 200 | 30 | 4,82 | 4,91 | 180 | 7,44 | 1+4 (6%) |
| 6 | MCTS 5000 | 100 | 29 | 4,68 | 4,91 | 96 | 6,56 | 0+5 (6%) |
| 6 | AB4 | 400 | 30 | 4,87 | 4,91 | 321 | 8,24 | 3+4 (5%) |
| 6 | AB6 | 200 | 30 | 4,84 | 4,91 | 179 | 7,43 | 3+4 (6%) |
| 6 | AB8 | 100 | 28 | 4,67 | 4,91 | 95 | 6,54 | 3+4 (8%) |


## Albero di gioco per partita intera

| Modalità | Teste | Partite di | Partite | Mezzi turni per partita | Mosse legali medie | log10 per Luna (media) | log10 partita (media) | mediana | 90° percentile |
|---|---|---|---|---|---|---|---|---|---|
| Tre Lune | 4 | Casuale | 400 | 47 | 9,8 | 17 | 43 | 42 | 58 |
| Tre Lune | 4 | Greedy | 400 | 76 | 8,4 | 26 | 65 | 63 | 86 |
| Tre Lune | 4 | Tattico (AB3) | 400 | 58 | 8,6 | 20 | 49 | 49 | 66 |
| Tre Lune | 4 | MCTS 1000 | 200 | 55 | 8,8 | 19 | 48 | 47 | 63 |
| Tre Lune | 4 | MCTS 5000 | 100 | 53 | 9,2 | 19 | 47 | 46 | 63 |
| Tre Lune | 4 | AB4 | 400 | 82 | 8,6 | 29 | 71 | 70 | 94 |
| Tre Lune | 4 | AB6 | 200 | 83 | 8,8 | 29 | 73 | 69 | 98 |
| Tre Lune | 4 | AB8 | 100 | 76 | 8,4 | 26 | 65 | 63 | 89 |
| Tre Lune | 4 | Perfetto ε=20% | 200 | 74 | 10,0 | 28 | 69 | 65 | 100 |
| Tre Lune | 4 | Perfetto ε=5% | 200 | 103 | 10,4 | 42 | 99 | 93 | 150 |
| Tre Lune | 4 | Perfetto | 200 | 147 | 11,1 | 61 | 146 | 121 | 202 |
| Tre Lune | 5 | Casuale | 400 | 66 | 11,7 | 27 | 66 | 64 | 90 |
| Tre Lune | 5 | Greedy | 400 | 109 | 9,8 | 40 | 101 | 102 | 133 |
| Tre Lune | 5 | Tattico (AB3) | 400 | 74 | 10,4 | 28 | 69 | 66 | 92 |
| Tre Lune | 5 | MCTS 1000 | 200 | 74 | 11,0 | 29 | 71 | 68 | 95 |
| Tre Lune | 5 | MCTS 5000 | 100 | 74 | 11,1 | 28 | 71 | 72 | 95 |
| Tre Lune | 5 | AB4 | 400 | 119 | 10,0 | 45 | 111 | 110 | 147 |
| Tre Lune | 5 | AB6 | 200 | 118 | 10,2 | 44 | 111 | 112 | 146 |
| Tre Lune | 5 | AB8 | 100 | 107 | 9,9 | 40 | 99 | 99 | 129 |
| Tre Lune | 6 | Casuale | 400 | 88 | 13,5 | 37 | 92 | 90 | 123 |
| Tre Lune | 6 | Greedy | 400 | 141 | 11,2 | 55 | 137 | 133 | 179 |
| Tre Lune | 6 | Tattico (AB3) | 400 | 91 | 12,2 | 36 | 90 | 88 | 119 |
| Tre Lune | 6 | MCTS 1000 | 200 | 94 | 12,7 | 38 | 95 | 93 | 124 |
| Tre Lune | 6 | MCTS 5000 | 100 | 87 | 12,6 | 36 | 88 | 86 | 116 |
| Tre Lune | 6 | AB4 | 400 | 158 | 11,3 | 62 | 156 | 154 | 206 |
| Tre Lune | 6 | AB6 | 200 | 156 | 11,5 | 60 | 155 | 158 | 200 |
| Tre Lune | 6 | AB8 | 100 | 137 | 11,2 | 54 | 134 | 129 | 175 |
| Scintilla | 4 | Casuale | 400 | 20 | 9,8 | 18 | 18 | 18 | 25 |
| Scintilla | 4 | Greedy | 400 | 30 | 8,4 | 25 | 25 | 24 | 34 |
| Scintilla | 4 | AB4 | 400 | 33 | 8,6 | 28 | 28 | 28 | 38 |
| Scintilla | 4 | AB6 | 200 | 33 | 8,8 | 29 | 29 | 29 | 39 |
| Scintilla | 4 | Perfetto ε=5% | 200 | 54 | 11,1 | 54 | 54 | 53 | 79 |
| Scintilla | 4 | Perfetto | 100 | 82 | 11,8 | 84 | 84 | 83 | 95 |
| Scintilla | 5 | Casuale | 400 | 27 | 11,8 | 27 | 27 | 27 | 37 |
| Scintilla | 5 | Greedy | 400 | 43 | 9,8 | 40 | 40 | 39 | 52 |
| Scintilla | 5 | AB4 | 400 | 48 | 10,1 | 45 | 45 | 45 | 59 |
| Scintilla | 5 | AB6 | 200 | 47 | 10,2 | 44 | 44 | 43 | 57 |
| Scintilla | 6 | Casuale | 400 | 35 | 13,6 | 37 | 37 | 37 | 48 |
| Scintilla | 6 | Greedy | 400 | 57 | 11,2 | 56 | 56 | 56 | 70 |
| Scintilla | 6 | AB4 | 400 | 64 | 11,3 | 63 | 63 | 62 | 79 |
| Scintilla | 6 | AB6 | 200 | 60 | 11,6 | 60 | 60 | 59 | 73 |


## Costo degli agenti

| Teste | Agente | ms per mossa (circa) | nodi per mossa (circa) |
|---|---|---|---|
| 4 | Casuale | 0,000 | 10 |
| 4 | Greedy | 0,012 | 8 |
| 4 | Tattico (AB3) | 0,049 | 229 |
| 4 | MCTS 1000 | 1,980 | 6.811 |
| 4 | MCTS 5000 | 9,495 | 31.208 |
| 4 | AB4 | 0,154 | 849 |
| 4 | AB6 | 1,179 | 6.023 |
| 4 | AB8 | 5,915 | 26.714 |
| 4 | Perfetto ε=20% | 0,005 | 10 |
| 4 | Perfetto ε=5% | 0,004 | 10 |
| 4 | Perfetto | 0,004 | 11 |
| 5 | Casuale | 0,000 | 12 |
| 5 | Greedy | 0,020 | 10 |
| 5 | Tattico (AB3) | 0,087 | 351 |
| 5 | MCTS 1000 | 3,771 | 10.901 |
| 5 | MCTS 5000 | 18,681 | 50.214 |
| 5 | AB4 | 0,305 | 1.410 |
| 5 | AB6 | 3,200 | 12.956 |
| 5 | AB8 | 23,419 | 72.776 |
| 6 | Casuale | 0,000 | 14 |
| 6 | Greedy | 0,029 | 11 |
| 6 | Tattico (AB3) | 0,131 | 494 |
| 6 | MCTS 1000 | 5,070 | 15.095 |
| 6 | MCTS 5000 | 24,455 | 71.002 |
| 6 | AB4 | 0,465 | 2.146 |
| 6 | AB6 | 5,746 | 22.840 |
| 6 | AB8 | 51,619 | 162.562 |

