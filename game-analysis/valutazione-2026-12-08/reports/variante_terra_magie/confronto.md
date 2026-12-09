---
title: "MAKOKA — Via intermedia «terra con Magie»"
subtitle: "Confronto con le regole del 07/12/2026 e con la variante «animali di terra»: calcolo esatto e {{N_PARTITE}} partite simulate"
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
  ({{N_PARTITE}} partite, uscite in `simulations/variante_terra_magie/`). Tutte le partite sono state rigiocate da `technical/engine/tree`:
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
