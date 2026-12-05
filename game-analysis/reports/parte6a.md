## 13. Punti di forza

Classi richieste: **A** dimostrati, **B** probabili, **C** potenzialità da verificare. Tra parentesi la classe dell'evidenza (A–E).

| # | Punto di forza | Evidenza | Valore per il giocatore | Rispetto ai concorrenti | Classe |
|---|---|---|---|---|---|
| F1 | **Il nucleo rotazionale funziona come gioco.** Ruotare un gruppo che si ferma al primo allineamento produce una lotta di parità vera, senza bisogno di altre regole: già senza Magie chi chiude l'apertura perde l'83–86% dei totem. | § 8.2, § 12, `results/first_*.txt` (A) | ogni mossa cambia ciò che l'altro può fare; il giocatore impara a «non chiudere» | la stessa struttura di Dots and Boxes ottenuta con 4–6 pezzi e un'azione sola | **A** |
| F2 | **Nucleo originale** per quanto verificabile: nessun gioco trovato con pezzi impilati che ruotano e si fondono. | ricerca del § 15 (limiti dichiarati) | riconoscibilità | Pentago ruota quadranti di un piano, non pile | **B** (la ricerca non può escludere giochi poco documentati) |
| F3 | **Motore corretto e coerente.** 0 discrepanze su 910.377 passi contro un motore scritto da zero; 248 test superati; ogni partita termina senza patte (teorema). | § 4.4, § 5 (A) | nessuna partita bloccata o illegale (escluso B1) | — | **A** |
| F4 | **Scala di abilità ampia.** Dal giocatore casuale a quello perfetto ci sono {{ELO_RANGE}} punti Elo; anche una ricerca a 6 mezzi turni commette {{ERR_AB6}} errori decisivi ogni 100 mosse. | § 8.4 (C) | il gioco premia lo studio e non si esaurisce con le prime partite | simile ai buoni astratti brevi | **A** per gli agenti; **C** per le persone (manca la verifica umana) |
| F5 | **Decisioni frequentemente critiche.** Nelle partite tra agenti forti il 41–50% delle posizioni è critico (esiste una mossa che perde) e il 19–37% ha una sola mossa vincente. | § 10 (C su posizioni giudicate in modo esatto) | poche mosse «automatiche» | — | **A** per gli agenti |
| F6 | **Materiale e regola di base minimi.** 4–6 pezzi, un'azione, una condizione di vittoria leggibile («tutti guardano il Fuoco»). | § 3 (E) | si comincia a giocare in un minuto | come Quarto e Pentago | **B** |
| F7 | **Strato tra le Lune.** Quando spendere le Magie decide la partita con gioco perfetto (A), e una partita di tre Lune ha una struttura narrativa (vantaggio, rimonta, spareggio). | § 8.2 (A); esperienza (D) | pianificazione oltre la singola posizione | simile a Pylos | **B** |
| F8 | **Il gioco è risolto, e questo è utilizzabile.** Analisi post-partita perfetta, puzzle con soluzione garantita (il «Makoka del giorno»), bot tarati su probabilità d'errore. | `engine/solver.hpp`, `engine/judge.cpp` (A) | un insegnante perfetto dentro l'app | pochissimi giochi commerciali hanno un oracolo esatto da 44 MB | **C** (non ancora sfruttato) |

Distinzione richiesta: **una buona idea non è una buona implementazione**. F1, F3 e F5 sono dimostrati. F2, F6 e F7 sono plausibili ma in parte
qualitativi. F8 è un potenziale.

## 14. Criticità

### CRITICHE

**K1. Partite classificate online alterabili con il «passo» (bug B1).**
- *Evidenza*: prova con `MatchCore` del gioco, `validation/passExploit-result.txt` (A).
- *Conseguenze*: un giocatore che modifica il client può passare a volontà; due giocatori che passano non finiscono mai la partita.
- *Intervento*: A1 (una riga di controllo nel server).

**K2. La partita competitiva è decisa da chi inizia e dalle Magie, non dal totem.**
- *Evidenza*:
  - vince chi inizia a 4, 5 e 6 teste (A, § 8.1);
  - la Luna è vinta da chi la inizia con almeno tante Magie quante l'avversario (A, § 8.2);
  - una Magia in più ribalta il valore a ogni altezza (A);
  - tra agenti forti il vantaggio di chi inizia cresce con la forza: {{FPA_TREND}} (C, § 9);
  - ogni restrizione sulle Magie fa perdere quasi tutte le posizioni vinte (A, § 12).
- *Conseguenze*: ai livelli alti la partita si riduce al sorteggio iniziale e alla contabilità delle Magie. Il totem diventa il terreno su cui
  si esegue un risultato già scritto. Ai livelli bassi e medi il problema non si vede (D: gli errori dominano).
- *Gravità*: critica per l'uso **competitivo classificato**, che è la modalità su cui il progetto investe (Elo, classifica). Importante per il
  gioco occasionale.
- *Intervento*: B1 (torta), C3; A3 per sapere a quale livello umano il problema emerge.

### IMPORTANTI

**K3. Regole decisive non scritte per il giocatore** (R1–R6, § 4.3; A per la differenza tra testo e codice). Il giocatore perde per regole
che non può conoscere. *Intervento*: A2.

**K4. Varietà nulla ai livelli alti.** La posizione iniziale è sempre la stessa; a 4 teste una sola prima mossa vince su 20; il gioco perfetto
converge sulla stessa apertura nel 97% delle partite (A/C, § 11). Ai livelli bassi le aperture sembrano tutte uguali (entropia vicina al
massimo), ai livelli alti sono una sola. *Intervento*: C1, B1 (la torta crea teoria d'apertura variabile).

**K5. Le Magie sono troppo forti e troppo eccezionali.** Una Magia vale una Luna (A). Ogni Magia porta eccezioni che il giocatore deve
ricordare (§ 4.2). Il rapporto tra peso decisionale e costo cognitivo è sbilanciato. *Intervento*: B2, sempre ricalcolando il gioco.

**K6. Nessun dato umano.** Tutto ciò che riguarda divertimento, comprensione e percezione di equilibrio è ipotesi (§ 11.4). Le regole sono
state cambiate molte volte senza misure. *Intervento*: A3.

### SECONDARIE

- **K7. Il valore cambia con l'altezza e la modalità**: la Scintilla a 5 teste è vinta dal secondo, tutte le altre combinazioni dal primo
  (A). Non è un difetto in sé, ma rende incoerente una classifica unica (C3).
- **K8. Livelli dei bot poco separati in alto e dipendenti dal dispositivo** (B2 del § 4.4, § 8.5). Da 5 teste il Maestro fa 15 errori
  decisivi ogni 100 mosse, quasi quanto il Difficile (16), e il 63–75% degli errori dei livelli alti cade in apertura (C). *Intervento*: B3.
- **K9. Codice morto** di varianti abbandonate (B3 del § 4.4), che ha già prodotto un bug (K1).
- **K10. Il salto del turno** è raro (153 su 20.000 partite casuali, A) ed è spiegato solo nella sezione del puzzle.

### OPPORTUNITÀ

- **O1.** Tutor e analisi post-partita esatti (l'oracolo esiste: F8).
- **O2.** Livelli di bot tarati in Elo con l'agente `eps` (§ 8.4).
- **O3.** Puzzle illimitati con soluzione unica garantita: il 10–16% delle posizioni vinte ha una sola mossa vincente (A, § 10).
- **O4.** La regola della torta come elemento identitario (B1): trasformerebbe K2 in una decisione del giocatore.
