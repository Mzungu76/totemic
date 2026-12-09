---
title: "MAKOKA — Variante «una volta a partita»"
subtitle: "Confronto con le regole del 07/12/2026, la variante «terra» e la via intermedia: calcolo esatto e {{N_PARTITE}} partite simulate"
date: "9 dicembre 2026"
---

# Sintesi

Nella variante «una volta a partita» non ci sono Magie da contare: **ogni giocatore può addormentare oppure arrabbiare ciascun animale di
terra una sola volta per partita**. Resta il limite di oggi (ogni animale al massimo una volta per Luna, chiunque lo usi) e non c'è
ricarica sull'1-1. È stata misurata con lo stesso motore, gli stessi agenti, gli stessi semi e lo stesso numero di partite degli altri tre
regolamenti. **Non è stata implementata nell'app.** Classi di affidabilità come nel rapporto principale (A dimostrato, B probabile,
C indizio, D ipotesi, E parere).

**Risultato principale.** È il regolamento con la strategia tra le Lune più viva dei quattro misurati.

1. **Le rimonte sono le più frequenti** (C). Tra gli agenti di ricerca chi perde la prima Luna vince la partita nel 35–41% dei casi a 4
   teste, 30–44% a 5 e 37–40% a 6; con le regole attuali 28–36%, 15–24% e 9–16%. La terza Luna si gioca in circa metà delle partite a
   ogni altezza.
2. **Perdere una Luna può essere la mossa giusta** (A per l'esistenza, C per la frequenza). Il giocatore perfetto a 4 teste, che vince
   sempre la partita che inizia, **perde apposta la prima Luna nel 10% delle partite** per conservare i propri animali, e vince le due
   successive. Con gli altri tre regolamenti non succede mai.
3. **Conta quali animali restano, non solo quanti** (A). Nelle tabelle esatte tra le Lune a 4 teste il Puma vale come 2 Magie di oggi e il
   Lupo come 1. A 5 teste il Bisonte vale meno di Lupo e Puma, e la coppia Lupo + Puma batte le altre coppie.
4. **Regolamento più corto della via intermedia** (E). Spariscono il numero di Magie, il conteggio e la ricarica; resta un'informazione
   sul tavolo: quali animali ho già usato.
5. **Sonno e Rabbia restano importanti** (C). Rinunciare a entrambi costa a AB6 30–44 punti (44–47 oggi, 11–21 nella variante «terra»).
6. **La Scintilla è identica alla variante «terra» a ogni altezza** (A). In una sola Luna ogni animale si usa comunque una volta sola, quindi
   il limite per giocatore non entra mai in gioco.

**Cosa costa.** Il gioco è più piccolo di oggi: circa 7 volte meno posizioni per la partita a 4 teste (A). La Tre Lune a 6 teste è la più
difficile da calcolare dei quattro regolamenti: con le tabelle intere non entra in 13 GB di memoria, e il calcolo su richiesta dà l'esito
(vince chi inizia) in quasi 2 ore, contro 11–26 minuti degli altri regolamenti (§3). Il gioco è un po' più tagliente
di oggi, ma meno delle altre due varianti: il giocatore casuale fa 32 errori decisivi ogni 100 mosse a 4 teste (29 oggi, 39–40 nelle
altre varianti).

**In sintesi.** Per la Tre Lune questa variante fa meglio della via intermedia su ciò che il rapporto considerava il merito principale del
gioco (la decisione tra le Lune) e sul suo problema principale (le rimonte rare a 6 teste), con un regolamento più corto (§7).

# 1. I quattro regolamenti

| Elemento | Regole attuali | Variante «terra» | Via intermedia | **Una volta a partita** |
|---|---|---|---|---|
| Su quali animali Sonno e Rabbia | qualsiasi testa | solo di terra | solo di terra | **solo di terra** |
| Risorsa del giocatore | 3 Magie per partita | nessuna | 3 Magie per partita | **ogni animale di terra una volta per partita** (2, 3 o 4 usi a 4, 5, 6 teste) |
| Limite per Luna | ogni animale una volta, chiunque lo usi | uguale | uguale | **uguale** |
| Spareggio sull'1-1 | +1 Magia, fino a 3 | niente | +1 Magia, fino a 3 | **niente** |
| Effetti di Sonno e Rabbia, Volo | regolamento del 07/12/2026 | identici | identici | **identici** |

Animali di terra: Lupo e Puma a 4 teste, più Bisonte a 5, più Orso a 6. «Addormentare oppure arrabbiare»: se uso il Lupo per il Sonno non
posso più usarlo per la Rabbia nella stessa partita. L'avversario ha i propri usi, indipendenti dai miei, ma nella stessa Luna un animale
riceve al massimo una capacità.

# 2. Metodo

- **Stesso motore**, con la variante attivata da `MAKOKA_VAR=terrapartita` (`technical/engine/makoka.hpp`). Al posto del numero di Magie il
  motore tiene, per ogni giocatore, l'elenco degli animali di terra ancora usabili. Prima delle misure:
  - le regole attuali e le due varianti già misurate sono state ricalcolate: solutore e simulatore danno risultati **identici** a prima;
  - un controllo indipendente su 60.000 partite casuali a 4, 5 e 6 teste (314.715 usi di Sonno e Rabbia) non ha trovato nessun animale
    usato due volte dallo stesso giocatore, né due volte nella stessa Luna, né un uccello addormentato o arrabbiato.
- **Calcolo esatto**: `technical/engine/run_terrapartita_exact.sh`, uscite in `technical/results/variante_terra_partita/`. A 5 teste la
  Tre Lune è calcolata in modo rapido (solo l'esito), come per le regole attuali. A 6 teste le tabelle intere tra le Lune non entrano in
  memoria; è stato usato un calcolo **su richiesta** (modo `matchlazy`), che risolve solo le caselle che servono. A 4 e 5 teste dà lo stesso
  esito del calcolo completo, e a 5 teste coincide in tutte le 89 caselle che calcola.
- **Simulazioni**: `technical/engine/run_terrapartita_sims.sh` ripete tornei, agenti, semi e numeri di partite degli altri regolamenti
  ({{N_PARTITE}} partite, uscite in `simulations/variante_terra_partita/`). Tutte le partite sono state rigiocate da `technical/engine/tree`:
  ogni mossa è legale e ogni vincitore coincide con quello registrato.
- **Agenti di ricerca (AB).** La loro valutazione premia gli usi conservati (30 punti per uso), come premia le Magie con le regole attuali.
  Il confronto con le regole attuali e con la via intermedia è quindi omogeneo.

# 3. Risultati esatti (classe A a 4 teste, A/B a 5 e 6)

| | Regole attuali | Variante «terra» | Via intermedia | **Una volta a partita** |
|---|---|---|---|---|
| Chi vince con gioco perfetto (Tre Lune e Scintilla) | chi inizia | chi inizia | chi inizia | **chi inizia** (Tre Lune a 6 teste: vince chi inizia) |
| Prime mosse vincenti, Tre Lune a 4 teste | 1 su 20 | 4 su 20 | 4 su 20 | **3 su 20** |
| Prime mosse vincenti, Scintilla: 4 / 5 / 6 teste | 3 su 20 / 3 su 25 / — | 4 su 20 / 1 su 25 / 4 su 30 | 4 su 20 / 1 su 25 / — | **4 su 20 / 1 su 25 / 4 su 30** (stessa Scintilla della variante «terra») |
| Chi perde la prima Luna può vincere la partita? | sì, se ha più Magie | no | sì, se ha più Magie | **sì, a seconda degli animali che restano** |
| Il giocatore perfetto perde a volte la prima Luna? | mai | mai | mai | **sì, nel 10% delle partite** (4 teste) |
| Durata della prima Luna perfetta, 4 teste (mezzi turni) | 101 | 91 | 91 | **77** |
| Posizioni per la partita: 4 / 5 teste | 15,8 / ≥ 58,8 milioni | 0,32 / 8,2 milioni | 3,1 / ≥ 18,1 milioni | **2,2 / ≥ 43,8 milioni** |
| Posizioni della Scintilla a 6 teste | — | 45,4 milioni | — | 172,2 milioni (*) |
| Stato del calcolo a 6 teste | solo l'esito (26 min) | tutte le posizioni (17 min) | solo l'esito (11 min) | **solo l'esito, su richiesta (333 caselle, 112 min)** |
| Posizioni vinte con una sola mossa vincente (Luna con tutte le risorse, 4 teste) | 19,6% | 46,1% | 37,3% | **34,2%** |
| Chi chiude l'apertura lascia all'avversario un totem vinto | 87% | 88% | 88% | **88%** |
| Restricted play esatto (togliere Volo, Sonno e Rabbia, Sonno, Rabbia, passi lunghi) | chi inizia perde sempre | chi inizia perde sempre | chi inizia perde sempre | **chi inizia perde sempre** (4 e 5 teste) |

(*) Stessa partita della variante «terra»: le posizioni sono di più solo perché lo stato registra anche gli animali ancora usabili da
ciascun giocatore, che in una sola Luna non possono esaurirsi.

**Le tabelle tra le Lune.** Dicono chi vince la partita con gioco perfetto quando inizia la seconda Luna (dopo aver perso la prima) o
la terza, a seconda degli animali che restano a ciascuno.

- **A 4 teste** hanno esattamente la forma delle tabelle di oggi, con il Lupo al posto di 1 Magia, il Puma al posto di 2 e la coppia al
  posto di 3. Allo spareggio, chi inizia con il solo Puma batte chi ha il solo Lupo; a ruoli invertiti perde.
- **A 5 teste** il Bisonte vale meno di Lupo e Puma; due animali battono uno solo, ma la coppia Lupo + Puma batte le coppie con il Bisonte.
- Quindi la scelta di **quale** animale usare in una Luna pesa sulle Lune successive: è una decisione strategica nuova, che le Magie di
  oggi (tutte uguali) non hanno.

**Il sacrificio della prima Luna.** Nelle 200 partite tra giocatori perfetti a 4 teste, chi inizia vince sempre la partita, ma nel 10% dei
casi perde la prima Luna e vince le due successive. Il giocatore perfetto sceglie a caso tra le mosse vincenti: esistono quindi linee
vincenti che passano per la sconfitta nella prima Luna, cioè risparmiare gli animali vale più di una Luna. Con le altre regole nessuna
delle 200 partite perfette mostra questo comportamento.

# 4. Partite tra programmi

## 4.1 Vantaggio di chi inizia (C)

In tutti e quattro i regolamenti, per ogni agente imperfetto e a ogni altezza, chi inizia vince circa la metà delle partite. Nella variante
una sola serie su 39 è significativa al 5% (il giocatore casuale a 5 teste, 44,8% per chi inizia): con 39 confronti è quanto ci si aspetta
per caso. Nel modello di Bradley–Terry il vantaggio della prima mossa vale 5 Elo a 4 teste (IC −4…15), −1 a 5 (−11…10) e −4 a 6 (−16…8).

## 4.2 Rimonte e terza Luna (C)

![Lune 2 e 3 vinte da chi le inizia nei quattro regolamenti](figures/confronto_rimonte.png)

| Agenti di ricerca (Greedy, AB3, AB4, AB6, AB8), 4 / 5 / 6 teste | Regole attuali | Variante «terra» | Via intermedia | **Una volta a partita** |
|---|---|---|---|---|
| Rimonte (perde la prima Luna e vince la partita) | 28–36 / 15–24 / 9–16% | 24–33 / 22–27 / 20–27% | 22–26 / 30–35 / 25–39% | **35–41 / 30–44 / 37–40%** |
| Chi vince la prima Luna vince la partita | 64–72 / 76–85 / 84–91% | 67–76 / 73–78 / 73–80% | 74–78 / 66–71 / 61–75% | **59–65 / 56–70 / 60–63%** |
| Partite che arrivano alla terza Luna | 47–53 / 32–42 / 17–28% | 50–57 / 47–52 / 47–53% | 48–57 / 48–55 / 45–51% | **52–57 / 46–58 / 51–55%** |
| Lune 2–3 vinte da chi le inizia (ha perso la precedente) | 40–46 / 37–42 / 21–32% | 49–52 / 48–54 / 48–53% | 48–58 / 44–50 / 41–45% | **44–48 / 42–45 / 42–46%** |

- Le rimonte sono le più frequenti dei quattro regolamenti a 4 e 6 teste, e tra le più frequenti a 5.
- Chi ha perso una Luna inizia la successiva e la vince un po' meno della metà delle volte, eppure le rimonte crescono. La spiegazione
  più semplice (D, coerente con il §3): chi vince la prima Luna spende di solito più animali, e arriva alle Lune successive con meno
  risorse. La risorsa riequilibra la partita da sola, senza la ricarica sull'1-1.
- I giocatori quasi perfetti (ε = 5–20%) rimontano nel 25–26% delle partite e vincono le Lune successive nel 46–51% dei casi (oggi 23–26% e
  43–47%).

## 4.3 Durata e uso delle meccaniche (C)

| AB6 contro AB6, 4 / 5 / 6 teste | Regole attuali | Variante «terra» | Via intermedia | **Una volta a partita** |
|---|---|---|---|---|
| Mezzi turni per partita (Tre Lune) | 80 / 84 / 88 | 61 / 73 / 85 | 76 / 87 / 95 | **65 / 83 / 105** |
| Mezzi turni per Luna (Scintilla) | 41 / 52 / 56 | 23 / 30 / 35 | 30 / 40 / 48 | **30 / 40 / 48** |
| Voli per partita (Tre Lune) | 5,3 / 5,1 / 5,1 | 3,3 / 3,4 / 3,9 | 4,7 / 4,2 / 4,0 | **4,1 / 4,3 / 4,4** |
| Sonno + Rabbia per partita (Tre Lune) | 6,4 / 6,2 / 5,9 | 5,1 / 7,5 / 9,9 | 4,9 / 6,2 / 6,3 | **3,6 / 5,3 / 7,1** |
| Quota di Sonno | 62% / 60% / 53% | 59% / 56% / 55% | 60% / 53% / 52% | **63% / 53% / 47%** |

A 4 teste ognuno ha solo 2 usi per tutta la partita, quindi Sonno e Rabbia sono rari (3,6 per partita in due giocatori). A 6 teste gli usi
salgono a 4 a testa e la partita è la più lunga dei quattro regolamenti. Nella Scintilla a 4 e 5 teste le partite sono identiche a quelle
della via intermedia anche per gli AB: lì un uso costa esattamente come una Magia.

## 4.4 Restricted play tra agenti (C)

![Restricted play nei quattro regolamenti](figures/confronto_restricted.png)

| AB6 ristretto contro AB6 completo, % vittorie a 4 / 5 / 6 teste | Regole attuali | Variante «terra» | Via intermedia | **Una volta a partita** |
|---|---|---|---|---|
| senza Volo | 45 / 49 / 51 | 56 / 54 / 52 | 53 / 53 / 52 | **50 / 47 / 54** |
| senza Sonno | 42 / 50 / 46 | 37 / 44 / 45 | 32 / 35 / 44 | **35 / 36 / 52** |
| senza Rabbia | 45 / 44 / 50 | 51 / 45 / 43 | 41 / 43 / 43 | **52 / 48 / 38** |
| senza Sonno né Rabbia | 3 / 6 / 4 | 29 / 33 / 40 | 3 / 4 / 4 | **20 / 9 / 7** |
| solo rotazioni | 5 / 6 / 6 | 26 / 34 / 30 | 2 / 3 / 4 | **22 / 9 / 4** |
| rotazioni di 1 o 2 scatti | 0–1 | 0–1 | 0–1 | **0** |

- **Sonno e Rabbia restano decisivi**, soprattutto a 5 e 6 teste, dove ci sono più usi. A 4 teste, con soli 2 usi a partita, rinunciarvi
  costa meno (20% invece del 3% di oggi).
- **Il Sonno pesa a 4 e 5 teste** (35–36%, $p < 0{,}001$), **la Rabbia a 6** (37,5%, $p < 0{,}001$); negli altri casi la singola
  capacità non ha effetto misurabile.
- **Il Volo** tra agenti resta sostituibile (47–54%, nessuna differenza significativa).
- A gioco perfetto ogni meccanica resta indispensabile (A, §3).

## 4.5 Errori decisivi (4 teste, giudice esatto)

Partite di ciascun agente contro sé stesso (Tre Lune); ogni mossa giudicata dall'oracolo esatto del rispettivo regolamento.

| Errori decisivi ogni 100 mosse | Regole attuali | Variante «terra» | Via intermedia | **Una volta a partita** |
|---|---|---|---|---|
| Casuale | 29,4 | 40,0 | 39,4 | **32,3** |
| Greedy | 20,5 | 31,9 | 29,2 | **22,9** |
| AB6 | 16,6 | 27,6 | 26,0 | **19,1** |
| AB8 | 18,4 | 25,1 | 23,2 | **19,5** |
| Perfetto con il 20% di mosse casuali | 5,4 | 5,3 | 5,6 | **5,2** |
| Perfetto con il 5% di mosse casuali | 1,6 | 1,6 | 1,5 | **1,6** |

Il margine per l'errore è vicino a quello di oggi, più largo che nelle altre due varianti: con gli usi sparsi su tutta la partita le Lune
sono meno taglienti.

## 4.6 Scala di forza e profondità (C)

- La **scala** resta lunga e ordinata (tabelle in appendice). A 4 teste il Perfetto è a 3.029 punti dal Casuale: più vicino ai 3.350 di oggi
  che alle altre due varianti (2.554 e 2.404). Una scala lunga vuol dire più gradini di abilità da salire.
- **AB8 è più forte di MCTS 5000** a ogni altezza (di 200, 378 e 538 Elo), come con le regole attuali.
- **Ogni mezzo turno di calcolo in più rende**: l'AB più profondo vince il 65–100% contro quello di un livello sotto, fino a 9 mezzi turni
  (come oggi).

## 4.7 Varietà delle aperture

Gli agenti di ricerca giocano le aperture quasi uniformemente in tutti i regolamenti (4,1–4,9 bit). Il **giocatore perfetto** a 4 teste usa
3 prime mosse con 1,58 bit di entropia, contro 1 sola mossa e 0 bit con le regole attuali e 4 mosse e 1,99 bit nelle altre due varianti
(A per il conteggio, C per la frequenza).

## 4.8 Albero di gioco per partita intera (C)

| Tre Lune, $\log_{10}$ medio per partita, 4 / 5 / 6 teste | Regole attuali | Variante «terra» | Via intermedia | **Una volta a partita** |
|---|---|---|---|---|
| Programmi forti (Greedy, AB4, AB6, AB8) | 68–76 / 73–88 / 84–97 | 48–54 / 64–78 / 82–106 | 54–66 / 72–82 / 84–96 | **48–56 / 66–77 / 88–103** |
| Casuale | 47 / 57 / 68 | 38 / 55 / 72 | 38 / 52 / 65 | **35 / 51 / 68** |
| Perfetto (solo 4 teste) | 190 | 153 | 144 | **136** |

A 4 teste l'albero è tra i più piccoli dei quattro regolamenti (partite più brevi, pochi usi); a 6 teste è tra i più grandi, perché la
partita dura di più.

# 5. Regolamento (E)

**Regole che spariscono rispetto a oggi:** il numero di Magie (3), il loro conteggio, la ricarica sull'1-1.

**Regole che restano:** gli effetti di Sonno e Rabbia con le loro eccezioni; il limite di una volta per animale e per Luna.

**Regole nuove:** la distinzione terra/aria; «ogni giocatore usa ciascun animale di terra una volta per partita».

**Effetto sulla complessità del regolamento.** Il regolamento si accorcia rispetto a oggi e alla via intermedia: niente numero da
ricordare, niente eccezione per lo spareggio. Serve però un modo per ricordare quali animali ciascuno ha già usato: in un gioco fisico un
segnalino per animale e per giocatore (2, 3 o 4 a testa), nell'app un'icona. È un'informazione visibile e tematica («il mio Lupo ha già
dormito»), più facile da seguire di un contatore. Quanto aiuti chi impara va misurato con persone (proposta A2 del rapporto).

# 6. Bilancio

| Aspetto | Regole attuali | Variante «terra» | Via intermedia | Una volta a partita | Giudizio |
|---|---|---|---|---|---|
| Semplicità delle regole | Magie, conteggio, ricarica | nessun conteggio | come oggi + terra/aria | usi per animale, niente ricarica | ↑ rispetto a oggi (E) |
| Strategia tra le Lune | le Magie (tutte uguali) | assente | come oggi | **quali animali conservare; a volte conviene perdere una Luna** | ↑ (A) |
| Rimonte (4 / 5 / 6 teste) | 28–36 / 15–24 / 9–16% | 24–33 / 22–27 / 20–27% | 22–26 / 30–35 / 25–39% | **35–41 / 30–44 / 37–40%** | ↑ (C) |
| Varietà delle aperture ad alto livello (4 teste) | 1 prima mossa vincente | 4 | 4 | 3 | ↑ (A) |
| Peso di Sonno e Rabbia | decisivi | opzione tattica | decisivi | decisivi a 5–6 teste, meno a 4 | ≈ / ↓ a 4 teste (C) |
| Margine per l'errore (4 teste) | 29 errori ogni 100 mosse | 40 | 39 | 32 | ≈ (C) |
| Lunghezza della scala di forza (4 teste) | 3.350 Elo | 2.554 | 2.404 | 3.029 | ≈ (C) |
| Resistenza al gioco al computer | 6 teste solo l'esito | risolvibile a ogni altezza | 6 teste solo l'esito | 6 teste solo l'esito, il calcolo più pesante dei quattro | (A) |
| Equilibrio tra chi inizia e chi risponde | ≈ 50% | ≈ 50% | ≈ 50% | ≈ 50% | ≈ (C) |

# 7. Giudizio

Tra i quattro regolamenti misurati, «una volta a partita» è quello che rende la **Tre Lune** più strategica: la risorsa è fatta di animali
diversi tra loro, la scelta di quale usare pesa sulle Lune successive, e con gioco perfetto può convenire perdere una Luna per vincere la
partita. Le rimonte sono le più frequenti a 4 e 6 teste senza bisogno della ricarica sull'1-1, il margine per l'errore resta vicino a
quello di oggi e il regolamento si accorcia.

I limiti: a 4 teste ognuno ha solo 2 usi per partita, quindi Sonno e Rabbia contano meno che oggi; il gioco a 4 teste è più piccolo;
serve un modo chiaro per mostrare quali animali ciascuno ha già usato.

Indicazioni, da verificare con persone prima di qualsiasi scelta:

- **Tre Lune**: è la candidata più forte, soprattutto a 5 e 6 teste. Nel playtest (proposta A2) conviene confrontarla direttamente con le
  regole attuali e con la via intermedia sulle stesse persone, misurando anche se i giocatori capiscono il valore diverso degli animali.
- **Scintilla**: a ogni altezza è identica alla variante «terra». Un'unica regola («ogni animale di terra dorme o si arrabbia una volta per
  Luna; nella Tre Lune, inoltre, ciascuno di voi può usare ogni animale una volta sola») copre entrambe le modalità.
- **4 teste**: se 2 usi per partita sembrassero pochi, si può misurare una piccola correzione (per esempio un uso in più sull'1-1). Non è
  stata calcolata.
- **Classifica online**: vale la proposta B1 del rapporto.

# Appendice — Tabelle complete della variante

Generate dagli stessi script del rapporto principale (`MAKOKA_SET=variante_terra_partita`). I valori degli altri regolamenti sono nel
rapporto principale (§7–11), in `reports/variante_terra/confronto.pdf` e in `reports/variante_terra_magie/confronto.pdf`.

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
