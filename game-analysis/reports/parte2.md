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
{{TREE_TABLE}}

{{CHOICE_TEXT}}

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
