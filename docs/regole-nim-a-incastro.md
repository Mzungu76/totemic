# Nim a incastro

> **Archivio.** Regole di una fase precedente; quelle attuali sono nel `README.md` e nell'ultima sezione di `docs/versioni.md`.

Il Nim del totem con **una sola regola cambiata**: quando giri un blocco, i blocchi sopra NON lo seguono. Il resto è come nel Nim:
vince chi gira per ultimo, cioè chi allinea tutto il totem (fa Makoka). Codice: `src/domain/interlock/`, schermata:
`src/features/incastro/`.

## Regole

- Sei blocchi sopra il Fuoco. Ogni testa guarda in una di 6 direzioni (0 = verso il fuoco), un sesto di giro per scatto, solo in senso orario.
- Due blocchi vicini che guardano nella stessa direzione sono **allineati per sempre**. La base si allinea al Fuoco con la direzione 0.
  Un gruppo allineato si muove sempre insieme. Il gruppo allineato al Fuoco è fermo.
- **Mossa:** si sceglie un gruppo e lo si gira di 1 o più scatti. Gira solo lui (i blocchi sopra e sotto restano fermi).
  Si ferma appena si allinea con un vicino, **sopra o sotto**: il massimo è `min(scatti al blocco sotto, scatti al blocco sopra)`.
- **Prima mossa:** chi inizia gira di **un solo scatto** (vedi sotto: toglie il vantaggio di chi apre).
- **Vince** chi allinea tutto il totem (fa Makoka) (tutte le teste guardano il fuoco).

Gli aiuti stanno solo sulle pietre del cerchio degli spiriti: la pietra ciano (con ▼) è lo scatto che allinea la testa al blocco sotto, quella arancione (con ▲) al blocco sopra, quella a metà ciano e arancione a entrambi.
Girare di un scatto riduce entrambi di uno: è qui che i collegamenti smettono di essere mucchi indipendenti.

## Perché rompe la matematica del Nim

Nel Nim classico ogni collegamento è un mucchio e una mossa ne tocca uno solo → somma di giochi indipendenti → XOR.
Qui una mossa tocca due collegamenti (quello sotto e quello sopra il gruppo), quindi i mucchi non sono più indipendenti.

Misure (tutte le posizioni, ricerca completa; `.scratch` non versionato):

| | Nim classico | Nim a incastro |
|---|---|---|
| Un giocatore che conosce la formula del Nim contro il gioco perfetto | 50% | 2% |
| Migliore formula XOR (anche i «gradini» di Staircase Nim) | 100% di posizioni indovinate | 78% (sotto il 86% del «vince sempre chi muove») |
| Posizioni perse per chi muove | 13% | 14% |

Il gioco resta risolto per un computer (6^6 posizioni), ma non esiste una formula da calcolare a mente (non dimostrato: ho provato le formule
XOR plausibili).

## Bot e partenze

| Livello | Cosa fa |
|---|---|
| Facile | guarda 1 mossa avanti (prende la vittoria immediata, altrimenti a caso) |
| Medio | 3 mosse avanti |
| Difficile | 5 mosse avanti |
| Maestro | gioco perfetto (solutore esatto) |

Scala di abilità, con partenze equilibrate, alternando chi inizia: Medio batte Facile il 93%, Difficile batte Medio l'88%,
Maestro batte Difficile il 94%. Una partita dura circa 11 mosse.

## Partenza casuale e prima mossa di un solo scatto

La partenza è un totem casuale con due regole di costruzione (le stesse del setup manuale): base non rivolta al fuoco e almeno
4 collegamenti aperti su 6 (con meno blocchi vedi «Altezza del totem»). Su 37.500 partenze valide, con gioco perfetto chi inizia vince:

| Regola | Chi inizia vince |
|---|---|
| nessuna | 86% |
| **prima mossa: un solo scatto** (adottata) | **53%** |
| prima mossa: un solo scatto, non sulla cima | 46% |
| prima mossa: un solo scatto e senza allineare | 39% |
| prime tre mosse: un solo scatto | 31% |
| il secondo può saltare il turno una volta | 0% |
| direzione libera (oraria/antioraria) fissata alla prima rotazione | 89% |

Con i bot di pari livello, chi inizia vince: Facile 48%, Medio 51%, Difficile 53%, Maestro 54% (senza la regola: 50%, 48%, 50%, 85%).
È equo in media, non in ogni partita. Prima si usava una partenza «equilibrata» scelta dal computer (`balancedStart`, ancora nel codice):
non serve più e non si potrebbe riprodurre a mano.

## Altezza del totem

Il totem può avere 3, 4, 5 o 6 blocchi, con l'aquila sempre in cima: con n blocchi si usano gli ultimi n dell'ordine Orso, Bisonte, Lupo,
Puma, Gufo, Aquila (3 = Puma, Gufo, Aquila). Le regole di gioco non cambiano. Cambia quanti blocchi già allineati sono ammessi in
partenza: la base non guarda mai il Fuoco e i collegamenti aperti sono almeno 3, e al più due già allineati. Cioè nessuna coppia allineata
con 3 blocchi, al più una con 4, al più due con 5 e 6.

Perché: con meno blocchi, ogni collegamento già allineato toglie molto gioco. A 3 blocchi con tutto il totem allineato (un solo gruppo, un
solo mucchio) si chiude in una mossa; con una coppia allineata il 20% delle partenze si chiude in una mossa e il 36% è deciso entro 3
mosse; a 4 blocchi con due soli collegamenti aperti il primo vinceva il 24%. Con le regole di sopra le partenze «decise entro 3 mosse»
sono il 10% a 3 blocchi e il 5% a 4.

Misure (ricerca esatta su tutte le partenze valide; durata e scala di bravura con i bot):

| Blocchi | Partenze valide | Perse per chi muove | Durata media | Chi inizia vince (gioco perfetto, prima mossa di 1 scatto) |
|---|---|---|---|---|
| 3 | 125 | 16% | 7,6 mosse | 46% |
| 4 | 1.000 | 16% | 8,6 mosse | 49% |
| 5 | 6.375 | 15% | 9,9 mosse | 51% |
| 6 | 37.500 | 14% | 11,8 mosse | 53% |

Scala di bravura (Medio contro Facile / Difficile contro Medio / Maestro contro Difficile): 3 blocchi 91% / 83% / 73%, 4 blocchi
91% / 88% / 82%, 5 blocchi 94% / 88% / 93%, 6 blocchi 87% / 90% / 97%. Le formule XOR del Nim indovinano il 76–78% delle posizioni
a 4, 5 e 6 blocchi (meno del «vince sempre chi muove», 84–86%); a 3 blocchi pareggiano con quel riferimento (84%), quindi lì la matematica
è rotta meno nettamente. A 3 blocchi la profondità è bassa (il Maestro batte il Difficile il 73%, contro il 97% a 6 blocchi) e le
partenze sono 125: è una partita lampo. Senza limite sulla prima mossa chi inizia vincerebbe l'83–86% a ogni altezza.

## Meglio di tre

Si può giocare una partita singola o una serie al meglio di tre: vince chi ne vince due. Ogni partita ha un totem nuovo; chi perde una
partita inizia la successiva (la prima la inizia chi decide il seme). In alto si vede il punteggio della serie.

## Setup manuale (gioco da tavolo)

1. Impila n blocchi (3–6) sopra il Fuoco: l'aquila in cima, gli altri in un ordine qualsiasi.
2. Per ogni blocco, dalla base alla cima, tira un dado (n dadi in tutto): il numero dice di quanti scatti, in senso orario, la testa è girata rispetto al
   Fuoco. Il 6 vale 0: la testa guarda il Fuoco.
3. Se la base guarda il Fuoco, ritira il suo dado.
4. Conta i blocchi che guardano nella stessa direzione di quello sotto: sono già allineati. Se sono più di due (più di uno con 4 blocchi, anche solo uno con 3), ritira tutto il totem.
5. Tirate una moneta per decidere chi inizia. La prima mossa è di un solo scatto.

Il risultato ha la stessa distribuzione del generatore dell'app (`randomStart`), quindi valgono gli stessi numeri.

## Da provare con persone

- Se si capisce subito il pericolo di «lasciare un collegamento a un passo» per l'avversario.
- Se due numeri per blocco sono troppi o aiutano a capire.
- Se la partita, a livello Medio, è abbastanza breve e tesa.

## Totem di partenza equilibrati
Il totem casuale non è più uniforme: a ogni partita si tira una moneta («vince chi inizia» / «vince l'altro») e si estrae a caso tra i totem validi di quella
classe, scartando quelli già decisi in pochi mezzi turni (1,5 per blocco). Le classi sono in `src/domain/interlock/startClasses.ts`, generato da
`scripts/genStarts.ts` (un test controlla che coincida con il solutore): nessun calcolo al volo, nemmeno sul server. Effetto, con la prima mossa di un solo scatto:
chi inizia vinceva il 45,6% / 48,7% / 50,8% / 53,2% con 3 / 4 / 5 / 6 blocchi, ora circa il 50% a tutte le altezze. Con la regola della torta il totem lo prepara
un giocatore, quindi non cambia nulla.
