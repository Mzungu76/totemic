---
title: "MAKOKA — Via intermedia «terra con Magie»"
subtitle: "Confronto con le regole del 07/12/2026 e con la variante «animali di terra»: calcolo esatto e 46.400 partite simulate"
date: "9 dicembre 2026"
---

# Sintesi

La via intermedia tiene le **Magie di oggi** (3 per partita, +1 sull'1-1 fino a 3, una volta per animale e per Luna) e aggiunge un solo
vincolo tematico: **Sonno e Rabbia si usano solo sugli animali di terra**, non su Gufo e Aquila. È stata misurata con lo stesso motore,
gli stessi agenti, gli stessi semi e lo stesso numero di partite delle regole attuali e della variante «terra». **Non è stata implementata
nell'app.** Classi di affidabilità come nel rapporto principale (A dimostrato, B probabile, C indizio, D ipotesi, E parere).

**Risultato principale.** La via intermedia conserva ciò che la variante «terra» toglieva e recupera buona parte di ciò che dava.

1. **La strategia tra le Lune resta** (A). A 5 e 6 teste le tabelle esatte della seconda e della terza Luna sono **identiche** a quelle
   attuali: chi ha perso una Luna può vincere la partita se ha più Magie dell'avversario. A 4 teste differiscono in due caselle. Nella
   variante «terra» invece la prima Luna decideva la partita a ogni altezza.
2. **Le rimonte migliorano a 5 e 6 teste** (C). Tra gli agenti di ricerca chi perde la prima Luna vince la partita nel 30–35% dei casi a
   5 teste e nel 25–39% a 6, contro il 15–24% e il 9–16% delle regole attuali. A 4 teste invece calano leggermente (22–26% contro 28–36%).
3. **Più varietà ad alto livello** (A). Nella Tre Lune a 4 teste le prime mosse vincenti sono 4 su 20 come nella variante «terra», contro
   1 sola con le regole attuali.
4. **Le Magie restano una risorsa decisiva** (C). Rinunciare a Sonno e Rabbia fa perdere AB6 nel 96–97% delle partite, come oggi; nella
   variante «terra» solo nel 60–71%.
5. **Il gioco resta difficile da risolvere a 6 teste** (A). Come con le regole attuali, a 6 teste si calcola solo l'esito, con 247 milioni
   di posizioni (686 milioni oggi); la variante «terra» si risolveva completamente.
6. **Una sorpresa strutturale** (A). Nella **Scintilla a 4 e 5 teste** la via intermedia è **lo stesso gioco** della variante «terra»: gli
   animali di terra sono 2 o 3, quindi in una sola Luna nessuno può esaurire 3 Magie. Le partite degli agenti che non contano le Magie
   sono identiche mossa per mossa.

**Cosa costa.** Il regolamento si accorcia poco: restano il conteggio delle Magie e la ricarica. Si aggiunge la distinzione terra/aria
(E). Le partite sono un po' più brevi e taglienti di oggi: a 4 teste gli errori decisivi del giocatore casuale salgono da 29 a 39 ogni
100 mosse (C), come nella variante «terra».

**In sintesi.** Per la Tre Lune la via intermedia è il compromesso migliore dei tre regolamenti misurati: tiene la risorsa tra le Lune,
migliora le rimonte dove oggi sono rare e aumenta la varietà ad alto livello. Non semplifica davvero il regolamento: è un vincolo tematico
in più, non una regola in meno (§7).

# 1. I tre regolamenti

| Elemento | Regole attuali | Variante «terra» | Via intermedia «terra con Magie» |
|---|---|---|---|
| Chi decide Sonno e Rabbia | il giocatore, spendendo una Magia | il giocatore, senza Magie | il giocatore, spendendo una Magia |
| Su quali animali | qualsiasi testa | solo animali di terra | **solo animali di terra** |
| Quante volte | 3 Magie a testa per partita; ogni animale al massimo una volta per Luna | ogni animale di terra una volta per Luna; nessun limite per giocatore | **come oggi**: 3 Magie a testa per partita; ogni animale una volta per Luna |
| Spareggio sull'1-1 | +1 Magia a testa, fino a 3 | niente | **come oggi** |
| Effetti di Sonno e Rabbia, Volo | regolamento del 07/12/2026 | identici | identici |

Animali di terra: Lupo e Puma a 4 teste, più Bisonte a 5, più Orso a 6. L'identità «di terra» o «d'aria» segue l'animale anche quando il
Volo lo sposta nella pila.

**Conseguenza aritmetica.** Ogni animale si usa al massimo una volta per Luna, chiunque lo usi. In una Luna si spendono quindi al massimo
2 Magie in tutto a 4 teste, 3 a 5 teste e 4 a 6 teste. A 4 e 5 teste nessuno può esaurire le proprie 3 Magie dentro una sola Luna: le
Magie contano **solo tra una Luna e l'altra**. Per questo la Scintilla a 4 e 5 teste coincide con la variante «terra» (§3).

# 2. Metodo

- **Stesso motore**, con la via intermedia attivata da `MAKOKA_VAR=terramagie` (`technical/engine/makoka.hpp`). Prima di misurarla sono
  stati ricalcolati i risultati esatti delle regole attuali e della variante «terra» a 4 teste: sono **identici** a quelli già pubblicati.
- **Calcolo esatto**: `technical/engine/run_terramagie_exact.sh`, uscite in `technical/results/variante_terra_magie/`. Come per le regole
  attuali, a 5 e 6 teste la Tre Lune è calcolata in modo rapido (solo l'esito).
- **Simulazioni**: `technical/engine/run_terramagie_sims.sh` ripete tornei, agenti, semi e numeri di partite degli altri due regolamenti
  (46.400 partite, uscite in `simulations/variante_terra_magie/`). Tutte le partite sono state rigiocate da `technical/engine/tree`:
  ogni mossa è legale e ogni vincitore coincide con quello registrato.
- **Agenti di ricerca (AB).** La loro valutazione premia le Magie conservate, come con le regole attuali. Il confronto con le regole
  attuali è quindi pulito; quello con la variante «terra» eredita l'avvertenza di quel documento (lì non c'era nulla da conservare).

# 3. Risultati esatti (classe A a 4 teste, A/B a 5 e 6)

| | Regole attuali | Variante «terra» | Via intermedia |
|---|---|---|---|
| Chi vince con gioco perfetto (Tre Lune e Scintilla) | chi inizia | chi inizia | chi inizia |
| Prime mosse vincenti, Tre Lune a 4 teste | 1 su 20 | 4 su 20 | **4 su 20** |
| Prime mosse vincenti, Scintilla: 4 / 5 teste | 3 su 20 / 3 su 25 | 4 su 20 / 1 su 25 | **4 su 20 / 1 su 25** |
| Chi perde la prima Luna può vincere la partita? | sì, se ha più Magie | no, a nessuna altezza | **sì, se ha più Magie** |
| Tabelle della seconda e terza Luna rispetto a oggi | — | tutte diverse (la prima Luna decide) | **identiche a 5 e 6 teste; 2 caselle diverse a 4** |
| Durata della prima Luna perfetta, 4 teste (mezzi turni) | 101 | 91 | 91 |
| Posizioni della prima Luna: 4 / 5 teste | 1.267.894 / 32.061.440 | 79.635 / 2.057.111 | 134.652 / 4.420.555 (*) |
| Posizioni per la partita: 4 / 5 / 6 teste | 15,8 / ≥ 58,8 / ≥ 686 milioni | 0,32 / 8,2 / 181,8 milioni | **3,1 / ≥ 18,1 / ≥ 247 milioni** |
| Stato del calcolo a 6 teste | solo l'esito (26 minuti) | tutte le posizioni (17 minuti) | **solo l'esito** (11 minuti) |
| Posizioni vinte con una sola mossa vincente (Scintilla): 4 / 5 teste | 29% / 12% | 46% / 40% | 46% / 40% |
| Chi chiude l'apertura lascia all'avversario un totem vinto | 87% | 88% | 88% |
| Restricted play esatto (togliere Volo, Magie, Sonno, Rabbia, passi lunghi) | chi inizia perde sempre | chi inizia perde sempre | **chi inizia perde sempre** (4 e 5 teste) |

(*) Stessa partita della variante «terra»: il conteggio è più alto solo perché lo stato registra anche il contatore delle Magie, che in
una sola Luna non può esaurirsi.

**Le due caselle diverse a 4 teste.** Nella seconda Luna, chi l'inizia con 3 Magie contro 1 dell'avversario oggi vince la partita, nella
via intermedia no. Nello spareggio, chi l'inizia con 2 Magie contro 3 oggi perde, nella via intermedia vince. Il motivo è aritmetico
(§1): a 4 teste in una Luna si usano al massimo 2 Magie, quindi la terza vale meno di oggi.

**Lettura.**

- La teoria resta coerente in tutti e tre i regolamenti: niente patte, vince chi inizia, ogni meccanica serve.
- La via intermedia ha la **struttura** della Tre Lune di oggi (la risorsa decide le Lune successive) e, a 4 teste, la **varietà** della
  variante «terra» (4 prime mosse vincenti invece di 1).
- Il gioco si rimpicciolisce: circa 5 volte meno posizioni per la partita a 4 teste, 3 volte meno a 5 e 6 teste. Resta però fuori dalla
  portata di un calcolo completo a 6 teste con i mezzi usati qui.

# 4. Partite tra programmi

## 4.1 Vantaggio di chi inizia (C)

In tutti e tre i regolamenti, per ogni agente imperfetto e a ogni altezza, chi inizia vince circa la metà delle partite. Nella via
intermedia 2 serie su 39 hanno un risultato significativo al 5% (MCTS 1000 nella Tre Lune a 4 teste, 58%; AB6 nella Scintilla a 6
teste, 57,5%), come 2 su 39 con le regole attuali: con 39 confronti è quanto ci si aspetta per caso. Nel modello di Bradley–Terry il
vantaggio della prima mossa vale −2 Elo a 4 teste (IC −12…6), 2 a 5 (−11…12) e −3 a 6 (−14…8).

## 4.2 Rimonte e terza Luna (C)

![Lune 2 e 3 vinte da chi le inizia nei tre regolamenti](figures/confronto_rimonte.png)

| Agenti di ricerca (Greedy, AB3, AB4, AB6, AB8), 4 / 5 / 6 teste | Regole attuali | Variante «terra» | Via intermedia |
|---|---|---|---|
| Lune 2–3 vinte da chi le inizia (ha perso la precedente) | 40–46% / 37–42% / 21–32% | 49–52% / 48–54% / 48–53% | **48–58% / 44–50% / 41–45%** |
| Partite che arrivano alla terza Luna | 47–53% / 32–42% / 17–28% | 50–57% / 47–52% / 47–53% | **48–57% / 48–55% / 45–51%** |
| Rimonte (perde la prima Luna e vince la partita) | 28–36% / 15–24% / 9–16% | 24–33% / 22–27% / 20–27% | **22–26% / 30–35% / 25–39%** |
| Chi vince la prima Luna vince la partita | 64–72% / 76–85% / 84–91% | 67–76% / 73–78% / 73–80% | **74–78% / 66–71% / 61–75%** |

- **A 5 e 6 teste** la via intermedia risolve il problema delle rimonte rare (proposta B4 del rapporto) meglio della variante «terra»: le
  rimonte sono le più frequenti dei tre regolamenti e la terza Luna si gioca in circa metà delle partite.
- **A 4 teste** le rimonte calano un poco rispetto a oggi, pur con le Lune successive vinte più spesso da chi le inizia. Un'ipotesi (D):
  con 2 soli animali di terra le Magie spese in una Luna sono poche, quindi chi perde la prima Luna esce raramente con un vantaggio di
  Magie sufficiente.
- Con gioco perfetto chi vince la prima Luna vince sempre la partita in tutti e tre i regolamenti; i giocatori quasi perfetti (ε = 5–20%)
  vincono le Lune successive nel 37–46% dei casi nella via intermedia (43–47% oggi, 38–42% nella variante «terra»).

## 4.3 Durata e uso delle meccaniche (C)

| AB6 contro AB6, 4 / 5 / 6 teste | Regole attuali | Variante «terra» | Via intermedia |
|---|---|---|---|
| Mezzi turni per partita (Tre Lune) | 80 / 84 / 88 | 61 / 73 / 85 | **76 / 87 / 95** |
| Mezzi turni per Luna (Scintilla) | 41 / 52 / 56 | 23 / 30 / 35 | **30 / 40 / 48** |
| Voli per partita (Tre Lune) | 5,3 / 5,1 / 5,1 | 3,3 / 3,4 / 3,9 | **4,7 / 4,2 / 4,0** |
| Sonno + Rabbia per partita (Tre Lune) | 6,4 / 6,2 / 5,9 | 5,1 / 7,5 / 9,9 | **4,9 / 6,2 / 6,3** |
| Quota di Sonno | 62% / 60% / 53% | 59% / 56% / 55% | **60% / 53% / 52%** |

La Tre Lune dura quanto oggi, anzi un po' di più a 5 e 6 teste perché si arriva più spesso alla terza Luna. La singola Luna è più breve
di oggi ma più lunga che nella variante «terra». A 4 teste si usano meno Magie di oggi: ci sono solo 2 bersagli possibili per Luna.

## 4.4 Restricted play tra agenti (C)

![Restricted play nei tre regolamenti](figures/confronto_restricted.png)

| AB6 ristretto contro AB6 completo, % vittorie a 4 / 5 / 6 teste | Regole attuali | Variante «terra» | Via intermedia |
|---|---|---|---|
| senza Volo | 45 / 49 / 51 | 56 / 54 / 52 | 53 / 53 / 52 |
| senza Sonno | 42 / 50 / 46 | 37 / 44 / 45 | **32 / 35 / 44** |
| senza Rabbia | 45 / 44 / 50 | 51 / 45 / 43 | **41 / 43 / 43** |
| senza Sonno né Rabbia | 3 / 6 / 4 | 29 / 33 / 40 | **3 / 4 / 4** |
| solo rotazioni | 5 / 6 / 6 | 26 / 34 / 30 | **2 / 3 / 4** |
| rotazioni di 1 o 2 scatti | 0–1 | 0–1 | 0–1 |

- **Le Magie restano decisive** come oggi: chi rinuncia a spenderle perde quasi sempre.
- **Sonno e Rabbia singolarmente contano più di oggi**: senza Sonno AB6 vince il 32–35% a 4 e 5 teste (41–50% oggi), senza Rabbia il
  41–43% a ogni altezza. Sono gli scarti più netti tra le singole meccaniche nei tre regolamenti ($p < 0{,}001$ per il Sonno a 4 e 5
  teste e per la Rabbia a 4 teste). Con meno bersagli possibili, perdere una delle due capacità pesa di più.
- **Il Volo** tra agenti resta sostituibile (51–53%, nessuna differenza significativa).
- A gioco perfetto ogni meccanica resta indispensabile (A, §3).

## 4.5 Errori decisivi (4 teste, giudice esatto)

Partite di ciascun agente contro sé stesso (Tre Lune); ogni mossa giudicata dall'oracolo esatto del rispettivo regolamento.

| Errori decisivi ogni 100 mosse | Regole attuali | Variante «terra» | Via intermedia |
|---|---|---|---|
| Casuale | 29,4 | 40,0 | **39,4** |
| Greedy | 20,5 | 31,9 | **29,2** |
| AB6 | 16,6 | 27,6 | **26,0** |
| AB8 | 18,4 | 25,1 | **23,2** |
| Perfetto con il 20% di mosse casuali | 5,4 | 5,3 | 5,6 |
| Perfetto con il 5% di mosse casuali | 1,6 | 1,6 | 1,5 |

Il gioco a 4 teste è tagliente quanto nella variante «terra»: la singola Luna è la stessa (§1), con più posizioni in cui una sola mossa
vince. Una mossa a caso perde una posizione vinta molto più spesso di oggi.

## 4.6 Scala di forza e profondità (C)

- La **scala** resta lunga e ordinata (tabelle in appendice). A 4 teste il Perfetto è a 2.404 punti dal Casuale (3.350 oggi, 2.554 nella
  variante «terra»).
- **AB8 torna più forte di MCTS 5000** a 5 e 6 teste (di 449 e 681 Elo; oggi 839 e 680), come con le regole attuali; a 4 teste i due
  sono alla pari (37 Elo di differenza, entro l'incertezza). Nella variante «terra» MCTS 5000 era pari o superiore ad AB8: là la valutazione degli AB non aveva Magie da contare (§2).
- **Ogni mezzo turno di calcolo in più rende**: l'AB più profondo vince il 72–100% contro quello di un livello sotto, fino a 9 mezzi turni
  (65–100% oggi).

## 4.7 Varietà delle aperture

Gli agenti di ricerca giocano le aperture quasi uniformemente in tutti e tre i regolamenti (4,1–4,9 bit). Il **giocatore perfetto** a 4
teste usa 4 prime mosse con 1,99 bit di entropia, come nella variante «terra», contro 1 sola mossa e 0 bit con le regole attuali (A per il
conteggio, C per la frequenza).

## 4.8 Albero di gioco per partita intera (C)

| Tre Lune, $\log_{10}$ medio per partita, 4 / 5 / 6 teste | Regole attuali | Variante «terra» | Via intermedia |
|---|---|---|---|
| Programmi forti (Greedy, AB4, AB6, AB8) | 68–76 / 73–88 / 84–97 | 48–54 / 64–78 / 82–106 | **54–66 / 72–82 / 84–96** |
| Casuale | 47 / 57 / 68 | 38 / 55 / 72 | **38 / 52 / 65** |
| Perfetto (solo 4 teste) | 190 | 153 | **144** |

A 5 e 6 teste l'albero tra programmi forti è quello di oggi (tra Othello e Hex). A 4 teste si riduce di circa 10 ordini di grandezza, meno
che nella variante «terra», perché le partite durano di più.

# 5. Regolamento (E)

**Regole che restano come oggi:** le 3 Magie, il loro conteggio, la ricarica sull'1-1, il limite di una volta per animale e per Luna, gli
effetti di Sonno e Rabbia con le loro eccezioni.

**Regola nuova:** la distinzione terra/aria. È tematica (gli uccelli volano, gli animali di terra dormono e si arrabbiano) e facile da
ricordare, ma va mostrata sul totem quando il Volo sposta le teste.

**Effetto sulla complessità del regolamento:** non diminuisce, aumenta di poco. Il vantaggio è altrove: il tema diventa più coerente
(ogni animale ha un ruolo: gli uccelli volano, gli altri dormono o si arrabbiano) e il numero di scelte per mossa scende, quindi la
decisione «su chi uso la Magia» è più semplice. Quanto questo aiuti chi impara va misurato con persone (proposta A2 del rapporto).

# 6. Bilancio

| Aspetto | Regole attuali | Variante «terra» | Via intermedia | Giudizio sulla via intermedia |
|---|---|---|---|---|
| Semplicità delle regole | Magie, conteggio, ricarica | capacità degli animali, nessun conteggio | come oggi + terra/aria | ≈ / leggermente ↓ (E) |
| Coerenza tematica | Magie su qualsiasi animale | ruoli per tipo di animale | ruoli per tipo di animale | ↑ (E) |
| Strategia tra le Lune | le Magie decidono le Lune successive | assente | **come oggi** | ≈ (A) |
| Rimonte a 5 e 6 teste | rare | normali | **le più frequenti** | ↑ (C) |
| Rimonte a 4 teste | 28–36% | 24–33% | 22–26% | ↓ leggermente (C) |
| Varietà delle aperture ad alto livello (4 teste) | 1 prima mossa vincente | 4 | **4** | ↑ (A) |
| Peso di Sonno e Rabbia | decisivi (risorsa) | opzione tattica | **decisivi; singolarmente più di oggi** | ↑ (C) |
| Resistenza al gioco al computer | 6 teste solo l'esito | risolvibile a ogni altezza | **6 teste solo l'esito** | ≈ (A), gioco 3 volte più piccolo |
| Margine per l'errore (4 teste) | stretto | più stretto | più stretto | ↓ / ? (dipende da come lo vivono le persone) |
| Equilibrio tra chi inizia e chi risponde | ≈ 50% | ≈ 50% | ≈ 50% | ≈ (C) |
| Scintilla a 4 e 5 teste | — | — | **identica alla variante «terra»** | (A) |

# 7. Giudizio

Tra i tre regolamenti misurati, la via intermedia è quello che per la **Tre Lune** offre di più con meno rischi: tiene la decisione
strategica tra le Lune (le tabelle esatte a 5 e 6 teste sono identiche a quelle di oggi), rende le rimonte normali proprio alle altezze in
cui oggi sono rare, porta a 4 teste la varietà di aperture della variante «terra» e lascia Sonno e Rabbia decisivi.

I limiti: non semplifica il regolamento (aggiunge un vincolo tematico); a 4 teste le rimonte calano un poco e il gioco diventa più
tagliente; il gioco nel complesso è da 3 a 5 volte più piccolo e quindi un po' più esposto allo studio al computer.

Indicazioni, da verificare con persone prima di qualsiasi scelta:

- **Tre Lune**: la via intermedia è la candidata migliore tra le tre, soprattutto a 5 e 6 teste. Il playtest (proposta A2) dovrebbe
  confrontarla direttamente con le regole attuali sulle stesse persone.
- **Scintilla a 4 e 5 teste**: via intermedia e variante «terra» sono lo stesso gioco. Si può presentare la Scintilla con la regola più
  semplice («ogni animale di terra dorme o si arrabbia una volta per Luna», senza Magie da contare) e introdurre le Magie solo nella Tre
  Lune, senza cambiare nulla del gioco a 4 e 5 teste.
- **4 teste**: se le rimonte più rare dovessero pesare nel playtest, si può misurare una piccola correzione (per esempio una ricarica
  diversa sull'1-1). Non è stata calcolata.
- **Classifica online**: la situazione resta quella di oggi; vale la proposta B1 del rapporto.

# Appendice — Tabelle complete della via intermedia

Generate dagli stessi script del rapporto principale (`MAKOKA_SET=variante_terra_magie`). I valori delle regole attuali sono nel rapporto
principale, §7–11; quelli della variante «terra» in `reports/variante_terra/confronto.pdf`.

## Vantaggio di chi inizia, Tre Lune

| Teste | Agente | Partite distinte | Vince chi inizia % | IC 95% | p (test binomiale) | 1ª Luna vinta da chi la inizia % | Lune 2–3 vinte da chi le inizia (perdente della precedente) %, IC 95% | Partite alla 3ª Luna % | Rimonte (perde la 1ª Luna, vince) % | Mezzi turni |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | Casuale | 400 | 48,8 | 43,9–53,6 | 0,653 | 51,0 | 51,1 (47,1–55,0) | 51 | 25 | 41 |
| 4 | Greedy | 400 | 49,0 | 44,1–53,9 | 0,726 | 47,0 | 48,3 (44,3–52,3) | 49 | 26 | 62 |
| 4 | Tattico (AB3) | 400 | 51,7 | 46,9–56,6 | 0,516 | 46,2 | 49,3 (45,3–53,3) | 48 | 23 | 47 |
| 4 | MCTS 1000 | 200 | 58,0 | 51,1–64,6 | 0,028 | 58,0 | 53,2 (47,7–58,7) | 56 | 29 | 58 |
| 4 | MCTS 5000 | 100 | 40,0 | 30,9–49,8 | 0,057 | 54,0 | 47,3 (39,4–55,3) | 48 | 26 | 63 |
| 4 | AB4 | 400 | 49,2 | 44,4–54,1 | 0,803 | 55,8 | 51,3 (47,3–55,3) | 51 | 24 | 69 |
| 4 | AB6 | 200 | 51,5 | 44,6–58,3 | 0,724 | 50,0 | 55,9 (50,4–61,3) | 56 | 26 | 76 |
| 4 | AB8 | 100 | 49,0 | 39,4–58,7 | 0,920 | 55,0 | 57,7 (49,8–65,2) | 56 | 22 | 69 |
| 4 | Perfetto ε=20% | 200 | 49,0 | 42,2–55,9 | 0,832 | 56,0 | 45,7 (40,0–51,4) | 44 | 23 | 64 |
| 4 | Perfetto ε=5% | 200 | 54,0 | 47,1–60,8 | 0,289 | 54,0 | 36,7 (31,1–42,6) | 34 | 18 | 97 |
| 4 | Perfetto | 200 | 100,0 | 98,1–100,0 | < 0,001 | 100,0 | 46,2 (40,2–52,2) | 30 | 0 | 150 |
| 5 | Casuale | 400 | 48,0 | 43,1–52,9 | 0,453 | 48,8 | 48,7 (44,7–52,8) | 48 | 24 | 53 |
| 5 | Greedy | 400 | 49,2 | 44,4–54,1 | 0,803 | 50,0 | 44,4 (40,4–48,4) | 48 | 31 | 76 |
| 5 | Tattico (AB3) | 400 | 47,0 | 42,2–51,9 | 0,250 | 49,0 | 48,5 (44,5–52,4) | 55 | 34 | 57 |
| 5 | MCTS 1000 | 200 | 51,5 | 44,6–58,3 | 0,724 | 52,5 | 50,6 (45,1–56,2) | 54 | 30 | 65 |
| 5 | MCTS 5000 | 100 | 48,0 | 38,5–57,7 | 0,764 | 51,0 | 48,4 (40,7–56,2) | 55 | 35 | 70 |
| 5 | AB4 | 400 | 52,0 | 47,1–56,9 | 0,453 | 49,8 | 45,4 (41,5–49,4) | 50 | 32 | 86 |
| 5 | AB6 | 200 | 44,0 | 37,3–50,9 | 0,104 | 43,5 | 49,5 (43,9–55,1) | 52 | 30 | 87 |
| 5 | AB8 | 100 | 50,0 | 40,4–59,6 | 1,000 | 52,0 | 47,1 (39,3–54,9) | 53 | 34 | 82 |
| 6 | Casuale | 400 | 45,5 | 40,7–50,4 | 0,080 | 47,0 | 46,8 (42,8–50,8) | 46 | 24 | 62 |
| 6 | Greedy | 400 | 48,5 | 43,6–53,4 | 0,582 | 50,2 | 42,4 (38,4–46,4) | 46 | 30 | 83 |
| 6 | Tattico (AB3) | 400 | 54,0 | 49,1–58,8 | 0,121 | 54,2 | 43,5 (39,6–47,6) | 45 | 27 | 62 |
| 6 | MCTS 1000 | 200 | 53,5 | 46,6–60,3 | 0,358 | 50,5 | 52,1 (46,5–57,6) | 54 | 27 | 72 |
| 6 | MCTS 5000 | 100 | 45,0 | 35,6–54,8 | 0,368 | 52,0 | 40,7 (32,9–49,0) | 40 | 23 | 73 |
| 6 | AB4 | 400 | 49,0 | 44,1–53,9 | 0,726 | 47,5 | 42,3 (38,4–46,3) | 48 | 33 | 96 |
| 6 | AB6 | 200 | 49,0 | 42,2–55,9 | 0,832 | 45,0 | 41,2 (35,8–46,8) | 50 | 39 | 95 |
| 6 | AB8 | 100 | 43,0 | 33,7–52,8 | 0,193 | 48,0 | 44,8 (37,0–53,0) | 45 | 25 | 85 |


## Scintilla

| Teste | Agente | Partite distinte | Vince chi inizia % | IC 95% | p (test binomiale) | Mezzi turni | Chi chiude l'apertura vince % |
|---|---|---|---|---|---|---|---|
| 4 | Casuale | 400 | 49,2 | 44,4–54,1 | 0,803 | 16 | 53 |
| 4 | Greedy | 400 | 51,7 | 46,9–56,6 | 0,516 | 25 | 50 |
| 4 | AB4 | 400 | 50,5 | 45,6–55,4 | 0,881 | 28 | 52 |
| 4 | AB6 | 200 | 49,0 | 42,2–55,9 | 0,832 | 30 | 44 |
| 4 | Perfetto ε=5% | 200 | 52,5 | 45,6–59,3 | 0,525 | 51 | 47 |
| 4 | Perfetto | 100 | 100,0 | 96,3–100,0 | < 0,001 | 94 | 78 |
| 5 | Casuale | 400 | 46,2 | 41,4–51,1 | 0,147 | 22 | 52 |
| 5 | Greedy | 400 | 46,0 | 41,2–50,9 | 0,121 | 34 | 48 |
| 5 | AB4 | 400 | 49,5 | 44,6–54,4 | 0,881 | 39 | 53 |
| 5 | AB6 | 200 | 48,0 | 41,2–54,9 | 0,621 | 40 | 52 |
| 6 | Casuale | 400 | 48,0 | 43,1–52,9 | 0,453 | 27 | 51 |
| 6 | Greedy | 400 | 45,5 | 40,7–50,4 | 0,080 | 43 | 49 |
| 6 | AB4 | 400 | 50,5 | 45,6–55,4 | 0,881 | 48 | 48 |
| 6 | AB6 | 200 | 57,5 | 50,6–64,1 | 0,040 | 48 | 48 |


## Scala tra agenti

| Teste | Agente A | Agente B | Partite | Punteggio di A % | IC 95% | p |
|---|---|---|---|---|---|---|
| 4 | Casuale | Greedy | 200 | 1,5 | 0,5–4,3 | < 0,001 |
| 4 | Casuale | MCTS 1000 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 4 | Greedy | Tattico (AB3) | 200 | 6,5 | 3,8–10,8 | < 0,001 |
| 4 | Greedy | MCTS 1000 | 200 | 4,5 | 2,4–8,3 | < 0,001 |
| 4 | Tattico (AB3) | MCTS 1000 | 200 | 12,5 | 8,6–17,8 | < 0,001 |
| 4 | Tattico (AB3) | AB4 | 200 | 10,5 | 7,0–15,5 | < 0,001 |
| 4 | Tattico (AB3) | AB6 | 200 | 0,5 | 0,1–2,8 | < 0,001 |
| 4 | MCTS 1000 | MCTS 5000 | 200 | 10,0 | 6,6–14,9 | < 0,001 |
| 4 | MCTS 1000 | AB4 | 200 | 72,5 | 65,9–78,2 | < 0,001 |
| 4 | MCTS 5000 | AB4 | 200 | 84,5 | 78,8–88,9 | < 0,001 |
| 4 | MCTS 5000 | AB6 | 200 | 70,5 | 63,8–76,4 | < 0,001 |
| 4 | AB4 | AB6 | 200 | 9,0 | 5,8–13,8 | < 0,001 |
| 4 | AB4 | AB8 | 200 | 5,0 | 2,7–9,0 | < 0,001 |
| 4 | AB6 | AB8 | 200 | 11,5 | 7,8–16,7 | < 0,001 |
| 4 | Perfetto ε=20% | AB4 | 200 | 32,0 | 25,9–38,8 | < 0,001 |
| 4 | Perfetto ε=20% | AB6 | 200 | 19,5 | 14,6–25,5 | < 0,001 |
| 4 | Perfetto ε=20% | AB8 | 200 | 12,5 | 8,6–17,8 | < 0,001 |
| 4 | Perfetto ε=5% | AB6 | 200 | 68,5 | 61,8–74,5 | < 0,001 |
| 4 | Perfetto ε=5% | AB8 | 200 | 56,0 | 49,1–62,7 | 0,104 |
| 4 | Perfetto ε=5% | Perfetto ε=20% | 200 | 82,0 | 76,1–86,7 | < 0,001 |
| 4 | Perfetto | AB8 | 200 | 100,0 | 98,1–100,0 | < 0,001 |
| 4 | Perfetto | Perfetto ε=20% | 200 | 100,0 | 98,1–100,0 | < 0,001 |
| 4 | Perfetto | Perfetto ε=5% | 200 | 92,0 | 87,4–95,0 | < 0,001 |
| 5 | Casuale | Greedy | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 5 | Casuale | MCTS 1000 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 5 | Greedy | Tattico (AB3) | 200 | 1,0 | 0,3–3,6 | < 0,001 |
| 5 | Greedy | MCTS 1000 | 200 | 15,5 | 11,1–21,2 | < 0,001 |
| 5 | Tattico (AB3) | MCTS 1000 | 200 | 49,0 | 42,2–55,9 | 0,832 |
| 5 | Tattico (AB3) | AB4 | 200 | 3,0 | 1,4–6,4 | < 0,001 |
| 5 | Tattico (AB3) | AB6 | 200 | 1,0 | 0,3–3,6 | < 0,001 |
| 5 | MCTS 1000 | MCTS 5000 | 200 | 15,5 | 11,1–21,2 | < 0,001 |
| 5 | MCTS 1000 | AB4 | 200 | 22,0 | 16,8–28,2 | < 0,001 |
| 5 | MCTS 5000 | AB4 | 200 | 61,0 | 54,1–67,5 | 0,002 |
| 5 | MCTS 5000 | AB6 | 200 | 11,5 | 7,8–16,7 | < 0,001 |
| 5 | AB4 | AB6 | 200 | 6,0 | 3,5–10,2 | < 0,001 |
| 5 | AB4 | AB8 | 200 | 14,0 | 9,9–19,5 | < 0,001 |
| 5 | AB6 | AB8 | 200 | 24,0 | 18,6–30,4 | < 0,001 |
| 6 | Casuale | Greedy | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 6 | Casuale | MCTS 1000 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 6 | Greedy | Tattico (AB3) | 200 | 0,5 | 0,1–2,8 | < 0,001 |
| 6 | Greedy | MCTS 1000 | 200 | 33,0 | 26,9–39,8 | < 0,001 |
| 6 | Tattico (AB3) | MCTS 1000 | 200 | 77,5 | 71,2–82,7 | < 0,001 |
| 6 | Tattico (AB3) | AB4 | 200 | 2,0 | 0,8–5,0 | < 0,001 |
| 6 | Tattico (AB3) | AB6 | 200 | 1,0 | 0,3–3,6 | < 0,001 |
| 6 | MCTS 1000 | MCTS 5000 | 200 | 15,5 | 11,1–21,2 | < 0,001 |
| 6 | MCTS 1000 | AB4 | 200 | 9,0 | 5,8–13,8 | < 0,001 |
| 6 | MCTS 5000 | AB4 | 200 | 33,0 | 26,9–39,8 | < 0,001 |
| 6 | MCTS 5000 | AB6 | 200 | 1,0 | 0,3–3,6 | < 0,001 |
| 6 | AB4 | AB6 | 200 | 8,0 | 5,0–12,6 | < 0,001 |
| 6 | AB4 | AB8 | 200 | 9,0 | 5,8–13,8 | < 0,001 |
| 6 | AB6 | AB8 | 200 | 33,0 | 26,9–39,8 | < 0,001 |


## Rating di Bradley–Terry

| Teste | Agente | Elo (Casuale = 0) | IC 95% bootstrap |
|---|---|---|---|
| 4 | Casuale | 0 | 0–0 |
| 4 | Greedy | 728 | 578–1.546 |
| 4 | Tattico (AB3) | 1.112 | 962–1.914 |
| 4 | MCTS 1000 | 1.509 | 1.368–2.303 |
| 4 | MCTS 5000 | 1.816 | 1.676–2.607 |
| 4 | AB4 | 1.429 | 1.283–2.243 |
| 4 | AB6 | 1.674 | 1.530–2.471 |
| 4 | AB8 | 1.853 | 1.712–2.648 |
| 4 | Perfetto ε=20% | 1.414 | 1.263–2.223 |
| 4 | Perfetto ε=5% | 1.835 | 1.681–2.619 |
| 4 | Perfetto | 2.404 | 2.241–3.210 |
| 5 | Casuale | 0 | 0–0 |
| 5 | Greedy | 1.631 | 1.618–1.636 |
| 5 | Tattico (AB3) | 2.036 | 1.995–2.094 |
| 5 | MCTS 1000 | 2.063 | 2.002–2.129 |
| 5 | MCTS 5000 | 2.407 | 2.343–2.485 |
| 5 | AB4 | 2.369 | 2.311–2.434 |
| 5 | AB6 | 2.727 | 2.669–2.814 |
| 5 | AB8 | 2.856 | 2.784–2.951 |
| 6 | Casuale | 0 | 0–0 |
| 6 | Greedy | 1.663 | 1.651–1.676 |
| 6 | Tattico (AB3) | 2.062 | 2.029–2.102 |
| 6 | MCTS 1000 | 1.860 | 1.826–1.893 |
| 6 | MCTS 5000 | 2.231 | 2.174–2.308 |
| 6 | AB4 | 2.414 | 2.369–2.478 |
| 6 | AB6 | 2.816 | 2.751–2.897 |
| 6 | AB8 | 2.912 | 2.835–3.020 |

Vantaggio di chi inizia stimato nel modello: 4 teste -2 Elo (IC -12…6); 5 teste 2 Elo (IC -11…12); 6 teste -3 Elo (IC -14…8).


## Profondità di calcolo

| Teste | Confronto | Partite | Vince il più profondo % | IC 95% | ms per mossa (più profondo) | nodi per mossa (più profondo) |
|---|---|---|---|---|---|---|
| 4 | AB2 contro AB1 | 200 | 100,0 | 98,1–100,0 | 0,02 | 136 |
| 4 | AB3 contro AB2 | 200 | 92,5 | 88,0–95,4 | 0,06 | 246 |
| 4 | AB4 contro AB3 | 200 | 86,0 | 80,5–90,1 | 0,17 | 933 |
| 4 | AB5 contro AB4 | 200 | 85,5 | 80,0–89,7 | 0,43 | 2.078 |
| 4 | AB6 contro AB5 | 200 | 88,5 | 83,3–92,2 | 1,08 | 5.637 |
| 4 | AB7 contro AB6 | 200 | 79,0 | 72,8–84,1 | 2,53 | 10.903 |
| 4 | AB8 contro AB7 | 200 | 80,5 | 74,5–85,4 | 5,12 | 24.854 |
| 4 | AB9 contro AB8 | 200 | 75,0 | 68,6–80,5 | 9,95 | 43.826 |
| 5 | AB2 contro AB1 | 200 | 100,0 | 98,1–100,0 | 0,04 | 218 |
| 5 | AB3 contro AB2 | 200 | 97,0 | 93,6–98,6 | 0,10 | 389 |
| 5 | AB4 contro AB3 | 200 | 99,0 | 96,4–99,7 | 0,35 | 1.772 |
| 5 | AB5 contro AB4 | 200 | 96,0 | 92,3–98,0 | 0,90 | 4.089 |
| 5 | AB6 contro AB5 | 200 | 76,0 | 69,6–81,4 | 2,87 | 13.169 |
| 5 | AB7 contro AB6 | 200 | 72,0 | 65,4–77,8 | 7,32 | 27.590 |
| 5 | AB8 contro AB7 | 200 | 77,5 | 71,2–82,7 | 19,40 | 72.935 |
| 5 | AB9 contro AB8 | 200 | 78,0 | 71,8–83,2 | 47,91 | 133.849 |
| 6 | AB2 contro AB1 | 200 | 100,0 | 98,1–100,0 | 0,07 | 307 |
| 6 | AB3 contro AB2 | 200 | 99,0 | 96,4–99,7 | 0,18 | 575 |
| 6 | AB4 contro AB3 | 200 | 99,0 | 96,4–99,7 | 0,63 | 2.874 |
| 6 | AB5 contro AB4 | 200 | 97,5 | 94,3–98,9 | 1,76 | 7.101 |
| 6 | AB6 contro AB5 | 200 | 83,5 | 77,7–88,0 | 5,53 | 23.695 |
| 6 | AB7 contro AB6 | 200 | 73,0 | 66,5–78,7 | 16,08 | 55.106 |
| 6 | AB8 contro AB7 | 200 | 73,5 | 67,0–79,1 | 47,76 | 160.720 |
| 6 | AB9 contro AB8 | 200 | 84,0 | 78,3–88,4 | 139,18 | 330.170 |


## Restricted play

| Teste | Agente ristretto (contro AB6 completo) | Partite | Punteggio del ristretto % | IC 95% | p | Mezzi turni |
|---|---|---|---|---|---|---|
| 4 | AB6 senza Volo | 400 | 52,8 | 47,9–57,6 | 0,294 | 74 |
| 4 | AB6 senza Magie | 400 | 2,8 | 1,5–4,9 | < 0,001 | 51 |
| 4 | AB6 senza Sonno | 400 | 31,8 | 27,4–36,5 | < 0,001 | 74 |
| 4 | AB6 senza Rabbia | 400 | 40,8 | 36,0–45,6 | < 0,001 | 69 |
| 4 | AB6 solo rotazioni | 400 | 2,0 | 1,0–3,9 | < 0,001 | 51 |
| 4 | AB6 rotazioni di 1 scatto | 400 | 0,0 | 0,0–1,0 | < 0,001 | 54 |
| 4 | AB6 rotazioni ≤ 2 scatti | 400 | 0,5 | 0,1–1,8 | < 0,001 | 61 |
| 5 | AB6 senza Volo | 400 | 53,0 | 48,1–57,8 | 0,250 | 89 |
| 5 | AB6 senza Magie | 400 | 3,8 | 2,3–6,1 | < 0,001 | 56 |
| 5 | AB6 senza Sonno | 400 | 34,5 | 30,0–39,3 | < 0,001 | 92 |
| 5 | AB6 senza Rabbia | 400 | 42,8 | 38,0–47,6 | 0,004 | 85 |
| 5 | AB6 solo rotazioni | 400 | 3,2 | 1,9–5,5 | < 0,001 | 56 |
| 5 | AB6 rotazioni di 1 scatto | 400 | 0,0 | 0,0–1,0 | < 0,001 | 65 |
| 5 | AB6 rotazioni ≤ 2 scatti | 400 | 0,2 | 0,0–1,4 | < 0,001 | 72 |
| 6 | AB6 senza Volo | 200 | 51,5 | 44,6–58,3 | 0,724 | 94 |
| 6 | AB6 senza Magie | 200 | 3,5 | 1,7–7,0 | < 0,001 | 62 |
| 6 | AB6 senza Sonno | 200 | 44,0 | 37,3–50,9 | 0,104 | 99 |
| 6 | AB6 senza Rabbia | 200 | 42,5 | 35,9–49,4 | 0,040 | 89 |
| 6 | AB6 solo rotazioni | 200 | 3,5 | 1,7–7,0 | < 0,001 | 60 |
| 6 | AB6 rotazioni di 1 scatto | 200 | 0,0 | 0,0–1,9 | < 0,001 | 74 |
| 6 | AB6 rotazioni ≤ 2 scatti | 200 | 0,0 | 0,0–1,9 | < 0,001 | 77 |


## Errori decisivi (4 teste)

| Agente | Mosse giudicate | Errori decisivi | Errori ogni 100 mosse | di cui in apertura % |
|---|---|---|---|---|
| Casuale | 22175 | 8382 | 37,8 | 33 |
| Greedy | 37591 | 10695 | 28,5 | 29 |
| Tattico (AB3) | 37558 | 9696 | 25,8 | 37 |
| MCTS 1000 | 34487 | 7711 | 22,4 | 37 |
| MCTS 5000 | 23090 | 4534 | 19,6 | 37 |
| AB1 | 2423 | 845 | 34,9 | 44 |
| AB2 | 7228 | 1970 | 27,3 | 39 |
| AB3 | 9793 | 2409 | 24,6 | 35 |
| AB4 | 70705 | 16887 | 23,9 | 30 |
| AB5 | 11457 | 2816 | 24,6 | 31 |
| AB6 | 162384 | 39404 | 24,3 | 29 |
| AB7 | 11985 | 2685 | 22,4 | 33 |
| AB8 | 47761 | 7233 | 15,1 | 37 |
| AB9 | 6179 | 1196 | 19,4 | 37 |
| Perfetto ε=20% | 42086 | 2314 | 5,5 | 24 |
| Perfetto ε=5% | 49483 | 835 | 1,7 | 14 |
| Perfetto | 55005 | 0 | 0,0 | — |


## Scelte lungo le partite (4 teste)

| Partite di | Fase | Posizioni | Mosse legali (media) | Chi muove vince % | Mosse vincenti (media, se vince) | Una sola mossa vincente % | Al più 2 % |
|---|---|---|---|---|---|---|---|
| Casuale | apertura | 2624 | 14,0 | 67 | 6,1 | 18 | 43 |
| Casuale | gioco | 5568 | 8,0 | 72 | 3,3 | 43 | 65 |
| Greedy | apertura | 2536 | 14,1 | 67 | 6,3 | 17 | 41 |
| Greedy | gioco | 9389 | 7,1 | 65 | 3,2 | 44 | 61 |
| AB6 | apertura | 2575 | 14,1 | 67 | 6,0 | 17 | 43 |
| AB6 | gioco | 12427 | 7,7 | 63 | 3,4 | 44 | 60 |
| Perfetto | apertura | 2553 | 14,0 | 52 | 7,3 | 33 | 36 |
| Perfetto | gioco | 27212 | 9,8 | 50 | 2,1 | 76 | 85 |


## Aperture

| Teste | Agente | Partite | Prime mosse diverse | Entropia prima mossa (bit) | Massimo possibile (bit) | Coppie di mosse diverse | Entropia prime due (bit) | Prima mossa più frequente |
|---|---|---|---|---|---|---|---|---|
| 4 | Casuale | 400 | 20 | 4,27 | 4,32 | 232 | 7,68 | 1+3 (7%) |
| 4 | Greedy | 400 | 20 | 4,27 | 4,32 | 232 | 7,68 | 1+3 (7%) |
| 4 | Tattico (AB3) | 400 | 20 | 4,28 | 4,32 | 229 | 7,65 | 1+3 (7%) |
| 4 | MCTS 1000 | 200 | 20 | 4,21 | 4,32 | 143 | 7,02 | 0+4 (10%) |
| 4 | MCTS 5000 | 100 | 19 | 4,09 | 4,32 | 85 | 6,33 | 1+1 (10%) |
| 4 | AB4 | 400 | 20 | 4,28 | 4,32 | 229 | 7,65 | 1+3 (7%) |
| 4 | AB6 | 200 | 20 | 4,23 | 4,32 | 151 | 7,11 | 1+3 (9%) |
| 4 | AB8 | 100 | 20 | 4,20 | 4,32 | 88 | 6,40 | 0+2 (9%) |
| 4 | Perfetto ε=20% | 200 | 18 | 2,86 | 4,32 | 54 | 4,43 | 0+3 (27%) |
| 4 | Perfetto ε=5% | 200 | 9 | 2,18 | 4,32 | 22 | 3,11 | 0+3 (29%) |
| 4 | Perfetto | 200 | 4 | 1,99 | 4,32 | 7 | 2,61 | 3+5 (28%) |
| 5 | Casuale | 400 | 25 | 4,59 | 4,64 | 293 | 8,08 | 2+3 (6%) |
| 5 | Greedy | 400 | 25 | 4,59 | 4,64 | 293 | 8,08 | 2+3 (6%) |
| 5 | Tattico (AB3) | 400 | 25 | 4,61 | 4,64 | 281 | 8,00 | 2+4 (5%) |
| 5 | MCTS 1000 | 200 | 25 | 4,55 | 4,64 | 169 | 7,32 | 3+1 (7%) |
| 5 | MCTS 5000 | 100 | 24 | 4,29 | 4,64 | 89 | 6,42 | 1+3 (10%) |
| 5 | AB4 | 400 | 25 | 4,61 | 4,64 | 281 | 8,00 | 2+4 (5%) |
| 5 | AB6 | 200 | 25 | 4,56 | 4,64 | 167 | 7,30 | 1+5 (6%) |
| 5 | AB8 | 100 | 23 | 4,34 | 4,64 | 92 | 6,47 | 4+5 (8%) |
| 6 | Casuale | 400 | 30 | 4,84 | 4,91 | 307 | 8,15 | 2+2 (6%) |
| 6 | Greedy | 400 | 30 | 4,84 | 4,91 | 307 | 8,15 | 2+2 (6%) |
| 6 | Tattico (AB3) | 400 | 30 | 4,87 | 4,91 | 321 | 8,24 | 3+4 (5%) |
| 6 | MCTS 1000 | 200 | 30 | 4,80 | 4,91 | 178 | 7,42 | 1+4 (8%) |
| 6 | MCTS 5000 | 100 | 30 | 4,75 | 4,91 | 96 | 6,56 | 2+5 (6%) |
| 6 | AB4 | 400 | 30 | 4,87 | 4,91 | 321 | 8,24 | 3+4 (5%) |
| 6 | AB6 | 200 | 30 | 4,84 | 4,91 | 179 | 7,43 | 3+4 (6%) |
| 6 | AB8 | 100 | 28 | 4,67 | 4,91 | 95 | 6,54 | 3+4 (8%) |


## Albero di gioco per partita intera

| Modalità | Teste | Partite di | Partite | Mezzi turni per partita | Mosse legali medie | log10 per Luna (media) | log10 partita (media) | mediana | 90° percentile |
|---|---|---|---|---|---|---|---|---|---|
| Tre Lune | 4 | Casuale | 400 | 41 | 10,0 | 15 | 38 | 37 | 50 |
| Tre Lune | 4 | Greedy | 400 | 62 | 8,7 | 22 | 54 | 53 | 71 |
| Tre Lune | 4 | Tattico (AB3) | 400 | 47 | 9,2 | 16 | 41 | 40 | 56 |
| Tre Lune | 4 | MCTS 1000 | 200 | 58 | 8,4 | 19 | 49 | 49 | 63 |
| Tre Lune | 4 | MCTS 5000 | 100 | 63 | 8,2 | 21 | 53 | 51 | 71 |
| Tre Lune | 4 | AB4 | 400 | 69 | 8,8 | 24 | 60 | 59 | 82 |
| Tre Lune | 4 | AB6 | 200 | 76 | 8,8 | 26 | 66 | 68 | 87 |
| Tre Lune | 4 | AB8 | 100 | 69 | 8,7 | 23 | 59 | 58 | 82 |
| Tre Lune | 4 | Perfetto ε=20% | 200 | 64 | 10,1 | 25 | 60 | 57 | 87 |
| Tre Lune | 4 | Perfetto ε=5% | 200 | 97 | 10,2 | 40 | 92 | 88 | 133 |
| Tre Lune | 4 | Perfetto | 200 | 150 | 10,2 | 63 | 144 | 122 | 212 |
| Tre Lune | 5 | Casuale | 400 | 53 | 12,0 | 21 | 52 | 51 | 70 |
| Tre Lune | 5 | Greedy | 400 | 76 | 10,5 | 29 | 72 | 70 | 95 |
| Tre Lune | 5 | Tattico (AB3) | 400 | 57 | 11,5 | 22 | 55 | 54 | 72 |
| Tre Lune | 5 | MCTS 1000 | 200 | 65 | 10,7 | 24 | 60 | 60 | 78 |
| Tre Lune | 5 | MCTS 5000 | 100 | 70 | 10,2 | 25 | 64 | 63 | 82 |
| Tre Lune | 5 | AB4 | 400 | 86 | 10,4 | 32 | 81 | 81 | 106 |
| Tre Lune | 5 | AB6 | 200 | 87 | 10,5 | 32 | 82 | 80 | 105 |
| Tre Lune | 5 | AB8 | 100 | 82 | 10,4 | 30 | 77 | 78 | 99 |
| Tre Lune | 6 | Casuale | 400 | 62 | 14,1 | 26 | 65 | 65 | 85 |
| Tre Lune | 6 | Greedy | 400 | 83 | 12,6 | 34 | 84 | 83 | 113 |
| Tre Lune | 6 | Tattico (AB3) | 400 | 62 | 13,8 | 26 | 65 | 61 | 87 |
| Tre Lune | 6 | MCTS 1000 | 200 | 72 | 12,8 | 28 | 71 | 73 | 95 |
| Tre Lune | 6 | MCTS 5000 | 100 | 73 | 12,3 | 30 | 71 | 67 | 97 |
| Tre Lune | 6 | AB4 | 400 | 96 | 12,4 | 39 | 96 | 92 | 130 |
| Tre Lune | 6 | AB6 | 200 | 95 | 12,6 | 38 | 96 | 94 | 124 |
| Tre Lune | 6 | AB8 | 100 | 85 | 12,4 | 35 | 85 | 82 | 115 |
| Scintilla | 4 | Casuale | 400 | 16 | 10,0 | 15 | 15 | 15 | 20 |
| Scintilla | 4 | Greedy | 400 | 25 | 8,6 | 21 | 21 | 21 | 29 |
| Scintilla | 4 | AB4 | 400 | 28 | 8,8 | 24 | 24 | 24 | 33 |
| Scintilla | 4 | AB6 | 200 | 30 | 8,8 | 26 | 26 | 26 | 36 |
| Scintilla | 4 | Perfetto ε=5% | 200 | 51 | 10,6 | 50 | 50 | 49 | 84 |
| Scintilla | 4 | Perfetto | 100 | 94 | 10,3 | 92 | 92 | 91 | 95 |
| Scintilla | 5 | Casuale | 400 | 22 | 12,0 | 22 | 22 | 21 | 29 |
| Scintilla | 5 | Greedy | 400 | 34 | 10,2 | 31 | 31 | 30 | 41 |
| Scintilla | 5 | AB4 | 400 | 39 | 10,3 | 36 | 36 | 36 | 46 |
| Scintilla | 5 | AB6 | 200 | 40 | 10,2 | 37 | 37 | 37 | 48 |
| Scintilla | 6 | Casuale | 400 | 27 | 14,2 | 29 | 29 | 29 | 36 |
| Scintilla | 6 | Greedy | 400 | 44 | 11,7 | 43 | 43 | 43 | 53 |
| Scintilla | 6 | AB4 | 400 | 48 | 11,8 | 47 | 47 | 47 | 60 |
| Scintilla | 6 | AB6 | 200 | 48 | 11,8 | 47 | 47 | 47 | 59 |


## Costo degli agenti

| Teste | Agente | ms per mossa (circa) | nodi per mossa (circa) |
|---|---|---|---|
| 4 | Casuale | 0,000 | 10 |
| 4 | Greedy | 0,011 | 9 |
| 4 | Tattico (AB3) | 0,047 | 254 |
| 4 | MCTS 1000 | 1,398 | 5.103 |
| 4 | MCTS 5000 | 6,663 | 21.705 |
| 4 | AB4 | 0,151 | 900 |
| 4 | AB6 | 1,085 | 5.874 |
| 4 | AB8 | 5,208 | 25.612 |
| 4 | Perfetto ε=20% | 0,004 | 10 |
| 4 | Perfetto ε=5% | 0,004 | 10 |
| 4 | Perfetto | 0,003 | 10 |
| 5 | Casuale | 0,000 | 12 |
| 5 | Greedy | 0,022 | 11 |
| 5 | Tattico (AB3) | 0,096 | 401 |
| 5 | MCTS 1000 | 2,447 | 7.901 |
| 5 | MCTS 5000 | 11,194 | 34.394 |
| 5 | AB4 | 0,303 | 1.546 |
| 5 | AB6 | 2,931 | 13.168 |
| 5 | AB8 | 19,577 | 71.137 |
| 6 | Casuale | 0,000 | 14 |
| 6 | Greedy | 0,032 | 12 |
| 6 | Tattico (AB3) | 0,142 | 583 |
| 6 | MCTS 1000 | 3,324 | 9.982 |
| 6 | MCTS 5000 | 15,235 | 44.343 |
| 6 | AB4 | 0,526 | 2.518 |
| 6 | AB6 | 5,743 | 24.739 |
| 6 | AB8 | 48,893 | 160.207 |

