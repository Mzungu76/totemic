---
title: "MAKOKA — Variante «una volta per giocatore»"
subtitle: "Confronto con le regole del 07/12/2026 e con le tre varianti già misurate: calcolo esatto e {{N_PARTITE}} partite simulate"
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
  ({{N_PARTITE}} partite, uscite in `simulations/variante_terra_giocatore/`). Tutte le partite sono state rigiocate da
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
