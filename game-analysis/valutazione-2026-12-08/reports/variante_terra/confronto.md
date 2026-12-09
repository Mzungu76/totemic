---
title: "MAKOKA — Variante «animali di terra»"
subtitle: "Confronto con le regole del 07/12/2026: calcolo esatto e {{N_PARTITE}} partite simulate"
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
  ({{N_PARTITE}} partite, uscite in `simulations/variante_terra/`). Tutte le partite sono state rigiocate da `technical/engine/tree`: ogni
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
