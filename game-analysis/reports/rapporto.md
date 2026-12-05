<div class="cover">

# VALUTAZIONE INDIPENDENTE DEL GIOCO – RAPPORTO SCIENTIFICO E COMPARATIVO

**Gioco:** MAKOKA (nome di lavoro precedente: TOTEM, «Nim a incastro»)

**Versione analizzata:** repository `mzungu76/totemic`, ramo `main`, commit `b2ab60d` del 5 dicembre 2026 (`package.json` 0.1.0, protocollo online 9,
regole «Tre Lune con le Magie» in vigore dal 3 dicembre 2026)

**Modalità valutate:** Tre Lune (al meglio di tre Lune, l'unica classificata) e Scintilla (una Luna), con totem di 4, 5 e 6 teste

**Data:** 5 dicembre 2026 · **Lingua:** italiano

**Natura del documento:** analisi indipendente. Motore, solutore, agenti e statistiche sono stati riscritti da zero. Gli strumenti e i dati
delle analisi precedenti presenti nel repository (`docs/analisi-indipendente/`) non sono stati riusati; i loro risultati sono citati solo come
termine di confronto. Il repository non è stato modificato: tutto il lavoro è nella cartella separata `game-analysis/`.

</div>

## Come leggere questo rapporto

Ogni risultato porta una lettera che dice da dove viene:

| Classe | Significato |
|---|---|
| **A – Dimostrato** | Dimostrazione matematica, oppure esplorazione completa di tutti gli stati con un motore validato |
| **B – Computazionale** | Esplorazione automatica di stati, con limiti dichiarati |
| **C – Statistico** | Partite simulate tra agenti artificiali, con intervalli di confidenza |
| **D – Ipotesi** | Interpretazione ancora da verificare |
| **E – Valutazione soggettiva** | Giudizio dell'analista (non ci sono dati di giocatori umani) |

Le parole «vince chi inizia» si riferiscono sempre al **gioco perfetto** (entrambi i giocatori non sbagliano mai) quando la classe è A. Quando la
classe è C si riferiscono alle partite tra agenti, che sbagliano.

Glossario minimo:
- **Mezzo turno**: una singola mossa di un giocatore. Una «mossa» per giocatore = due mezzi turni.
- **Posizione vinta / persa**: con gioco perfetto da lì in poi, chi deve muovere vince / perde.
- **Errore decisivo**: una mossa che trasforma una posizione vinta in una persa.
- **Agente**: un giocatore artificiale (casuale, tattico, ricerca alpha-beta, Monte Carlo, perfetto…).



## 2. Sintesi esecutiva

**Che cosa è stato fatto.**
- **Lettura del progetto**: regole, codice, documentazione e test (248 test superati).
- **Motore indipendente**: riscritto da zero e confrontato con quello del gioco su 910.377 passi, con 0 discrepanze.
- **Soluzione esatta**: il gioco è stato **risolto** a 4, 5 e 6 teste, fino all'ultima delle 380 milioni di posizioni raggiungibili a 6 teste.
- **Simulazioni**: 120.914 partite in tutto, tra agenti artificiali di 8 famiglie (18 configurazioni, più 10 versioni ristrette) e tra i bot del gioco, ognuna giudicata mossa per mossa dal solutore.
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


## 3. Descrizione del gioco

MAKOKA è un gioco astratto per **due giocatori**, digitale (PWA per telefono) ma progettato come gioco da tavolo. Un totem di **4, 5 o 6 teste
di animali** (dal basso: orso, bisonte, lupo, puma, gufo, aquila; con meno teste si tolgono quelle in basso) sta sopra il Fuoco. Ogni testa
guarda in una di **6 direzioni** (scatti da 60°, sempre in senso orario); la direzione 0 è «verso il Fuoco». Lo scopo è **completare il
totem**, cioè portare tutte le teste verso il Fuoco: chi lo fa «fa Makoka» e vince la **Luna** (manche).

- **Tre Lune**: al meglio di tre Lune; è l'unica modalità che conta per la classifica online. **Scintilla**: una Luna sola.
- Ogni Luna ha due fasi. **Apertura**: tutte le teste partono verso il Fuoco; finché una testa non è mai stata mossa si gira una testa sola,
  da 1 a 5 scatti in tutto, senza tornare al Fuoco; nessuno può vincere. **Gioco**: le teste vicine con la stessa direzione sono
  «allineate» e girano insieme come un gruppo; un gruppo gira finché non si allinea con un vicino o con il Fuoco (si ferma al primo
  allineamento); la base allineata al Fuoco non si muove più.
- **Magie**: 3 a testa per l'intera partita (+1 a testa allo spareggio 1-1, fino a 3), ciascuna a scelta **Sonno** o **Rabbia**, al posto
  di una rotazione e solo dopo l'apertura.
- Durata dichiarata dall'orologio dell'app: 4:45–14:15 a testa secondo altezza e ritmo (`docs/versioni.md`).

Il gioco ha una lunga storia di revisioni: dal 29 novembre al 3 dicembre 2026 le regole sono cambiate quasi ogni giorno (Paura, Inseguimento,
Caos e Ordine, Spezza e Sigilla, Due giri, Mix, Speed…), con tre analisi «indipendenti» precedenti nel repository. Questo rapporto valuta
**solo la versione attuale**.

## 4. Regole effettive

### 4.1 Fonti esaminate

| Elemento | Dove |
|---|---|
| README e stato del progetto | `README.md`, `docs/passaggio-di-consegne.md`, `docs/versioni.md`, `docs/backlog.md` |
| Regolamento per i giocatori | `src/features/incastro/HowTo.tsx` («Come si gioca»), suggerimenti in `Seats.tsx`, sei scene di «Impara» |
| Motore di gioco | `src/domain/interlock/model.ts` (427 righe), `src/domain/interlock/sleep.ts` (1.245 righe) |
| Generazione delle mosse | `sleepMoves` = `rotationMoves` (`openingMoves` in apertura) + `sleepActions` |
| Validazione | `applySleepMoveCore` (rifiuta le mosse illegali con un'eccezione) |
| Applicazione e fine Luna | `applySleepMove`, `finish` (salto del turno, blocco da Rabbia), `afterRound` (punti, spareggio, nuova Luna) |
| Vittoria | totem tutto a 0 (`allZero`); vittoria al risveglio (`wakeWin`); avversario bloccato dalla Rabbia (`stuck`) |
| Partita online | `src/online/match.ts` (il server rigioca e convalida ogni mossa con lo stesso motore), `worker/match-do.ts` |
| Test automatici | 20 file, **248 test Vitest: tutti superati** (eseguiti il 5/12/2026); 19 file Playwright (non eseguiti: verificano l'interfaccia, non le regole) |
| Versioni precedenti | motori di varianti abbandonate ancora nel codice: Nim, carte, identità segrete, Paura, Spezza e Sigilla, «versione torneo 2», «Fuoco per ultimo» |

### 4.2 Regole implementate (ricostruzione dal codice)

1. **Stato iniziale di ogni Luna**: tutte le teste a 0, contatore d'apertura `open[i] = 0`. La prima Luna la inizia la sorte; le successive
   **chi ha perso la Luna precedente**.
2. **Apertura** (finché almeno una testa ha `open[i] = 0`): si sceglie una testa qualsiasi e la si gira di `s` scatti con
   `1 ≤ s ≤ 5 − open[i]`. Si può rigirare una testa già mossa (sono **mosse d'attesa**: servono a cambiare chi sarà costretto a chiudere
   l'apertura). Nessun allineamento conta. Niente Magie.
3. **Gioco**: un gruppo è una sequenza massimale di teste vicine con la stessa direzione. Gira solo il gruppo (le teste sopra non lo seguono), di
   `1 ≤ s ≤ min(sotto, sopra, 5)`, dove *sotto* sono gli scatti per allinearsi alla testa sotto (o al Fuoco) e *sopra* quelli per allinearsi
   alla testa sopra. Il gruppo della base allineato al Fuoco è fermo.
4. **Vittoria della Luna**: chi porta il totem tutto a 0 la vince.
5. **Magie**: costano una Magia; solo dopo l'apertura; ogni animale ne riceve al massimo una per Luna; **non si può usare una Magia nella mossa
   subito dopo una Magia dell'avversario** (l'effetto dell'altro è ancora attivo).
   - **Sonno** sull'animale *i*: per la sola mossa dell'avversario *i* non gira ed è un **muro**. Il tratto sopra non ha limite dal basso; il
     gruppo subito sotto non ha limite dall'alto (entrambi girano «liberi», al massimo 5 scatti). Se l'avversario completa il totem mentre
     *i* dorme, la Luna va a chi ha addormentato.
   - **Rabbia** sull'animale *i*: vietata se *i* girato di uno scatto si allineerebbe con qualcosa; se *i* è allineato (anche con il Fuoco) si
     stacca di uno scatto; per la mossa dell'avversario nessuna rotazione può chiudere un collegamento di *i*. Se l'avversario resta senza
     mosse **perde la Luna**.
6. **Nessuna mossa** (senza Rabbia attiva): si salta il turno e muove di nuovo chi ha appena mosso.
7. **Punti**: chi arriva a 2 Lune vince (Tre Lune); allo spareggio 1-1 ognuno riceve +1 Magia fino a 3.

### 4.3 Documentazione, implementazione e comportamenti emergenti

| # | Tema | Documentazione | Implementazione | Classe del problema |
|---|---|---|---|---|
| R1 | Sonno: chi gira libero | «la testa sopra gira libera» (`HowTo.tsx`) | anche il **gruppo sotto** l'animale che dorme ignora il muro e gira fino a 5 scatti | lacuna del regolamento |
| R2 | Sonno: rottura di allineamenti | non detto | addormentare un animale allineato spezza il gruppo; la parte sopra (o sotto) può staccarsi | comportamento emergente non documentato |
| R3 | Rabbia: divieto di uso | `README`: «Non si usa se lo scatto la allineerebbe ad altro»; `HowTo`: assente | il divieto vale anche per le teste **non** allineate, che non si muovono (`detachAligns`) | contraddizione/ambiguità |
| R4 | Magia dopo Magia | `Seats.tsx`: «una alla volta» (ambiguo) | dopo una Magia l'avversario non può rispondere con una Magia | regola non spiegata ai giocatori |
| R5 | Salto del turno | in `HowTo` solo nella voce del Makoka del giorno | vale in tutte le partite (153 casi su 20.000 partite casuali) | collocazione ingannevole |
| R6 | Mosse d'attesa in apertura | implicite («1–5 scatti, senza tornare al Fuoco») | si può rigirare una testa già mossa: è la leva principale dell'apertura | non evidenziata |

Nessuna di queste differenze rende illegale una partita: il motore è coerente con sé stesso. Il problema è che il **giocatore umano** non
riceve alcune regole che decidono la partita (R2, R4, R6).

### 4.4 Errori di implementazione

| # | Problema | Evidenza | Gravità |
|---|---|---|---|
| **B1** | **Il server online accetta un «passo» a volontà.** `MatchCore.move` passa `steps` del client ad `applySleepMove`, che tratta `steps = −9` (`PASS_STEPS`, residuo del vecchio «tempo per turno») come passo legale. Nessun controllo lo filtra. | Prova eseguita con il codice del gioco (`technical/validation/passExploit.ts`): `move(seat, 0, 0, −9)` → `{"ok":true}`, il turno passa senza mosse; l'altro può fare lo stesso. | **Critica** per le partite classificate: in un gioco deciso dalla parità (§ 12) un passo gratuito vale una Magia infinita, e due giocatori che passano all'infinito non chiudono mai la partita. Non è un difetto del regolamento: è un bug del software. Correzione: rifiutare `steps < −1` nel server (o in `applySleepMove` quando non c'è l'orologio). |
| B2 | Forza dei bot dipendente dal dispositivo | Difficile e Luna Grigia (Maestro) cercano con un tempo limite (`Date.now()`: 350 ms e 5 s a mossa); in apertura il tetto vale per tutti i livelli, Facile e Medio compresi (8 s a 4 teste; 0,9 s, 1,5 s per il Maestro, da 5 teste) | Secondaria: la stessa partita contro lo stesso bot è più facile su un telefono lento; le classifiche contro i bot non sono confrontabili tra dispositivi. |
| B3 | Codice morto nel motore | Paura, Spezza e Sigilla, «versione torneo 2», «Fuoco per ultimo» restano in `sleep.ts` (ammesso in `docs/backlog.md`) | Secondaria: aumenta la superficie d'errore (B1 nasce proprio da un residuo). |

**Il motore delle regole è invece corretto e coerente.** Un motore indipendente scritto da zero (`technical/engine/makoka.hpp`) e confrontato
con quello del gioco su **20.000 partite casuali e 910.377 passi** (mosse legali, stato e transizioni a ogni passo; Sonno, Rabbia, vittorie
al risveglio, blocchi da Rabbia e salti del turno inclusi) ha dato **0 discrepanze** (classe A per la coerenza tra i due motori).

## 5. Formalizzazione matematica

**Tipo di gioco.** 2 giocatori; informazione perfetta; deterministico (la sola sorte è chi inizia la prima Luna); mosse alternate, con
salto del turno raro; **a somma zero** (vince uno, perde l'altro); **nessuna patta possibile** (dimostrato sotto). Questa classe di giochi
(von Neumann–Morgenstern; teorema di Zermelo) ha sempre un valore determinato: o vince chi inizia, o vince il secondo.

**Stato.** $s = (n, \mathbf{o}, \mathbf{u}, z, r, M, k_1, k_2, p_1, p_2, c)$ dove
$\mathbf{o}\in\mathbb{Z}_6^n$ (direzioni), $\mathbf{u}\in\{0..5\}^n$ (giro d'apertura di ogni testa; l'apertura è in corso se
$\exists i: u_i=0$), $z, r \in \{-1,0..n-1\}$ (animale che dorme / arrabbiato, attivi per un solo mezzo turno), $M\subseteq\{0..n-1\}$
(animali già colpiti in questa Luna), $k_j\in\{0..3\}$ (Magie), $p_j\in\{0,1\}$ (Lune vinte), $c$ (chi muove).

**Azioni** $A(s)$: in apertura le coppie $(i, t)$ con $1\le t\le 5-u_i$; dopo l'apertura le rotazioni $(g, t)$ di ogni gruppo mobile $g$ con
$1\le t\le \min(\text{sotto}_g,\text{sopra}_g,5)$ che non chiudono un collegamento dell'animale arrabbiato; più, se $k_c>0$ e nessun effetto
è attivo, Sonno($i$) per $i\notin M$ e Rabbia($i$) per $i\notin M$ con $o_i+1$ non allineato ai vicini né al Fuoco.

**Transizione** $T(s,a)$: come in § 4.2 (codice di riferimento: `apply()` in `makoka.hpp`, validato contro il motore del gioco).

**Terminale e utilità.** $\text{Terminal}(s)$ se un giocatore ha 2 Lune (1 nella Scintilla). $U(s)=+1$ per il vincitore, $-1$ per l'altro.

**Teorema 1 (ogni partita finisce; niente patte; classe A).** Si numerino i collegamenti $l=0..n-1$ (0 = base–Fuoco) e sia
$d_l = (o_l - o_{l-1}) \bmod 6$ con $o_{-1}=0$; il collegamento è chiuso se $d_l=0$. Una rotazione del gruppo $[lo..hi]$ di $t$ scatti
**aumenta** $d_{lo}$ di $t$ e **diminuisce** $d_{hi+1}$ di $t$, senza superare lo 0: si ferma al primo allineamento. Gli altri $d$ non
cambiano. Senza Magie attive, quindi, una rotazione o chiude almeno un collegamento (il numero di collegamenti chiusi cresce) oppure lascia
invariato l'insieme dei collegamenti aperti e aumenta il vettore dei $d$ aperti in ordine lessicografico (la prima componente toccata è
$d_{lo}$, che cresce). La coppia (collegamenti chiusi, vettore) cresce strettamente in un insieme finito: niente cicli. Possono violare la
monotonia solo le Magie e le mosse giocate sotto un effetto (il Sonno e la Rabbia possono aprire collegamenti). In una Luna le Magie sono al
più $\min(n, 6)$, perché ogni animale ne riceve al più una e ciascun giocatore ne ha al più 3; ogni Magia rende non monotone al più due
mosse (la Magia stessa e la risposta sotto effetto). Un salto del turno non cambia il totem ed è seguito da una mossa ordinaria. Tra due
Magie ci sono quindi solo tratti finiti di mosse monotone, e le Lune sono al più 3. Quindi ogni partita termina, e termina con un vincitore. ∎

Conseguenze: il grafo degli stati è **aciclico**. Basta l'induzione all'indietro con memoria (minimax esatto) per ottenere il valore di ogni
posizione. Expectimax non serve (non c'è caso); Max-N non serve (due giocatori); modelli per l'informazione imperfetta non servono.

**Metodi applicabili e usati.** Minimax esatto con memoria (risoluzione); alpha-beta con tabella delle trasposizioni (agenti a profondità
limitata); MCTS/UCT (agenti a campionamento); restricted play esatto e statistico (Jaffe et al. 2012); Bradley–Terry, Elo e Glicko-2
(classifiche); intervalli di Wilson, test binomiali e bootstrap (statistica).

## 6. Complessità

### 6.1 Spazio degli stati

| | 4 teste | 5 teste | 6 teste |
|---|---|---|---|
| Configurazioni del totem ($6^n$) | 1.296 | 7.776 | 46.656 |
| Chiavi teoriche dello spazio (totem × effetti × animali colpiti × Magie × punteggio; apertura a parte) | 1,2 × 10^7 | 1,76 × 10^8 | 2,48 × 10^9 |
| **Stati raggiungibili dalla posizione iniziale**, Tre Lune (esatto, classe A; contati a meno dello scambio dei giocatori) | **2.624.228** | **32.572.808** | **380.103.420** |
| di cui in apertura | 23.961 | 185.575 | 1.302.294 |
| di cui con un Sonno o una Rabbia attivi | 1.835.072 (70%) | 24.138.172 (74%) | 293.376.162 (77%) |
| Stati visitati dal solutore per il valore iniziale (con tagli) | 698.794 | 5.682.766 | 34.748.290 |
| Tempo del solutore (1 core) | 0,3 s | 3,6 s | 30,6 s (622 MB) |

Il gioco è **piccolo** per gli standard della teoria dei giochi: dama 5 × 10^20 posizioni (Schaeffer 2007); Pentago 3 × 10^15 (Irving 2014).
Lo spazio di MAKOKA a 6 teste (3,8 × 10^8) è circa 7 ordini di grandezza più piccolo di quello di Pentago e si risolve in mezzo minuto su un portatile. Le
Magie moltiplicano gli stati (70–77% degli stati raggiungibili ha un effetto attivo) più di quanto aggiungano scelte per mossa.

### 6.2 Albero di gioco e scelte

| | 4 teste | 5 teste | 6 teste |
|---|---|---|---|
| Mosse legali medie sugli stati raggiungibili (classe A) | 8,59 | 10,48 | 12,37 |
| Mosse legali: minimo – massimo (classe A) | 1 – 20 | 1 – 26 | 1 – 30 |
| Mosse legali in apertura (classe A) | 5 – 20 | 5 – 25 | 5 – 30 |
| Mezzi turni per partita, gioco perfetto (`perf`) (C) | 42 | 38 | 58 |
| Mezzi turni per partita, gioco forte (`ab6`) (C) | 62 | 70 | 80 |
| Mezzi turni per partita, gioco quasi perfetto (`eps0.05`) (C) | 43 | 43 | 59 |
| Mezzi turni per partita, gioco casuale (`rand`) (C) | 44 | 52 | 59 |
| Mosse legali medie nelle posizioni di gioco perfetto (C) | 12,8 | 15,6 | 18,7 |
| Mosse legali medie nelle posizioni di gioco casuale (C) | 9,8 | 11,7 | 13,5 |
| Complessità dell'albero stimata, $b^d$, gioco perfetto (C) | ≈ 10^47 | ≈ 10^46 | ≈ 10^74 |
| Complessità dell'albero stimata, $b^d$, gioco casuale (C) | ≈ 10^43 | ≈ 10^55 | ≈ 10^66 |

**Distribuzione delle scelte (A, istogrammi completi in `results/enum_n*_trelune.txt`).** Il numero di mosse legali è concentrato attorno
a un valore tipico: la moda è 7 mosse a 4 teste, 11 a 5 e 12 a 6 (ciascuna circa nel 14% degli stati). Le posizioni quasi forzate, con 1–3
mosse, sono rare (2% a 4 teste, 0,1% a 6). Quelle molto aperte, con 20 o più mosse, esistono solo con più teste (5% a 6 teste). Nelle
posizioni vinte, chi muove ha **una sola** mossa vincente nel 16% / 13% / 10% dei casi e al più due nel 25% / 23% / 18%.

**Albero di gioco.** La stima classica $b^d$ (Shannon 1950, Allis 1994) usa la media delle mosse legali *b* e la durata media *d* delle
partite. Dà numeri enormi (10^43–10^74), molto più grandi del numero di stati (10^6–10^8) perché le stesse posizioni si raggiungono in
moltissimi ordini diversi. Per MAKOKA la misura che conta per la difficoltà di calcolo è lo **spazio degli stati**, ed è piccolo: il gioco
si risolve in secondi. La grandezza dell'albero dice solo che non si può giocare «a memoria di sequenze»: si deve ragionare per posizioni.

## 7. Metodologie applicate

| Fase | Strumento (in `game-analysis/technical/`) | Note |
|---|---|---|
| Lettura del codice e delle regole | — | `README`, `docs/`, `HowTo.tsx`, `model.ts`, `sleep.ts`, `match.ts` |
| Test del progetto | `npx vitest run` | 248/248 superati |
| Motore indipendente | `engine/makoka.hpp` (C++20, scritto da zero) | stessa semantica, 50–100 volte più veloce |
| Validazione | `validation/dump.ts` + `validate.cpp` | 20.000 partite, 910.377 passi, 0 discrepanze; dump in `validation/dump-20000-seed2026.txt.gz` |
| Solutore esatto | `engine/solver.hpp`, `solve_main.cpp`, `exact.cpp` | induzione all'indietro, 2 bit per stato; restricted play con chiave asimmetrica |
| Agenti | `engine/agents.hpp` | casuale, greedy, tattico, alpha-beta 1–8, MCTS (puro e con simulazioni informate), perfetto, ε-perfetto |
| Tornei | `engine/tourney.cpp`, `runjob.sh`, `jobs_main.txt`, `jobs2.txt` | ruoli alternati a coppie con lo stesso seme; ogni mossa giudicata dall'oracolo esatto |
| Bot del gioco | `validation/repoBots.ts`, `repobots.sh` + `engine/judge.cpp` | Lepre Veloce, Fiume Calmo, Falco Notturno, Luna Grigia: 2.520 partite giocate con il codice del gioco e giudicate mossa per mossa |
| Decisioni critiche e varietà | `engine/critical.cpp` | posizioni critiche, mosse vincenti uniche, entropia delle aperture |
| Statistica e grafici | `analysis/analyze.py` | Wilson, binomiale esatto, Bradley–Terry (MM di Hunter con 0,5 vittorie fittizie per coppia), Elo sequenziale, Glicko-2, bootstrap (200 repliche) |
| Bug online | `validation/passExploit.ts` | usa `MatchCore` del gioco |

**Numerosità campionaria.** Le dimensioni sono scelte prima, non a posteriori:
- **2.000 partite** per stimare il vantaggio di chi inizia: semiampiezza dell'IC 95% ≤ 2,2 punti percentuali (servono 1.068 partite per ±3 pp).
- **200 partite per coppia** nel torneo: potenza 80% per distinguere un 60% da un 50% (servono 194 partite).
- **400 partite** per i confronti di profondità, restricted play e varianti: potenza 80% per uno scarto di 7 punti (55% contro 50%: 783; 57%: circa 400).
- **Bot del gioco**: 200, 100 o 20 partite per coppia secondo il tempo di calcolo (fino a 60 s a partita per il Maestro a 6 teste). Con 20
  partite l'IC 95% è largo circa ±20 punti: per i livelli alti contano soprattutto i tassi di errore, misurati su circa 1.000 mosse per coppia.

Le partite sono **accoppiate**: ogni seme si gioca due volte con i ruoli scambiati, così chi inizia e la sorte delle scelte casuali si
compensano. Tutti i semi sono fissi e i comandi sono nei file `jobs*.txt`, quindi ogni esperimento è **riproducibile**. Ogni torneo scrive una
riga CSV per partita a mano a mano e salta i lotti già completi, quindi si può interrompere e riprendere.


## 8. Risultati delle simulazioni

### 8.1 Il gioco è risolto (classe A)

Lo spazio è abbastanza piccolo per l'**induzione all'indietro completa**, come chiede la sezione 7 dell'incarico. Il solutore
(`engine/solver.hpp`) parte dalla posizione iniziale e calcola il valore esatto (vinta o persa per chi muove) di ogni posizione che serve.

| Modalità | 4 teste | 5 teste | 6 teste |
|---|---|---|---|
| **Tre Lune** (3 Magie, +1 allo spareggio) | **vince chi inizia** | **vince chi inizia** | **vince chi inizia** |
| **Scintilla** (una Luna, 3 Magie) | vince chi inizia | **vince chi muove per secondo** | vince chi inizia |
| Prime mosse vincenti, Tre Lune | 1 su 20 (`3+4`: la testa 3 di 4 scatti) | 3 su 25 (`0+4`, `1+1`, `4+3`) | 2 su 30 (`0+3`, `4+5`) |
| Prime mosse vincenti, Scintilla | 1 su 20 (`3+3`) | 0 su 25 | 4 su 30 (`0+3`, `1+2`, `2+5`, `3+2`) |

*Notazione: `i+s` = gira di s scatti il gruppo la cui testa più bassa è la i (0 = base; in apertura, la sola testa i); `Si` = Sonno
sull'animale i; `Ri` = Rabbia sull'animale i.*

**Livello di soluzione** (Allis 1994):
- **ultra-debole** (si conosce il valore della posizione iniziale): sì, per 4, 5 e 6 teste, in entrambe le modalità;
- **debole** (si conosce una strategia che ottiene quel valore dalla posizione iniziale contro qualsiasi difesa): sì. Il solutore la produce
  ed è usata dall'agente «perfetto», che **non ha mai perso** una partita da giocatore che inizia (§ 8.3);
- **forte** (si conosce il valore di ogni posizione raggiungibile): sì per 4, 5 e 6 teste (2,6, 32,6 e 380,1 milioni di posizioni
  raggiungibili, tutte valutate; 6 teste in circa 25 minuti su un core).

Tutto questo vale **se il motore indipendente riproduce fedelmente le regole**. La validazione (0 discrepanze su 910.377 passi, § 4.4)
rende questa condizione molto solida, ma è una verifica per campionamento: la classe A va letta come «dimostrato per esaustione con un motore
validato».

**Che cosa significa per il giocatore.** Con gioco perfetto da entrambe le parti, il vincitore di una partita Tre Lune è deciso dal
**sorteggio** di chi inizia. Questo non dice nulla, da solo, sulle partite tra esseri umani, che sbagliano spesso (§ 9 e 10). Dice però che
il gioco **non ha un equilibrio teorico**, e che chi impara le linee vincenti ha un vantaggio garantito quando inizia. A 4 teste esiste **una
sola** prima mossa vincente su 20: l'apertura si può imparare a memoria.

### 8.2 Una Luna si decide contando le Magie (classe A)

Il risultato strutturale più importante di questa analisi è un altro. Si prenda una Luna qualsiasi, che parte sempre dal totem tutto verso il
Fuoco, e si calcoli con il solutore chi la vince in funzione delle sole Magie in mano ai due giocatori (`results/lap_tables_T6.txt`, fino a 6
Magie a testa). Il risultato è una regola semplicissima:

![Chi vince una Luna in funzione delle Magie](figures/fig_lune_magie.png)


| Teste | Chi inizia la Luna la vince se… (Magie di chi inizia = *a*, dell'altro = *b*) |
|---|---|
| 4 | *a* ≥ *b* (e sempre se *a* ≥ 4) |
| 5 | *a* > *b*, oppure *a* = *b* ≤ 1, oppure *a* = *b* = 4 (vale fino a 4 Magie; nel gioco reale le Magie non superano 3) |
| 6 | *a* ≥ *b* |

Con le Magie pari, quindi, la Luna la vince chi la inizia (tranne a 5 teste con 2 o 3 Magie a testa: ecco perché la Scintilla a 5 teste,
3 contro 3, è vinta dal secondo). **Una sola Magia di differenza ribalta sempre il risultato.** Il totem, le rotazioni e l'apertura,
cioè tutto ciò che si vede sul tavolo, non cambiano l'esito teorico della Luna: lo decidono le Magie e chi inizia.

Le tabelle della partita intera (`results/solve_n*_trelune.txt`) mostrano lo stesso schema. All'inizio di una Luna con il punteggio pari, chi
inizia vince la partita se ha almeno tante Magie quante l'avversario (a 5 teste, sull'1-1, con le stesse eccezioni della Luna singola).
Se è avanti di una Luna gli basta averne una in meno; se è sotto di una Luna deve averne di più, quasi sempre almeno due in più.

La conferma più netta è il **komi** (`results/komi_exact.txt`). Basta dare **una Magia in più a chi muove per secondo** (3 contro 4, ma anche
2 contro 3, 1 contro 2, 3 contro 5) e il gioco diventa una **vittoria del secondo** a 4, 5 e 6 teste, in Tre Lune e in Scintilla. Non
esiste un «mezzo komi»: il valore teorico salta da un giocatore all'altro con una sola unità di risorsa.

Questo non rende banale il gioco al tavolo. Sapere che «la Luna è vinta» non dice **come** vincerla, e nelle posizioni vinte il 10–16% ha una
sola mossa vincente (§ 10). Rende però il gioco, a livello teorico, una **guerra di risorse con un'apertura obbligata**, più che una battaglia
di posizione sul totem.

### 8.3 Agenti artificiali

Tutti gli agenti usano lo stesso motore validato e giocano solo mosse legali. Costi misurati su un core (dettagli e dati in
`simulations/agenti_costo.csv`, dai tornei del § 8.4):

| Agente | Algoritmo, valutazione e profondità | Limiti |
|---|---|---|
| `rand` | mossa legale a caso, uniforme. Profondità 0. | nessuna intenzione; base di riferimento (Elo 0) |
| `greedy` | vince subito se può; altrimenti la rotazione che chiude più collegamenti; Magie solo se non c'è altro. Profondità 1 mezzo turno. | chiude i collegamenti, cioè fa ciò che in un gioco di parità conviene evitare |
| `tact` | vince subito; evita le mosse che lasciano all'avversario una vittoria immediata; preferisce le rotazioni (risparmia le Magie). Profondità 2 mezzi turni. | non vede oltre la risposta immediata |
| `ab1`…`ab8` | negamax alpha-beta con approfondimento iterativo, tabella delle trasposizioni e ordinamento dalla profondità precedente. Valutazione: 1000 × differenza di Lune + 60 × differenza di Magie; vittoria della partita ±10^6. Profondità d mezzi turni. | non sa nulla del totem: è voluto, perché non esiste un'euristica di posizione nota. Oltre l'orizzonte gioca alla cieca |
| `mcts2000` | UCT (c = 1,4), 2.000 iterazioni, simulazioni casuali fino alla fine della partita. Profondità variabile. | le simulazioni casuali valutano male le posizioni di parità |
| `mctsh1000`, `mctsh2000` | come sopra, con simulazioni «informate»: chi può chiudere la Luna subito lo fa. Profondità variabile. | idem, in misura minore |
| `perf` | solutore esatto: sceglie a caso tra le mosse vincenti; se è perso, gioca la mossa che lascia all'avversario meno risposte vincenti. Profondità: fino alla fine della partita. | **ottimale solo nel senso del valore** (dimostrato: non trasforma mai una posizione vinta in persa); non cerca la vittoria più rapida né la mossa più difficile per l'avversario |
| `eps0.05`, `eps0.2` | come `perf`, ma con probabilità 5% o 20% gioca una mossa a caso | modello di un esperto che a volte sbaglia, a caso |

Costo per mossa su un core, misurato nel torneo del § 8.4 (`simulations/agenti_costo.csv`):

| Agente | ms per mossa: 4 / 5 / 6 teste | nodi per mossa: 4 / 5 / 6 teste |
|---|---|---|
| `rand`, `greedy`, `tact` | < 0,05 | — |
| `ab2` | 0,01 / 0,03 / 0,05 | 70 / 115 / 172 |
| `ab4` | 0,12 / 0,39 / 0,55 | 535 / 1.169 / 2.128 |
| `ab6` | 0,63 / 3,3 / 6,4 | 2.360 / 8.964 / 23.880 |
| `mctsh2000` | 27 / 60 / 73 | 31.000 / 42.000 / 54.000 passi simulati |
| `perf` | 0,04 / 0,43 / 4,0, più la risoluzione iniziale (0,3 / 3,6 / 31 s) | consulta la tabella |

L'ottimalità è dichiarata **solo** per `perf`, e solo nel senso dimostrato (non perde mai una posizione vinta). Nessun altro agente è
ottimale. `eps` non è un «giocatore umano»: sbaglia a caso, non per stanchezza o per regole fraintese.

**Errori decisivi.** In ogni partita l'oracolo esatto giudica ogni mossa: un **errore decisivo** è una mossa che trasforma una posizione
vinta in una persa. È la misura di forza più diretta, perché non dipende dall'avversario. I conteggi sono nelle colonne `errA`/`errB` dei CSV.


### 8.4 Torneo tra agenti e classifiche (classe C)

**Disegno.** A ogni altezza i 10 agenti giocano un girone all'italiana di Tre Lune: 45 coppie × 200 partite = **9.000 partite per altezza**
(27.000 in tutto). Ogni seme si gioca due volte con i ruoli scambiati. Ogni partita è giudicata mossa per mossa dall'oracolo esatto. Dati:
`simulations/raw/ladder/` (una riga per partita) e `simulations/games/ladder/` (tutte le mosse).

**Tre modelli di classifica** calcolati sugli stessi dati (`analysis/analyze.py`):
- **Bradley–Terry**: algoritmo MM di Hunter (2004), con 0,5 vittorie fittizie per coppia per gestire l'agente imbattuto; IC 95% da 200
  repliche bootstrap delle partite;
- **Elo sequenziale**: K = 16, media su 50 ordini casuali delle partite;
- **Glicko-2**: Glickman 2012, τ = 0,5, partite divise in 30 periodi.

Tutte le scale sono ancorate a `rand` = 0. Come raccomandano Glickman e Jones per i confronti testa a testa, il modello di riferimento è il
Bradley–Terry (tutte le partite insieme, nessun effetto d'ordine). Elo e Glicko-2 servono da controllo.

| Agente | BT 4 teste [IC 95%] | BT 5 teste | BT 6 teste | Elo seq. (4 / 5 / 6) | Glicko-2 (4 / 5 / 6) | Errori decisivi ogni 100 mosse (4 / 5 / 6) |
|---|---|---|---|---|---|---|
| `perf` | 1.557 [1.489–1.638] | 1.589 [1.526–1.678] | 1.574 [1.511–1.659] | 1.572 / 1.607 / 1.602 | 1.469 / 1.460 / 1.500 | 0,0 / 0,0 / 0,0 |
| `ab6` | 1.167 [1.111–1.234] | 1.230 [1.184–1.299] | 1.177 [1.129–1.235] | 1.175 / 1.246 / 1.197 | 1.109 / 1.154 / 1.122 | 10,7 / 14,0 / 13,3 |
| `ab4` | 1.160 [1.106–1.220] | 1.140 [1.091–1.206] | 1.089 [1.042–1.140] | 1.171 / 1.153 / 1.118 | 1.102 / 1.050 / 1.032 | 9,9 / 13,1 / 13,2 |
| `eps0.05` | 988 [930–1.052] | 966 [907–1.045] | 877 [819–931] | 997 / 963 / 891 | 928 / 851 / 827 | 2,4 / 2,8 / 2,6 |
| `mctsh2000` | 902 [855–963] | 826 [774–891] | 733 [685–779] | 908 / 833 / 749 | 838 / 745 / 692 | 12,8 / 15,3 / 15,0 |
| `tact` | 713 [664–769] | 711 [666–772] | 712 [667–759] | 702 / 719 / 728 | 657 / 630 / 633 | 14,0 / 16,1 / 15,6 |
| `ab2` | 711 [664–770] | 726 [680–787] | 726 [682–777] | 726 / 733 / 743 | 646 / 654 / 684 | 14,0 / 15,9 / 15,6 |
| `eps0.2` | 544 [495–603] | 464 [414–524] | 425 [379–475] | 538 / 456 / 439 | 517 / 393 / 416 | 7,5 / 8,1 / 7,0 |
| `greedy` | 156 [113–204] | 120 [81–163] | 135 [93–175] | 150 / 110 / 137 | 165 / 84 / 117 | 22,9 / 26,1 / 24,0 |
| `rand` | 0 [0–0] | 0 [0–0] | 0 [0–0] | 0 / 0 / 0 | 0 / 0 / 0 | 15,1 / 15,1 / 15,7 |

*Punteggi su scala Elo, casuale = 0. Per `perf` a 6 teste, imbattuto, il Bradley–Terry è limitato dalla regolarizzazione: il valore è un minimo, non una stima.*

![Classifica a 4 teste](figures/fig_classifica_n4.png)

![Classifica a 6 teste](figures/fig_classifica_n6.png)

**Lettura.**
- I tre metodi danno lo **stesso ordine** (scarti di poche decine di punti, dentro gli intervalli). La classifica è robusta.
- La scala è **ampia**: 1.557–1.589 punti tra casuale e perfetto. Il gioco distingue bene i livelli di abilità degli agenti.
- `greedy` è appena sopra il casuale: chiudere collegamenti, cioè l'istinto ingenuo, è quasi sempre sbagliato in un gioco di parità.
- `ab4` e `ab6` sono vicini a 4 teste (la profondità oltre 4–5 mezzi turni conta poco, § 10) e restano **centinaia di punti sotto**
  il giocatore perfetto. Il loro tasso di errori decisivi è di 10–14 ogni 100 mosse.
- `eps0.05` (perfetto, ma il 5% delle mosse è casuale) fa 2–3 errori decisivi ogni 100 mosse e perde lo stesso contro `ab4` e `ab6`
  (35–43% di vittorie). Il motivo si vede nei dati di `eps0.05` contro `ab4` a 4 teste. Nelle partite vinte da `ab4` l'ultimo cambio di
  esito avviene in mediana **7 mezzi turni** prima della fine: `eps` sbaglia a caso anche nel finale, e `ab4`, che vede 4 mezzi turni avanti,
  non restituisce l'errore. Nelle partite vinte da `eps` l'ultimo cambio avviene in mediana **68 mezzi turni** prima della fine: `ab4`
  sbaglia presto, in apertura o nella gestione delle Magie, e da lì `eps` gioca perfetto. Il gioco ha quindi una fase iniziale strategica,
  dove sbaglia il calcolatore, e una finale tattica, dove sbaglia chi si distrae (C).
- **MCTS con simulazioni casuali** (`mcts2000`, esperimento a parte, `simulations/mcts_summary.csv`) vale quanto l'agente tattico: vince il 51%
  contro `tact` a 4 teste e il 44% a 6 teste, e perde il 92,5% delle partite contro la versione con simulazioni «informate»
  (`mctsh2000`), che sale a metà classifica. Le simulazioni casuali non distinguono le posizioni di parità, perché in un gioco di zugzwang la mossa giusta è spesso unica (§ 10).

### 8.5 I bot del gioco giudicati dall'oracolo

I quattro livelli del bot del gioco (Facile «Lepre Veloce», Medio «Fiume Calmo», Difficile «Falco Notturno», Maestro «Luna Grigia»)
sono stati fatti giocare tra loro **con il codice del repository**, importato in sola lettura (`technical/validation/repoBots.ts`), nella Tre
Lune con le regole attuali. Ogni mossa è stata poi giudicata dal solutore esatto (`engine/judge`). Le partite sono 2.520, in
`simulations/games/repobots/`, e il riassunto è in `simulations/repobots_summary.csv`.

Come funzionano i livelli (dal codice, `src/domain/interlock/sleep.ts`):
- **Facile**: chiude il totem se può, altrimenti gira a caso; usa il Sonno a caso nell'8% delle mosse.
- **Medio**: ricerca a 3 mezzi turni.
- **Difficile**: ricerca ad approfondimento progressivo, fino a 7 mezzi turni entro 350 ms.
- **Maestro**: ricerca ad approfondimento progressivo, fino a 19 mezzi turni entro 5 s, e nel 4% delle mosse gioca apposta la mossa del Difficile.
- **In apertura** ogni livello ragiona solo con probabilità 30% / 65% / 85% / 96%, altrimenti gira una testa a caso.

| Teste | Livelli | Partite | Vittorie del livello a sinistra [IC 95%] | Vince chi inizia | Errori decisivi ogni 100 mosse (sinistra / destra) | Errori in apertura | Secondi a partita |
|---|---|---|---|---|---|---|---|
| 4 | Facile – Facile | 200 | 52% [45–58] | 50% | 35,6 / 35,7 | 62% | 0,0 |
| 4 | Facile – Medio | 200 | 0% [0–2] | 50% | 30,7 / 25,1 | 63% | 0,0 |
| 4 | Medio – Medio | 200 | 49% [42–56] | 51% | 19,7 / 19,6 | 52% | 0,0 |
| 4 | Medio – Difficile | 100 | 15% [9–23] | 53% | 16,1 / 14,2 | 59% | 0,1 |
| 4 | Difficile – Difficile | 100 | 55% [45–64] | 57% | 13,0 / 13,3 | 66% | 0,1 |
| 4 | Difficile – Maestro | 20 | 10% [3–30] | 50% | 11,4 / 9,8 | 63% | 2,8 |
| 4 | Maestro – Maestro | 20 | 60% [39–78] | 60% | 9,3 / 9,7 | 68% | 3,4 |
| 5 | Facile – Facile | 200 | 50% [43–56] | 44% | 38,4 / 38,3 | 57% | 0,1 |
| 5 | Facile – Medio | 200 | 0% [0–2] | 50% | 32,6 / 28,2 | 61% | 0,1 |
| 5 | Medio – Medio | 200 | 52% [45–58] | 46% | 24,0 / 24,0 | 48% | 0,2 |
| 5 | Medio – Difficile | 100 | 8% [4–15] | 46% | 19,5 / 17,4 | 67% | 0,4 |
| 5 | Difficile – Difficile | 100 | 48% [38–58] | 60% | 16,2 / 16,2 | 69% | 0,4 |
| 5 | Difficile – Maestro | 20 | 5% [1–24] | 55% | 19,0 / 17,0 | 75% | 26,7 |
| 5 | Maestro – Maestro | 20 | 50% [30–70] | 60% | 15,2 / 15,2 | 69% | 47,6 |
| 6 | Facile – Facile | 200 | 46% [39–52] | 50% | 33,5 / 33,2 | 62% | 0,6 |
| 6 | Facile – Medio | 200 | 0% [0–2] | 50% | 30,0 / 26,6 | 64% | 0,7 |
| 6 | Medio – Medio | 200 | 48% [41–54] | 46% | 23,1 / 23,0 | 51% | 1,2 |
| 6 | Medio – Difficile | 100 | 4% [2–10] | 50% | 18,9 / 16,8 | 69% | 2,2 |
| 6 | Difficile – Difficile | 100 | 51% [41–61] | 61% | 16,6 / 16,7 | 70% | 2,6 |
| 6 | Difficile – Maestro | 20 | 30% [15–52] | 40% | 16,3 / 15,3 | 72% | 34,2 |
| 6 | Maestro – Maestro | 20 | 75% [53–89] | 45% | 14,7 / 15,7 | 74% | 60,4 |

**Lettura (C).**
- **La scala dei livelli esiste**: ogni livello batte il precedente. Medio vince il 100% delle partite contro Facile, Difficile l'85–96%
  contro Medio, Maestro il 70–95% contro Difficile. Lo scarto tra Maestro e Difficile, però, è significativo solo a 4 e 5 teste: a 6
  teste Difficile vince il 30% [15–52] delle partite contro il Maestro, un intervallo che comprende il 50%.
- **Posizione sulla scala degli agenti**, per tasso di errori decisivi nelle partite contro se stessi. È un confronto indiretto, perché i bot
  non hanno giocato contro gli agenti C++:
  - Facile (33–38 ogni 100 mosse) è nella fascia del casuale (30–35);
  - Medio (20–24) è al livello di `tact` e `ab2` (21–25);
  - Difficile (13–17) è poco meglio di `ab4` e `ab6` (15–24);
  - il Maestro fa 9–10 errori a 4 teste e **15 a 5 e 6 teste**, quasi quanto il Difficile, molto più dell'agente `eps0.05` (circa 2) e
    del giocatore perfetto (0).
- **Il Maestro non è un maestro.** Da 5 teste in su il livello più alto sbaglia una mossa decisiva ogni 6–7. È più vicino al Difficile
  che al giocatore perfetto, che contro di lui vincerebbe ogni partita iniziata. Resta un avversario impegnativo per chi impara, ma il nome
  promette un livello che a 5 e 6 teste il bot non raggiunge.
- **I bot sbagliano soprattutto in apertura**: il 48–75% dei loro errori decisivi, con le quote più alte per Difficile e Maestro (63–75%). È la fase in cui il
  bot ragiona solo con una certa probabilità e giudica il totem di fine apertura con una ricerca di 2–3 mezzi turni. Conferma il § 9.4:
  la lotta di parità dell'apertura non si vince con il calcolo a breve.
- **Il vantaggio di chi inizia compare già al livello Difficile**: tra due Difficile chi inizia vince il 57–61% delle 100 partite per
  altezza, con l'intervallo appena sopra il 50% a 5 e 6 teste. Tra Facili e Medi è al 44–51%. È lo stesso andamento degli agenti del § 9.1.
- **Il tempo conta.** Il Maestro ha impiegato in media 3 s a partita a 4 teste, 48 s a 5 e 60 s a 6 su una macchina cloud a 4 core.
  Su un telefono lento la sua ricerca, limitata dal tempo, si ferma prima, e il bot gioca più debole (B2 del § 4.4). Con 20 partite per
  coppia, le vittorie dei confronti con il Maestro hanno intervalli larghi. I tassi di errore, misurati su 950–1.250 mosse per coppia,
  sono più stabili.

## 9. Equilibrio competitivo

### 9.1 Vantaggio della prima mossa: teoria e pratica

**Teoria (A).** Con gioco perfetto vince chi inizia la prima Luna, a ogni altezza (§ 8.1). L'equilibrio teorico **non esiste**.

**Pratica (C).** Ogni agente gioca **contro se stesso**: 2.000 Tre Lune per agente e altezza (380–400 per MCTS), con chi inizia sorteggiato a
coppie. La differenza tra i ruoli è quindi solo strutturale: l'abilità è identica. Score = vittorie / partite (le patte non esistono).

![Vantaggio di chi inizia per livello di abilità](figures/fig_vantaggio_primo.png)

| Agente contro se stesso | 4 teste: vince chi inizia [IC 95%] | p | 5 teste | p | 6 teste | p | Partite per altezza |
|---|---|---|---|---|---|---|---|
| `rand` | 49,8% [47,6–52,0] | 0,88 | 49,7% [47,5–51,9] | 0,81 | 49,9% [47,7–52,1] | 0,95 | 2.000 / 2.000 / 2.000 |
| `greedy` | 49,1% [46,9–51,3] | 0,43 | 50,6% [48,4–52,8] | 0,61 | 49,5% [47,4–51,7] | 0,70 | 2.000 / 2.000 / 2.000 |
| `tact` | 52,0% [49,9–54,2] | 0,07 | 49,2% [47,0–51,4] | 0,49 | 50,2% [48,1–52,4] | 0,84 | 2.000 / 2.000 / 2.000 |
| `ab2` | 52,2% [50,0–54,4] | 0,05 | 49,0% [46,8–51,2] | 0,38 | 50,4% [48,2–52,6] | 0,74 | 2.000 / 2.000 / 2.000 |
| `ab4` | 52,5% [50,4–54,7] | 0,02 | 50,5% [48,3–52,7] | 0,67 | 48,8% [46,6–51,0] | 0,29 | 2.000 / 2.000 / 2.000 |
| `ab6` | 57,2% [55,1–59,4] | < 0,001 | 50,2% [48,0–52,4] | 0,88 | 48,9% [46,7–51,0] | 0,31 | 2.000 / 2.000 / 2.000 |
| `mctsh1000` | 53,5% [48,6–58,3] | 0,18 | 49,5% [44,6–54,4] | 0,88 | 46,3% [41,4–51,3] | 0,17 | 400 / 400 / 380 |
| `eps0.2` | 51,3% [49,1–53,5] | 0,25 | 49,8% [47,6–51,9] | 0,84 | 51,8% [49,6–54,0] | 0,11 | 2.000 / 2.000 / 2.000 |
| `eps0.05` | 62,0% [59,8–64,1] | < 0,001 | 63,0% [60,9–65,1] | < 0,001 | 56,5% [54,3–58,6] | < 0,001 | 2.000 / 2.000 / 2.000 |
| `perf` | 100,0% [99,8–100,0] | < 0,001 | 100,0% [99,8–100,0] | < 0,001 | 100,0% [99,8–100,0] | < 0,001 | 2.000 / 2.000 / 2.000 |
| *Scintilla* | | | | | | | |
| `tact` | 50,7% [48,6–52,9] | 0,52 | 50,7% [48,6–52,9] | 0,52 | 49,8% [47,6–51,9] | 0,84 | 2.000 / 2.000 / 2.000 |
| `ab4` | 51,8% [49,7–54,0] | 0,10 | 51,2% [49,0–53,4] | 0,29 | 50,1% [47,9–52,3] | 0,95 | 2.000 / 2.000 / 2.000 |
| `eps0.05` | 70,0% [67,9–71,9] | < 0,001 | 32,8% [30,8–34,9] | < 0,001 | 63,2% [61,1–65,3] | < 0,001 | 2.000 / 2.000 / 2.000 |

*p = test binomiale esatto bilaterale contro il 50%.*

**Il vantaggio di chi inizia cresce con l'abilità.** È il risultato pratico più importante sull'equilibrio:
- per gli agenti deboli e medi (casuale, greedy, tattico, alpha-beta 2–4, MCTS) la quota di chi inizia è statisticamente indistinguibile dal
  50% (p > 0,05), con un'eccezione marginale a 4 teste (`ab4`: 52,5%, p = 0,024);
- `ab6` a 4 teste vince il 57% quando inizia (p < 0,001);
- `eps0.05` vince il 62%, 63%, 56% (4 / 5 / 6 teste) quando inizia (p < 0,001 a ogni altezza);
- `perf` vince il 100%.

Questo distingue i due effetti chiesti dall'incarico. Ai livelli bassi il vantaggio strutturale esiste ma **è nascosto dagli errori**, che sono
così frequenti (10–20 per partita) da rendere irrilevante chi inizia. Ai livelli alti gli errori diminuiscono e il vantaggio emerge. Non
si può dichiarare equilibrato il gioco perché `rand` e `ab4` stanno al 50%. Quel 50% misura gli errori degli agenti, non l'equilibrio delle
regole.

Nel girone tra agenti diversi (§ 8.4) chi inizia vince il 50,6–50,9% delle 9.000 partite per altezza: la differenza di abilità domina.

**Numerosità.** Con 2.000 partite la semiampiezza dell'IC 95% è ≤ 2,2 punti. Uno scarto di 5 punti dal 50% (es. 55%) si rileva con
potenza 80% già con 783 partite. Gli scarti misurati per `eps0.05` (6–13 punti) e per `ab6` a 4 teste (7 punti) sono quindi solidi. Gli scarti
di 1–2 punti degli agenti deboli sono compatibili con zero e lo resterebbero anche con molte più partite: non sono un vantaggio
rilevante.

### 9.2 Il meccanismo «chi perde inizia»

La regola compensa davvero chi è indietro? Nei dati (classe C, `simulations/selfplay_summary.csv`):
- tra agenti forti ma imperfetti la **rimonta** (perdere la prima Luna e vincere la partita) avviene nel 15–44% delle partite. La partita
  non è decisa dalla prima Luna, e questo è un pregio per l'esperienza (D);
- con gioco perfetto non c'è rimonta (0%): chi inizia vince la prima Luna e poi la partita, spendendo poche Magie (0,55–0,72 in tutto nella
  prima Luna, contro 3,5–5,5 degli agenti alpha-beta).

### 9.3 Le Magie decidono anche in pratica

Nella seconda e nella terza Luna i due giocatori arrivano spesso con un numero diverso di Magie. Quando succede (C, agenti contro se stessi):

| Agente | Luna 2: Magie diverse | vince chi ne ha di più | Luna 3: Magie diverse | vince chi ne ha di più |
|---|---|---|---|---|
| 4 teste, `rand` | 76% | 45% | 34% | 47% |
| 4 teste, `tact` | 69% | 85% | 67% | 70% |
| 4 teste, `ab4` | 51% | 95% | 54% | 91% |
| 4 teste, `ab6` | 45% | 99% | 54% | 91% |
| 4 teste, `eps0.05` | 57% | 63% | 22% | 84% |
| 4 teste, `perf` | 55% | 71% | 7% | 100% |
| 5 teste, `rand` | 94% | 50% | 13% | 45% |
| 5 teste, `tact` | 97% | 79% | 43% | 73% |
| 5 teste, `ab4` | 99% | 97% | 48% | 87% |
| 5 teste, `ab6` | 98% | 100% | 25% | 90% |
| 5 teste, `eps0.05` | 58% | 38% | 55% | 86% |
| 5 teste, `perf` | 69% | 0% | — | — |
| 6 teste, `rand` | 52% | 49% | 3% | 38% |
| 6 teste, `tact` | 74% | 83% | 15% | 79% |
| 6 teste, `ab4` | 56% | 93% | 7% | 86% |
| 6 teste, `ab6` | 41% | 100% | 1% | 88% |
| 6 teste, `eps0.05` | 58% | 63% | 23% | 85% |
| 6 teste, `perf` | 68% | 73% | 4% | 100% |

Per gli agenti alpha-beta a 4–6 mezzi turni la regola teorica del § 8.2 («vince chi ha più Magie») si realizza nel 93–100% delle seconde Lune e
nell'86–91% delle terze (79–85% delle seconde per `tact`, che vede 2 mezzi turni). È anche un effetto
del loro modo di valutare (contano Lune e Magie), ma l'oracolo conferma che la regola è vera e non un artefatto. Per il giocatore casuale
non vale (≈ 50%), perché spreca le Magie. Per il giocatore perfetto la quota nella Luna 2 è più bassa: 71–73% a 4 e 6 teste, **0%** a 5 teste. Non è una contraddizione. Nella Luna 2
chi inizia è sotto di una Luna, e per la tabella della partita intera (§ 8.2) gli servono quasi sempre almeno **due** Magie in più: una sola non
basta. A 5 teste il vincitore della prima Luna, che ha speso una Magia, vince anche la seconda contro un avversario con una Magia in più, e la
partita finisce 2-0 (le Tre Lune di `perf` a 5 teste non arrivano mai alla terza). Nella Luna 3, che decide la partita, vince sempre chi
ha più Magie (100% a 4 e 6 teste). Il messaggio per l'autore: **già a un livello intermedio una partita si legge contando le Magie**.

### 9.4 L'apertura: chi la chiude perde, ma solo per chi lo sa

Il calcolo esatto dice che chi chiude l'apertura perde la Luna nell'83–86% dei totem di fine apertura (A). Nelle partite, però, chi chiude
l'apertura perde la prima Luna:
- circa nel 50% dei casi per tutti gli agenti di ricerca e per il casuale;
- nel 49–71% dei casi per `eps0.05`;
- nel 50–100% dei casi per `perf` (100% a 4 teste, 50% a 5 teste, 68% a 6 teste).

A 5 teste, con le Magie in gioco, il giocatore perfetto vince la Luna anche quando chiude l'apertura nella metà dei casi: le Magie
rimettono in discussione la parità dell'apertura.

La lotta di parità dell'apertura esiste solo per chi la conosce. Gli agenti alpha-beta fino a 6 mezzi turni non la vedono (§ 10). È una
buona notizia per la profondità del gioco: la parità non si risolve con il calcolo a breve, e si può imparare. Per l'equilibrio è una cattiva
notizia: chi la impara vince quando inizia.

### 9.5 Altezza, modalità e varianti di regola

**Altezza e modalità.** La tabella del § 9.1 conferma in pratica i valori teorici. Nella Scintilla a 5 teste, l'unica combinazione vinta dal
secondo (A), l'agente quasi perfetto vince da primo solo il 32,8% delle partite. Nelle altre combinazioni vince da primo il 56–70%. Il
vantaggio pratico segue quindi il valore teorico appena gli errori diminuiscono: le tabelle esatte del § 8 non sono una curiosità
matematica, descrivono ciò che succede tra giocatori forti.

**Varianti di regola (C).** Stesse varianti dell'analisi esatta (§ 12), giocate da agenti imperfetti a 6 teste: `ab4` contro se stesso
(vantaggio di chi inizia) e `ab6` contro `ab3` (quanto la variante premia il giocatore più forte). 400 partite per variante e coppia
(`simulations/rules_summary.csv`).

| Variante (6 teste) | `ab4` contro `ab4`: vince chi inizia [IC 95%] | p | `ab6` contro `ab3`: vittorie di `ab6` [IC 95%] | mezzi turni (`ab4`) | rimonte (`ab4`) |
|---|---|---|---|---|---|
| regole attuali (3 Magie, +1 allo spareggio) | 47% [42–52] | 0,25 | 98% [97–99] | 81 | 13% |
| 0 Magie a testa | 44% [39–49] | 0,01 | 100% [99–100] | 51 | 25% |
| 1 Magia a testa | 46% [42–51] | 0,18 | 97% [95–98] | 62 | 20% |
| 2 Magie a testa | 49% [44–54] | 0,73 | 97% [95–98] | 71 | 16% |
| 4 Magie a testa | 49% [44–54] | 0,73 | 99% [97–100] | 99 | 35% |
| spareggio +0 | 46% [42–51] | 0,18 | 98% [96–99] | 79 | 13% |
| spareggio +2 | 46% [41–50] | 0,08 | 99% [97–99] | 85 | 13% |
| senza Sonno | 48% [43–53] | 0,45 | 100% [98–100] | 91 | 22% |
| senza Rabbia | 49% [44–54] | 0,80 | 99% [97–100] | 77 | 22% |
| la Luna la inizia chi ha vinto | 48% [43–52] | 0,34 | 98% [95–99] | 83 | 16% |

**Lettura (C).**
- **Nessuna variante crea un vantaggio pratico di chi inizia** tra agenti di forza media. La quota di `ab4` da primo va dal 44% al 49%, e con le regole attuali è al 47%, coerente con il 48,8% delle 2.000 partite del § 9.1. L'unico scarto nominalmente significativo è senza Magie: chi inizia vince il **44%** (p = 0,01). Su 10 confronti, però, la correzione di Bonferroni porta la soglia a 0,005, e lo scarto non la supera. È un indizio, non un risultato: senza Magie il secondo giocatore potrebbe avere un leggero vantaggio *pratico*, anche se il valore teorico resta «vince chi inizia».
- **Nessuna variante cambia il valore teorico** a 6 teste. Il calcolo esatto (`technical/results/rules_ablation.txt`) dà «vince chi inizia» per ogni numero di Magie da 0 a 5, per lo spareggio +0, +1 e +2, senza Sonno, senza Rabbia e con «la Luna la inizia chi l'ha vinta» (A). Equilibrare il gioco cambiando questi parametri è quindi impossibile, e il fatto che tra agenti imperfetti le quote restino vicine al 50% non lo smentisce: è lo stesso effetto degli errori visto nel § 9.1.
- **Le varianti non cambiano quanto conta l'abilità.** `ab6` batte `ab3` nel 97–100% delle partite in ogni variante. Il divario tra due e tre mezzi turni di calcolo è troppo ampio perché le regole lo riducano, perciò questa misura è poco sensibile. Serve almeno a escludere che una variante renda il gioco più casuale.
- **Le Magie allungano la partita.** Da 0 a 4 Magie la durata media di `ab4` contro se stesso passa da 51 a 99 mezzi turni, in modo monotono. Togliere il Sonno, invece, *allunga* la partita (91 mezzi turni contro 81). La causa non è stata misurata: un'ipotesi (D) è che la sola Rabbia blocchi più spesso le chiusure.
- **Le rimonte non seguono un andamento semplice.** Sono il 13% con le regole attuali e lo spareggio +0 o +2, il 25% senza Magie e il 35% con 4 Magie. Con 400 partite l'errore standard è di circa 2 punti, quindi le differenze maggiori sono reali, ma la relazione con il numero di Magie non è monotona. Va verificata con giocatori umani prima di usarla per scegliere le regole (D).
- **Conclusione per l'autore.** Le varianti sui parametri delle Magie sono **neutre** sia per il valore teorico sia per l'equilibrio pratico tra agenti medi. Il numero di Magie si può scegliere per la durata della partita, non per l'equilibrio. Per l'equilibrio serve un meccanismo di tipo diverso, come la regola della torta (§ 18, B1).


## 10. Profondità strategica

### 10.1 Profondità di ricerca e forza

Un agente alpha-beta a profondità *d* gioca 400 Tre Lune contro lo stesso agente a profondità *d* − 1, con ruoli alternati
(`simulations/depth_summary.csv`). Ogni mossa è giudicata dall'oracolo esatto.

![Profondità di ricerca e forza](figures/fig_profondita.png)

| Confronto | 4 teste: vittorie di AB(d) [IC 95%] | errori AB(d) / 100 mosse | partite | 6 teste: vittorie di AB(d) | errori AB(d) / 100 mosse | partite |
|---|---|---|---|---|---|---|
| AB(2) contro AB(1) | 100% [99–100] | 28,7 | 400 | 100% [99–100] | 30,8 | 400 |
| AB(3) contro AB(2) | 96% [94–98] | 16,8 | 400 | 99% [98–100] | 21,4 | 400 |
| AB(4) contro AB(3) | 99% [97–99] | 15,1 | 400 | 99% [98–100] | 20,8 | 400 |
| AB(5) contro AB(4) | 80% [75–83] | 12,6 | 400 | 73% [68–77] | 18,5 | 400 |
| AB(6) contro AB(5) | 56% [51–60] | 15,1 | 400 | 62% [57–66] | 19,9 | 400 |
| AB(7) contro AB(6) | 52% [47–56] | 15,3 | 400 | 42% [37–47] | 21,2 | 400 |
| AB(8) contro AB(7) | 62% [57–67] | 13,9 | 400 | 63% [56–69] | 21,2 | 214 |

*A 6 teste il confronto AB(8)–AB(7) è stato fermato a 214 partite (circa 6 secondi per partita): l'intervallo è più largo ma basta
a distinguere il risultato dal 50%.*

**Lettura (C).**
- **Fino a 4–5 mezzi turni** ogni mezzo turno di calcolo in più vince quasi sempre (73–100%). In questa fascia il gioco è **tattico**:
  vedere una Luna chiudersi uno o due turni prima decide.
- **Oltre i 5–6 mezzi turni** il guadagno crolla verso il 50% e gli **errori decisivi smettono di calare**: già da profondità 3–4
  restano circa 13–15 ogni 100 mosse a 4 teste e 19–21 a 6 teste, fino a profondità 8. Il guadagno oscilla anche con la parità della
  profondità (a 6 teste AB(7) perde contro AB(6), AB(8) batte AB(7)), un effetto d'orizzonte tipico dei giochi in cui conta chi muove per
  ultimo. Calcolare più lontano con una valutazione che conta solo Lune e Magie non serve più. Ciò che decide le
  partite tra questi agenti sta **oltre l'orizzonte** di 8 mezzi turni, o non si vede contando Lune e Magie.
- Il giocatore perfetto fa 0 errori. Tra `ab6` e `perf` restano **centinaia di punti Elo** (§ 8.4), e il plateau degli errori fino a `ab8` indica che il calcolo a breve non li colma.

È il segnale tipico dei giochi combinatori di parità. La qualità dipende dalla **comprensione della struttura** (chi dovrà chiudere,
quante Magie servono) più che dal calcolo, come la regola delle catene in Dots and Boxes. Non va però confusa la profondità di ricerca con la
qualità strategica (come chiede l'incarico): il plateau dice che la *valutazione* degli agenti è povera, non che il gioco sia profondo in
assoluto. La prova che il gioco è profondo per un essere umano richiede persone.

### 10.2 Tattica immediata e conseguenze a lungo termine

| Misura | Valore | Classe | Che cosa dice |
|---|---|---|---|
| Quota di posizioni critiche (esiste una mossa che perde) nelle partite tra agenti forti | 41–50% | A sulle posizioni, C sul campione | quasi una mossa su due conta |
| Posizioni con una sola mossa vincente | 19–37% | idem | spesso esiste *una* risposta |
| Errori decisivi commessi in apertura (quota sul totale) | 24–56% secondo l'agente | C | l'apertura, dove nessuno può vincere subito, concentra fino a metà degli errori |
| Prime Lune vinte da chi chiude l'apertura, giocatori perfetti | 0% (4 teste), 50% (5), 32% (6) | C | a 4 teste chiudere l'apertura perde sempre; con più teste le Magie riaprono la Luna |
| Rimonte (persa la Luna 1, vinta la partita), agenti forti | 15–44% | C | la partita non si decide nella prima Luna, tranne che con gioco perfetto |
| Magie spese nella Luna 1 con gioco perfetto | 0,55–0,72 in tutto (i due giocatori ne hanno 6) | C | la risorsa vale più come minaccia futura che come colpo immediato |

### 10.3 Classificazione del gioco

Con le evidenze raccolte, MAKOKA è prevalentemente:
- **combinatorio** (A): valore determinato dalla parità e dal conteggio delle risorse; le regole di vittoria della Luna si riducono a una tabella
  di Magie (§ 8.2);
- **di pianificazione a medio termine** (C): la decisione che conta (chi chiude l'apertura, quando spendere una Magia) precede di molti mezzi
  turni il suo effetto, oltre l'orizzonte di una ricerca a 8 mezzi turni;
- **tattico** solo ai livelli bassi (C): fino a 4–5 mezzi turni, vedere la chiusura di una Luna basta a battere chi non la vede;
- **strategico nel senso classico** (piani alternativi equivalenti tra cui scegliere): **no** con gioco perfetto (A: la linea vincente è quasi
  unica, § 11). Per i giocatori umani non è misurato.

**Numero di decisioni strategicamente rilevanti** (C, partite `perf` contro `perf`): in media 18 / 19 / 24 (4 / 5 / 6 teste) posizioni critiche per
partita, di cui 15 / 14 / 19 con una sola mossa vincente.


## 11. Varietà strategica

### 11.1 Mosse disponibili e mosse competitive

Le mosse **disponibili** sono molte. Su tutti gli stati raggiungibili ci sono in media 8,6 / 10,5 / 12,4 mosse legali (4 / 5 / 6 teste), e
in apertura da 5 a 30 (A, § 6.2). Le mosse **competitive**, quelle che conservano una posizione vinta, sono molte meno, e il loro numero
dipende da dove si guarda:
- su **tutte** le posizioni vinte raggiungibili, in media il 72–77% delle mosse conserva la vittoria (A). Molte posizioni sono «facili»;
- nelle posizioni che si incontrano **giocando bene**, solo il 15–44% delle mosse conserva la vittoria (C, `results/critical_*.txt`). Tra il 19% e il 37% delle
  posizioni ha **una sola** mossa vincente (fino a una su tre nelle partite perfette).

Le partite tra giocatori forti, cioè, finiscono proprio nelle posizioni in cui la scelta è stretta. È un indicatore di decisioni interessanti
(§ 10). È anche il motivo per cui la varietà delle partite esperte è bassa.

### 11.2 Aperture

Entropia di Shannon della prima mossa (in bit; il massimo è log₂ del numero di prime mosse: 4,32 / 4,64 / 4,91):

| Partite (autogioco, 2.000 a coppia; § 8.4 per 6 teste) | 4 teste | 5 teste | 6 teste |
|---|---|---|---|
| `ab6` contro se stesso | 4,32 (20 prime mosse, ≈ uniformi) | 4,64 (25) | 4,90 (30 prime mosse, ≈ uniformi) |
| `eps0.05` contro se stesso | 0,52 (`3+4` nel 95%) | 1,97 (tre mosse al 31–33%) | 1,47 (`0+3` e `4+5` al 47–48%) |
| `perf` contro se stesso (sceglie **a caso tra tutte** le mosse vincenti) | **0,00** (solo `3+4`) | **1,58** (`0+4`, `4+3`, `1+1`) | **1,00** (`0+3`, `4+5`) |
| Sequenze distinte delle prime 3 mosse, `perf` | **2** | 5 | 4 |
| Sequenze distinte delle prime 3 mosse, `ab6` | 1.585 | 1.824 | 1.907 |

La lettura è netta (A per `perf`, C per gli altri):
- gli agenti che non conoscono la teoria **non distinguono le aperture**: entropia al massimo, tutte le prime mosse sembrano uguali;
- con gioco perfetto la varietà è quasi nulla. Poiché `perf` sceglie **a caso tra tutte le mosse vincenti**, la sua entropia è il **massimo
  possibile** per un giocatore che non sbaglia. A 4 teste quel massimo è zero bit sulla prima mossa e un bit sulle prime tre: due sole
  sequenze d'apertura vincenti per chi inizia.

**Concentrazione delle mosse migliori.** Nelle partite perfette il 32–37% di tutte le posizioni incontrate ha una sola mossa vincente
(C). Per chi inizia la strategia vincente è quindi una linea stretta, da imparare.

### 11.3 Strategie e stili

Le strategie realmente diverse osservate nelle partite tra agenti sono poche, e si distinguono soprattutto per **l'uso delle Magie**
(`simulations/selfplay_summary.csv`):

| Stile | Chi lo gioca | Magie nella Luna 1 (somma dei due) | Esito |
|---|---|---|---|
| «Spendere subito» | `rand`, `tact`, alpha-beta | 3,5–5,5 | chi ne spende di più arriva povero alle Lune 2 e 3, che perde nell'86–100% dei casi (agenti alpha-beta) |
| «Risparmiare» | `perf`, `eps` | 0,6–1,3 | le Magie servono come minaccia: la Luna si vince con le rotazioni, e la Rabbia chiude il 14–25% delle Lune bloccando l'avversario |
| «Chiudere» | `greedy` | ≈ 0,1 | perde: chiudere collegamenti consegna la parità all'avversario |

Non è stato fatto un clustering formale degli stili: con tre comportamenti così netti non aggiungerebbe informazione.

**Varietà tra le modalità.** Il gioco cambia davvero con l'altezza: valori diversi (Scintilla a 5 teste vinta dal secondo), prime mosse
vincenti diverse e circa 12 volte più stati per ogni testa in più (A). Le tre altezze sono tre giochi imparentati, non tre taglie dello stesso
gioco. È una fonte di varietà reale (E).

**Conclusione sulla varietà.** Alta per chi impara (D: tutte le mosse sembrano possibili), bassa per chi sa (A: la linea vincente è quasi
unica). La partenza fissa fa accumulare teoria come negli scacchi, ma in uno spazio piccolo abbastanza da esaurirla. Le proposte B1 e C1
(§ 18) intervengono qui.


### 11.4 Esperienza dei giocatori: non validata

**Non esistono dati di giocatori umani** nel repository: nessun playtest registrato, nessun questionario, nessuna statistica delle partite online
(il server conserva i giocatori, i punteggi Elo, le chiavi dei risultati e lo stato della partita in corso, ma nel repository non c'è un archivio di partite giocate da persone pronto per l'analisi). Le analisi precedenti presenti in
`docs/analisi-indipendente/` parlano di «bot umani», ma sono **agenti simulati** con errori casuali, non persone. In questo rapporto non sono
trattati come dati umani.

Di conseguenza **non è stata validata** nessuna delle dimensioni richieste: comprensibilità delle regole, durata percepita,
coinvolgimento, difficoltà, tensione, soddisfazione, percezione di equilibrio, senso di controllo, varietà percepita, abbandoni. Tutto ciò che
il rapporto dice su questi temi è un'ipotesi (classe D) o un giudizio dell'analista (classe E), ed è segnalato come tale.

Che cosa si può dire senza persone, e con quale classe:
- **Durata** (classe C, partite tra agenti): una Tre Lune dura 40–80 mezzi turni secondo l'altezza e la forza dei giocatori (§ 8.4). La
  durata in minuti dipende dal ritmo umano e non è misurata.
- **Carico cognitivo** (classe A per i numeri, D per l'effetto): in media 8–12 mosse legali per posizione (fino a 20–30). Nelle posizioni
  vinte, il 10–16% ha una sola mossa vincente. Un giocatore deve spesso trovare *quella* mossa tra una decina.
- **Leggibilità delle regole** (classe E): il nucleo (gira un gruppo, si ferma al primo allineamento) si spiega in una frase. Le Magie
  aggiungono almeno sei eccezioni, e quattro comportamenti decisivi non sono scritti nel regolamento per i giocatori (§ 4.3).
- **Percezione di equilibrio** (classe D): il gioco è vinto da chi inizia con gioco perfetto, e chi perde una Luna inizia quella dopo. È
  plausibile che i giocatori percepiscano equilibrio ai livelli bassi e squilibrio ai livelli alti; va misurato.

**Come colmare il vuoto.** Il protocollo minimo raccomandato:
- 12–20 coppie di giocatori nuovi, con regole lette e non spiegate;
- 3 partite Tre Lune a coppia a 4 teste, poi 3 a 5 teste;
- partite registrate mossa per mossa;
- dopo ogni sessione il questionario **GUESS** (Phan et al. 2016) con le sottoscale pertinenti (*Usability/Playability*, *Play
  Engrossment*, *Enjoyment*, *Personal Gratification*, *Social Connectivity*), escludendo *Narratives* e *Audio Aesthetics*. La GUESS è nata per
  i videogiochi, quindi le voci sull'interfaccia vanno lette come voci sull'app;
- il modulo *core* del **GEQ** (IJsselsteijn et al. 2013) per tensione, competenza e sfida. Va usato con cautela: la revisione di Law,
  Brühlmann e Mekler (2018) non ne conferma la struttura fattoriale.

Per un gioco da tavolo astratto di questo tipo servono, oltre ai questionari, **misure di comportamento**: errori decisivi per mossa
giudicati dal solutore (lo strumento `engine/judge.cpp` lo fa già), tempo per mossa, Magie sprecate, abbandoni, richieste di rivincita. Sono
dati più affidabili delle autovalutazioni e il gioco, essendo risolto, permette di raccoglierli gratis.


## 12. Strategie dominanti, restricted play e ablazione

### 12.1 Restricted play esatto (Jaffe et al. 2012)

Il metodo di Jaffe et al. misura quanto conta una scelta confrontando un giocatore **ristretto** (non può fare una certa cosa) con uno
**libero**. Qui il confronto è **esatto**: il solutore calcola il valore della partita quando un solo giocatore è ristretto e l'altro gioca in
modo perfetto, con il ristretto prima come chi inizia e poi come secondo (`results/restricted_exact*.txt`). Restrizioni provate:

| Codice | Restrizione | Che cosa misura |
|---|---|---|
| r1 | niente Sonno | peso del Sonno |
| r2 | niente Rabbia | peso della Rabbia |
| r3 | niente Magie | peso dell'intero sistema di Magie |
| r4 | rotazioni di un solo scatto (dopo l'apertura) | importanza di scegliere *di quanto* girare |
| r8 | sempre la rotazione massima | idem, all'estremo opposto |
| r16 | apertura senza mosse d'attesa (si muovono solo teste mai mosse) | peso delle mosse d'attesa |
| r32 | niente Magie nella prima Luna | importanza del momento in cui spenderle |
| r64 | niente Magie sulla base | peso di un bersaglio specifico |
| r128 | niente Magie sulla cima | idem |
| r256 | in apertura solo rotazioni di uno scatto | peso della scelta d'apertura |

**Risultato (A): ogni restrizione, da sola, fa perdere la partita a chi la subisce**, sia quando inizia sia quando muove per secondo, a 4, 5 e 6
teste, in Tre Lune e in Scintilla. Non c'è una sola delle dieci restrizioni che il giocatore perfetto possa permettersi.

La tabella mostra, per le posizioni subito dopo l'apertura della **Scintilla** (una Luna, 625 / 3.125 / 15.625 totem), la quota delle
posizioni vinte che restano vinte se chi muove è ristretto (1,00 = la restrizione non costa nulla; 0 = costa tutto):

| Restrizione | 4 teste: Magie 1-1 | 4 teste: Magie 3-3 | 5 teste: Magie 1-1 | 5 teste: Magie 3-3 | 6 teste: Magie 1-1 | 6 teste: Magie 3-3 |
|---|---|---|---|---|---|---|
| niente Sonno | 0,47 | 0,01 | 0,47 | 0,00 | 0,44 | 0,00 |
| niente Rabbia | 0,38 | 0,02 | 0,21 | 0,00 | 0,13 | 0,00 |
| niente Magie | 0,01 | 0,01 | 0,00 | 0,00 | 0,00 | 0,00 |
| rotazioni di 1 scatto | 0,01 | 0,01 | 0,00 | 0,00 | 0,00 | 0,00 |
| sempre rotazione massima | 0,02 | 0,02 | 0,00 | 0,00 | 0,00 | 0,00 |
| niente Magie sulla base | 0,68 | 0,02 | 0,69 | 0,00 | 0,65 | 0,00 |
| niente Magie sulla cima | 0,22 | 0,01 | 0,20 | 0,00 | 0,20 | 0,00 |

Le restrizioni d'apertura (r16, r256) non toccano queste posizioni (1,00), ma fanno perdere la partita **prima**: senza mosse d'attesa, o
senza scegliere quanti scatti girare, chi deve chiudere l'apertura è il giocatore sbagliato.

**Lettura per l'autore.**
- **Nessuna azione è marginale** (A). Sonno, Rabbia, ampiezza della rotazione, mosse d'attesa, bersaglio delle Magie: tolta una qualsiasi,
  si perde. Tra le *azioni* non c'è niente di decorativo: è un buon segno di economia del design.
- **Due regole di vittoria invece sono superflue** (A, § 12.3 e B2). Si può togliere la vittoria al risveglio o la sconfitta per blocco da
  Rabbia, anche entrambe, e né il vincitore né le tabelle delle Lune cambiano.
- **Il peso cresce con le Magie in mano**. Con una Magia a testa rinunciare al Sonno costa metà delle vittorie; con tre ne costa il 99–100%.
  Più Magie ci sono in gioco, più ogni scelta sulle Magie diventa obbligata.
- **L'ampiezza della rotazione è decisiva** (r4, r8 conservano lo 0–2%): il nucleo rotazionale non è un contorno delle Magie, è metà del gioco.

### 12.2 Restricted play statistico (classe C)

Il restricted play esatto dice che cosa perde il giocatore **perfetto**. Per un giocatore reale conta quanto perde un giocatore **forte ma
imperfetto**. Prova: `ab6` con una restrizione contro `ab6` libero, 6 teste, 400 Tre Lune per restrizione con ruoli alternati
(`simulations/restricted_summary.csv`).

| Restrizione di AB(6) | Vittorie dell'agente ristretto [IC 95%] | p | Partite | Errori decisivi / 100 mosse: ristretto / libero | Magie per partita |
|---|---|---|---|---|---|
| sempre rotazione massima | 0% [0–1] | < 0,001 | 400 | 24,7 / 22,3 | 3,4 |
| niente Magie | 0% [0–1] | < 0,001 | 400 | 26,7 / 24,6 | 1,6 |
| rotazioni di 1 scatto | 0% [0–1] | < 0,001 | 400 | 19,3 / 17,9 | 4,2 |
| niente Sonno | 37% [32–42] | < 0,001 | 400 | 20,1 / 19,8 | 6,1 |
| niente Rabbia | 37% [32–42] | < 0,001 | 400 | 23,1 / 22,8 | 6,5 |
| niente Magie sulla cima | 41% [36–46] | < 0,001 | 400 | 21,3 / 21,1 | 6,3 |
| apertura solo di 1 scatto | 47% [42–52] | 0,21 | 400 | 22,7 / 22,6 | 6,4 |
| apertura senza mosse d'attesa | 50% [45–55] | 0,96 | 400 | 19,5 / 19,5 | 6,3 |
| niente Magie nella Luna 1 | 52% [48–57] | 0,34 | 400 | 17,4 / 17,4 | 7,0 |
| niente Magie sulla base | 53% [48–58] | 0,25 | 400 | 22,4 / 22,4 | 6,5 |

![Restricted play statistico](figures/fig_restricted.png)

**Lettura (C).**
- **Tre restrizioni fanno perdere sempre anche un giocatore imperfetto**: giocare sempre la rotazione massima, solo rotazioni di 1 scatto,
  nessuna Magia (0 vittorie su 400 in ciascun caso). Il nucleo rotazionale e le Magie sono indispensabili a ogni livello.
- **Rinunciare al Sonno o alla Rabbia costa molto ma non tutto** (37%), come rinunciare alle Magie sulla testa più alta (41%). Tra giocatori
  imperfetti la Magia rimasta compensa in parte quella persa.
- **Quattro restrizioni sono neutre per `ab6`** (47–53%, p ≥ 0,21): l'apertura di soli scatti singoli, l'apertura senza mosse d'attesa,
  nessuna Magia nella Luna 1, nessuna Magia sulla base. Per il giocatore perfetto costano la partita (§ 12.1), per un giocatore forte ma
  imperfetto no: sono **raffinatezze** che contano solo a un livello molto alto. È un segnale di profondità a strati: il gioco ha decisioni
  che diventano rilevanti solo dopo aver imparato le altre. Va però verificato con le persone (D).
- Il dato su «nessuna Magia nella Luna 1» (52%) concorda con il § 9.2: chi gioca bene spende pochissime Magie nella prima Luna.

### 12.3 Strategie dominanti e criticità strategiche

Le categorie richieste, con la classe dell'evidenza:

| Tema | Che cosa risulta | Classe |
|---|---|---|
| **Strategia dominante dimostrata** | Sì, per chi inizia: la strategia del solutore vince sempre (2.000 partite su 2.000 per altezza, e il valore è dimostrato). Il giocatore che muove per secondo non ha una strategia che non perda. | A |
| **Aperture particolarmente efficaci** | A 4 teste `3+4` è l'unica vincente su 20; a 5 teste `0+4`, `1+1`, `4+3`; a 6 teste `0+3`, `4+5`. | A |
| **Sequenze ripetibili** | Con gioco perfetto a 4 teste esistono 2 sole sequenze vincenti delle prime 3 mosse (§ 11). | A/C |
| **Mosse eccessivamente potenti** | Le Magie: una sola Magia di vantaggio vale una Luna (§ 8.2). Nessuna singola mossa (es. «Sonno sulla base») è dominante da sola: il bersaglio migliore dipende dalla posizione (r64 e r128 costano entrambe). | A |
| **Posizioni difficilmente recuperabili** | Chi inizia una Luna con meno Magie l'ha persa in teoria. Chi chiude l'apertura perde l'83–86% dei totem. | A |
| **Cicli** | Impossibili (Teorema 1). | A |
| **Stalli** | Il «salto del turno» c'è ma è raro (153 su 20.000 partite casuali) e non porta a stalli; il passo online (B1) li permetterebbe. | A / C |
| **Meccaniche marginali** | Nessuna *azione* (§ 12.1). Due *regole di vittoria* sì: la **vittoria al risveglio** decide lo 0–2% delle Lune nelle partite e la si può togliere senza cambiare il valore del gioco; anche la **sconfitta per blocco da Rabbia** si può togliere senza cambiarlo, benché chiuda il 14–25% delle Lune del giocatore perfetto, che vincerebbe comunque in altro modo. | A / C |
| **Strategie che rendono inutili altre possibilità** | Il risparmio delle Magie: con gioco perfetto si spendono 0,55–0,72 Magie in tutto nella prima Luna. Le Magie restano soprattutto una **minaccia**, e la Rabbia vince il 14–25% delle Lune bloccando l'avversario. | C |

**Le criticità strategiche nel formato richiesto** (descrizione, posizioni, sequenza, frequenza, effetto, gravità, soluzione):

1. **Vantaggio di chi inizia.** *Posizioni*: la posizione iniziale. *Sequenza*: a 4 teste `3+4` e poi la strategia del solutore
   (`simulations/games/selfplay/n4_t2_perf_vs_perf.txt`, 2.000 partite tutte vinte da chi inizia). *Frequenza*: ogni partita. *Effetto*: 100%
   con gioco perfetto, 56–63% per `eps0.05`. *Gravità*: critica per il gioco classificato. *Soluzione*: B1.
2. **Conteggio delle Magie.** *Posizioni*: l'inizio di ogni Luna (tabelle del § 8.2). *Sequenza*: nella Luna 2 delle partite `ab6`, chi
   ha più Magie vince il 99–100% delle volte. *Frequenza*: ogni Luna con Magie diverse. *Effetto*: la Luna è decisa prima di cominciare (con
   gioco perfetto). *Gravità*: importante. *Soluzione*: B2, C2.
3. **Apertura obbligata.** *Posizioni*: le prime 3–10 mezze mosse. *Sequenza*: § 11.2. *Frequenza*: ogni partita tra esperti. *Effetto*:
   varietà quasi nulla ad alto livello. *Gravità*: importante. *Soluzione*: B1 (torta), C1.
4. **Vittoria al risveglio quasi inutilizzata.** *Frequenza*: 0–2% delle Lune. *Effetto*: costo di regola senza beneficio visibile.
   *Gravità*: secondaria. *Soluzione*: verificato con il solutore (A): toglierla non cambia né il vincitore né le tabelle delle Lune, a
   nessuna altezza. Lo stesso vale per la sconfitta per blocco da Rabbia. Entrambe si possono eliminare (B2).


## 13. Punti di forza

Classi richieste: **A** dimostrati, **B** probabili, **C** potenzialità da verificare. Tra parentesi la classe dell'evidenza (A–E).

| # | Punto di forza | Evidenza | Valore per il giocatore | Rispetto ai concorrenti | Classe |
|---|---|---|---|---|---|
| F1 | **Il nucleo rotazionale funziona come gioco.** Ruotare un gruppo che si ferma al primo allineamento produce una lotta di parità vera, senza bisogno di altre regole: già senza Magie chi chiude l'apertura perde l'83–86% dei totem. | § 8.2, § 12, `results/first_*.txt` (A) | ogni mossa cambia ciò che l'altro può fare; il giocatore impara a «non chiudere» | la stessa struttura di Dots and Boxes ottenuta con 4–6 pezzi e un'azione sola | **A** |
| F2 | **Nucleo originale** per quanto verificabile: nessun gioco trovato con pezzi impilati che ruotano e si fondono. | ricerca del § 15 (limiti dichiarati) | riconoscibilità | Pentago ruota quadranti di un piano, non pile | **B** (la ricerca non può escludere giochi poco documentati) |
| F3 | **Motore corretto e coerente.** 0 discrepanze su 910.377 passi contro un motore scritto da zero; 248 test superati; ogni partita termina senza patte (teorema). | § 4.4, § 5 (A) | nessuna partita bloccata o illegale (escluso B1) | — | **A** |
| F4 | **Scala di abilità ampia.** Dal giocatore casuale a quello perfetto ci sono 1.557–1.589 punti Elo; anche una ricerca a 6 mezzi turni commette 10,7 / 14,0 / 13,3 (4 / 5 / 6 teste) errori decisivi ogni 100 mosse. | § 8.4 (C) | il gioco premia lo studio e non si esaurisce con le prime partite | simile ai buoni astratti brevi | **A** per gli agenti; **C** per le persone (manca la verifica umana) |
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
  - tra agenti forti il vantaggio di chi inizia cresce con la forza: `rand` 50%/50%/50%; `ab6` 57%/50%/49%; `eps0.05` 62%/63%/56%; `perf` 100%/100%/100% (4/5/6 teste) (C, § 9);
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


## 15. Confronto con giochi similari

Le schede usano solo dati verificati nelle fonti elencate in § 22. Durate e numero di giocatori vengono da Wikipedia, dagli editori o da
aggregatori che riportano i dati di BoardGameGeek: sono indicativi. I voti BGG non sono usati come misura di qualità.

### 15.1 Criteri di scelta

MAKOKA è un gioco astratto a due, a informazione perfetta, senza caso e senza patte. Ha partite brevi in più manche (le «Lune») e due meccaniche
portanti. La prima è un **gioco combinatorio di parità**: chi è costretto a chiudere l'apertura di solito perde la Luna. La seconda è una
**riserva di poteri a uso singolo** (le Magie), che fanno da «tempi» spendibili. I giochi scelti condividono almeno uno di questi assi:

| Asse | Giochi |
|---|---|
| Struttura matematica (Nim, parità, zugzwang) | Nim, Dots and Boxes |
| Rotazione come mossa | Pentago |
| Astratto breve da tavolo, mercato attuale | Quarto, Onitama, Pentago |
| Riserva di risorse che decide il finale | Pylos |
| Poteri speciali che rompono le regole | Santorini (poteri degli dei) |
| Tema del totem (somiglianza solo tematica) | Tiki Topple |

La ricerca di un gioco con «pezzi impilati che ruotano fino ad allinearsi» non ha trovato precedenti diretti (vedi «Limiti della ricerca» in
§ 22). I risultati più vicini (Splay, Tak, Stakko, Quantum, DVONN) usano le pile ma non la rotazione.

### 15.2 Schede

#### Nim (tradizionale; teoria completa: C. L. Bouton, 1901)
- **Giocatori / durata**: 2; pochi minuti.
- **Regole**: si tolgono oggetti da un mucchio a scelta; vince chi prende l'ultimo (versione normale).
- **Esperienza**: puramente matematica. Una volta nota la regola dello XOR, il gioco è finito.
- **Somiglianze**: il primo motore di MAKOKA (ruotare anche le teste sopra) era *esattamente* un Nim: ogni collegamento era un mucchio da 1 a 5
  (`src/domain/rules/kernel.ts`). Il gioco attuale nasce dall'aver rotto questa equivalenza: gira solo il gruppo, e una mossa tocca due
  collegamenti insieme.
- **Differenze**: in MAKOKA la formula dello XOR non vale più. Il valore delle posizioni non ha una regola chiusa nota: serve il calcolo.

#### Dots and Boxes («La Pipopipette», Édouard Lucas, 1895; teoria: Berlekamp, *Winning Ways*, 1982)
- **Giocatori / durata**: 2 o più; 5–20 minuti secondo la griglia.
- **Regole**: si traccia un lato; chi chiude una casella la prende e ritraccia.
- **Esperienza**: una prima parte «calma» e una lotta di parità per decidere chi dovrà aprire la prima catena lunga (la *regola delle catene*).
- **Somiglianze**: è il parente strutturale più stretto di MAKOKA. L'apertura di MAKOKA (finché una testa resta sul Fuoco non si vince) è una lotta a
  non dover chiudere: chi la chiude perde la Luna nell'83–86% dei totem possibili (calcolo esatto, § 12 del rapporto). Le Magie di MAKOKA
  fanno da «mosse di tempo», come i sacrifici di controllo nel Dots and Boxes.
- **Differenze**: Dots and Boxes ha una teoria umana insegnabile (regola delle catene, *double-cross*). Per MAKOKA questa teoria non esiste ancora.

#### Pentago (Tomas Flodén, 2005)
- **Giocatori / durata**: 2; circa 5 minuti.
- **Regole**: si piazza una biglia e poi si ruota di 90° uno dei quattro quadranti 3×3. Vince chi allinea 5 biglie.
- **Esperienza**: tattica veloce. La rotazione genera sorprese.
- **Somiglianze**: la rotazione è la mossa centrale; è un astratto breve per il grande pubblico. Come MAKOKA, è **risolto**: vince il primo
  giocatore (Irving 2014, 3 × 10^15 stati, «strongly solved» con riserve dell'autore).
- **Differenze**: lo spazio degli stati di Pentago (≈ 3 × 10^15) è milioni di volte più grande di quello di MAKOKA a 6 teste (§ 6 del rapporto). In MAKOKA la rotazione è l'*unica* azione e il suo effetto (fermarsi al primo allineamento) è più
  vincolato. In Pentago la rotazione modifica un'azione di piazzamento.

#### Quarto (Blaise Müller; Gigamic)
- **Giocatori / durata**: 2; 10–20 minuti.
- **Regole**: 16 pezzi con quattro attributi binari; ognuno sceglie il pezzo che l'avversario dovrà piazzare. Vince chi allinea quattro pezzi con un
  attributo in comune.
- **Esperienza**: regole in un minuto, partite tese, molto adatto a non giocatori.
- **Somiglianze**: astratto da tavolo breve, regole minime, mercato dei «classici moderni» (stesso editore di Pylos). È **risolto (patta, Goossens 1998)**,
  eppure resta giocato.
- **Differenze**: Quarto ottiene l'interazione con una sola idea (scegli il pezzo per l'altro). MAKOKA ne usa due strati (rotazioni + Magie) e
  ha più eccezioni (muro, risveglio, rabbia che si stacca, salto del turno).

#### Pylos (David G. Royffe; Gigamic, 1993–94)
- **Giocatori / durata**: 2; 10–15 minuti.
- **Regole**: si costruisce una piramide di sfere; chi completa quadrati o linee del proprio colore recupera sfere. Vince chi conserva sfere
  per piazzare la cima.
- **Esperienza**: gestione di una riserva; il finale è deciso dal conteggio delle sfere rimaste.
- **Somiglianze**: come le Magie di MAKOKA, la riserva di sfere è un «tempo» che decide il finale. In entrambi i giochi, con gioco corretto,
  chi ha più riserva vince.
- **Differenze**: in Pylos la riserva si guadagna giocando bene. In MAKOKA le Magie si possono solo spendere (salvo la +1 allo spareggio):
  il vantaggio di riserva è soprattutto un vantaggio di *risparmio*.

#### Onitama (Shimpei Sato, 2014; Arcane Wonders)
- **Giocatori / durata**: 2; 10–20 minuti.
- **Regole**: scacchi ridotti su 5×5; i movimenti possibili sono dati da 5 carte su 16 che passano da un giocatore all'altro.
- **Esperienza**: duello breve, varietà da carte estratte a ogni partita, profondità «da scacchi» in piccolo.
- **Somiglianze**: astratto breve per due, informazione perfetta (dopo la distribuzione), pubblico di giocatori di astratti moderni.
- **Differenze**: la varietà di Onitama viene dalla configurazione iniziale casuale (5 carte su 16). MAKOKA parte sempre dalla stessa posizione,
  quindi la teoria delle aperture si accumula: a 4 teste c'è una sola prima mossa vincente su 20.

#### Santorini (Gordon Hamilton; 2004, edizione Roxley 2016)
- **Giocatori / durata**: 2–4; 20 minuti.
- **Regole**: due costruttori; si muove e si costruisce; vince chi sale al terzo livello. Nella versione Roxley ogni giocatore riceve un potere
  divino che «rompe una regola».
- **Esperienza**: astratto con forte asimmetria e rigiocabilità grazie ai poteri.
- **Somiglianze**: i poteri di Santorini e le Magie di MAKOKA sono eccezioni alle regole base, scelte dal giocatore.
- **Differenze**: in Santorini i poteri sono *permanenti e asimmetrici* (danno identità e varietà). In MAKOKA le Magie sono *uguali per
  tutti e consumabili* (danno gestione delle risorse, non varietà).

#### Tiki Topple (Keith Meyers, Gamewright, 2008)
- **Giocatori / durata**: 2–4; circa 20 minuti.
- **Regole**: carte azione che spostano i tiki su e giù nella pila; punti segreti sulle posizioni finali.
- **Esperienza**: familiare, bluff e fortuna.
- **Somiglianze**: solo il **tema** (pila di teste-totem) e la manipolazione di una colonna di pezzi.
- **Differenze**: Tiki Topple è un gioco di carte con informazione nascosta e fortuna. MAKOKA è un astratto deterministico. Il confronto serve
  a una cosa sola: il tema del totem esiste già sul mercato, quindi non è un elemento distintivo.

### 15.3 Tabella di confronto qualitativo

Legenda: **M** = misurato in questo studio; **F** = dato da fonte; **Q** = giudizio qualitativo dell'analista (non misurato). Nessun punteggio numerico.

| Dimensione | MAKOKA | Giochi comparabili |
|---|---|---|
| Originalità | Q: meccanica di base (teste che ruotano, gruppi che si fondono, stop al primo allineamento, base sul Fuoco) senza precedenti diretti trovati; Magie e manche sono meccaniche note | Pentago (rotazione), Dots and Boxes (parità), Pylos (riserva): ciascuno ha una delle idee, nessuno la combinazione |
| Semplicità delle regole | Q: il nucleo è semplice; Sonno e Rabbia aggiungono 6–7 eccezioni (muro, gira libera sopra, vittoria al risveglio, stacco di uno scatto, divieto se lo stacco allinea, blocco = sconfitta, salto del turno) | Quarto e Pentago: 3–4 regole senza eccezioni; Santorini: base semplice, eccezioni nei poteri |
| Profondità strategica | M: scala di forza ampia (da casuale a perfetto circa 1.550 punti Elo a 4 teste), errori decisivi frequenti anche con la ricerca a 6 mezzi turni | F: Pentago e Quarto sono risolti; Onitama e Santorini restano profondi per gli umani |
| Varietà strategica | M: posizione iniziale fissa; con gioco forte la prima mossa converge (a 4 teste una sola mossa vincente su 20) | Onitama (5 carte su 16) e Santorini (poteri) hanno varietà di partenza; Pentago e Quarto no |
| Equilibrio competitivo | M: risolto, vince chi inizia (Tre Lune, 4–6 teste); vantaggio pratico misurato nel § 9 del rapporto | Pentago: vince chi inizia (F); Quarto: patta (F); Dots and Boxes: dipende dalla griglia |
| Durata | M: 40–70 mezzi turni per una Tre Lune (rapporto § 8); a pochi secondi per mossa, 10–20 minuti | Pentago 5', Quarto 10–20', Onitama 10–20', Santorini 20' (F) |
| Accessibilità | Q: buona per il nucleo; la parità dell'apertura è poco intuitiva; le Magie richiedono di spiegare le eccezioni | Quarto e Pentago più immediati (Q) |
| Rigiocabilità | Q: tre altezze (4, 5, 6) e tre Lune aiutano; niente variabilità iniziale | Onitama e Santorini superiori; Pentago e Quarto simili |
| Interazione | Q: altissima, ogni mossa cambia ciò che l'altro può fare (zugzwang) | Dots and Boxes simile; Quarto molto alta |
| Pianificazione | M: lo strato tra le Lune (quando spendere le Magie) è reale: con gioco perfetto decide la partita | Pylos (riserva) simile; Onitama a breve termine |
| Complessità decisionale | M: 8–12 mosse legali in media; circa il 40% delle posizioni di gioco forte è «critica» (esiste una mossa che perde) | Pentago: fino a 36 × 8 = 288 mosse alla prima mossa (calcolato dalle regole); Onitama: al più una decina (Q) |



## 16. Vantaggi competitivi

- **Meccanica distintiva**: il totem rotante con i gruppi che si fondono non ha equivalenti trovati (F2). La combinazione con la lotta di
  parità dell'apertura è il tratto più riconoscibile.
- **Eleganza del nucleo**: un'azione sola («gira un gruppo») genera fusione, blocco e parità. È il punto in cui MAKOKA è più vicino ai
  migliori astratti brevi.
- **Leggibilità del tema**: «tutti gli animali guardano il Fuoco» è un obiettivo immediato, più di un allineamento geometrico astratto (E).
- **Qualità delle decisioni**: misurata (§ 10), alta per un gioco con 8–12 mosse per turno.
- **Supporto digitale**: un gioco risolto in pochi secondi permette strumenti di apprendimento che i concorrenti fisici non hanno (F8).

## 17. Svantaggi competitivi

- **Bilanciamento**: Quarto è una patta teorica e Dots and Boxes cambia valore con la griglia, quindi chi inizia non è condannato in
  partenza. MAKOKA è vinto da chi inizia a ogni altezza e non offre al giocatore uno strumento per compensarlo (A).
- **Semplicità**: Quarto e Pentago non hanno eccezioni. MAKOKA ne ha sei o sette, quasi tutte nelle Magie.
- **Varietà**: Onitama (5 carte su 16) e Santorini (poteri divini) cambiano la partenza a ogni partita. MAKOKA parte sempre dalla stessa
  posizione.
- **Profondità umana insegnabile**: Dots and Boxes ha la regola delle catene e Nim la regola dello XOR. Per MAKOKA non esiste ancora una teoria
  che un giocatore possa imparare, solo una tabella calcolata. È anche un'opportunità.
- **Rigiocabilità dimostrata**: i concorrenti hanno anni di partite umane. MAKOKA nessuna.

**Posizionamento (E).** MAKOKA si colloca tra gli astratti brevi da due giocatori (fascia Quarto, Pentago, Onitama) con un nucleo più originale
della media della categoria e uno strato di poteri (le Magie) più fragile della media. Il pubblico potenziale sono i giocatori di astratti
brevi e di partite rapide online e gli appassionati di giochi matematici. La riconoscibilità verrebbe dal totem rotante e dal tema del
Fuoco. Nessuna previsione commerciale: mancano dati.


## 18. Proposte di miglioramento

Le proposte sono ordinate per priorità dentro ogni classe. **Nessuna proposta tocca il nucleo rotazionale** (gruppi che girano insieme,
stop al primo allineamento, base ancorata al Fuoco), che è l'elemento identitario e funziona (§ 13).

### A. Correzioni necessarie

**A1. Rifiutare il «passo» nel server.**
- *Problema*: B1 (§ 4.4). Un client modificato può passare il turno quando vuole.
- *Regola interessata*: nessuna. È un bug, perché il passo non è una mossa del regolamento.
- *Modifica*: in `MatchCore.move` rifiutare `steps < −1`. In alternativa, in `applySleepMoveCore` accettare `PASS_STEPS` solo se la partita
  ha l'orologio per turno, che oggi non esiste.
- *Motivazione*: in un gioco deciso dalla parità, un passo gratuito ribalta qualunque posizione.
- *Beneficio atteso*: partite classificate inattaccabili.
- *Effetti collaterali*: nessuno sul gioco legale.
- *Esperimenti necessari*: un test che riproduca `validation/passExploit.ts` e ora fallisca.

**A2. Scrivere nel regolamento le regole che decidono le partite.**
- *Problema*: R1–R6 (§ 4.3).
- *Regola interessata*: Sonno (muro anche per il gruppo sotto; rottura degli allineamenti), Rabbia (divieto anche per le teste non allineate),
  divieto di Magia subito dopo una Magia, salto del turno, mosse d'attesa in apertura.
- *Modifica*: aggiungere a «Come si gioca» una riga per ciascuna regola, con una scena di «Impara» per il muro e una per l'attesa in
  apertura.
- *Motivazione*: oggi un giocatore che legge le regole non può sapere che cosa farà il motore in situazioni frequenti. La Magia dopo Magia,
  per esempio, è vietata in ogni partita in cui si usano le Magie.
- *Beneficio atteso*: le sconfitte non sembrano più arbitrarie; la percezione di controllo dovrebbe migliorare (D, da misurare).
- *Effetti collaterali*: regolamento più lungo. È un costo reale, ed è il motivo della proposta B2.
- *Esperimenti necessari*: test di comprensione (5 situazioni, «che cosa succede se…») prima e dopo.

**A3. Raccogliere dati umani prima di cambiare ancora le regole.**
- *Problema*: tutte le conclusioni sull'esperienza sono ipotesi (§ 11.4). Le regole sono cambiate quasi ogni giorno per una settimana senza
  una sola misura su persone.
- *Modifica*: il protocollo del § 11.4, con le partite giudicate dal solutore (`engine/judge.cpp`).
- *Beneficio atteso*: sapere se i problemi teorici (§ 14) si vedono al tavolo, e a che livello di abilità.
- *Esperimenti necessari*: sono essi stessi l'esperimento.

### B. Miglioramenti consigliati

**B1. Rendere il vantaggio di chi inizia una scelta dei giocatori (torta), non un sorteggio.**
- *Problema*: vince chi inizia (A), e il vantaggio pratico cresce con l'abilità (C, § 9).
- *Premessa importante*: in un gioco senza caso e senza patte **l'equilibrio teorico è impossibile**. Ogni posizione è vinta da uno dei due,
  e qualunque compensazione discreta sposta solo la vittoria da una parte all'altra. Lo conferma il komi: +1 Magia al secondo ribalta il
  risultato a ogni altezza (A, § 8.2). Anche un'**asta in Magie** («quante Magie cedi per iniziare?») con gioco perfetto non serve:
  cedere anche una sola Magia fa perdere chi inizia (A, `results/komi_exact.txt`), quindi entrambi offrono zero e decide di nuovo la sorte.
  L'obiettivo realistico è l'**equilibrio pratico**: il vantaggio deve andare a chi gioca meglio, non a chi vince il sorteggio.
- *Regola interessata*: chi inizia la prima Luna (oggi: sorte).
- *Modifica*: **regola della torta** (*pie rule*, come in Hex). Il primo gioca la prima mossa d'apertura; il secondo sceglie se tenere il
  proprio posto o prendere quello dell'avversario.
- *Motivazione*: con la torta il primo deve scegliere una prima mossa di valore **dubbio** per l'avversario. A 4 teste c'è una sola prima
  mossa vincente su 20, quindi le altre 19 sono perse per chi le gioca: il secondo vince solo se sa riconoscerle. Il sorteggio diventa una
  prova di conoscenza.
- *Beneficio atteso*: tra giocatori umani di pari livello, risultati vicini al 50% (D).
- *Effetti collaterali*: con gioco perfetto la torta fa vincere il secondo (A, per costruzione: sceglie sempre il lato vincente). Aggiunge
  teoria d'apertura, perché si studiano le prime mosse «più difficili da giudicare».
- *Esperimenti necessari*: con il solutore, misurare per ogni prima mossa quanto è difficile da giudicare (es. errori di `ab6` ed `eps`
  nel valutarla); poi tornei tra agenti con la torta; poi persone.

**B2. Ridurre le eccezioni delle Magie senza toglierle.**
- *Problema*: le Magie portano sei o sette eccezioni (§ 4.2–4.3) e da sole decidono la Luna (§ 8.2). Il restricted play mostra che nessuna
  delle due Magie è marginale (§ 12).
- *Regola interessata*: dettagli del Sonno e della Rabbia.
- *Modifica*: semplificare i casi limite che il giocatore non può prevedere. **Due semplificazioni sono già verificate** (A,
  `results/rules_ablation_wake_rage.txt`, `results/lap_tables_ablation_wake_rage.txt`): togliere la **vittoria al risveglio** (chi completa
  il totem vince sempre) e togliere la **sconfitta per blocco da Rabbia** (chi resta bloccato salta il turno). Con una sola delle due
  modifiche, o con entrambe, il vincitore teorico non cambia a nessuna altezza e in nessuna modalità, e le tabelle delle Lune in funzione delle
  Magie restano identiche. Sono due regole che il giocatore deve imparare e che, con gioco perfetto, non decidono nulla. Altre candidate,
  da verificare allo stesso modo: Rabbia vietata solo se l'animale *stesso* si allineerebbe; Sonno che blocca senza liberare il gruppo
  sotto.
- *Motivazione*: le regole che il giocatore non vede arrivare producono sconfitte non comprese.
- *Effetti collaterali*: ogni modifica cambia il valore del gioco, che va ricalcolato (pochi secondi con gli strumenti di
  `game-analysis/technical/`).
- *Esperimenti necessari*: per ogni semplificazione, solutore esatto (chi vince, tabelle delle Lune) e restricted play esatto.

**B3. Rendere la forza dei bot indipendente dal dispositivo e distanziare i livelli.**
- *Problema*: B2 (§ 4.4) e K8: da 5 teste il Maestro vale quasi quanto il Difficile, e i livelli alti sbagliano soprattutto in apertura (§ 8.5).
- *Modifica*: limitare la ricerca per nodi esplorati, non per millisecondi. Oppure, visto che il gioco è risolto, generare i livelli dalla
  soluzione esatta con una probabilità d'errore controllata: è l'agente `eps` di questo studio, con Elo misurato (§ 8.4).
- *Beneficio atteso*: livelli tarati, riproducibili e distanziati in modo misurabile (per esempio 20, 10, 5 e 1 errore decisivo ogni 100 mosse);
  un livello «Maestro» davvero imbattibile a 4 e 5 teste (tabella di 44 MB a 5 teste,
  calcolata in 4 secondi).

### C. Modifiche sperimentali

**C1. Posizione iniziale variabile con scelta del posto.** Si sorteggia un totem di partenza dopo l'apertura e il secondo giocatore sceglie
se muovere per primo. Il calcolo esatto dice che chi muove vince l'83–86% dei totem di fine apertura (A, § 12), quindi la scelta del posto
equilibra la singola posizione e il sorteggio aggiunge varietà. *Rischio*: perde l'apertura, che oggi è la parte più «leggibile» della lotta di
parità. *Esperimento*: solutore su tutti i totem, poi tornei.

**C2. Magie guadagnate, non solo spese.** Una Magia in più a chi chiude un collegamento difficile, o a chi perde una Luna, sul modello di
Pylos. Oggi le Magie si possono solo risparmiare. *Rischio*: cambia l'identità delle Magie. *Esperimento*: solutore e restricted play.

**C3. Altezza scelta per la partita classificata.** Il valore cambia con l'altezza (la Scintilla a 5 teste è vinta dal secondo). Una
classifica che mescola altezze mescola giochi diversi: va tenuta separata per altezza o fissata a un'altezza sola.

### D. Modifiche sconsigliate

- **D1. Togliere le Magie.** Senza Magie la Luna la vince sempre chi la inizia (A, tabelle con 0 Magie), e con «chi perde inizia» la Tre Lune
  diventa una sequenza prevedibile. Si perde lo strato di pianificazione tra le Lune, l'unico che oggi decide la partita.
- **D2. Cambiare il numero di Magie per equilibrare il gioco.** Con 0, 1, 2, 3, 4 o 5 Magie a testa la Tre Lune resta vinta da chi inizia (A),
  con la sola eccezione di 5 Magie a 5 teste. Il numero di Magie non è una leva di equilibrio.
- **D3. Far iniziare la Luna a chi l'ha vinta.** Non cambia il valore teorico (A) e, plausibilmente (D), aggrava il vantaggio di chi è avanti.
- **D4. Uniformare il gioco ai concorrenti** (per esempio, aggiungere piazzamento o cattura). Il nucleo rotazionale è ciò che il gioco ha di
  originale (§ 15).


## 19. Potenziale di sviluppo

| Aspetto | Dimostrato | Potenziale teorico |
|---|---|---|
| Miglioramento | il nucleo funziona (A) | un sistema di Magie più semplice ed equilibrato (B1, B2) |
| Strategie sofisticate | la forza cresce con il calcolo fino a 5 mezzi turni, poi gli errori smettono di calare (C): oltre quel punto serve comprensione, non calcolo | una teoria umana delle aperture e della parità, come per Dots and Boxes (D) |
| Espansioni e varianti | altezze 4–6 già giocabili; la Scintilla | totem di partenza sorteggiati (C1), Magie guadagnate (C2), animali con poteri propri come in Santorini (D) |
| Livelli di abilità | scala Elo di agenti ampia (C) | bot tarati in Elo con l'oracolo (O2) |
| Competizione | classifica online esistente | servono B1 e A1 prima di una classifica credibile |
| Digitale | PWA funzionante, gioco risolto | tutor, puzzle, analisi post-partita (O1, O3) |
| Interesse nel tempo | non misurato | dipende da K2 e K4: un gioco risolto con un'apertura unica rischia di esaurirsi tra i giocatori forti |

**Migliore rapporto tra beneficio e costo**: A1 (una riga di codice), A2 (testo), B3 (bot dall'oracolo, che esiste già), poi B1
(da decidere con il solutore, in pochi secondi per variante).


## 20. Giudizio indipendente

Parere di un valutatore che non conosce l'autore e giudica il prototipo dalle evidenze. Classe E, salvo dove richiamate le evidenze A–C.

**1. Il gioco è valido?** Sì, come gioco: ha regole complete, termina sempre, non ha patte, distingue nettamente chi gioca bene da chi gioca
male (oltre 1.500 punti Elo tra casuale e perfetto) e le decisioni contano (metà delle posizioni ha una mossa che perde). Non ancora come
**gioco competitivo**: con gioco perfetto vince chi inizia, e il vantaggio cresce con l'abilità.

**2. Ha una propria identità?** Sì. Il totem rotante, i gruppi che si fondono e si fermano al primo allineamento, la base ancorata al Fuoco
sono riconoscibili e non hanno equivalenti trovati. L'identità sta nel nucleo, non nelle Magie: le Magie, come sistema, sono un tipo di
potere consumabile già visto.

**3. È originale o derivativo?** Originale nel nucleo, per quanto verificabile (B). Derivativo negli strati aggiunti: manche al meglio di
tre, poteri a uso singolo, riserva che decide il finale. La **combinazione** di una lotta di parità alla Dots and Boxes con un movimento
rotazionale è la parte nuova.

**4. Le meccaniche funzionano bene insieme?** In parte. Nucleo e apertura funzionano bene insieme: l'apertura costruisce la parità che il
gioco poi fa pagare. Le Magie invece **sovrastano** il nucleo: con gioco perfetto la Luna la decide il conteggio delle Magie (A), e due delle
regole che le accompagnano non cambiano nulla e si possono togliere (A). Ci sono più regole di quante il sistema ne usi.

**5. Le decisioni sono interessanti?** Per gli agenti sì: il 41–50% delle posizioni è critico e spesso la mossa giusta è una sola.
Per una persona è probabile ma non misurato (D). Un rischio: molte decisioni sono «trova l'unica mossa di parità», cioè un problema
più vicino a un enigma che a una scelta tra piani diversi.

**6. La profondità strategica è adeguata?** Per un astratto breve, sì: la forza cresce fino a 5 mezzi turni di calcolo e poi il calcolo non
basta più (C). Questo è il segno di una struttura che va capita, non solo calcolata. La profondità è però **stretta**: con gioco perfetto la
linea vincente è quasi unica.

**7. L'equilibrio è soddisfacente?** No, per l'uso classificato. Vince chi inizia a ogni altezza (A); un agente quasi perfetto (`eps0.05`), contro se stesso, vince il
56–63% delle partite che inizia (C); un komi fisso è impossibile (A). Per il gioco occasionale tra principianti il problema è nascosto dagli errori (C), ma la
classifica online premia proprio chi smette di sbagliare.

**8. È competitivo rispetto ai giochi similari?** Nel nucleo sì: per originalità e per tensione della parità sta alla pari con gli
astratti brevi di riferimento (Quarto, Pentago, Onitama). Sul piano delle regole no: ha più eccezioni di tutti e non ha la loro varietà
iniziale (Onitama, Santorini) né la loro semplicità (Quarto, Pentago). È un prototipo, non un prodotto confrontabile.

**9. Quali difetti l'autore potrebbe non riconoscere?**
- Che il gioco è **risolto**, e in pochi secondi: chiunque può avere un giocatore perfetto, e a 4 teste la prima mossa vincente è una sola.
- Che le Magie decidono la Luna **prima che cominci**: il totem è il terreno dove si esegue un risultato scritto dal conteggio delle Magie.
- Che l'equilibrio apparente dei test con i bot (≈ 50%) è un **effetto degli errori** dei bot, non delle regole: già tra due bot
  Difficili chi inizia vince il 57–61% delle partite (C, § 8.5).
- Che il bot Maestro, da 5 teste in su, sbaglia quasi quanto il Difficile, soprattutto in apertura (C, § 8.5).
- Che quattro regole decisive non sono scritte per il giocatore (R1–R6).
- Che il server accetta un passo illegale (B1).
- Che le revisioni continue (una variante al giorno per una settimana) sono avvenute **senza un solo dato umano**.

**10. Quali modifiche sono indispensabili?** A1 (passo nel server), A2 (regolamento completo), A3 (dati umani). Prima di una classifica
credibile serve anche B1 (torta).

**11. Conviene continuare lo sviluppo o riprogettare alcune parti?** Continuare sul nucleo, che funziona. Riprogettare lo **strato delle
Magie e dell'equilibrio**: meno regole speciali (B2), un meccanismo che renda il vantaggio di chi inizia una scelta (B1), eventualmente
varietà iniziale (C1). Non servono nuove varianti, ma misure. Gli strumenti per valutare ogni modifica in pochi secondi esistono già (questo
studio).

**12. Qual è il potenziale reale del progetto?** Un buon astratto breve per due giocatori, digitale, con un nucleo riconoscibile e un
**tutor perfetto incorporato**, che pochi concorrenti possono avere. Il potenziale competitivo serio è limitato finché il gioco resta risolto
con una sola apertura vincente. Il potenziale come gioco da tavolo fisico è plausibile (pochi pezzi, regola di base semplice) ma non
verificato.

## 21. Verdetto finale

### PROGETTO DA RIVEDERE

**Motivazione.** Il verdetto non è una media di punti di forza e criticità. Pesa i problemi **strutturali** contro quelli correggibili.

*Che cosa regge.* Il nucleo rotazionale è originale (B), produce una lotta di parità vera (A) e una scala di abilità ampia (C). Il motore è
corretto (A) e il gioco termina sempre (A). Questi meriti basterebbero per «promettente».

*Che cosa non regge, e perché è strutturale.*
1. **L'equilibrio non si può aggiustare con una manopola.** Vince chi inizia con qualsiasi numero di Magie da 0 a 4 (con 5 vince il secondo, ma
   solo a 5 teste), sia che la Luna la inizi chi ha perso sia chi ha vinto, senza Sonno o senza Rabbia (A). Una Magia in più al secondo ribalta il risultato (A). Il problema non è un
   parametro sbagliato: è l'assenza di uno strumento di compensazione nella struttura. La soluzione (torta) è una regola nuova.
2. **Le Magie hanno preso il posto del totem come fattore decisivo.** La Luna, con gioco perfetto, si decide contando le Magie (A), e
   già gli agenti alpha-beta a 4–6 mezzi turni vincono nel 93–100% dei casi la Luna in cui hanno più Magie (C). Lo strato aggiunto domina lo strato originale.
3. **Regole più numerose del necessario.** Due regole di vittoria non cambiano il valore del gioco (A). Quattro comportamenti decisivi non
   sono documentati.
4. **Varietà quasi nulla ad alto livello** (A), con partenza fissa.

Nessuno di questi punti si corregge con una riga di codice, a differenza del bug del passo (critico ma banale). Richiedono di
**riprogettare lo strato delle Magie e dell'equilibrio** e poi di misurare. Per questo il progetto non è «promettente» così com'è. Non è
neppure «debole»: i punti di forza sono reali, dimostrati, e stanno nella parte che non va toccata. Non è «non ancora valutabile»: la parte
matematica e strategica è valutata in modo completo. Manca la parte umana, e questo limite è dichiarato.

**Condizione per passare a «promettente».** Una versione con la torta (o un equivalente), le Magie semplificate e verificate con il solutore,
e un primo playtest con persone e partite giudicate dall'oracolo.

## Il verdetto dell'esperto

Hai costruito un nucleo che funziona. Un totem di teste che girano, che si fondono quando si allineano e che si fermano al primo allineamento
genera, con una sola azione, una vera lotta di parità: chi è costretto a chiudere l'apertura di solito perde. Non ho trovato giochi che lo
facciano con un movimento rotazionale. È il **merito progettuale più importante** e il **principale elemento da preservare**.

Il **difetto più grave** è che oggi la partita non la decide il totem. Ho risolto il gioco in modo esatto a 4, 5 e 6 teste: con gioco
perfetto vince sempre chi inizia, e una Luna la vince chi la comincia con almeno tante Magie quante l’avversario (salvo eccezioni a 5 teste). Una Magia in più al secondo
giocatore ribalta il risultato a ogni altezza. Le Magie, nate come colpo di scena, sono diventate la contabilità che decide la partita. Due
delle loro regole (la vittoria al risveglio e la sconfitta per blocco da Rabbia) si possono togliere senza cambiare nulla. Il fatto che i
bot vincano metà delle partite da primi e metà da secondi non è equilibrio: sono i loro errori che coprono lo squilibrio. Un agente che
sbaglia una mossa su venti vince il 56–63% delle partite che inizia, quello perfetto il 100%.

La **distanza dai giochi similari** sta qui. Quarto e Pentago hanno tre o quattro regole senza eccezioni; MAKOKA ne ha sei o sette, quasi
tutte nelle Magie. Onitama e Santorini cambiano la partenza a ogni partita; MAKOKA parte sempre dallo stesso totem e a 4 teste ha una sola
prima mossa vincente su venti. Nel nucleo sei alla pari con loro. Nello strato che ci hai costruito sopra, no.

La **modifica più urgente** è banale e non riguarda il design: il server accetta un «passo» con `steps = −9` da qualunque giocatore, in
qualunque momento. In un gioco di parità vale una Magia infinita. Correggila per prima. Subito dopo, scrivi nel regolamento le
regole che il motore applica e il giocatore non conosce: il muro del Sonno vale anche per il gruppo sotto, non si risponde a una Magia con
una Magia, in apertura si può rigirare una testa già mossa per far chiudere l'altro.

Poi, prima di inventare un'altra variante, **misura**. In una settimana le regole sono cambiate quasi ogni giorno, senza un solo dato
raccolto su persone. Con il solutore ogni idea si verifica in pochi secondi, prima di giocarla. Quelle che consiglio di provare
sono la regola della torta al posto del sorteggio, per far pagare il vantaggio di chi inizia a chi lo sa giudicare, e Magie con meno
eccezioni.

Il mio **giudizio sul futuro del progetto**: **da rivedere, non da abbandonare**. Il nucleo merita di essere sviluppato perché è originale e
dimostrabilmente vivo. Lo strato delle Magie e dell'equilibrio va riprogettato e verificato, non ritoccato. Hai già in mano lo strumento che
pochi autori hanno: un oracolo perfetto del tuo gioco. Usalo per decidere, e usa le persone per sapere se il gioco piace.


## 22. Fonti bibliografiche

Consultate il 5 dicembre 2026. Dove BoardGameGeek non è stato raggiungibile direttamente, i dati (anno, giocatori, durata) sono presi da
Wikipedia, dagli editori o da aggregatori che riportano i dati di BGG: sono indicati come tali e vanno considerati indicativi.

### Fonti primarie del progetto analizzato
- Repository `mzungu76/totemic`, ramo `main`, commit `b2ab60d` (5/12/2026): `README.md`, `docs/passaggio-di-consegne.md`, `docs/versioni.md`,
  `src/domain/interlock/model.ts`, `src/domain/interlock/sleep.ts`, `src/features/incastro/HowTo.tsx`, `src/online/match.ts`,
  `docs/analisi-indipendente/` (analisi precedenti, usate solo come termine di confronto: nessun loro strumento è stato riutilizzato).

### Riferimenti metodologici (verificati)
- J. von Neumann, O. Morgenstern, *Theory of Games and Economic Behavior*, Princeton University Press, 1944.
- C. E. Shannon, «Programming a Computer for Playing Chess», *Philosophical Magazine*, s. 7, vol. 41, n. 314, 1950. Verifica: https://en.wikipedia.org/wiki/Shannon_number
- L. V. Allis, *Searching for Solutions in Games and Artificial Intelligence*, tesi di dottorato, Rijksuniversiteit Limburg (Maastricht), 1994, doi:10.26481/dis.19940923la. https://project.dke.maastrichtuniversity.nl/games/files/phd/SearchingForSolutions.pdf
- J. Schaeffer et al., «Checkers Is Solved», *Science* 317 (5844), 1518–1522, 2007, doi:10.1126/science.1144079. https://webdocs.cs.ualberta.ca/~chinook/publications/solving_checkers.html
- A. Jaffe, A. Miller, E. Andersen, Y.-E. Liu, A. Karlin, Z. Popović, «Evaluating Competitive Game Balance with Restricted Play», *AIIDE-12*, AAAI Press, pp. 26–31, 2012, doi:10.1609/aiide.v8i1.12513. https://ojs.aaai.org/index.php/AIIDE/article/view/12513
- M. E. Glickman, A. C. Jones, «Models and Rating Systems for Head-to-Head Competition», *Annual Review of Statistics and Its Application* 12, 259–282. Il prompt lo data 2025; un riferimento che lo cita lo data 2024 (vol. 12, uscito nel 2025). Non è stato possibile consultare il testo integrale. Citazione trovata in: https://arxiv.org/pdf/2506.11354
- M. E. Glickman, «Example of the Glicko-2 system», 2012 (algoritmo usato per Glicko-2, implementato da zero).
- D. R. Hunter, «MM algorithms for generalized Bradley–Terry models», *Annals of Statistics* 32(1), 2004 (algoritmo MM usato per Bradley–Terry).
- M. H. Phan, J. R. Keebler, B. S. Chaparro, «The Development and Validation of the Game User Experience Satisfaction Scale (GUESS)», *Human Factors* 58(8), 1217–1247, 2016. https://commons.erau.edu/publication/1508
- W. A. IJsselsteijn, Y. A. W. de Kort, K. Poels, *The Game Experience Questionnaire*, TU Eindhoven, 2013; validazione critica: E. L.-C. Law, F. Brühlmann, E. D. Mekler, «Systematic Review and Validation of the Game Experience Questionnaire (GEQ)», *CHI PLAY 2018*, 257–270, doi:10.1145/3242671.3242683. https://dblp.org/rec/conf/chiplay/LawBM18
- C. L. Bouton, «Nim, a game with a complete mathematical theory», *Annals of Mathematics* 3(1/4), 35–39, 1901–1902. https://webdocs.cs.ualberta.ca/~hayward/cgt/asn/bouton1901.pdf
- E. R. Berlekamp, J. H. Conway, R. K. Guy, *Winning Ways for your Mathematical Plays*, Academic Press, 1982 (vol. 2, Dots-and-Boxes, regola delle catene). https://math.berkeley.edu/~berlek/cgt/dots.html
- G. Irving, «Pentago is a First Player Win: Strongly Solving a Game Using Parallel In-Core Retrograde Analysis», arXiv:1404.0743, 2014. https://arxiv.org/abs/1404.0743
- L. Goossens, soluzione di Quarto (1998, patta con gioco perfetto): https://en.wikipedia.org/wiki/Quarto_(board_game) ; https://en.wikipedia.org/wiki/Solved_game

### Giochi comparabili
- Nim: https://en.wikipedia.org/wiki/Nim ; Bouton 1901 (sopra).
- Dots and Boxes (Lucas, «La Pipopipette», *L'arithmétique amusante*, 1895 secondo Wikipedia; spesso datato 1889): https://en.wikipedia.org/wiki/Dots_and_boxes ; https://math.berkeley.edu/~berlek/research_interests/games/dots_and_boxes.html
- Pentago (Tomas Flodén, 2005): https://en.wikipedia.org/wiki/Pentago ; https://www.meeplemountain.com/reviews/pentago/ ; https://boardgamematcher.com/game/pentago
- Quarto (Blaise Müller, Gigamic): https://en.wikipedia.org/wiki/Quarto_(board_game)
- Pylos (David G. Royffe, Gigamic, 1993–94): https://en.wikipedia.org/wiki/Pylos_(board_game) ; https://en.gigamic.com/game/pylos ; https://gamescrafters.berkeley.edu/site-legacy-archive-sp20/games.php?game=pylos
- Onitama (Shimpei Sato, 2014; Arcane Wonders): https://en.wikipedia.org/wiki/Onitama ; https://icv2.com/articles/reviews/view/35082/review-onitama-game
- Santorini (Gordon Hamilton; 2004, edizione Roxley 2016 con i poteri degli dei): https://en.wikipedia.org/wiki/Santorini_(game) ; https://opinionatedgamers.com/2017/01/13/santorini-game-review-by-chris-wray/
- Tiki Topple (Keith Meyers, Gamewright, 2008): https://gamewright.com/product/Tiki-Topple ; https://www.geekyhobbies.com/tiki-topple-board-game-review-and-rules/ ; https://www.ultraboardgames.com/tiki-topple/index.php
- Ricerca di giochi con «teste/pezzi impilati che ruotano fino ad allinearsi» (nessun riscontro diretto trovato; risultati più vicini: Splay, Tak, Stakko, Quantum, DVONN, nessuno con rotazione): https://boardgamegeek.com/boardgame/102960/splay ; https://en.wikipedia.org/wiki/Tak_(game) ; https://helvetiq.com/products/stakko
- Rotazione come meccanica (Pentago, varianti «twist»): https://drericsilverman.com/2020/10/04/permute-a-game-about-twisting-things/

### Limiti della ricerca
- BoardGameGeek non è stato consultato direttamente (pagine non restituite dal motore di ricerca): voti e classifiche BGG non sono usati nel giudizio.
- La ricerca di originalità è stata fatta con motori generalisti e su BGG per parole chiave: non esclude giochi poco documentati con meccaniche simili.


## Appendice A. Classificazione delle evidenze

| Risultato | Classe |
|---|---|
| Motore indipendente coerente con quello del gioco (0 discrepanze su 910.377 passi) | A (per esaustione su campione ampio; non è una dimostrazione formale di equivalenza) |
| Ogni partita termina, nessuna patta | A (dimostrazione, § 5) |
| Vince chi inizia (Tre Lune, 4–6 teste); Scintilla a 5 teste vinta dal secondo | A |
| Gioco risolto in senso forte a 4, 5 e 6 teste | A |
| Tabelle delle Lune in funzione delle Magie; komi di una Magia che ribalta il valore | A |
| Restricted play esatto: ogni restrizione fa perdere | A |
| Varianti: numero di Magie, chi inizia la Luna, vittoria al risveglio, blocco da Rabbia | A |
| Bug del passo online | A (riprodotto con il codice del gioco) |
| Classifiche Elo / Glicko-2 / Bradley–Terry degli agenti | C |
| Vantaggio pratico di chi inizia per livello di abilità | C |
| Effetto della profondità di ricerca; plateau degli errori | C |
| Varietà delle aperture (entropia) | A per il giocatore perfetto (massimo possibile), C per gli altri agenti |
| Le Magie decidono le Lune anche in pratica | C |
| Il gioco è «combinatorio di parità» più che «strategico» | C/D |
| Effetti sull'esperienza dei giocatori (comprensione, tensione, divertimento) | D/E: **non validati**, nessun dato umano |
| Originalità del nucleo | B/E: ricerca con limiti dichiarati |
| Giudizio finale | E, fondato sulle evidenze A e C |

## Appendice B. Riproducibilità

Tutto è in `game-analysis/` (cartella non tracciata del repository; il codice del gioco non è stato modificato):

| Cartella | Contenuto |
|---|---|
| `technical/engine/` | motore C++ (`makoka.hpp`), solutore (`solver.hpp`), agenti (`agents.hpp`), tornei (`tourney.cpp`), analisi esatte (`exact.cpp`), decisioni critiche (`critical.cpp`), giudice delle partite dei bot (`judge.cpp`); elenchi dei lotti `jobs_main.txt`, `jobs2.txt`, `jobs3.txt` con semi fissi |
| `technical/validation/` | confronto con il motore del gioco (`dump.ts`, `validate.cpp`, esito), prova del bug del passo (`passExploit.ts`), partite dei bot del gioco (`repoBots.ts`, `repobots.sh`) |
| `technical/results/` | uscite testuali di tutte le analisi esatte |
| `technical/analysis/` | statistica e grafici (`analyze.py`, `fig_lune.py`), assemblaggio del rapporto e PDF |
| `simulations/` | CSV riassuntivi (`ladder_*`, `selfplay_summary.csv`, `depth_summary.csv`, `restricted_summary.csv`, `rules_summary.csv`, `mcts_summary.csv`, `repobots_*.csv`, `agenti_costo.csv`), JSON dei risultati statistici, `raw/` (una riga per partita), `games/` (archivio di tutte le partite, mossa per mossa) |
| `comparison/` | schede dei giochi comparabili |
| `sources/` | fonti |
| `reports/` | questo rapporto in Markdown e PDF, figure |

Compilazione: `g++ -O2 -march=native -std=c++20 -w -o tourney tourney.cpp` (idem per gli altri). Tornei: `cat jobs_main.txt | xargs -P4 -I{} sh -c "./runjob.sh {}"`.
Bot del gioco: `technical/validation/repobots.sh fast` e `slow`, poi `engine/judge` su ogni file. Statistica: `python3 -I technical/analysis/analyze.py`,
tabelle del rapporto `tables.py`, figure delle Lune `fig_lune.py`, testo `assemble.py`. PDF: `node technical/analysis/make_pdf.mjs reports/rapporto.md reports/rapporto.pdf`.

**Limiti dichiarati.**
- Nessun dato umano.
- Gli agenti alpha-beta usano una valutazione volutamente povera (Lune e Magie); un agente con conoscenza del totem sarebbe più forte.
- I bot del gioco di livello Difficile e Maestro dipendono dal tempo di calcolo; le loro partite sono state giocate su una macchina di cloud a
  4 core, con tre partite in parallelo, e non rappresentano la forza su un telefono. I bot non hanno giocato contro gli agenti C++: la loro
  posizione sulla scala degli agenti è stimata dal tasso di errori decisivi, non da partite dirette.
- Tre lotti sono stati fermati prima del numero previsto per il tempo di calcolo, sempre a un numero pari di partite, perché i ruoli restassero
  bilanciati: AB(8) contro AB(7) a 6 teste (214 su 400), l'autogioco MCTS a 6 teste (380 su 400), Maestro contro Maestro a 6 teste (giocato in
  due blocchi da 10 con semi diversi).
- La ricerca dei giochi comparabili non ha avuto accesso diretto a BoardGameGeek.
- Le varianti proposte (asta, torta, partenze sorteggiate) non sono state risolte: sono indicate come esperimenti.
