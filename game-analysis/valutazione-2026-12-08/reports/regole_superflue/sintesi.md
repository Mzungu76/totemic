# MAKOKA — Ci sono regole superflue nel regolamento del 07/12/2026?

9 dicembre 2026. Esperimento richiesto dall'autore. Classi di affidabilità come nel rapporto principale (A dimostrato, B probabile,
C indizio, D ipotesi, E parere). **Nessuna modifica all'app.**

## Metodo

Per ogni clausola del regolamento che si può togliere senza rendere il gioco infinito o indefinito, il motore ha un interruttore
(`MAKOKA_SENZA`, `technical/engine/makoka.hpp`). Con tutti gli interruttori spenti il motore dà risultati identici a prima (regole attuali
e quattro varianti ricalcolate). Per ogni clausola lo strumento `technical/engine/superflue.cpp` esamina **tutte** le posizioni
raggiungibili di una Luna con le regole complete:

- **attiva**: posizioni in cui la clausola cambia le mosse possibili o il loro effetto. Se è zero, la clausola è ridondante;
- **decisiva**: posizioni in cui toglierla cambia chi vince con gioco perfetto. Se è zero, non serve a nulla per il risultato.

A 4 teste partendo da ogni combinazione di Magie (0–3 a testa, come nella Tre Lune: 4,85 milioni di posizioni); a 5 teste solo la Luna con
3 Magie a testa (32,1 milioni) e solo per le due clausole più rare. La ricarica sull'1-1 riguarda solo la Tre Lune: misurata con il
calcolo esatto della partita (4, 5 e 6 teste) e con 12.600 partite tra programmi con e senza ricarica, stessi agenti e stessi semi.

## Risultati: clausole misurate

| Clausola | Attiva (4 teste) | Cambia il vincitore (4 teste) | 5 teste | Esito dalla partenza senza la clausola | Verdetto |
|---|---|---|---|---|---|
| Chi resta senza mosse per la Rabbia **perde la Luna** (invece di saltare il turno) | 0,02% | **0** | **0** su 32 milioni | uguale | **superflua (A a 4–5 teste)** |
| Sull'1-1 **+1 Magia** fino a 3 (ricarica) | solo Tre Lune | **nessun effetto** sul gioco perfetto (4, 5 e 6 teste) | — | uguale | **superflua per il risultato (A); tra programmi non aiuta le rimonte (C)** |
| Vittoria al risveglio (chi completa mentre una testa dorme perde) | 0,88% | 0,54% | 0,13% | uguale (3 prime mosse vincenti) | rara ma decisiva |
| L'uccello che dorme non vola | 11,3% | 0,81% | — | uguale (4 prime mosse vincenti invece di 3) | rara ma decisiva |
| La Rabbia vieta di arrabbiare una testa che si allineerebbe | 11,2% | 4,7% | — | uguale (4 prime mosse invece di 3) | necessaria |
| L'uccello allineato non vola | 14,8% | 5,1% | — | uguale | necessaria |
| La Rabbia stacca di uno scatto la testa allineata | 16,1% | 6,5% | — | uguale (2 prime mosse invece di 3) | necessaria |
| Una Magia per animale per Luna | 20,0% | 10,0% | — | uguale (2 prime mosse invece di 3) | necessaria |

Nessuna clausola cambia chi vince dalla posizione di partenza: con gioco perfetto vince sempre chi inizia. Le clausole «necessarie»
cambiano però il valore di centinaia di migliaia di posizioni: tolte, si gioca un gioco diverso.

### 1. «Chi resta bloccato dalla Rabbia perde»: superflua (A a 4 e 5 teste)

La situazione esiste (858 posizioni a 4 teste, 1.066 a 5), ma in **nessuna** cambia chi vince. Con la regola normale («se non hai azioni
possibili salti il turno») chi ha usato la Rabbia muove di nuovo e vince comunque. Anche le tabelle esatte della Tre Lune a 4 teste sono
identiche senza la clausola. Si può quindi togliere: il caso è coperto dalla regola generale del turno saltato, e il regolamento perde una
frase e un'eccezione. Non verificato a 6 teste (il calcolo completo non entra in memoria); per analogia è probabile (B).

### 2. La ricarica sull'1-1: superflua per il risultato, nessun beneficio misurato

- **Gioco perfetto (A).** Con e senza ricarica le tabelle esatte tra le Lune e l'esito della Tre Lune sono identici a 4 e 5 teste. A 6
  teste il calcolo completo senza ricarica non è entrato in 13 GB di memoria; il calcolo su richiesta (`matchlazy`, 31 caselle, 37
  minuti) dà le stesse caselle delle tabelle con ricarica e lo stesso esito.
  Il motivo: nella terza Luna chi l'inizia vince se ha almeno tante Magie quanto l'avversario. Aggiungere 1 a entrambi non cambia quasi mai
  il confronto; l'unico caso in cui lo cambia (2 contro 3, che diventa 3 contro 3) non sposta l'esito di nessuna seconda Luna.
- **Tra programmi (C).** Su 12.600 partite appaiate (stessi semi; le prime due Lune sono identiche, cambia solo la terza) la ricarica
  **non aumenta le rimonte**:

  | Teste | Partite distinte | Rimonte con ricarica | Senza ricarica | p (test appaiato) |
  |---|---|---|---|---|
  | 4 | 2.300 | 30,1% | 31,0% | 0,34 |
  | 5 | 1.900 | 22,0% | 24,5% | 0,009 |
  | 6 | 1.900 | 15,2% | 14,8% | 0,67 |

  A 5 teste, senza ricarica, le rimonte sono anzi un po' più frequenti. Spiegazione possibile (D): la ricarica rende anche a chi è in
  vantaggio di Magie la Magia che aveva speso.
- **Conseguenza.** La ricarica si può togliere senza perdere nulla di misurabile, e con lei sparisce l'unica regola che lega una Luna al
  punteggio. Se lo scopo è aiutare chi rimonta, serve una regola diversa (per esempio una Magia solo a chi ha perso una Luna: proposta B4
  del rapporto, da calcolare).

### 3. Clausole rare ma non inutili

- **Vittoria al risveglio**: decide lo 0,5% delle posizioni a 4 teste e lo 0,1% a 5. Toglierla semplificherebbe il Sonno («la testa
  dorme e basta»), ma cambia il gioco in quelle posizioni. È anche la regola più tematica del Sonno. Si può togliere solo se l'autore
  preferisce la semplicità a quell'effetto: è una scelta di gusto (E), non una regola inutile.
- **L'uccello che dorme non vola**: decide lo 0,8% delle posizioni a 4 teste. Non è implicita nel Sonno (il Sonno dice «non ruota», il
  Volo non è una rotazione), quindi va tenuta scritta. Va decisa insieme all'incongruenza C1 del rapporto (uccello e testa addormentata),
  per avere una sola regola chiara su Sonno e Volo.

## Clausole non misurabili togliendole, perché servono a far finire il gioco

| Clausola | Senza la clausola | Fonte |
|---|---|---|
| L'uccello non può volare al posto dell'altro uccello | Aquila e Gufo potrebbero scambiarsi all'infinito (l'Aquila vola sotto il Gufo, il Gufo vola sotto l'Aquila, …): la Luna può non finire | ragionamento (A) |
| In apertura una testa non torna sul Fuoco (al più 5 scatti) | le teste si ruotano all'infinito e la partita è patta | `docs/resoconto-torneo.md` (misura del progetto, non ripetuta qui) |
| Se non hai azioni possibili salti il turno | il gioco non dice che cosa succede | regola di chiusura (A) |
| Una Magia alla volta (nessuna Magia nella mossa successiva dell'avversario) | due effetti si sovrapporrebbero: andrebbe scritto come interagiscono | non misurata: serve prima definire la regola alternativa |
| Niente Volo e niente Magie in apertura | l'apertura cambierebbe natura | non misurata |

Le meccaniche intere (Volo, Sonno, Rabbia, rotazioni lunghe) erano già state misurate nel rapporto principale (§7.3): togliendone una,
chi inizia perde sempre con gioco perfetto. Nessuna è inutile.

## Ripetizioni nel testo del regolamento

Alcune frasi dicono la stessa cosa in due capitoli: «le Magie valgono per tutta la partita: quelle usate non tornano» (capitolo 5) e «3 Magie
per tutta la partita… Una Magia usata non torna» (capitolo 6); «in apertura non si vola e non si usano Magie» (capitolo 5) e «si vola solo
dopo l'apertura» (capitolo 4), «si usano solo dopo l'apertura» (capitolo 6). Sono ripetizioni utili a chi legge un capitolo solo; non sono
regole in più.

## In sintesi

- **Si possono togliere due regole** senza cambiare il gioco con gioco perfetto:
  1. «se per colpa della Rabbia l'avversario resta senza mosse perde la Luna»: basta la regola generale del turno saltato (A a 4 e 5 teste);
  2. la Magia in più sull'1-1: non cambia nessun risultato esatto a 4, 5 e 6 teste e tra programmi non aiuta le rimonte (A + C).
- **Due regole sono rare ma decisive**: la vittoria al risveglio e «l'uccello che dorme non vola». Tenerle o toglierle è una scelta di
  gusto e di chiarezza, da fare insieme alla correzione C1.
- **Le altre sono necessarie**: cambiano il risultato in molte posizioni, oppure servono a far finire la partita.
- Prima di cambiare il regolamento conviene verificare con persone che la versione più corta non tolga qualcosa che i giocatori
  apprezzano (proposta A2).

## File

- `technical/engine/superflue.cpp`, `technical/engine/run_senzaricarica_sims.sh`, `technical/analysis/senza_ricarica.py`
- `technical/results/regole_superflue/`: `superflue_n4.txt`, `superflue_n5.txt`, `match_n4_senza2.txt` (Tre Lune senza la clausola del
  blocco), `match_n{4,5,6}_senza64.txt` (Tre Lune senza ricarica; 6 teste su richiesta)
- `simulations/regole_superflue/senza_ricarica/`: partite, `confronto.csv` (per agente), `rimonte_test.csv` (test appaiato)
