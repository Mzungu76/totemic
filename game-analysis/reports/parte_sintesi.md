## 2. Sintesi esecutiva

**Che cosa è stato fatto.**
- **Lettura del progetto**: regole, codice, documentazione e test (248 test superati).
- **Motore indipendente**: riscritto da zero e confrontato con quello del gioco su 910.377 passi, con 0 discrepanze.
- **Soluzione esatta**: il gioco è stato **risolto** a 4, 5 e 6 teste, fino all'ultima delle 380 milioni di posizioni raggiungibili a 6 teste.
- **Simulazioni**: {{TOT_GAMES}} partite in tutto, tra agenti artificiali di 8 famiglie (18 configurazioni, più 10 versioni ristrette) e tra i bot del gioco, ognuna giudicata mossa per mossa dal solutore.
- **Bot del gioco**: 2.520 partite tra i quattro livelli, giocate con il codice del gioco e giudicate dal solutore.
- **Restricted play e varianti**: provati sia in modo esatto sia statistico.
- **Confronto**: 8 giochi comparabili.

**Verdetto: PROGETTO DA RIVEDERE.** Il nucleo va conservato; lo strato delle Magie e dell'equilibrio va riprogettato.

### I risultati principali

| # | Risultato | Classe |
|---|---|---|
| 1 | **Vince chi inizia**, con gioco perfetto, nella Tre Lune a 4, 5 e 6 teste. Nella Scintilla vince chi inizia a 4 e 6 teste, il secondo a 5. A 4 teste una sola prima mossa vince su 20. | A |
| 2 | **Una Luna si decide contando le Magie**: con gioco perfetto la vince chi la inizia se ha almeno tante Magie quante l'avversario (con un'eccezione a 5 teste). Una Magia in più al secondo giocatore ribalta il risultato della partita a ogni altezza. | A |
| 3 | **Il nucleo rotazionale funziona**: chi chiude l'apertura perde l'83–86% dei totem, e ogni restrizione sulle rotazioni o sull'apertura fa perdere la partita. Non c'è un'azione inutile. | A |
| 4 | **Due regole di vittoria sono superflue**: la vittoria al risveglio e la sconfitta per blocco da Rabbia si possono togliere senza cambiare il vincitore né le tabelle delle Lune. | A |
| 5 | **Il vantaggio di chi inizia cresce con l'abilità**: è nullo per gli agenti deboli, del 56–63% per un agente quasi perfetto, del 100% per quello perfetto. L'equilibrio apparente dei bot è un effetto dei loro errori. | C |
| 6 | **Scala di abilità ampia**: oltre 1.500 punti Elo tra il giocatore casuale e quello perfetto. Calcolare più di 5–6 mezzi turni non riduce più gli errori: il gioco va capito, non solo calcolato. | C |
| 7 | **Varietà quasi nulla ad alto livello**: con gioco perfetto, a 4 teste, esistono 2 sole sequenze d'apertura vincenti di 3 mosse. | A |
| 8 | **Bug critico online**: il server accetta un «passo» (`steps = −9`) da qualunque giocatore. In un gioco di parità vale una Magia infinita. | A |
| 9 | **Regole non documentate**: quattro comportamenti che decidono le partite non sono scritti nel regolamento per i giocatori. | A |
| 10 | **Bot del gioco**: i quattro livelli formano una scala, ma da 5 teste il Maestro sbaglia quasi quanto il Difficile (15 contro 16 errori decisivi ogni 100 mosse), e i livelli alti sbagliano soprattutto in apertura. | C |
| 11 | **Nessun dato umano**: l'esperienza dei giocatori non è validata. | — |

### Le priorità

| Classe | Interventi |
|---|---|
| Correzioni necessarie | A1. Rifiutare il passo nel server. A2. Completare il regolamento. A3. Raccogliere dati umani prima di cambiare ancora le regole. |
| Miglioramenti consigliati | B1. Regola della torta al posto del sorteggio. B2. Magie con meno eccezioni, a partire dalle due regole superflue. B3. Bot tarati dall'oracolo e non dal tempo. |
| Sperimentali | C1. Partenze sorteggiate con scelta del posto. C2. Magie guadagnate. C3. Classifica separata per altezza. |
| Sconsigliati | D1. Togliere le Magie. D2. Cambiare il numero di Magie per equilibrare. D3. Far iniziare la Luna a chi l'ha vinta. D4. Snaturare il nucleo. |
