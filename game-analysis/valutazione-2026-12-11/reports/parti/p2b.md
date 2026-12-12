## 13. Varietà strategica

**Mosse disponibili e strategie competitive sono due cose diverse.** Il gioco offre in media 11–15 mosse; quante di queste sono
*competitive*?

| Misura (4 teste) | Valore | Evidenza |
|---|---|---|
| Prime mosse legali | 20 | [A] |
| Prime mosse che vincono con gioco perfetto (Tre Lune) | **2** (R0+5, R3+4) | [A] |
| Entropia della prima mossa, agenti euristici (massimo log₂20 = 4,32 bit) | 4,30 bit | [C] |
| Entropia della prima mossa, agente perfetto | **0,98 bit** (R0+5 58%, R3+4 42%) | [C] |
| Prime coppie di mosse distinte (perfetto, 100 partite indipendenti) | 31 (4,75 bit) | [C] |
| Partite perfette tutte diverse dopo 8 mezze mosse | 99 su 100 | [C] |
| Mosse che conservano la vittoria in posizione vinta | ~4 su 14 in apertura, ~3 su 10 dopo | [B] |

**Lettura** [C/E].

- Gli agenti euristici aprono in modo **uniforme** (entropia quasi massima), ma non per varietà strategica: per **indifferenza**. La loro
  valutazione non distingue le aperture, e scelgono a caso tra mosse che giudicano uguali. Le archiviazioni degli agenti casuale, avido,
  tattico, ab2 e ab4 hanno addirittura le stesse aperture, partita per partita (stessi semi): prova che la valutazione non interviene.
- Il giocatore perfetto **concentra tutto in due aperture** (1 bit). Dopo le prime mosse le partite si diversificano rapidamente (99 partite
  perfette su 100 diverse dopo 8 mezze mosse): la varietà c'è **nel mezzo della partita**, non nelle scelte di apertura.
- Nelle partite perfette le mosse sono per l'84% rotazioni; tra le speciali il Volo è la più usata (6,1 a partita), poi Sonno (4,4), Balzo
  (4,2), Rabbia (3,3) [C]. Le Magie sono usate quasi tutte (7,7 su 8). **Non esistono strategie alternative** «aggressive» o «difensive»: la
  strategia vincente è una, quella della tabella del § 9.2, e la varietà è tattica.

Non ho usato il *clustering* comportamentale: con una sola strategia vincente e agenti euristici che aprono a caso, non avrebbe avuto
oggetto.

---

## 14. Strategie dominanti

### 14.1 Strategie dimostrate [A, 4 teste]

| # | Strategia | Descrizione | Posizioni | Frequenza / effetto | Gravità | Rimedio |
|---|---|---|---|---|---|---|
| 1 | **Contabilità delle Magie** | All'inizio di ogni Luna decisiva, chi inizia vince se ha ≥ Magie dell'avversario | tutte le partenze di Luna, 16 combinazioni | determina il vincitore di ogni Luna con gioco perfetto | **alta**: riduce la strategia a un conteggio | Magie non simmetriche o non conservabili; vedi § 20 |
| 2 | **Due aperture vincenti** | R0+5 o R3+4 (Tre Lune), R0+5 o R3+5 (Scintilla) | posizione iniziale | 2 su 20 | alta per i giocatori esperti, nulla per i principianti | apertura variabile o pie rule |
| 3 | **Chi chiude l'apertura** | dopo la chiusura dell'apertura, chi muove vince nell'87,7% dei totem | 625 totem a 4 teste | l'apertura è una lotta di parità | media: è il cuore del gioco, ma è sbilanciata | nessuno necessario; documentarla nel tutorial |

*Sequenza dimostrativa* (partita perfetta, archivio `simulations/games/perf_n4_perf_vs_perf.txt`, prima riga): si apre con `R0+5` e la
partita arriva sempre alla terza Luna, decisa dalla Magia di vantaggio di chi la inizia.

### 14.2 Strategie empiricamente superiori [C]

- **Non sprecare Magie**: il tattico, che non spende Magie se ha un'alternativa sicura, batte l'avido 99,8% e pareggia con ab2.
- **Volo come mossa più usata tra le speciali** nelle partite perfette: riapre un legame senza spendere gettoni.

### 14.3 Restricted play: quanto pesa ogni meccanica

Metodo (Jaffe et al. 2012, in forma esatta) [B]: 3000 posizioni campionate da partite reali (Scintilla, 4 teste, dopo l'apertura e in
apertura); per ognuna il solutore calcola il valore con le regole ufficiali e poi **vietando una meccanica a uno dei due giocatori**. Se il
valore cambia, la meccanica era necessaria a quel giocatore in quella posizione.

[[RESTRICTED]]

**Lettura** [B].

- **Ogni meccanica è determinante se ce l'ha uno solo.** Vietare a chi muove una qualsiasi meccanica ribalta tra il 39% (Balzo) e il 56%
  (tutte le Magie) delle posizioni; vietarla all'avversario ne regala il 16–24%. Non ci sono meccaniche *inutili* nel senso di Jaffe.
- **Ma se le perdono tutti e due, chi vince non cambia** (§ 9.1: con ogni variante simmetrica vince sempre chi inizia). Le meccaniche
  contano come **riserva di mosse in più** rispetto all'avversario, non come fonte di strategie diverse: è lo stesso schema della
  contabilità delle Magie.
- La regola più importante di tutte è la **rotazione parziale** (fermarsi prima dell'allineamento): toglierla a un giocatore ribalta il
  62% delle posizioni. È il nucleo, e conferma che il nucleo è il cuore del gioco.
- **Il Balzo è la meccanica meno incisiva** (unica mossa vincente solo nello 0,9% delle posizioni vinte); Sonno è la Magia più decisiva
  (unica vincente nel 4,3%).
- Le restrizioni dell'apertura toccano solo le 302 posizioni del campione che sono in apertura, e lì pesano molto: vietare a chi muove di
  rigirare una testa già mossa ribalta 115 posizioni (38% di quelle in apertura); limitarlo a un solo scatto ne ribalta 210 (70%). La
  libertà di scegliere quanti scatti dare è decisiva in apertura.
- Nelle posizioni vinte dopo l'apertura, il **92,5%** contiene mosse che perdono e il **37%** ha **una sola** mossa vincente: le decisioni
  sono strette.

### 14.4 Altre verifiche richieste

| Fenomeno | Esito | Evidenza |
|---|---|---|
| Cicli di gioco | **impossibili**: la partita è finita (§ 5) | [A] |
| Stalli | nessuno; turni saltati rarissimi (8 su 1800 partite casuali) | [A]/[C] |
| Posizioni irrecuperabili | dopo la chiusura dell'apertura l'87,7% è già deciso per chi muove; la partita si recupera quindi solo con l'errore avversario | [A] |
| Mosse troppo potenti | nessuna mossa singola; il **conteggio** delle Magie, sì | [A] |
| Meccaniche marginali | **vittoria al risveglio** e **sconfitta per blocco da Rabbia**: togliendole il valore di ogni partenza resta identico; compaiono in meno del 4% delle Lune | [A]/[C] |
| Regole irrilevanti per il valore | chi inizia la Luna successiva (vincitore o perdente): stesso valore della partenza | [A] |

---

## 15. Punti di forza

| # | Punto di forza | Evidenza | Rilevanza / valore per il giocatore | Vantaggio sui comparabili | Originalità | Classe |
|---|---|---|---|---|---|---|
| 1 | **Nucleo di rotazione a gruppi** con arresto al primo allineamento | definito e finito (§ 5); genera una lotta di parità reale (87,7%) | alta: è l'identità del gioco | diverso da tutti i comparabili trovati | probabilmente originale [D] | **A** |
| 2 | **Profondità tattica** | ogni mezza mossa di ricerca vale fino a 7–8 mezze mosse; scala di 2500 Elo | alta per giocatori che amano calcolare | simile a Pentago/Onitama | — | **A** (sugli agenti) |
| 3 | **Software affidabile** | 0 differenze su 1 077 460 mosse; 334 test; bug del «passo» corretto | alta: le regole sono quelle dichiarate | — | — | **A** |
| 4 | **Scalabilità con l'altezza** | 4/5/6 teste cambiano la complessità (10⁸ → 10¹³ stati) senza cambiare regole | media: offre una progressione naturale | raro negli abstract | originale nel modo | **A** |
| 5 | **Durata breve** | 36–46 mezze mosse per Luna | alta per il mobile | come i comparabili | — | **A** |
| 6 | **Identità visiva e tematica** | totem, Fuoco, Magie con volti | probabilmente alta | superiore agli abstract astratti | — | **B** (non misurata) |
| 7 | **Ordinamento corretto dei bot** | ogni livello batte il precedente; dopo l'apertura Luna Grigia è più forte di ab6 | media: buona progressione per il giocatore solitario | — | — | **A** |
| 8 | **Potenziale di enigmi** | posizioni con una sola mossa vincente frequenti; oracolo disponibile | media | come Nim/Quarto | — | **C** |

**Una buona idea non è una buona implementazione**: il punto 1 è un'idea forte; la sua implementazione attuale è appesantita dalle regole
che gli stanno sopra (§ 16).

---

## 16. Criticità

### CRITICHE

| # | Criticità | Evidenza | Conseguenze | Intervento |
|---|---|---|---|---|
| C1 | **Vantaggio strutturale del primo giocatore** | a 4 teste vince sempre chi inizia, con tutte le regole e varianti provate [A]; 71% con il 2% d'errori [C] | la classifica Elo misurerà anche la moneta; i giocatori forti lo scopriranno | pie rule o compensazione calibrata col solutore (§ 20 A2) |
| C2 | **Strategia ridotta al conteggio delle Magie** | tabella del § 9.2 [A] | la decisione di lungo periodo è una sola e calcolabile; rischio di appiattimento quando i giocatori la scoprono | ripensare la simmetria delle Magie (§ 20 B1) |

### IMPORTANTI

| # | Criticità | Evidenza | Conseguenze | Intervento |
|---|---|---|---|---|
| I1 | **Regole inutilmente complicate** | ~25 regole; 4 livelli di tutorial; due regole senza effetto sul valore (risveglio, blocco da Rabbia) [A]; il Balzo non cambia la struttura del valore [A] | barriera d'ingresso alta; il costo cognitivo non compra decisioni nuove | togliere le regole marginali (§ 20 B2) |
| I2 | **Bot dell'app senza apertura** | libro e tabelle spenti con il Balzo; errori in apertura 43–58% [B] | i giocatori imparano da avversari che aprono a caso; l'enigma e i suggerimenti partono dalla fase peggiore | ricalcolare le tabelle (§ 20 A1) |
| I3 | **Instabilità del regolamento** | 34 cambi di regola in 14 giorni | ogni misura (anche questa) invecchia in pochi giorni; impossibile accumulare esperienza di gioco | congelare una versione |
| I4 | **Nessun dato umano** | nessuna risposta di playtest nel repository | divertimento, comprensione e tensione ignoti | playtest strutturato (§ 20 A4) |

### SECONDARIE

| # | Criticità | Evidenza | Intervento |
|---|---|---|---|
| S1 | Discrepanze regolamento/codice (Balzo che rompe il gruppo al Fuoco, Rabbia vietata su testa che non ruoterebbe, Sonno che libera anche sotto, Balzo assente dall'elenco delle azioni, data errata) | § 4.2 [B] | correggere il regolamento (§ 20 A3) |
| S2 | Equilibrio apparente nelle misure del progetto | i bot misurano ~50% solo perché sbagliano l'apertura [C] | misurare con l'oracolo, non con i bot |
| S3 | Apertura identica in ogni partita | partenza fissa con tutte le teste a 0 | partenza variabile (§ 20 C2) |

### OPPORTUNITÀ

| # | Opportunità | Evidenza |
|---|---|---|
| O1 | Un oracolo esatto a 4 teste per enigmi, analisi post-partita, suggerimenti | solutore in 10 minuti [B] |
| O2 | Il nucleo da solo come gioco «puro» (modalità Classica) | nucleo finito, scalabile, con valore calcolabile [A] |
| O3 | Altezza del totem come livello di difficoltà | complessità che cresce di 100× per testa [A] |

**Problemi legati al numero di giocatori**: non applicabile (gioco solo a due). **Durata**: adeguata. **Stalli**: assenti.
