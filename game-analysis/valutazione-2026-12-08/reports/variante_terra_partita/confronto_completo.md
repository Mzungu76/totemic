---
title: "MAKOKA — Variante «una volta a partita»"
subtitle: "Confronto con le regole del 07/12/2026, la variante «terra» e la via intermedia: calcolo esatto e 46.400 partite simulate"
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
  (46.400 partite, uscite in `simulations/variante_terra_partita/`). Tutte le partite sono state rigiocate da `technical/engine/tree`:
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

| Teste | Agente | Partite distinte | Vince chi inizia % | IC 95% | p (test binomiale) | 1ª Luna vinta da chi la inizia % | Lune 2–3 vinte da chi le inizia (perdente della precedente) %, IC 95% | Partite alla 3ª Luna % | Rimonte (perde la 1ª Luna, vince) % | Mezzi turni |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | Casuale | 400 | 47,8 | 42,9–52,6 | 0,395 | 51,0 | 48,1 (44,1–52,2) | 48 | 25 | 38 |
| 4 | Greedy | 400 | 54,2 | 49,4–59,1 | 0,099 | 47,0 | 44,4 (40,5–48,4) | 52 | 36 | 56 |
| 4 | Tattico (AB3) | 400 | 49,5 | 44,6–54,4 | 0,881 | 46,2 | 47,3 (43,4–51,3) | 54 | 35 | 44 |
| 4 | MCTS 1000 | 200 | 53,5 | 46,6–60,3 | 0,358 | 58,0 | 47,2 (41,7–52,8) | 54 | 34 | 51 |
| 4 | MCTS 5000 | 100 | 45,0 | 35,6–54,8 | 0,368 | 54,0 | 45,1 (37,4–53,0) | 53 | 37 | 55 |
| 4 | AB4 | 400 | 49,5 | 44,6–54,4 | 0,881 | 55,8 | 47,6 (43,7–51,5) | 57 | 39 | 64 |
| 4 | AB6 | 200 | 50,5 | 43,6–57,4 | 0,944 | 50,0 | 43,9 (38,4–49,5) | 52 | 36 | 65 |
| 4 | AB8 | 100 | 53,0 | 43,3–62,5 | 0,617 | 56,0 | 43,5 (35,9–51,4) | 54 | 41 | 63 |
| 4 | Perfetto ε=20% | 200 | 48,0 | 41,2–54,9 | 0,621 | 49,5 | 46,1 (40,5–51,8) | 46 | 26 | 60 |
| 4 | Perfetto ε=5% | 200 | 54,5 | 47,6–61,3 | 0,229 | 51,0 | 51,2 (45,5–56,7) | 52 | 26 | 95 |
| 4 | Perfetto | 200 | 100,0 | 98,1–100,0 | < 0,001 | 90,0 | 43,3 (37,5–49,3) | 34 | 10 | 136 |
| 5 | Casuale | 400 | 44,8 | 40,0–49,6 | 0,040 | 48,8 | 49,6 (45,6–53,6) | 49 | 24 | 51 |
| 5 | Greedy | 400 | 48,8 | 43,9–53,6 | 0,653 | 50,0 | 42,1 (38,1–46,1) | 46 | 30 | 72 |
| 5 | Tattico (AB3) | 400 | 47,2 | 42,4–52,1 | 0,294 | 49,0 | 45,5 (41,6–49,4) | 58 | 44 | 54 |
| 5 | MCTS 1000 | 200 | 46,5 | 39,7–53,4 | 0,358 | 52,5 | 50,6 (45,1–56,2) | 54 | 30 | 63 |
| 5 | MCTS 5000 | 100 | 49,0 | 39,4–58,7 | 0,920 | 51,0 | 41,7 (33,9–49,8) | 44 | 28 | 66 |
| 5 | AB4 | 400 | 48,8 | 43,9–53,6 | 0,653 | 49,8 | 43,6 (39,7–47,5) | 52 | 37 | 82 |
| 5 | AB6 | 200 | 51,5 | 44,6–58,3 | 0,724 | 43,5 | 41,6 (36,2–47,1) | 54 | 44 | 83 |
| 5 | AB8 | 100 | 54,0 | 44,3–63,4 | 0,484 | 52,0 | 41,6 (34,0–49,6) | 49 | 36 | 78 |
| 6 | Casuale | 400 | 49,0 | 44,1–53,9 | 0,726 | 48,0 | 49,3 (45,3–53,3) | 49 | 24 | 65 |
| 6 | Greedy | 400 | 48,2 | 43,4–53,1 | 0,516 | 51,0 | 44,2 (40,3–48,2) | 53 | 39 | 91 |
| 6 | Tattico (AB3) | 400 | 52,2 | 47,4–57,1 | 0,395 | 54,0 | 42,0 (38,1–45,9) | 51 | 38 | 66 |
| 6 | MCTS 1000 | 200 | 44,0 | 37,3–50,9 | 0,104 | 51,0 | 43,1 (37,6–48,8) | 48 | 33 | 74 |
| 6 | MCTS 5000 | 100 | 51,0 | 41,3–60,6 | 0,920 | 50,0 | 39,9 (32,2–48,0) | 43 | 29 | 80 |
| 6 | AB4 | 400 | 48,0 | 43,1–52,9 | 0,453 | 47,2 | 44,6 (40,8–48,6) | 54 | 39 | 104 |
| 6 | AB6 | 200 | 49,5 | 42,6–56,4 | 0,944 | 45,0 | 45,5 (40,0–51,0) | 55 | 40 | 105 |
| 6 | AB8 | 100 | 47,0 | 37,5–56,7 | 0,617 | 54,0 | 46,1 (38,4–54,0) | 54 | 37 | 94 |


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
| 6 | Casuale | 400 | 46,8 | 41,9–51,6 | 0,211 | 27 | 52 |
| 6 | Greedy | 400 | 45,8 | 40,9–50,6 | 0,099 | 44 | 49 |
| 6 | AB4 | 400 | 50,5 | 45,6–55,4 | 0,881 | 49 | 48 |
| 6 | AB6 | 200 | 55,0 | 48,1–61,7 | 0,179 | 48 | 46 |


## Scala tra agenti

| Teste | Agente A | Agente B | Partite | Punteggio di A % | IC 95% | p |
|---|---|---|---|---|---|---|
| 4 | Casuale | Greedy | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 4 | Casuale | MCTS 1000 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 4 | Greedy | Tattico (AB3) | 200 | 7,5 | 4,6–12,0 | < 0,001 |
| 4 | Greedy | MCTS 1000 | 200 | 12,0 | 8,2–17,2 | < 0,001 |
| 4 | Tattico (AB3) | MCTS 1000 | 200 | 27,0 | 21,3–33,5 | < 0,001 |
| 4 | Tattico (AB3) | AB4 | 200 | 9,0 | 5,8–13,8 | < 0,001 |
| 4 | Tattico (AB3) | AB6 | 200 | 5,5 | 3,1–9,6 | < 0,001 |
| 4 | MCTS 1000 | MCTS 5000 | 200 | 14,0 | 9,9–19,5 | < 0,001 |
| 4 | MCTS 1000 | AB4 | 200 | 46,5 | 39,7–53,4 | 0,358 |
| 4 | MCTS 5000 | AB4 | 200 | 66,0 | 59,2–72,2 | < 0,001 |
| 4 | MCTS 5000 | AB6 | 200 | 34,0 | 27,8–40,8 | < 0,001 |
| 4 | AB4 | AB6 | 200 | 19,0 | 14,2–25,0 | < 0,001 |
| 4 | AB4 | AB8 | 200 | 11,5 | 7,8–16,7 | < 0,001 |
| 4 | AB6 | AB8 | 200 | 20,5 | 15,5–26,6 | < 0,001 |
| 4 | Perfetto ε=20% | AB4 | 200 | 22,5 | 17,3–28,8 | < 0,001 |
| 4 | Perfetto ε=20% | AB6 | 200 | 14,0 | 9,9–19,5 | < 0,001 |
| 4 | Perfetto ε=20% | AB8 | 200 | 11,0 | 7,4–16,1 | < 0,001 |
| 4 | Perfetto ε=5% | AB6 | 200 | 64,5 | 57,7–70,8 | < 0,001 |
| 4 | Perfetto ε=5% | AB8 | 200 | 58,0 | 51,1–64,6 | 0,028 |
| 4 | Perfetto ε=5% | Perfetto ε=20% | 200 | 85,0 | 79,4–89,3 | < 0,001 |
| 4 | Perfetto | AB8 | 200 | 100,0 | 98,1–100,0 | < 0,001 |
| 4 | Perfetto | Perfetto ε=20% | 200 | 100,0 | 98,1–100,0 | < 0,001 |
| 4 | Perfetto | Perfetto ε=5% | 200 | 90,5 | 85,6–93,8 | < 0,001 |
| 5 | Casuale | Greedy | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 5 | Casuale | MCTS 1000 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 5 | Greedy | Tattico (AB3) | 200 | 3,0 | 1,4–6,4 | < 0,001 |
| 5 | Greedy | MCTS 1000 | 200 | 12,0 | 8,2–17,2 | < 0,001 |
| 5 | Tattico (AB3) | MCTS 1000 | 200 | 42,0 | 35,4–48,9 | 0,028 |
| 5 | Tattico (AB3) | AB4 | 200 | 5,5 | 3,1–9,6 | < 0,001 |
| 5 | Tattico (AB3) | AB6 | 200 | 2,0 | 0,8–5,0 | < 0,001 |
| 5 | MCTS 1000 | MCTS 5000 | 200 | 11,5 | 7,8–16,7 | < 0,001 |
| 5 | MCTS 1000 | AB4 | 200 | 22,0 | 16,8–28,2 | < 0,001 |
| 5 | MCTS 5000 | AB4 | 200 | 61,5 | 54,6–68,0 | 0,001 |
| 5 | MCTS 5000 | AB6 | 200 | 22,5 | 17,3–28,8 | < 0,001 |
| 5 | AB4 | AB6 | 200 | 10,5 | 7,0–15,5 | < 0,001 |
| 5 | AB4 | AB8 | 200 | 13,5 | 9,4–18,9 | < 0,001 |
| 5 | AB6 | AB8 | 200 | 21,0 | 15,9–27,2 | < 0,001 |
| 6 | Casuale | Greedy | 200 | 0,5 | 0,1–2,8 | < 0,001 |
| 6 | Casuale | MCTS 1000 | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 6 | Greedy | Tattico (AB3) | 200 | 0,0 | 0,0–1,9 | < 0,001 |
| 6 | Greedy | MCTS 1000 | 200 | 16,0 | 11,6–21,7 | < 0,001 |
| 6 | Tattico (AB3) | MCTS 1000 | 200 | 57,0 | 50,1–63,7 | 0,056 |
| 6 | Tattico (AB3) | AB4 | 200 | 2,0 | 0,8–5,0 | < 0,001 |
| 6 | Tattico (AB3) | AB6 | 200 | 1,0 | 0,3–3,6 | < 0,001 |
| 6 | MCTS 1000 | MCTS 5000 | 200 | 11,0 | 7,4–16,1 | < 0,001 |
| 6 | MCTS 1000 | AB4 | 200 | 14,0 | 9,9–19,5 | < 0,001 |
| 6 | MCTS 5000 | AB4 | 200 | 46,5 | 39,7–53,4 | 0,358 |
| 6 | MCTS 5000 | AB6 | 200 | 11,5 | 7,8–16,7 | < 0,001 |
| 6 | AB4 | AB6 | 200 | 3,5 | 1,7–7,0 | < 0,001 |
| 6 | AB4 | AB8 | 200 | 9,5 | 6,2–14,4 | < 0,001 |
| 6 | AB6 | AB8 | 200 | 26,5 | 20,9–33,0 | < 0,001 |


## Rating di Bradley–Terry

| Teste | Agente | Elo (Casuale = 0) | IC 95% bootstrap |
|---|---|---|---|
| 4 | Casuale | 0 | 0–0 |
| 4 | Greedy | 1.564 | 1.555–1.575 |
| 4 | Tattico (AB3) | 1.880 | 1.827–1.937 |
| 4 | MCTS 1000 | 2.055 | 1.996–2.129 |
| 4 | MCTS 5000 | 2.296 | 2.240–2.381 |
| 4 | AB4 | 2.172 | 2.123–2.244 |
| 4 | AB6 | 2.375 | 2.325–2.455 |
| 4 | AB8 | 2.496 | 2.442–2.581 |
| 4 | Perfetto ε=20% | 2.056 | 1.989–2.132 |
| 4 | Perfetto ε=5% | 2.506 | 2.457–2.589 |
| 4 | Perfetto | 3.029 | 2.945–3.157 |
| 5 | Casuale | 0 | 0–0 |
| 5 | Greedy | 1.625 | 1.615–1.633 |
| 5 | Tattico (AB3) | 2.032 | 1.979–2.094 |
| 5 | MCTS 1000 | 2.095 | 2.042–2.166 |
| 5 | MCTS 5000 | 2.458 | 2.396–2.559 |
| 5 | AB4 | 2.384 | 2.326–2.468 |
| 5 | AB6 | 2.669 | 2.601–2.759 |
| 5 | AB8 | 2.836 | 2.766–2.930 |
| 6 | Casuale | 0 | 0–0 |
| 6 | Greedy | 933 | 741–1.633 |
| 6 | Tattico (AB3) | 1.380 | 1.180–2.117 |
| 6 | MCTS 1000 | 1.338 | 1.152–2.078 |
| 6 | MCTS 5000 | 1.742 | 1.551–2.496 |
| 6 | AB4 | 1.764 | 1.569–2.510 |
| 6 | AB6 | 2.141 | 1.955–2.905 |
| 6 | AB8 | 2.279 | 2.080–3.070 |

Vantaggio di chi inizia stimato nel modello: 4 teste 5 Elo (IC -4…15); 5 teste -1 Elo (IC -11…10); 6 teste -4 Elo (IC -16…8).


## Profondità di calcolo

| Teste | Confronto | Partite | Vince il più profondo % | IC 95% | ms per mossa (più profondo) | nodi per mossa (più profondo) |
|---|---|---|---|---|---|---|
| 4 | AB2 contro AB1 | 200 | 100,0 | 98,1–100,0 | 0,03 | 136 |
| 4 | AB3 contro AB2 | 200 | 97,0 | 93,6–98,6 | 0,06 | 241 |
| 4 | AB4 contro AB3 | 200 | 89,5 | 84,5–93,0 | 0,19 | 874 |
| 4 | AB5 contro AB4 | 200 | 87,0 | 81,6–91,0 | 0,39 | 1.948 |
| 4 | AB6 contro AB5 | 200 | 73,5 | 67,0–79,1 | 0,99 | 4.987 |
| 4 | AB7 contro AB6 | 200 | 69,5 | 62,8–75,5 | 2,55 | 9.619 |
| 4 | AB8 contro AB7 | 200 | 69,5 | 62,8–75,5 | 5,20 | 21.881 |
| 4 | AB9 contro AB8 | 200 | 65,0 | 58,2–71,3 | 9,97 | 37.577 |
| 5 | AB2 contro AB1 | 200 | 100,0 | 98,1–100,0 | 0,04 | 217 |
| 5 | AB3 contro AB2 | 200 | 98,5 | 95,7–99,5 | 0,09 | 375 |
| 5 | AB4 contro AB3 | 200 | 96,0 | 92,3–98,0 | 0,38 | 1.632 |
| 5 | AB5 contro AB4 | 200 | 93,0 | 88,6–95,8 | 0,96 | 3.825 |
| 5 | AB6 contro AB5 | 200 | 79,5 | 73,4–84,5 | 2,60 | 11.357 |
| 5 | AB7 contro AB6 | 200 | 75,5 | 69,1–80,9 | 6,65 | 24.664 |
| 5 | AB8 contro AB7 | 200 | 71,0 | 64,4–76,8 | 17,72 | 62.255 |
| 5 | AB9 contro AB8 | 200 | 81,5 | 75,5–86,3 | 43,54 | 118.166 |
| 6 | AB2 contro AB1 | 200 | 100,0 | 98,1–100,0 | 0,06 | 307 |
| 6 | AB3 contro AB2 | 200 | 98,5 | 95,7–99,5 | 0,13 | 535 |
| 6 | AB4 contro AB3 | 200 | 97,0 | 93,6–98,6 | 0,57 | 2.604 |
| 6 | AB5 contro AB4 | 200 | 96,5 | 93,0–98,3 | 1,75 | 6.341 |
| 6 | AB6 contro AB5 | 200 | 86,0 | 80,5–90,1 | 5,19 | 19.817 |
| 6 | AB7 contro AB6 | 200 | 75,5 | 69,1–80,9 | 15,64 | 46.592 |
| 6 | AB8 contro AB7 | 200 | 73,0 | 66,5–78,7 | 42,11 | 130.835 |
| 6 | AB9 contro AB8 | 200 | 82,5 | 76,6–87,1 | 123,73 | 284.665 |


## Restricted play

| Teste | Agente ristretto (contro AB6 completo) | Partite | Punteggio del ristretto % | IC 95% | p | Mezzi turni |
|---|---|---|---|---|---|---|
| 4 | AB6 senza Volo | 400 | 50,2 | 45,4–55,1 | 0,960 | 65 |
| 4 | AB6 senza Magie | 400 | 19,5 | 15,9–23,7 | < 0,001 | 52 |
| 4 | AB6 senza Sonno | 400 | 35,2 | 30,7–40,1 | < 0,001 | 64 |
| 4 | AB6 senza Rabbia | 400 | 51,7 | 46,9–56,6 | 0,516 | 62 |
| 4 | AB6 solo rotazioni | 400 | 22,2 | 18,4–26,6 | < 0,001 | 53 |
| 4 | AB6 rotazioni di 1 scatto | 400 | 0,0 | 0,0–1,0 | < 0,001 | 50 |
| 4 | AB6 rotazioni ≤ 2 scatti | 400 | 0,2 | 0,0–1,4 | < 0,001 | 54 |
| 5 | AB6 senza Volo | 400 | 46,8 | 41,9–51,6 | 0,211 | 85 |
| 5 | AB6 senza Magie | 400 | 8,5 | 6,1–11,6 | < 0,001 | 57 |
| 5 | AB6 senza Sonno | 400 | 35,8 | 31,2–40,6 | < 0,001 | 86 |
| 5 | AB6 senza Rabbia | 400 | 47,5 | 42,7–52,4 | 0,342 | 80 |
| 5 | AB6 solo rotazioni | 400 | 8,8 | 6,4–11,9 | < 0,001 | 56 |
| 5 | AB6 rotazioni di 1 scatto | 400 | 0,0 | 0,0–1,0 | < 0,001 | 64 |
| 5 | AB6 rotazioni ≤ 2 scatti | 400 | 0,0 | 0,0–1,0 | < 0,001 | 69 |
| 6 | AB6 senza Volo | 200 | 54,0 | 47,1–60,8 | 0,289 | 105 |
| 6 | AB6 senza Magie | 200 | 6,5 | 3,8–10,8 | < 0,001 | 63 |
| 6 | AB6 senza Sonno | 200 | 52,0 | 45,1–58,8 | 0,621 | 109 |
| 6 | AB6 senza Rabbia | 200 | 37,5 | 31,1–44,4 | < 0,001 | 94 |
| 6 | AB6 solo rotazioni | 200 | 3,5 | 1,7–7,0 | < 0,001 | 61 |
| 6 | AB6 rotazioni di 1 scatto | 200 | 0,0 | 0,0–1,9 | < 0,001 | 80 |
| 6 | AB6 rotazioni ≤ 2 scatti | 200 | 0,0 | 0,0–1,9 | < 0,001 | 84 |


## Errori decisivi (4 teste)

| Agente | Mosse giudicate | Errori decisivi | Errori ogni 100 mosse | di cui in apertura % |
|---|---|---|---|---|
| Casuale | 21079 | 6468 | 30,7 | 41 |
| Greedy | 34387 | 7612 | 22,1 | 41 |
| Tattico (AB3) | 35726 | 7576 | 21,2 | 51 |
| MCTS 1000 | 33032 | 6409 | 19,4 | 48 |
| MCTS 5000 | 22571 | 3860 | 17,1 | 46 |
| AB1 | 2392 | 807 | 33,7 | 47 |
| AB2 | 6571 | 1532 | 23,3 | 52 |
| AB3 | 8775 | 1673 | 19,1 | 51 |
| AB4 | 67701 | 11969 | 17,7 | 44 |
| AB5 | 10700 | 1842 | 17,2 | 46 |
| AB6 | 152021 | 26248 | 17,3 | 42 |
| AB7 | 11222 | 1991 | 17,7 | 48 |
| AB8 | 47216 | 5855 | 12,4 | 48 |
| AB9 | 5757 | 960 | 16,7 | 50 |
| Perfetto ε=20% | 40580 | 1992 | 4,9 | 25 |
| Perfetto ε=5% | 49531 | 801 | 1,6 | 13 |
| Perfetto | 52516 | 0 | 0,0 | — |


## Scelte lungo le partite (4 teste)

| Partite di | Fase | Posizioni | Mosse legali (media) | Chi muove vince % | Mosse vincenti (media, se vince) | Una sola mossa vincente % | Al più 2 % |
|---|---|---|---|---|---|---|---|
| Casuale | apertura | 2647 | 14,1 | 68 | 6,4 | 18 | 39 |
| Casuale | gioco | 5258 | 7,7 | 66 | 4,2 | 37 | 52 |
| Greedy | apertura | 2638 | 14,0 | 67 | 6,4 | 18 | 38 |
| Greedy | gioco | 8095 | 6,9 | 60 | 3,6 | 41 | 54 |
| AB6 | apertura | 2688 | 14,0 | 67 | 6,2 | 18 | 39 |
| AB6 | gioco | 10682 | 7,4 | 59 | 3,4 | 43 | 57 |
| Perfetto | apertura | 2667 | 14,3 | 50 | 7,7 | 23 | 33 |
| Perfetto | gioco | 25569 | 10,9 | 50 | 2,2 | 68 | 82 |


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
| 4 | Perfetto ε=20% | 200 | 18 | 2,53 | 4,32 | 45 | 3,99 | 1+5 (32%) |
| 4 | Perfetto ε=5% | 200 | 8 | 1,78 | 4,32 | 20 | 2,79 | 1+5 (36%) |
| 4 | Perfetto | 200 | 3 | 1,58 | 4,32 | 6 | 2,24 | 2+2 (36%) |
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
| 6 | MCTS 1000 | 200 | 30 | 4,80 | 4,91 | 172 | 7,36 | 3+1 (6%) |
| 6 | MCTS 5000 | 100 | 29 | 4,63 | 4,91 | 95 | 6,54 | 4+5 (7%) |
| 6 | AB4 | 400 | 30 | 4,87 | 4,91 | 321 | 8,24 | 3+4 (5%) |
| 6 | AB6 | 200 | 30 | 4,84 | 4,91 | 179 | 7,43 | 3+4 (6%) |
| 6 | AB8 | 100 | 28 | 4,67 | 4,91 | 95 | 6,54 | 3+4 (8%) |


## Albero di gioco per partita intera

| Modalità | Teste | Partite di | Partite | Mezzi turni per partita | Mosse legali medie | log10 per Luna (media) | log10 partita (media) | mediana | 90° percentile |
|---|---|---|---|---|---|---|---|---|---|
| Tre Lune | 4 | Casuale | 400 | 38 | 9,9 | 14 | 35 | 35 | 47 |
| Tre Lune | 4 | Greedy | 400 | 56 | 8,7 | 19 | 48 | 48 | 62 |
| Tre Lune | 4 | Tattico (AB3) | 400 | 44 | 9,1 | 15 | 38 | 38 | 51 |
| Tre Lune | 4 | MCTS 1000 | 200 | 51 | 8,5 | 17 | 43 | 42 | 57 |
| Tre Lune | 4 | MCTS 5000 | 100 | 55 | 8,5 | 18 | 46 | 45 | 65 |
| Tre Lune | 4 | AB4 | 400 | 64 | 8,7 | 21 | 55 | 54 | 72 |
| Tre Lune | 4 | AB6 | 200 | 65 | 8,7 | 22 | 56 | 55 | 72 |
| Tre Lune | 4 | AB8 | 100 | 63 | 8,8 | 21 | 54 | 53 | 73 |
| Tre Lune | 4 | Perfetto ε=20% | 200 | 60 | 10,1 | 23 | 56 | 55 | 75 |
| Tre Lune | 4 | Perfetto ε=5% | 200 | 95 | 10,5 | 36 | 91 | 89 | 129 |
| Tre Lune | 4 | Perfetto | 200 | 136 | 11,3 | 58 | 136 | 122 | 189 |
| Tre Lune | 5 | Casuale | 400 | 51 | 11,8 | 20 | 51 | 50 | 64 |
| Tre Lune | 5 | Greedy | 400 | 72 | 10,1 | 27 | 66 | 65 | 86 |
| Tre Lune | 5 | Tattico (AB3) | 400 | 54 | 11,1 | 20 | 52 | 51 | 65 |
| Tre Lune | 5 | MCTS 1000 | 200 | 63 | 10,5 | 23 | 58 | 57 | 75 |
| Tre Lune | 5 | MCTS 5000 | 100 | 66 | 10,0 | 25 | 60 | 61 | 78 |
| Tre Lune | 5 | AB4 | 400 | 82 | 10,1 | 30 | 75 | 75 | 96 |
| Tre Lune | 5 | AB6 | 200 | 83 | 10,2 | 30 | 76 | 76 | 97 |
| Tre Lune | 5 | AB8 | 100 | 78 | 10,0 | 29 | 71 | 70 | 93 |
| Tre Lune | 6 | Casuale | 400 | 65 | 13,7 | 27 | 68 | 68 | 88 |
| Tre Lune | 6 | Greedy | 400 | 90 | 11,7 | 35 | 88 | 88 | 113 |
| Tre Lune | 6 | Tattico (AB3) | 400 | 66 | 12,8 | 26 | 66 | 65 | 86 |
| Tre Lune | 6 | MCTS 1000 | 200 | 74 | 12,3 | 29 | 72 | 73 | 92 |
| Tre Lune | 6 | MCTS 5000 | 100 | 80 | 11,9 | 32 | 77 | 75 | 102 |
| Tre Lune | 6 | AB4 | 400 | 104 | 11,6 | 40 | 101 | 101 | 126 |
| Tre Lune | 6 | AB6 | 200 | 105 | 11,7 | 40 | 103 | 104 | 128 |
| Tre Lune | 6 | AB8 | 100 | 94 | 11,6 | 36 | 92 | 90 | 118 |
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
| Scintilla | 6 | Casuale | 400 | 27 | 14,1 | 29 | 29 | 29 | 37 |
| Scintilla | 6 | Greedy | 400 | 44 | 11,7 | 43 | 43 | 43 | 55 |
| Scintilla | 6 | AB4 | 400 | 49 | 11,7 | 48 | 48 | 47 | 61 |
| Scintilla | 6 | AB6 | 200 | 48 | 11,7 | 48 | 48 | 47 | 60 |


## Costo degli agenti

| Teste | Agente | ms per mossa (circa) | nodi per mossa (circa) |
|---|---|---|---|
| 4 | Casuale | 0,000 | 10 |
| 4 | Greedy | 0,014 | 9 |
| 4 | Tattico (AB3) | 0,055 | 248 |
| 4 | MCTS 1000 | 1,641 | 5.031 |
| 4 | MCTS 5000 | 7,645 | 21.502 |
| 4 | AB4 | 0,174 | 853 |
| 4 | AB6 | 1,204 | 5.393 |
| 4 | AB8 | 5,291 | 22.111 |
| 4 | Perfetto ε=20% | 0,005 | 10 |
| 4 | Perfetto ε=5% | 0,005 | 10 |
| 4 | Perfetto | 0,004 | 11 |
| 5 | Casuale | 0,000 | 12 |
| 5 | Greedy | 0,021 | 10 |
| 5 | Tattico (AB3) | 0,094 | 381 |
| 5 | MCTS 1000 | 2,646 | 7.673 |
| 5 | MCTS 5000 | 11,669 | 33.170 |
| 5 | AB4 | 0,298 | 1.449 |
| 5 | AB6 | 2,741 | 11.859 |
| 5 | AB8 | 17,183 | 60.281 |
| 6 | Casuale | 0,000 | 14 |
| 6 | Greedy | 0,032 | 12 |
| 6 | Tattico (AB3) | 0,137 | 532 |
| 6 | MCTS 1000 | 3,705 | 10.451 |
| 6 | MCTS 5000 | 17,843 | 46.364 |
| 6 | AB4 | 0,516 | 2.284 |
| 6 | AB6 | 5,661 | 21.620 |
| 6 | AB8 | 44,906 | 135.464 |

