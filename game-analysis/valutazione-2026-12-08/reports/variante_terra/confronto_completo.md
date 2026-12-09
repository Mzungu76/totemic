---
title: "MAKOKA — Variante «animali di terra»"
subtitle: "Confronto con le regole del 07/12/2026: calcolo esatto e 46.400 partite simulate"
date: "9 dicembre 2026"
---

# Sintesi

La variante toglie le Magie dei giocatori: Sonno e Rabbia diventano capacità degli animali di terra, usabili una volta per Luna ciascuno.
È stata misurata con lo stesso motore, gli stessi agenti, gli stessi semi e lo stesso numero di partite delle regole attuali. **Non è
stata implementata nell'app.** Classi di affidabilità come nel rapporto principale (A dimostrato, B probabile, C indizio, D ipotesi, E
parere).

**Cosa migliora.**

1. **Le rimonte tornano normali** (C). Tra gli agenti di ricerca chi ha perso una Luna e inizia la successiva la vince nel 48–54% dei
   casi a ogni altezza; con le regole attuali nel 37–46% a 4–5 teste e nel 21–32% a 6. A 6 teste la terza Luna si gioca nel 47–53% delle
   partite invece che nel 17–28%. Il problema segnalato nella proposta B4 sparisce, ma solo tra giocatori imperfetti (vedi sotto).
2. **Più varietà ad alto livello** (A). Nella Tre Lune a 4 teste le prime mosse vincenti passano da 1 a 4 su 20; il giocatore perfetto
   usa 4 aperture diverse invece di una.
3. **Regolamento più corto** (E). Spariscono il conteggio delle Magie, il limite di 3 per partita, la ricarica dello spareggio e la
   gestione delle Magie tra una Luna e l'altra. Resta la regola «una volta per animale e per Luna», che esiste già oggi.
4. **Equilibrio tra chi inizia e chi risponde invariato** (C): circa 50% a ogni livello imperfetto e a ogni altezza.

**Cosa peggiora.**

1. **Il gioco diventa completamente risolvibile a ogni altezza** (A). Le posizioni sono 16 volte meno a 4 e 5 teste. A 6 teste il
   solutore calcola il valore di tutte le 45,4 milioni di posizioni in 17 minuti: con le regole attuali a 6 teste si conosce solo l'esito.
   Per la classifica online (proposta B1) sparisce il rifugio delle 6 teste.
2. **Con gioco perfetto la Tre Lune si decide alla prima Luna** (A, a 4, 5 e 6 teste). Chi inizia una Luna la vince sempre e chi perde
   la prima non può più vincere la partita. Le Lune diventano indipendenti: sparisce la strategia tra le Lune, che il rapporto indicava
   come il merito più importante del gioco.
3. **Sonno e Rabbia contano meno** (C). Rinunciare a entrambi costa a AB6 11–21 punti invece di 44–47; senza la sola Rabbia a 4 teste
   non c'è differenza misurabile. Restano però indispensabili a gioco perfetto (A).
4. **Partite più brevi e albero più piccolo** (C). Una Luna tra agenti di ricerca a 4 teste dura circa 24 mezzi turni invece di 32;
   l'albero di una partita Tre Lune tra programmi forti scende da $10^{68}$–$10^{76}$ a $10^{48}$–$10^{54}$ a 4 teste, e da $10^{84}$–$10^{97}$
   a $10^{82}$–$10^{106}$ a 6 teste (qui quasi invariato).

**In sintesi.** La variante semplifica davvero il regolamento e cura le rimonte nel gioco pratico, ma cambia l'identità della Tre Lune:
da duello in tre round con una risorsa da gestire a tre Lune indipendenti. È una buona candidata per la **Scintilla** e per il gioco
introduttivo; per la Tre Lune toglie la parte strategica che oggi distingue MAKOKA (§7).

# 1. La variante misurata

Regole come risultano dalle risposte dell'autore (9/12/2026):

| Elemento | Regole attuali | Variante «animali di terra» |
|---|---|---|
| Chi può usare Sonno e Rabbia | il giocatore, spendendo una delle sue 3 Magie per la partita | il giocatore, su un animale di **terra** (tutti tranne Gufo e Aquila) |
| Su quali animali | qualsiasi testa | solo animali di terra: Lupo e Puma a 4 teste, più Bisonte a 5, più Orso a 6 |
| Quante volte | 3 Magie a testa per partita; ogni animale al massimo una volta per Luna | ogni animale di terra una volta per Luna, chiunque lo usi per primo; nessun limite per giocatore |
| Spareggio sull'1-1 | +1 Magia a testa, fino a 3 | niente: ogni Luna riparte con tutte le capacità |
| Effetti di Sonno e Rabbia | regolamento del 07/12/2026 | identici (al posto della mossa, mai in apertura, uno alla volta) |
| Volo | gli uccelli scendono | identico |

L'identità «di terra» o «d'aria» segue l'animale anche quando il Volo lo sposta nella pila.

# 2. Metodo

- **Stesso motore**, con la variante attivata da una variabile d'ambiente (`MAKOKA_VAR=terra`, in `technical/engine/makoka.hpp`). Senza la
  variabile il motore gioca le regole attuali: i risultati esatti a 4 teste sono stati ricalcolati e sono **identici** a quelli del
  rapporto.
- **Calcolo esatto**: `technical/engine/run_terra_exact.sh`, uscite in `technical/results/variante_terra/`.
- **Simulazioni**: `technical/engine/run_terra_sims.sh` ripete tornei, agenti, semi e numeri di partite delle regole attuali
  (46.400 partite, uscite in `simulations/variante_terra/`). Tutte le partite sono state rigiocate da `technical/engine/tree`: ogni
  mossa è legale e ogni vincitore coincide con quello registrato.
- **Avvertenza sugli agenti di ricerca (AB).** Con le regole attuali la loro valutazione premia le Magie conservate; nella variante non c'è
  nulla da conservare e la valutazione vale zero fino alla fine della Luna. Una parte delle differenze nei risultati degli AB riflette
  quindi l'agente, non solo il gioco. Gli indicatori che non dipendono dalla valutazione sono il calcolo esatto (A), il giocatore casuale
  e i giocatori perfetti con errori casuali (ε).

# 3. Risultati esatti (classe A a 4 teste, A/B a 5 e 6)

| | Regole attuali | Variante |
|---|---|---|
| Chi vince con gioco perfetto (4, 5, 6 teste; Tre Lune e Scintilla) | chi inizia | chi inizia |
| Prime mosse vincenti, Tre Lune: 4 / 5 / 6 teste | 1 su 20 / non calcolate / non calcolate | **4 su 20 / 1 su 25 / 4 su 30** |
| Prime mosse vincenti, Scintilla: 4 / 5 / 6 teste | 3 su 20 / 3 su 25 / non calcolate | **4 su 20 / 1 su 25 / 4 su 30** |
| Durata della Luna perfetta (mezzi turni): 4 / 5 / 6 teste | 101 (Tre Lune), 109 (Scintilla) / 159 / — | 91 / 155 / 217 |
| Posizioni per Luna: 4 / 5 / 6 teste | 1.267.894 / 32.061.440 / ≥ 126,8 milioni (calcolo parziale) | **79.635 / 2.057.111 / 45.441.378** |
| Posizioni per la partita (posizione + punteggio): 4 / 5 / 6 teste | 15,8 milioni / ≥ 58,8 milioni / ≥ 686 milioni | **0,32 / 8,2 / 181,8 milioni** |
| Stato del calcolo a 6 teste | debolmente risolto (solo l'esito) | **fortemente risolto** in 17 minuti |
| Chi perde la prima Luna può vincere la partita? | sì, se ha più Magie dell'avversario | **no** (a ogni altezza) |
| Posizioni vinte con una sola mossa vincente (Scintilla): 4 / 5 / 6 teste | 29% / 12% / — | **46% / 40% / 37%** |
| Chi chiude l'apertura lascia all'avversario un totem vinto | 87% dei 625 totem | 88% |
| Restricted play esatto (togliere Volo, Sonno, Rabbia, tutte le capacità, i passi lunghi) | chi inizia perde sempre | **chi inizia perde sempre** (4 e 5 teste) |

**Lettura.**

- La teoria resta coerente: niente patte, vince chi inizia, ogni meccanica serve. Cambiano la **dimensione** del gioco (molto più
  piccolo) e la **struttura** della Tre Lune: senza una risorsa che passa da una Luna all'altra, la seconda e la terza Luna non possono
  ribaltare la prima con gioco perfetto.
- Le posizioni con una sola mossa vincente sono più frequenti: il sentiero di chi vince è ancora più stretto.

# 4. Partite tra programmi

## 4.1 Vantaggio di chi inizia (C)

In entrambe le regole, per ogni agente imperfetto e a ogni altezza, chi inizia vince circa la metà delle partite. Nel modello di
Bradley–Terry il vantaggio della prima mossa vale, nella variante, 1 Elo a 4 teste (IC −9…11), −3 a 5 (−16…7) e −5 a 6 (−18…7); con le
regole attuali 5, −1 e 1 Elo. Nessuna differenza. Tabella completa in appendice.

## 4.2 Rimonte e terza Luna (C)

![Lune 2 e 3 vinte da chi le inizia, regole attuali e variante](figures/confronto_rimonte.png)

| Agenti di ricerca (Greedy, AB3, AB4, AB6, AB8) | Regole attuali 4 / 5 / 6 teste | Variante 4 / 5 / 6 teste |
|---|---|---|
| Lune 2–3 vinte da chi le inizia (ha perso la precedente) | 40–46% / 37–42% / 21–32% | **49–52% / 48–54% / 48–53%** |
| Partite che arrivano alla terza Luna | 47–53% / 32–42% / 17–28% | **50–57% / 47–52% / 47–53%** |
| Rimonte (perde la prima Luna e vince la partita) | 28–36% / 15–24% / 9–16% | **24–33% / 22–27% / 20–27%** |
| Chi vince la prima Luna vince la partita | 64–72% / 76–85% / 84–91% | **67–76% / 73–78% / 73–80%** |

Nella variante ogni Luna è una partita a sé: chi l'ha persa e inizia la successiva ha le stesse probabilità dell'avversario. È il risultato
più favorevole della variante. Vale tra giocatori imperfetti: con gioco perfetto chi vince la prima Luna vince sempre la partita
(§3), e già i giocatori quasi perfetti (ε = 5–20%) vincono le Lune successive solo nel 38–42% dei casi.

## 4.3 Durata e uso delle meccaniche (C)

| AB6 contro AB6 | Regole attuali 4 / 5 / 6 teste | Variante 4 / 5 / 6 teste |
|---|---|---|
| Mezzi turni per partita (Tre Lune) | 80 / 84 / 88 | 61 / 73 / 85 |
| Mezzi turni per Luna (Scintilla) | 41 / 52 / 56 | 23 / 30 / 35 |
| Voli per partita | 5,3 / 5,1 / 5,1 | 3,3 / 3,4 / 3,9 |
| Sonno + Rabbia per partita | 6,4 / 6,2 / 5,9 | 5,1 / 7,5 / 9,9 |
| Quota di Sonno | 62% / 60% / 53% | 59% / 56% / 55% |

Le Lune si accorciano molto, soprattutto a 4 teste. Sonno e Rabbia si usano di più al crescere dell'altezza, perché ci sono più animali di
terra (2, 3, 4) e nessun limite per giocatore.

## 4.4 Restricted play tra agenti (C)

![Restricted play, regole attuali e variante](figures/confronto_restricted.png)

- **Sonno e Rabbia insieme contano molto meno**: senza nessuno dei due AB6 vince il 29–40% contro AB6 completo, invece del 3–6%. Con le
  regole attuali non spendere le Magie era quasi sempre perdente perché sono una risorsa; nella variante sono un'opzione tattica.
- **La Rabbia a 4 teste non ha effetto misurabile** (51%); il Sonno pesa di più (36,5% senza Sonno a 4 teste).
- **Il Volo** tra agenti è sostituibile come prima: a 4 teste AB6 senza Volo vince addirittura il 55,5% ($p = 0{,}031$; con 21 confronti
  un risultato del genere può essere casuale). Tra agenti, a 4 teste, il Volo sembra complicare più che aiutare.
- **Le rotazioni lunghe** restano decisive come prima (0–1% con rotazioni corte).
- A gioco perfetto ogni meccanica resta indispensabile (A, §3).

## 4.5 Errori decisivi (4 teste, giudice esatto)

Partite di ciascun agente contro sé stesso (Tre Lune); ogni mossa giudicata dall'oracolo esatto delle rispettive regole.

| Errori decisivi ogni 100 mosse | Regole attuali | Variante |
|---|---|---|
| Casuale | 29,4 | **40,0** |
| Greedy | 20,5 | 31,9 |
| AB6 | 16,6 | 27,6 |
| AB8 | 18,4 | 25,1 |
| Perfetto con il 20% di mosse casuali | 5,4 | 5,3 |
| Perfetto con il 5% di mosse casuali | 1,6 | 1,6 |

Il giocatore casuale, che non dipende da nessuna valutazione, sbaglia molto di più: una mossa a caso in una posizione vinta la perde più
spesso. È coerente con il calcolo esatto (più posizioni con una sola mossa vincente). Per gli AB l'aumento è in parte dovuto all'agente
(§2). Il gioco della variante è quindi **più tagliente**: meno margine per l'errore.

## 4.6 Scala di forza e profondità (C)

- La **scala** resta lunga e ordinata (tabelle in appendice), ma più corta in Elo: il Perfetto è a 2.554 punti dal Casuale invece di
  3.350 a 4 teste. Nella variante MCTS 5000 è pari o superiore ad AB8 a ogni altezza (con le regole attuali AB8 era nettamente più forte): conseguenza della
  valutazione degli AB (§2).
- **Ogni mezzo turno di calcolo in più rende**: l'AB più profondo vince il 70–97% contro quello di un livello sotto, fino a 9 mezzi turni
  (regole attuali 65–100%).

## 4.7 Varietà delle aperture

Gli agenti di ricerca giocano le aperture quasi uniformemente in entrambe le regole (4,2–4,9 bit). Il **giocatore perfetto** a 4 teste usa
4 prime mosse con 1,99 bit di entropia, contro 1 sola mossa e 0 bit con le regole attuali (A per il conteggio, C per la frequenza).

## 4.8 Albero di gioco per partita intera (C)

| Tre Lune, $\log_{10}$ medio per partita | Regole attuali 4 / 5 / 6 teste | Variante 4 / 5 / 6 teste |
|---|---|---|
| Programmi forti (Greedy, AB4, AB6, AB8) | 68–76 / 73–88 / 84–97 | **48–54 / 64–78 / 82–106** |
| Casuale | 47 / 57 / 68 | 38 / 55 / 72 |
| Perfetto (solo 4 teste) | 190 | 153 |

A 4 teste l'albero si riduce di circa 20 ordini di grandezza (da Othello verso la dama): partite più brevi e meno mosse legali (8,6 invece
di 10,3 per mezzo turno tra gli AB). A 6 teste resta simile, perché ci sono più animali di terra e quindi più mosse.

# 5. Semplificazione del regolamento (E)

**Regole che spariscono:** il numero di Magie (3 per partita) e il loro conteggio; la ricarica sull'1-1 («+1 Magia a testa, fino a 3»); la
decisione di quando spendere tra una Luna e l'altra; il segnalino delle Magie nell'interfaccia.

**Regole che restano:** gli effetti di Sonno e Rabbia con le loro eccezioni (muro, vittoria al risveglio, divieto di chiudere sull'animale
arrabbiato, uno alla volta, mai in apertura); il limite di una volta per animale e per Luna.

**Regola nuova:** la distinzione terra/aria. È tematica (gli uccelli volano, gli animali di terra dormono e si arrabbiano) e quindi facile
da ricordare, ma va mostrata sul totem quando il Volo sposta le teste.

Il guadagno è reale ma parziale: la parte più ricca di eccezioni del regolamento (gli effetti di Sonno e Rabbia) resta identica. Quanto
il gioco diventi più facile da imparare va misurato con persone (proposta A2 del rapporto).

# 6. Bilancio

| Aspetto | Regole attuali | Variante | Giudizio |
|---|---|---|---|
| Semplicità delle regole | Magie, conteggio, ricarica | capacità degli animali, nessun conteggio | ↑ variante (E) |
| Rimonte e terza Luna tra giocatori imperfetti | rare a 6 teste | normali a ogni altezza | ↑ variante (C) |
| Varietà delle aperture ad alto livello | 1 prima mossa vincente (Tre Lune, 4 teste) | 4 | ↑ variante (A) |
| Strategia tra le Lune | le Magie decidono le Lune successive | assente: Lune indipendenti; la prima decide la partita con gioco perfetto | ↓ variante (A) |
| Peso di Sonno e Rabbia | decisivi (risorsa) | opzione tattica; Rabbia debole a 4 teste | ↓ variante (C) |
| Resistenza al gioco al computer | 6 teste solo debolmente risolto | risolvibile completamente a ogni altezza | ↓ variante (A) |
| Profondità tra programmi (albero, durata) | partite più lunghe | partite più brevi; albero molto più piccolo a 4 teste | ↓ variante (C) |
| Margine per l'errore | stretto | ancora più stretto | ≈ / ? (dipende da come lo vivono le persone) |
| Equilibrio tra chi inizia e chi risponde | ≈ 50% | ≈ 50% | ≈ (C) |

# 7. Giudizio

La variante fa bene ciò per cui è stata pensata: toglie una risorsa da contare e rende ogni Luna una sfida completa, e nel gioco tra
programmi imperfetti le rimonte tornano normali. Il prezzo è strutturale: senza una risorsa che passa da una Luna all'altra la Tre Lune
perde la decisione strategica che il rapporto indicava come il miglior tratto del gioco, con gioco perfetto si decide alla prima Luna, e
il gioco diventa più piccolo e risolvibile a ogni altezza.

Indicazioni, da verificare con persone prima di qualsiasi scelta:

- **Scintilla e modalità introduttiva**: la variante è adatta. Una sola Luna non usa la strategia tra le Lune, e le regole diventano più
  corte.
- **Tre Lune**: conviene mantenere una risorsa che passi tra le Lune. Una via intermedia, **non misurata**, è tenere la distinzione
  terra/aria e il limite per animale, ma dare a ogni giocatore un numero limitato di usi per partita. In pratica le Magie di oggi con un
  vincolo tematico in più; andrebbe ricalcolata come questa variante.
- **Classifica online**: la variante aggrava il problema B1. Andrebbe affiancata da un controllo antiabuso, perché nessuna altezza resta
  fuori dalla portata di un solutore.

# Appendice — Tabelle complete della variante

Generate dagli stessi script del rapporto principale (`MAKOKA_SET=variante_terra`). I valori delle regole attuali sono nel rapporto
principale, §7–11.

## Vantaggio di chi inizia, Tre Lune

| Teste | Agente | Partite distinte | Vince chi inizia % | IC 95% | p (test binomiale) | 1ª Luna vinta da chi la inizia % | Lune 2–3 vinte da chi le inizia (perdente della precedente) %, IC 95% | Partite alla 3ª Luna % | Rimonte (perde la 1ª Luna, vince) % | Mezzi turni |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | Casuale | 400 | 47,8 | 42,9–52,6 | 0,395 | 51,0 | 51,4 (47,4–55,3) | 52 | 26 | 41 |
| 4 | Greedy | 400 | 47,0 | 42,2–51,9 | 0,250 | 47,0 | 50,4 (46,4–54,4) | 50 | 24 | 64 |
| 4 | Tattico (AB3) | 400 | 49,5 | 44,6–54,4 | 0,881 | 51,2 | 48,8 (44,8–52,7) | 50 | 27 | 47 |
| 4 | MCTS 1000 | 200 | 53,5 | 46,6–60,3 | 0,358 | 50,0 | 48,5 (42,8–54,2) | 48 | 24 | 55 |
| 4 | MCTS 5000 | 100 | 58,0 | 48,2–67,2 | 0,133 | 52,0 | 49,3 (41,4–57,3) | 50 | 26 | 63 |
| 4 | AB4 | 400 | 49,2 | 44,4–54,1 | 0,803 | 50,0 | 50,6 (46,6–54,6) | 51 | 25 | 56 |
| 4 | AB6 | 200 | 50,5 | 43,6–57,4 | 0,944 | 51,5 | 51,6 (46,1–57,1) | 57 | 33 | 61 |
| 4 | AB8 | 100 | 49,0 | 39,4–58,7 | 0,920 | 43,0 | 48,7 (40,9–56,6) | 52 | 30 | 62 |
| 4 | Perfetto ε=20% | 200 | 52,5 | 45,6–59,3 | 0,525 | 56,0 | 38,3 (32,7–44,2) | 34 | 18 | 62 |
| 4 | Perfetto ε=5% | 200 | 54,0 | 47,1–60,8 | 0,289 | 54,0 | 41,6 (35,9–47,5) | 37 | 17 | 97 |
| 4 | Perfetto | 200 | 100,0 | 98,1–100,0 | < 0,001 | 100,0 | 56,1 (50,2–61,8) | 39 | 0 | 158 |
| 5 | Casuale | 400 | 49,5 | 44,6–54,4 | 0,881 | 48,8 | 48,1 (44,1–52,1) | 49 | 27 | 55 |
| 5 | Greedy | 400 | 49,5 | 44,6–54,4 | 0,881 | 50,0 | 48,0 (44,0–52,1) | 47 | 23 | 85 |
| 5 | Tattico (AB3) | 400 | 49,5 | 44,6–54,4 | 0,881 | 49,2 | 50,2 (46,2–54,2) | 50 | 25 | 60 |
| 5 | MCTS 1000 | 200 | 44,0 | 37,3–50,9 | 0,104 | 47,5 | 47,9 (42,2–53,7) | 45 | 20 | 68 |
| 5 | MCTS 5000 | 100 | 47,0 | 37,5–56,7 | 0,617 | 46,0 | 55,4 (47,6–63,0) | 57 | 27 | 79 |
| 5 | AB4 | 400 | 49,2 | 44,4–54,1 | 0,803 | 50,7 | 51,7 (47,7–55,6) | 51 | 24 | 69 |
| 5 | AB6 | 200 | 53,0 | 46,1–59,8 | 0,437 | 46,0 | 49,7 (44,1–55,3) | 51 | 27 | 73 |
| 5 | AB8 | 100 | 59,0 | 49,2–68,1 | 0,089 | 53,0 | 53,9 (46,0–61,7) | 52 | 22 | 77 |
| 6 | Casuale | 400 | 48,2 | 43,4–53,1 | 0,516 | 48,0 | 47,0 (43,0–51,1) | 45 | 22 | 68 |
| 6 | Greedy | 400 | 49,8 | 44,9–54,6 | 0,960 | 51,0 | 52,5 (48,5–56,4) | 51 | 23 | 108 |
| 6 | Tattico (AB3) | 400 | 46,5 | 41,7–51,4 | 0,177 | 45,5 | 51,1 (47,2–55,1) | 52 | 27 | 75 |
| 6 | MCTS 1000 | 200 | 51,5 | 44,6–58,3 | 0,724 | 51,5 | 46,9 (41,3–52,6) | 47 | 25 | 82 |
| 6 | MCTS 5000 | 100 | 46,0 | 36,6–55,7 | 0,484 | 50,0 | 55,8 (48,0–63,5) | 54 | 22 | 92 |
| 6 | AB4 | 400 | 50,0 | 45,1–54,9 | 1,000 | 43,5 | 47,9 (43,9–51,9) | 47 | 24 | 83 |
| 6 | AB6 | 200 | 48,5 | 41,7–55,4 | 0,724 | 49,5 | 48,5 (42,8–54,2) | 46 | 22 | 85 |
| 6 | AB8 | 100 | 59,0 | 49,2–68,1 | 0,089 | 53,0 | 53,3 (45,4–61,1) | 50 | 20 | 90 |


## Scintilla

| Teste | Agente | Partite distinte | Vince chi inizia % | IC 95% | p (test binomiale) | Mezzi turni | Chi chiude l'apertura vince % |
|---|---|---|---|---|---|---|---|
| 4 | Casuale | 400 | 49,2 | 44,4–54,1 | 0,803 | 16 | 53 |
| 4 | Greedy | 400 | 51,7 | 46,9–56,6 | 0,516 | 25 | 50 |
| 4 | AB4 | 400 | 48,2 | 43,4–53,1 | 0,516 | 22 | 53 |
| 4 | AB6 | 200 | 46,5 | 39,7–53,4 | 0,358 | 23 | 47 |
| 4 | Perfetto ε=5% | 200 | 52,5 | 45,6–59,3 | 0,525 | 51 | 47 |
| 4 | Perfetto | 100 | 100,0 | 96,3–100,0 | < 0,001 | 94 | 78 |
| 5 | Casuale | 400 | 46,2 | 41,4–51,1 | 0,147 | 22 | 52 |
| 5 | Greedy | 400 | 46,0 | 41,2–50,9 | 0,121 | 34 | 48 |
| 5 | AB4 | 400 | 49,8 | 44,9–54,6 | 0,960 | 28 | 46 |
| 5 | AB6 | 200 | 48,5 | 41,7–55,4 | 0,724 | 30 | 48 |
| 6 | Casuale | 400 | 46,8 | 41,9–51,6 | 0,211 | 27 | 52 |
| 6 | Greedy | 400 | 45,8 | 40,9–50,6 | 0,099 | 44 | 49 |
| 6 | AB4 | 400 | 46,2 | 41,4–51,1 | 0,147 | 33 | 53 |
| 6 | AB6 | 200 | 47,0 | 40,2–53,9 | 0,437 | 35 | 55 |


## Scala tra agenti

| Teste | Agente A | Agente B | Partite | Punteggio di A % | IC 95% | p |
|---|---|---|---|---|---|---|
| 4 | Casuale | Greedy | 200 | 0,5 | 0,1–2,8 | < 0,001 |
| 4 | Casuale | MCTS 1000 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 4 | Greedy | Tattico (AB3) | 200 | 17,5 | 12,9–23,4 | < 0,001 |
| 4 | Greedy | MCTS 1000 | 200 | 1,0 | 0,3–3,6 | < 0,001 |
| 4 | Tattico (AB3) | MCTS 1000 | 200 | 1,0 | 0,3–3,6 | < 0,001 |
| 4 | Tattico (AB3) | AB4 | 200 | 17,0 | 12,4–22,8 | < 0,001 |
| 4 | Tattico (AB3) | AB6 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 4 | MCTS 1000 | MCTS 5000 | 200 | 9,5 | 6,2–14,4 | < 0,001 |
| 4 | MCTS 1000 | AB4 | 200 | 96,5 | 93,0–98,3 | < 0,001 |
| 4 | MCTS 5000 | AB4 | 200 | 99,0 | 96,4–99,7 | < 0,001 |
| 4 | MCTS 5000 | AB6 | 200 | 94,5 | 90,4–96,9 | < 0,001 |
| 4 | AB4 | AB6 | 200 | 10,0 | 6,6–14,9 | < 0,001 |
| 4 | AB4 | AB8 | 200 | 1,0 | 0,3–3,6 | < 0,001 |
| 4 | AB6 | AB8 | 200 | 7,0 | 4,2–11,4 | < 0,001 |
| 4 | Perfetto ε=20% | AB4 | 200 | 38,5 | 32,0–45,4 | 0,001 |
| 4 | Perfetto ε=20% | AB6 | 200 | 20,5 | 15,5–26,6 | < 0,001 |
| 4 | Perfetto ε=20% | AB8 | 200 | 18,0 | 13,3–23,9 | < 0,001 |
| 4 | Perfetto ε=5% | AB6 | 200 | 72,5 | 65,9–78,2 | < 0,001 |
| 4 | Perfetto ε=5% | AB8 | 200 | 65,0 | 58,2–71,3 | < 0,001 |
| 4 | Perfetto ε=5% | Perfetto ε=20% | 200 | 82,0 | 76,1–86,7 | < 0,001 |
| 4 | Perfetto | AB8 | 200 | 100,0 | 98,1–100,0 | < 0,001 |
| 4 | Perfetto | Perfetto ε=20% | 200 | 100,0 | 98,1–100,0 | < 0,001 |
| 4 | Perfetto | Perfetto ε=5% | 200 | 93,5 | 89,2–96,2 | < 0,001 |
| 5 | Casuale | Greedy | 200 | 1,0 | 0,3–3,6 | < 0,001 |
| 5 | Casuale | MCTS 1000 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 5 | Greedy | Tattico (AB3) | 200 | 14,5 | 10,3–20,0 | < 0,001 |
| 5 | Greedy | MCTS 1000 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 5 | Tattico (AB3) | MCTS 1000 | 200 | 0,5 | 0,1–2,8 | < 0,001 |
| 5 | Tattico (AB3) | AB4 | 200 | 8,5 | 5,4–13,2 | < 0,001 |
| 5 | Tattico (AB3) | AB6 | 200 | 1,0 | 0,3–3,6 | < 0,001 |
| 5 | MCTS 1000 | MCTS 5000 | 200 | 11,5 | 7,8–16,7 | < 0,001 |
| 5 | MCTS 1000 | AB4 | 200 | 93,5 | 89,2–96,2 | < 0,001 |
| 5 | MCTS 5000 | AB4 | 200 | 99,5 | 97,2–99,9 | < 0,001 |
| 5 | MCTS 5000 | AB6 | 200 | 95,0 | 91,0–97,3 | < 0,001 |
| 5 | AB4 | AB6 | 200 | 10,0 | 6,6–14,9 | < 0,001 |
| 5 | AB4 | AB8 | 200 | 0,5 | 0,1–2,8 | < 0,001 |
| 5 | AB6 | AB8 | 200 | 7,5 | 4,6–12,0 | < 0,001 |
| 6 | Casuale | Greedy | 200 | 0,5 | 0,1–2,8 | < 0,001 |
| 6 | Casuale | MCTS 1000 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 6 | Greedy | Tattico (AB3) | 200 | 16,5 | 12,0–22,3 | < 0,001 |
| 6 | Greedy | MCTS 1000 | 200 | 0,5 | 0,1–2,8 | < 0,001 |
| 6 | Tattico (AB3) | MCTS 1000 | 200 | 1,5 | 0,5–4,3 | < 0,001 |
| 6 | Tattico (AB3) | AB4 | 200 | 13,5 | 9,4–18,9 | < 0,001 |
| 6 | Tattico (AB3) | AB6 | 200 | 2,0 | 0,8–5,0 | < 0,001 |
| 6 | MCTS 1000 | MCTS 5000 | 200 | 7,0 | 4,2–11,4 | < 0,001 |
| 6 | MCTS 1000 | AB4 | 200 | 89,0 | 83,9–92,6 | < 0,001 |
| 6 | MCTS 5000 | AB4 | 200 | 99,5 | 97,2–99,9 | < 0,001 |
| 6 | MCTS 5000 | AB6 | 200 | 93,0 | 88,6–95,8 | < 0,001 |
| 6 | AB4 | AB6 | 200 | 13,0 | 9,0–18,4 | < 0,001 |
| 6 | AB4 | AB8 | 200 | 1,5 | 0,5–4,3 | < 0,001 |
| 6 | AB6 | AB8 | 200 | 9,0 | 5,8–13,8 | < 0,001 |


## Rating di Bradley–Terry

| Teste | Agente | Elo (Casuale = 0) | IC 95% bootstrap |
|---|---|---|---|
| 4 | Casuale | 0 | 0–0 |
| 4 | Greedy | 916 | 726–1.548 |
| 4 | Tattico (AB3) | 1.176 | 982–1.854 |
| 4 | MCTS 1000 | 1.963 | 1.735–2.682 |
| 4 | MCTS 5000 | 2.319 | 2.111–3.048 |
| 4 | AB4 | 1.487 | 1.274–2.186 |
| 4 | AB6 | 1.757 | 1.541–2.448 |
| 4 | AB8 | 1.945 | 1.736–2.639 |
| 4 | Perfetto ε=20% | 1.535 | 1.325–2.243 |
| 4 | Perfetto ε=5% | 1.968 | 1.749–2.670 |
| 4 | Perfetto | 2.554 | 2.322–3.289 |
| 5 | Casuale | 0 | 0–0 |
| 5 | Greedy | 797 | 636–1.602 |
| 5 | Tattico (AB3) | 1.107 | 932–1.930 |
| 5 | MCTS 1000 | 2.017 | 1.824–2.901 |
| 5 | MCTS 5000 | 2.387 | 2.201–3.274 |
| 5 | AB4 | 1.523 | 1.321–2.380 |
| 5 | AB6 | 1.899 | 1.712–2.766 |
| 5 | AB8 | 2.345 | 2.132–3.210 |
| 6 | Casuale | 0 | 0–0 |
| 6 | Greedy | 918 | 725–1.611 |
| 6 | Tattico (AB3) | 1.198 | 996–1.930 |
| 6 | MCTS 1000 | 1.889 | 1.655–2.649 |
| 6 | MCTS 5000 | 2.333 | 2.111–3.105 |
| 6 | AB4 | 1.525 | 1.293–2.290 |
| 6 | AB6 | 1.866 | 1.631–2.633 |
| 6 | AB8 | 2.265 | 2.040–3.069 |

Vantaggio di chi inizia stimato nel modello: 4 teste 1 Elo (IC -9…11); 5 teste -3 Elo (IC -16…7); 6 teste -5 Elo (IC -18…7).


## Profondità di calcolo

| Teste | Confronto | Partite | Vince il più profondo % | IC 95% | ms per mossa (più profondo) | nodi per mossa (più profondo) |
|---|---|---|---|---|---|---|
| 4 | AB2 contro AB1 | 200 | 96,5 | 93,0–98,3 | 0,02 | 121 |
| 4 | AB3 contro AB2 | 200 | 87,0 | 81,6–91,0 | 0,06 | 254 |
| 4 | AB4 contro AB3 | 200 | 80,5 | 74,5–85,4 | 0,17 | 931 |
| 4 | AB5 contro AB4 | 200 | 78,0 | 71,8–83,2 | 0,38 | 1.985 |
| 4 | AB6 contro AB5 | 200 | 90,0 | 85,1–93,4 | 0,92 | 5.200 |
| 4 | AB7 contro AB6 | 200 | 78,0 | 71,8–83,2 | 2,22 | 10.267 |
| 4 | AB8 contro AB7 | 200 | 89,0 | 83,9–92,6 | 4,67 | 23.322 |
| 4 | AB9 contro AB8 | 200 | 75,0 | 68,6–80,5 | 8,76 | 40.818 |
| 5 | AB2 contro AB1 | 200 | 96,0 | 92,3–98,0 | 0,03 | 183 |
| 5 | AB3 contro AB2 | 200 | 82,5 | 76,6–87,1 | 0,09 | 398 |
| 5 | AB4 contro AB3 | 200 | 92,0 | 87,4–95,0 | 0,32 | 1.720 |
| 5 | AB5 contro AB4 | 200 | 71,0 | 64,4–76,8 | 0,81 | 3.931 |
| 5 | AB6 contro AB5 | 200 | 86,5 | 81,1–90,6 | 2,77 | 12.071 |
| 5 | AB7 contro AB6 | 200 | 73,0 | 66,5–78,7 | 6,38 | 26.490 |
| 5 | AB8 contro AB7 | 200 | 87,5 | 82,2–91,4 | 17,11 | 70.342 |
| 5 | AB9 contro AB8 | 200 | 79,0 | 72,8–84,1 | 41,85 | 137.461 |
| 6 | AB2 contro AB1 | 200 | 97,0 | 93,6–98,6 | 0,04 | 252 |
| 6 | AB3 contro AB2 | 200 | 86,0 | 80,5–90,1 | 0,13 | 555 |
| 6 | AB4 contro AB3 | 200 | 92,0 | 87,4–95,0 | 0,54 | 2.796 |
| 6 | AB5 contro AB4 | 200 | 74,5 | 68,0–80,0 | 1,63 | 6.769 |
| 6 | AB6 contro AB5 | 200 | 83,0 | 77,2–87,6 | 5,11 | 23.502 |
| 6 | AB7 contro AB6 | 200 | 70,0 | 63,3–75,9 | 14,18 | 53.220 |
| 6 | AB8 contro AB7 | 200 | 90,0 | 85,1–93,4 | 42,69 | 157.504 |
| 6 | AB9 contro AB8 | 200 | 78,5 | 72,3–83,6 | 131,68 | 341.609 |


## Restricted play

| Teste | Agente ristretto (contro AB6 completo) | Partite | Punteggio del ristretto % | IC 95% | p | Mezzi turni |
|---|---|---|---|---|---|---|
| 4 | AB6 senza Volo | 400 | 55,5 | 50,6–60,3 | 0,031 | 61 |
| 4 | AB6 senza Magie | 400 | 28,7 | 24,5–33,4 | < 0,001 | 61 |
| 4 | AB6 senza Sonno | 400 | 36,5 | 31,9–41,3 | < 0,001 | 60 |
| 4 | AB6 senza Rabbia | 400 | 51,0 | 46,1–55,9 | 0,726 | 59 |
| 4 | AB6 solo rotazioni | 400 | 25,8 | 21,7–30,3 | < 0,001 | 59 |
| 4 | AB6 rotazioni di 1 scatto | 400 | 0,2 | 0,0–1,4 | < 0,001 | 50 |
| 4 | AB6 rotazioni ≤ 2 scatti | 400 | 0,8 | 0,3–2,2 | < 0,001 | 52 |
| 5 | AB6 senza Volo | 400 | 53,5 | 48,6–58,3 | 0,177 | 75 |
| 5 | AB6 senza Magie | 400 | 32,5 | 28,1–37,2 | < 0,001 | 75 |
| 5 | AB6 senza Sonno | 400 | 44,0 | 39,2–48,9 | 0,019 | 77 |
| 5 | AB6 senza Rabbia | 400 | 45,2 | 40,4–50,1 | 0,064 | 72 |
| 5 | AB6 solo rotazioni | 400 | 33,5 | 29,1–38,3 | < 0,001 | 73 |
| 5 | AB6 rotazioni di 1 scatto | 400 | 0,2 | 0,0–1,4 | < 0,001 | 64 |
| 5 | AB6 rotazioni ≤ 2 scatti | 400 | 0,8 | 0,3–2,2 | < 0,001 | 66 |
| 6 | AB6 senza Volo | 200 | 52,0 | 45,1–58,8 | 0,621 | 87 |
| 6 | AB6 senza Magie | 200 | 39,5 | 33,0–46,4 | 0,004 | 93 |
| 6 | AB6 senza Sonno | 200 | 44,5 | 37,8–51,4 | 0,137 | 93 |
| 6 | AB6 senza Rabbia | 200 | 43,0 | 36,3–49,9 | 0,056 | 88 |
| 6 | AB6 solo rotazioni | 200 | 30,0 | 24,1–36,7 | < 0,001 | 92 |
| 6 | AB6 rotazioni di 1 scatto | 200 | 1,0 | 0,3–3,6 | < 0,001 | 77 |
| 6 | AB6 rotazioni ≤ 2 scatti | 200 | 0,5 | 0,1–2,8 | < 0,001 | 77 |


## Errori decisivi (4 teste)

| Agente | Mosse giudicate | Errori decisivi | Errori ogni 100 mosse | di cui in apertura % |
|---|---|---|---|---|
| Casuale | 22442 | 8522 | 38,0 | 37 |
| Greedy | 37857 | 11747 | 31,0 | 32 |
| Tattico (AB3) | 36534 | 11218 | 30,7 | 38 |
| MCTS 1000 | 32170 | 7502 | 23,3 | 43 |
| MCTS 5000 | 21262 | 4349 | 20,5 | 44 |
| AB1 | 3147 | 1100 | 35,0 | 39 |
| AB2 | 7729 | 2487 | 32,2 | 38 |
| AB3 | 9047 | 2786 | 30,8 | 37 |
| AB4 | 60162 | 15707 | 26,1 | 37 |
| AB5 | 10110 | 2797 | 27,7 | 37 |
| AB6 | 146415 | 36193 | 24,7 | 37 |
| AB7 | 11007 | 2784 | 25,3 | 38 |
| AB8 | 44777 | 7049 | 15,7 | 42 |
| AB9 | 5972 | 1359 | 22,8 | 40 |
| Perfetto ε=20% | 41941 | 2273 | 5,4 | 26 |
| Perfetto ε=5% | 50013 | 839 | 1,7 | 15 |
| Perfetto | 57156 | 0 | 0,0 | — |


## Scelte lungo le partite (4 teste)

| Partite di | Fase | Posizioni | Mosse legali (media) | Chi muove vince % | Mosse vincenti (media, se vince) | Una sola mossa vincente % | Al più 2 % |
|---|---|---|---|---|---|---|---|
| Casuale | apertura | 2616 | 14,0 | 71 | 5,1 | 20 | 49 |
| Casuale | gioco | 5607 | 8,0 | 71 | 3,4 | 41 | 63 |
| Greedy | apertura | 2544 | 14,1 | 71 | 5,2 | 19 | 47 |
| Greedy | gioco | 9625 | 7,1 | 65 | 3,4 | 42 | 60 |
| AB6 | apertura | 2544 | 14,1 | 71 | 5,1 | 18 | 49 |
| AB6 | gioco | 9371 | 7,0 | 62 | 3,3 | 47 | 63 |
| Perfetto | apertura | 2683 | 13,9 | 53 | 6,9 | 34 | 37 |
| Perfetto | gioco | 28345 | 9,9 | 50 | 2,2 | 76 | 85 |


## Aperture

| Teste | Agente | Partite | Prime mosse diverse | Entropia prima mossa (bit) | Massimo possibile (bit) | Coppie di mosse diverse | Entropia prime due (bit) | Prima mossa più frequente |
|---|---|---|---|---|---|---|---|---|
| 4 | Casuale | 400 | 20 | 4,27 | 4,32 | 232 | 7,68 | 1+3 (7%) |
| 4 | Greedy | 400 | 20 | 4,27 | 4,32 | 232 | 7,68 | 1+3 (7%) |
| 4 | Tattico (AB3) | 400 | 20 | 4,28 | 4,32 | 229 | 7,65 | 1+3 (7%) |
| 4 | MCTS 1000 | 200 | 20 | 4,23 | 4,32 | 154 | 7,14 | 0+5 (10%) |
| 4 | MCTS 5000 | 100 | 20 | 4,22 | 4,32 | 90 | 6,43 | 1+2 (8%) |
| 4 | AB4 | 400 | 20 | 4,28 | 4,32 | 229 | 7,65 | 1+3 (7%) |
| 4 | AB6 | 200 | 20 | 4,23 | 4,32 | 151 | 7,11 | 1+3 (9%) |
| 4 | AB8 | 100 | 20 | 4,20 | 4,32 | 88 | 6,40 | 0+2 (9%) |
| 4 | Perfetto ε=20% | 200 | 18 | 2,86 | 4,32 | 54 | 4,43 | 0+3 (27%) |
| 4 | Perfetto ε=5% | 200 | 9 | 2,18 | 4,32 | 22 | 3,11 | 0+3 (29%) |
| 4 | Perfetto | 200 | 4 | 1,99 | 4,32 | 7 | 2,61 | 3+5 (28%) |
| 5 | Casuale | 400 | 25 | 4,59 | 4,64 | 293 | 8,08 | 2+3 (6%) |
| 5 | Greedy | 400 | 25 | 4,59 | 4,64 | 293 | 8,08 | 2+3 (6%) |
| 5 | Tattico (AB3) | 400 | 25 | 4,61 | 4,64 | 281 | 8,00 | 2+4 (5%) |
| 5 | MCTS 1000 | 200 | 25 | 4,48 | 4,64 | 162 | 7,24 | 1+4 (8%) |
| 5 | MCTS 5000 | 100 | 25 | 4,53 | 4,64 | 95 | 6,54 | 0+4 (8%) |
| 5 | AB4 | 400 | 25 | 4,61 | 4,64 | 281 | 8,00 | 2+4 (5%) |
| 5 | AB6 | 200 | 25 | 4,56 | 4,64 | 167 | 7,30 | 1+5 (6%) |
| 5 | AB8 | 100 | 23 | 4,34 | 4,64 | 92 | 6,47 | 4+5 (8%) |
| 6 | Casuale | 400 | 30 | 4,84 | 4,91 | 307 | 8,15 | 2+2 (6%) |
| 6 | Greedy | 400 | 30 | 4,84 | 4,91 | 307 | 8,15 | 2+2 (6%) |
| 6 | Tattico (AB3) | 400 | 30 | 4,87 | 4,91 | 321 | 8,24 | 3+4 (5%) |
| 6 | MCTS 1000 | 200 | 30 | 4,79 | 4,91 | 172 | 7,36 | 0+2 (6%) |
| 6 | MCTS 5000 | 100 | 30 | 4,74 | 4,91 | 100 | 6,64 | 3+5 (7%) |
| 6 | AB4 | 400 | 30 | 4,87 | 4,91 | 321 | 8,24 | 3+4 (5%) |
| 6 | AB6 | 200 | 30 | 4,84 | 4,91 | 179 | 7,43 | 3+4 (6%) |
| 6 | AB8 | 100 | 28 | 4,67 | 4,91 | 95 | 6,54 | 3+4 (8%) |


## Albero di gioco per partita intera

| Modalità | Teste | Partite di | Partite | Mezzi turni per partita | Mosse legali medie | log10 per Luna (media) | log10 partita (media) | mediana | 90° percentile |
|---|---|---|---|---|---|---|---|---|---|
| Tre Lune | 4 | Casuale | 400 | 41 | 10,0 | 15 | 38 | 38 | 50 |
| Tre Lune | 4 | Greedy | 400 | 64 | 8,6 | 22 | 54 | 54 | 73 |
| Tre Lune | 4 | Tattico (AB3) | 400 | 47 | 9,4 | 17 | 42 | 41 | 56 |
| Tre Lune | 4 | MCTS 1000 | 200 | 55 | 8,4 | 19 | 46 | 45 | 62 |
| Tre Lune | 4 | MCTS 5000 | 100 | 63 | 8,4 | 21 | 53 | 51 | 72 |
| Tre Lune | 4 | AB4 | 400 | 56 | 8,7 | 19 | 48 | 47 | 65 |
| Tre Lune | 4 | AB6 | 200 | 61 | 8,6 | 20 | 52 | 51 | 69 |
| Tre Lune | 4 | AB8 | 100 | 62 | 8,6 | 21 | 53 | 53 | 69 |
| Tre Lune | 4 | Perfetto ε=20% | 200 | 62 | 10,1 | 25 | 58 | 55 | 81 |
| Tre Lune | 4 | Perfetto ε=5% | 200 | 97 | 10,4 | 39 | 93 | 90 | 139 |
| Tre Lune | 4 | Perfetto | 200 | 158 | 10,3 | 64 | 153 | 123 | 212 |
| Tre Lune | 5 | Casuale | 400 | 55 | 12,0 | 22 | 55 | 53 | 73 |
| Tre Lune | 5 | Greedy | 400 | 85 | 10,1 | 32 | 78 | 75 | 106 |
| Tre Lune | 5 | Tattico (AB3) | 400 | 60 | 11,4 | 23 | 58 | 58 | 76 |
| Tre Lune | 5 | MCTS 1000 | 200 | 68 | 10,3 | 25 | 62 | 61 | 83 |
| Tre Lune | 5 | MCTS 5000 | 100 | 79 | 10,0 | 28 | 71 | 73 | 91 |
| Tre Lune | 5 | AB4 | 400 | 69 | 10,6 | 25 | 64 | 63 | 85 |
| Tre Lune | 5 | AB6 | 200 | 73 | 10,4 | 27 | 67 | 65 | 92 |
| Tre Lune | 5 | AB8 | 100 | 77 | 10,3 | 28 | 71 | 72 | 93 |
| Tre Lune | 6 | Casuale | 400 | 68 | 13,9 | 29 | 72 | 68 | 95 |
| Tre Lune | 6 | Greedy | 400 | 108 | 11,7 | 42 | 106 | 103 | 138 |
| Tre Lune | 6 | Tattico (AB3) | 400 | 75 | 13,4 | 30 | 77 | 77 | 100 |
| Tre Lune | 6 | MCTS 1000 | 200 | 82 | 12,3 | 33 | 81 | 78 | 104 |
| Tre Lune | 6 | MCTS 5000 | 100 | 92 | 11,5 | 35 | 88 | 91 | 116 |
| Tre Lune | 6 | AB4 | 400 | 83 | 12,4 | 33 | 82 | 80 | 107 |
| Tre Lune | 6 | AB6 | 200 | 85 | 12,2 | 34 | 84 | 83 | 107 |
| Tre Lune | 6 | AB8 | 100 | 90 | 12,1 | 35 | 88 | 91 | 117 |
| Scintilla | 4 | Casuale | 400 | 16 | 10,0 | 15 | 15 | 15 | 20 |
| Scintilla | 4 | Greedy | 400 | 25 | 8,6 | 21 | 21 | 21 | 29 |
| Scintilla | 4 | AB4 | 400 | 22 | 8,7 | 19 | 19 | 18 | 26 |
| Scintilla | 4 | AB6 | 200 | 23 | 8,5 | 20 | 20 | 19 | 28 |
| Scintilla | 4 | Perfetto ε=5% | 200 | 51 | 10,6 | 50 | 50 | 49 | 84 |
| Scintilla | 4 | Perfetto | 100 | 94 | 10,3 | 92 | 92 | 91 | 95 |
| Scintilla | 5 | Casuale | 400 | 22 | 12,0 | 22 | 22 | 21 | 29 |
| Scintilla | 5 | Greedy | 400 | 34 | 10,2 | 31 | 31 | 30 | 41 |
| Scintilla | 5 | AB4 | 400 | 28 | 10,6 | 26 | 26 | 26 | 34 |
| Scintilla | 5 | AB6 | 200 | 30 | 10,4 | 27 | 27 | 26 | 36 |
| Scintilla | 6 | Casuale | 400 | 27 | 14,1 | 29 | 29 | 29 | 37 |
| Scintilla | 6 | Greedy | 400 | 44 | 11,7 | 43 | 43 | 43 | 55 |
| Scintilla | 6 | AB4 | 400 | 33 | 12,4 | 33 | 33 | 32 | 42 |
| Scintilla | 6 | AB6 | 200 | 35 | 12,2 | 34 | 34 | 34 | 43 |


## Costo degli agenti

| Teste | Agente | ms per mossa (circa) | nodi per mossa (circa) |
|---|---|---|---|
| 4 | Casuale | 0,000 | 10 |
| 4 | Greedy | 0,012 | 9 |
| 4 | Tattico (AB3) | 0,051 | 260 |
| 4 | MCTS 1000 | 1,410 | 5.140 |
| 4 | MCTS 5000 | 6,243 | 21.275 |
| 4 | AB4 | 0,145 | 891 |
| 4 | AB6 | 0,929 | 5.256 |
| 4 | AB8 | 4,664 | 23.954 |
| 4 | Perfetto ε=20% | 0,004 | 10 |
| 4 | Perfetto ε=5% | 0,003 | 10 |
| 4 | Perfetto | 0,003 | 10 |
| 5 | Casuale | 0,000 | 12 |
| 5 | Greedy | 0,018 | 10 |
| 5 | Tattico (AB3) | 0,081 | 398 |
| 5 | MCTS 1000 | 2,332 | 7.751 |
| 5 | MCTS 5000 | 10,790 | 33.481 |
| 5 | AB4 | 0,282 | 1.628 |
| 5 | AB6 | 2,470 | 11.980 |
| 5 | AB8 | 16,514 | 69.804 |
| 6 | Casuale | 0,000 | 14 |
| 6 | Greedy | 0,028 | 12 |
| 6 | Tattico (AB3) | 0,135 | 561 |
| 6 | MCTS 1000 | 3,345 | 10.516 |
| 6 | MCTS 5000 | 14,921 | 45.769 |
| 6 | AB4 | 0,522 | 2.653 |
| 6 | AB6 | 5,254 | 23.280 |
| 6 | AB8 | 45,610 | 159.309 |

