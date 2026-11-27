# Laboratorio: regole contro il finale meccanico

Seguito di `docs/resoconto-dinamiche.md`. **Solo laboratorio**: il gioco in app non cambia.
Script: `scripts/lab/dynLab.ts` (tutte le varianti misurate con gli stessi criteri, sia sul Classico sia sul gioco base di oggi con il Sonno).

```
npx tsx scripts/lab/dynLab.ts [variante,variante,...]           # tabella (senza argomenti: tutte, circa 3 minuti)
MATRIX=1 npx tsx scripts/lab/dynLab.ts sonno,sonno+misere,...   # quanto vale conoscere una regola giocando a un'altra
```

## Come si misura
6 blocchi, tutte le 37.500 partenze valide, prima mossa di un solo scatto. Il solutore è retrogrado (vince / perde / patta), quindi
regge anche le regole che permettono di tornare indietro. Le partite simulate usano 200 partenze, giocate due volte scambiando chi inizia.

- **Esiti cambiati**: partenze in cui il vincitore teorico cambia rispetto al riferimento (Classico, oppure Sonno per le varianti «sonno+…»).
- **Esperto del riferimento**: gioca alla perfezione con le regole di oggi e ignora quella nuova, contro un giocatore perfetto con la regola nuova.
  Vicino a 0% significa che quello che si è imparato non serve più.
- **Mosse possibili per turno**: scelte medie a disposizione (le «variabili»).
- **Fase meccanica**: in partite tra giocatori bravi ma non perfetti (vedono 10 mezzi turni avanti), la quota di mezzi turni giocati con ≤2 collegamenti aperti.
- **Dove si decide**: con quanti collegamenti aperti avviene l'ultimo errore che ribalta l'esito teorico. Più è alto ≥4, più contano le prime rotazioni.

## Risultati

### Sul Classico
| variante | chi inizia vince | esiti cambiati | mezzi turni (perfetto) | esperto del Classico vince | mosse per turno | mezzi turni con ≤2 aperti | ultimo errore decisivo con ≤2 / 3 / ≥4 aperti |
|---|---|---|---|---|---|---|---|
| Classico | 53% | – | 37,6 | – | 7,4 | 35% | 4 / 44 / 51% |
| Misère (chi fa Makoka perde) | 53% | 45% | 36,6 | 0% | 7,5 | 31% | 0 / 52 / 48% |
| Max 3 scatti | 57% | 49% | 31,3 | 0% | 7,0 | 30% | 0 / 18 / 82% |
| Pesante (gruppo di g blocchi: max 6−g scatti) | 53% | 50% | 37,1 | 0% | 7,4 | 26% | 0 / 45 / 55% |
| Il Fuoco per ultimo (sigillo 0) | 52% | 45% | 33,4 | 0% | 6,8 | 25% | 0 / 28 / 72% |
| Lupo–Puma per ultimo (sigillo 3) | 52% | 40% | 38,9 | 8% | 6,5 | 33% | 5 / 51 / 43% |
| Gufo–Aquila per ultimo (sigillo 5) | 53% | 40% | 38,1 | 6% | 6,2 | 32% | 7 / 61 / 32% |
| Vieta 3 aperti | 52% | 48% | 38,8 | 1% | 5,2 | 20% | 2 / 0 / 98% |
| Vieta 2 aperti | 53% | 47% | 34,3 | 0% | 5,2 | 17% | 0 / 62 / 38% |
| Strappo (legame fresco staccabile, una volta a testa) | 53% | **0%** | 39,6 | 50% | 9,4 | 31% | 3 / 43 / 53% |
| Il Fuoco gira ogni 4 mezzi turni | **0%** | 53% | 31,5 | 0% | 6,8 | 36% | 27 / 49 / 24% |
| Punti per legame (Fuoco 1 … Aquila 6) | 63% | 49% | **8,2** | 11% | 6,7 | 45% | – |

### Sul gioco base (Sonno)
| variante | chi inizia vince | esiti cambiati | mezzi turni (perfetto) | esperto del Sonno vince | mosse per turno | mezzi turni con ≤2 aperti | ultimo errore decisivo con ≤2 / 3 / ≥4 aperti |
|---|---|---|---|---|---|---|---|
| **Sonno (oggi)** | 53% | – | 47,3 | – | 10,3 | 38% | 12 / 22 / 66% |
| + Misère | 52% | 48% | 41,9 | 0% | 10,7 | 47% | 14 / 24 / 62% |
| + Max 3 scatti | 57% | 50% | 44,1 | 0% | 9,8 | 39% | 8 / 23 / 69% |
| + Pesante | 53% | 49% | 46,4 | 0% | 10,8 | 41% | 11 / 26 / 63% |
| **+ Il Fuoco per ultimo** | 52% | 48% | 38,8 | 0% | 9,6 | 36% | **3 / 18 / 79%** |
| + Lupo–Puma per ultimo | 52% | 45% | 47,9 | 3% | 9,3 | 35% | 7 / 25 / 68% |
| + Gufo–Aquila per ultimo | 53% | 46% | 48,3 | 2% | 8,6 | 33% | 7 / 35 / 59% |
| + Vieta 3 aperti | 52% | 49% | 46,5 | 0% | 7,7 | 23% | 3 / 0 / **97%** |
| + Vieta 2 aperti | 52% | 48% | 54,4 | 0% | 7,3 | **17%** | 0 / 52 / 48% |

### Collegamento solo con un movimento singolo (proposta del 27/11)
Due letture: **A** un collegamento si chiude solo con una mossa di un solo scatto (è la regola di `distLab.ts`, qui rimisurata anche col Sonno);
**B** un collegamento si chiude solo girando un blocco da solo, non un gruppo.

| variante | chi inizia vince | esiti cambiati | mezzi turni (perfetto) | mosse per turno | mezzi turni con ≤2 aperti | ultimo errore decisivo con ≤2 / 3 / ≥4 aperti |
|---|---|---|---|---|---|---|
| Classico | 53% | – | 37,6 | 7,4 | 35% | 4 / 44 / 51% |
| A: chiudi con 1 scatto | 63% | 50% | 42,9 | 5,2 | 35% | 8 / 52 / 40% |
| B: chiudi solo da solo | 52% | 50% | 35,9 | 5,1 | 40% | 8 / 44 / 48% |
| Sonno | 53% | – | 47,3 | 10,5 | 38% | 10 / 24 / 67% |
| Sonno + A | 62% | 49% | 51,4 | 6,9 | 30% | 7 / 43 / 49% |
| Sonno + B | 52% | 49% | 50,8 | 7,0 | 38% | 12 / 40 / 47% |

Entrambe tolgono un terzo delle scelte e spostano le decisioni **verso il finale** (con ≥4 aperti: 47–49% contro 67%), cioè l'opposto di
quello che si cerca. La A sbilancia anche (62–63% per chi inizia). Scartate.

### Correzione: Pesante con il totem intero
Nelle prime misure di *Pesante* un gruppo di 6 blocchi (tutto il totem) aveva 6−6 = 0 scatti, cioè restava fermo, e chi non aveva mosse perdeva:
una regola nascosta. Ora il totem intero gira sempre di almeno 1 scatto. Valori corretti: Classico + Pesante 54%, 37,4 mezzi turni, 7,2 mosse,
29% con ≤2 aperti, 0 / 40 / 60%; Sonno + Pesante 53%, 47,2, 9,8 mosse, 40%, 8 / 26 / 67%. Le righe «Pesante» delle tabelle sopra sono quelle vecchie.

### Come rendere importanti le prime scelte
Il problema: con le regole di oggi le prime rotazioni non lasciano traccia. Quello che conta è solo la parità del finale, quindi un errore
all'inizio non si vede e spesso si recupera. Per farle contare servono (a) una conseguenza permanente delle prime chiusure o (b) un finale
che dipende da come è fatto il totem, non solo da quanti scatti mancano.

**(a) Il legame è tuo**: chi chiude un collegamento ci mette il suo segno (quelli chiusi alla partenza non sono di nessuno). Sul Classico:

| variante | chi inizia vince | mezzi turni (perfetto) | perfetto contro orizzonte 12 / 20 | mosse per turno | ultimo errore decisivo con ≥4 aperti |
|---|---|---|---|---|---|
| Classico | 53% | 37,6 | 99 / 95% | 7,4 | 51% |
| Maggioranza (a Makoka vince chi ha chiuso più collegamenti, a parità chi fa Makoka) | 69% | 9,8 | 55 / 50% | 6,7 | 85% |
| Un gruppo con un collegamento dell'avversario gira solo di 1 scatto | 61% | 11,5 | 61 / 50% | 5,6 | 93% |
| Non puoi girare un gruppo fatto solo di collegamenti dell'avversario | 61% | 14,2 | 70 / 54% | 6,4 | 76% |

Le prime scelte contano davvero (76–93%), ma troppo: la partita diventa una corsa a chiudere, dura 10–14 mezzi turni, è sbilanciata, ed è
così corta che chi vede 20 mezzi turni avanti gioca già alla perfezione. Scartate come sono; l'idea del segno si può tenere solo come
spareggio leggero.

**(b) Finale che dipende dalla forma**, sul Sonno:

| variante | chi inizia vince | mezzi turni (perfetto) | mosse per turno | mezzi turni con ≤2 aperti | ultimo errore decisivo con ≤2 / 3 / ≥4 aperti |
|---|---|---|---|---|---|
| Sonno (oggi) | 53% | 47,3 | 10,3 | 39% | 11 / 24 / 65% |
| + Il Fuoco per ultimo | 52% | 38,8 | 9,6 | 37% | 4 / 21 / 75% |
| + Il Fuoco per ultimo + Pesante | 53% | 39,9 | 9,1 | 35% | 4 / 26 / 70% |
| + Il Fuoco per ultimo + Vieta 3 | 52% | 51,1 | 6,9 | **24%** | 1 / 0 / **99%** |

Con *Il Fuoco per ultimo* l'ultima mossa gira sempre tutto il totem insieme: per arrivarci bisogna aver costruito un unico gruppo, quindi
conta l'ordine in cui si sono chiusi i collegamenti fin dall'inizio. *Pesante* aggiunto non porta niente in più (9,1 scelte, 70%). *Vieta 3* aggiunto porta quasi tutte le decisioni all'inizio (99%), ma costa un terzo delle scelte.

### La base che attraversa il Fuoco (proposta del 27/11)
Idea: con il Fuoco per ultimo, finché le altre teste non sono allineate il Fuoco non ferma la base: la si gira fino a 5 scatti (o fino al
blocco sopra) e può passare oltre il Fuoco, ma non fermarcisi. Si ferma sul Fuoco solo con la mossa che fa Makoka. Sul Classico:

| variante | chi inizia vince | patte | mezzi turni (perfetto) | mosse per turno | mezzi turni con ≤2 aperti | ultimo errore decisivo con ≤2 / 3 / ≥4 aperti |
|---|---|---|---|---|---|---|
| Il Fuoco per ultimo | 52% | 0% | 33,4 | 6,6 | 27% | 0 / 25 / 75% |
| + attraversa senza limiti | – | **100%** | – | 5,6 | – | – |
| + attraversa una volta a testa | 53% | 0% | 44,4 | 7,0 | 52% | **49** / 31 / 20% |
| + attraversa una volta in tutta la partita | 51% | 0% | 56,4 | 6,9 | 44% | 34 / 42 / 24% |

Senza limiti la base gira in tondo e la posizione si ripete: chi perde rimanda per sempre, tutte le partite sono patte (anche con il Sonno).
Con un limite la partita torna finita ed equilibrata, ma l'attraversamento diventa una **riserva di tempo da spendere nel finale**: la fase
con ≤2 aperti torna a crescere (44–52%) e la partita si decide di nuovo alla fine (solo 20–24% con ≥4 aperti, contro 75%). È l'opposto di
quello che si cerca, come le altre risorse «una volta per partita» che si spendono per ultime. Scartata; resta Il Fuoco per ultimo com'è.

### Modificatori casuali: le conoscenze si trasferiscono?
Esperto della riga (perfetto con quella regola) contro il perfetto della colonna, sul Sonno (100 partenze × 2):

| esperto di ↓ / gioca a → | Sonno | + Misère | + Pesante | + Fuoco per ultimo | + Gufo–Aquila per ultimo | + Vieta 3 |
|---|---|---|---|---|---|---|
| Sonno | – | 0% | 0% | 0% | 3% | 0% |
| + Misère | 0% | – | 0% | 0% | 0% | 0% |
| + Pesante | 0% | 0% | – | 0% | 0% | 0% |
| + Fuoco per ultimo | 0% | 0% | 0% | – | 0% | 0% |
| + Gufo–Aquila per ultimo | 5% | 0% | 0% | 0% | – | 0% |
| + Vieta 3 | 0% | 0% | 1% | 0% | 0% | – |

Ogni regola cambia circa metà degli esiti e la tabella di una non serve nell'altra. Attenzione: contro un giocatore perfetto anche un solo
errore è fatale, quindi questa misura dice «le soluzioni sono diverse», non quanto sia difficile per una persona adattarsi.

## Lettura

- **Scartate**: *Strappo* non cambia nessun esito (lo strappo si annulla a coppie, come i due sonni insieme); *il Fuoco che gira* rende la
  partita vinta sempre dal secondo (e ogni 2 mezzi turni dà solo patte); *punti per legame* accorcia la partita a 8 mezzi turni (chi è avanti
  chiude tutto subito) e sbilancia (63%). *Max 3 scatti* sbilancia (57%) e toglie scelte.
- **Il Fuoco per ultimo** (la base si allinea al Fuoco solo con la mossa finale) è la regola nuova più promettente: si dice in una frase, è
  tematica, tiene l'equilibrio (52%), sposta le decisioni all'inizio (79% degli errori decisivi con ≥4 collegamenti aperti, contro 66% oggi)
  e accorcia un po' la partita (38,8 mezzi turni contro 47,3). Costa poche scelte (9,6 contro 10,3).
- **Vieta 3 / Vieta 2** sono le più forti contro la fase meccanica (≤2 aperti: 17–23% contro 38%) ma tolgono un quarto delle scelte
  (7,3–7,7 contro 10,3): spostano il gioco più che arricchirlo.
- **Misère e Pesante** cambiano metà degli esiti senza togliere scelte, ma non riducono la fase meccanica: vanno bene come modificatori di
  varietà, non come cura.
- **Modificatori casuali**: le regole provate sono abbastanza diverse tra loro (nessuna conoscenza si trasferisce), tengono l'equilibrio
  (52–53%, esclusa Max 3) e sono tutte di una frase. Un mazzetto «regola della partita» (Nessuna, Misère, Pesante, Fuoco per ultimo,
  Gufo–Aquila per ultimo) costringe a ragionare invece di ricordare. È la strada indicata dal resoconto e i numeri la sostengono.

## Proposte ancora da misurare
- **Legame segreto** (informazione nascosta, leggera): ognuno pesca in segreto un collegamento; se l'ultimo collegamento chiuso (quello che fa
  Makoka) è il tuo, vinci tu anche se Makoka l'ha fatto l'avversario. Serve un solutore con informazione incompleta (bot che campionano la carta avversaria).
- **Modificatore scelto dal perdente** della partita precedente nel meglio di tre (scelta, non caso).
- **Pesante + Fuoco per ultimo** insieme, e le partenze equilibrate per Max 3.
- Ricontrollare «Il Fuoco per ultimo» con il Makoka del giorno e con la torta.
