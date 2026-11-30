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

### Alternative per far pesare ogni mossa fin dall'inizio (27/11)
Nuova misura, **partita decisa a**: in partite tra giocatori bravi ma non perfetti (orizzonte 10), a che punto della partita cade l'ultimo errore
che ribalta l'esito teorico (0% = subito, 100% = alla fine). Più è bassa, prima si decide.

**A 6 blocchi** (Classico e Sonno):

| variante | chi inizia vince | mosse per turno | turni con ≤2 aperti | ultimo errore decisivo con ≥4 aperti | partita decisa a |
|---|---|---|---|---|---|
| Classico | 53% | 7,4 | 35% | 51% | 50% |
| Il Fuoco per ultimo | 52% | 6,6 | 28% | 73% | 45% |
| Vieta 3 | 52% | 5,3 | 19% | 99% | 57% |
| Fuoco per ultimo + Vieta 3 | 52% | 4,6 | 20% | 100% | 45% |
| Costruzione dall'alto (un collegamento si chiude solo se quelli sopra sono già chiusi) | 48% | 5,3 | 19% | 86% | 49% |
| Non girare il gruppo appena girato dall'avversario | 60% | 6,3 | 36% | 63% | 48% |
| Sonno (oggi) | 53% | 10,2 | 40% | 71% | 37% |
| Sonno + Il Fuoco per ultimo | 52% | 9,6 | 37% | 78% | 36% |
| Sonno + Vieta 3 | 52% | 8,0 | 25% | 97% | 44% |
| Sonno + Fuoco per ultimo + Vieta 3 | 52% | 7,2 | 25% | 99% | 39% |

**A 5 blocchi** (varianti con molti stati; Classico: 51%, decisa a 46%):

| variante | chi inizia vince | mezzi turni | partita decisa a | lettura |
|---|---|---|---|---|
| Costruzione dal basso | 46% | 31,7 | 59% | più tardi, non prima: scartata |
| Non fare lo stesso numero di scatti dell'avversario | **97%** | 12,0 | 34% | sbilanciata e brevissima: scartata |
| Budget di scatti per giocatore (8 / 11 / 14) | 95 / 90 / 85% (con un budget in meno 10 / 18 / 28%) | 15–23 | 34–41% | gara a esaurire gli scatti: scartata |
| Budget «morbido» (finiti gli scatti, solo 1 scatto per mossa) | 95 / 90% | 20–22 | 40% | stesso problema |

Il **budget** fa pesare ogni mossa (ogni scatto speso è perso), ma sposta il gioco altrove: con budget pari dopo la prima mossa chi muove per
secondo vince il 95%, con uno scatto in meno il 10%. Decide la parità dei budget, non la costruzione del totem: non si vince più facendo Makoka
ma esaurendo l'altro.

**Lettura.** Le regole sul modo di muovere non spostano di molto il momento in cui la partita si decide: resta tra il 36% e il 57% in tutte le
varianti equilibrate. Quello che si sposta è *con quanti collegamenti ancora aperti* si sbaglia (da 51–71% fino a 97–100% con ≥4 aperti):
Vieta 3 e Fuoco per ultimo + Vieta 3 sono i più netti, a costo di un terzo di scelte in meno. Il motivo è strutturale: il gioco ha informazione
completa e circa 6^N posizioni, quindi l'esito è già deciso alla prima mossa; una regola può solo cambiare *dove* gli errori sono visibili a chi
non calcola tutto. Per far sentire davvero la costruzione servono cose che il solutore esatto non può «appiattire»: informazione nascosta (legame
segreto) o conseguenze permanenti e visibili delle prime mosse (il segno sul collegamento, in versione più leggera della maggioranza).

### La Luna: un secondo punto di allineamento in cima (proposta del 27/11)
Regola misurata: sopra il totem c'è un punto fisso, la **Luna**, in una direzione M (1–5). La testa in cima si allinea alla Luna come la base al Fuoco:
il gruppo che comprende la testa in cima e guarda la Luna è fermo. Un gruppo che gira si ferma anche allineandosi alla Luna (se è in cima), oltre che
ai vicini e al Fuoco. La partita finisce quando nessun gruppo può più muoversi; vince chi ha mosso per ultimo. Finali possibili: tutto al Fuoco,
tutto alla Luna, oppure **diviso** (un gruppo basso al Fuoco e uno alto alla Luna, con il confine deciso giocando). Con il Sonno la Luna guarda la
testa più alta *sveglia*. 6 blocchi (`luna1`…`luna5`, `sonno+luna1/3/5` in `dynLab.ts`); 150–200 partenze simulate × 2.

| variante | chi inizia vince | mezzi turni (perfetto) | mosse per turno | perfetto contro orizzonte 12 / 20 | partita decisa a | esperto di oggi vince |
|---|---|---|---|---|---|---|
| Classico | 53% | 37,6 | 7,4 | 99 / 95% | 50% | – |
| Luna 1 | 54% | 18,9 | 7,3 | 86 / 67% | 40% | 0% |
| Luna 2 | 54% | 19,2 | 7,3 | 88 / 67% | 42% | 0% |
| **Luna 3 (opposta al Fuoco)** | 54% | 17,7 | 7,2 | **81 / 64%** | 38% | 0% |
| Luna 4 | 54% | 19,2 | 7,1 | 87 / 65% | 39% | 0% |
| Luna 5 | 54% | 18,9 | 7,3 | 88 / 64% | 39% | 1% |
| Sonno (oggi) | 53% | 47,3 | 9,9 | 100 / 99% | 38% | – |
| Sonno + Luna 1 | 54% | 23,7 | 10,1 | 91 / 75% | 34% | 0% |
| Sonno + Luna 3 | 54% | 21,7 | 10,1 | 91 / 69% | 33% | 0% |
| Sonno + Luna 5 | 54% | 22,7 | 10,1 | 94 / 68% | 34% | 0% |

Come finisce una partita tra giocatori bravi (tutto al Fuoco / tutto alla Luna / diviso; teste alla Luna nei divisi):

| variante | tutto al Fuoco | tutto alla Luna | diviso | teste alla Luna |
|---|---|---|---|---|
| Luna 1 | 28% | 1% | 70% | 2,4 su 6 |
| Luna 3 | 5% | 7% | **87%** | 3,0 su 6 |
| Luna 5 | 1% | 39% | 60% | 3,7 su 6 |
| Sonno + Luna 3 | 4% | 3% | **92%** | 3,2 su 6 |

Matrice di trasferimento (esperto perfetto di una Luna contro il perfetto di un'altra): 0–1% ovunque. Chi sa giocare con una Luna non sa giocare con un'altra.

**Lettura.** Tiene l'equilibrio (54%) e **non toglie scelte** (7,2–7,3, con il Sonno 10,1). *(Correzione: una versione precedente diceva che rendeva il gioco meno
calcolabile; è il contrario, vedi «Correzione sulla colonna dell'orizzonte».)* Chi vede 20 mezzi turni avanti perde il 64–69% delle partite contro il perfetto invece del 95–99%:
il gioco è più corto e più leggibile.
Il finale non è più una corsa a un solo traguardo ma una scelta: ogni testa va al Fuoco o alla Luna, e dove sta il confine si decide giocando,
dalla prima mossa. Con la Luna opposta al Fuoco (3) l'87–92% delle partite finisce diviso; con M vicino al Fuoco (1) o a ridosso (5) un'àncora
prevale sull'altra (28% tutto al Fuoco con M = 1, 39% tutto alla Luna con M = 5).
Avvertenze: la partita dura circa la metà (18–23 mezzi turni contro 38–47); le misure «con ≥4 aperti» non sono confrontabili perché il finale non
è più «zero collegamenti aperti»; servono nuove partenze equilibrate, nuova grafica (la Luna) e di decidere se M è fisso (3) o casuale per partita.

### Punti per collegamento, con l'ultimo che vale di più (proposta del 27/11)
Regola misurata: chi chiude un collegamento prende W punti (il Fuoco conta come primo collegamento); l'ultimo collegamento, quello che
completa il totem, ne vale K (se la stessa mossa ne chiude due, il secondo vale W). Quando il totem è completo vince chi ha più punti, a parità chi
ha fatto l'ultima mossa. Classico, 6 blocchi (`puntiUltimo_W_K` in `dynLab.ts`); proposta originale: W = 1, K = teste − 1 = 5.

| W / K | chi inizia vince | esiti cambiati | mezzi turni (perfetto) | perfetto contro orizzonte 12 / 20 | ultimo errore decisivo con ≥4 aperti | partita decisa a | chi fa l'ultima mossa perde (perfetti) |
|---|---|---|---|---|---|---|---|
| Classico | 53% | – | 37,6 | 99 / 95% | 51% | 50% | 0% |
| 1 / 1 (tutti i collegamenti uguali) | 69% | 45% | 9,8 | 55 / 50% | 85% | 28% | 26% |
| 1 / 2 | 66% | 42% | 14,7 | 75 / 58% | 66% | 39% | 8% |
| 1 / 3 | 62% | 33% | 24,1 | 96 / 82% | 46% | 48% | 0% |
| 1 / 4 | 58% | 16% | 30,1 | 99 / 93% | 47% | 49% | 0% |
| **1 / 5 (proposta: teste − 1)** | 53% | **0%** | 37,6 | 100 / 95% | 46% | 51% | 0% |
| 2 / 5 | 66% | 42% | 14,7 | 74 / 57% | 61% | 38% | 8% |
| 3 / 5 | 69% | 45% | 9,8 | 58 / 50% | 80% | 30% | 26% |

**Lettura.** Con l'ultimo collegamento che vale teste − 1 i punti degli altri collegamenti non possono mai superarlo (con 3–6 blocchi sono al più
teste − 1, e a parità vince chi ha chiuso per ultimo): **non cambia nessun esito, il gioco è identico al Classico**. Bisogna che l'ultimo valga poco
rispetto agli altri (da 1 a 3 volte un collegamento normale). Allora i punti pesano davvero e le prime scelte contano (con 1 / 1 l'85% degli errori
decisivi cade con ≥4 aperti, la partita si decide a metà strada, chi vede 20 mezzi turni avanti gioca già come il perfetto, 50%: il gioco è breve e leggibile): ma si paga cara.
La partita crolla a 10–15 mezzi turni (chi è in vantaggio chiude subito il totem) e sbilancia il primo giocatore (62–69%; riequilibrabile con partenze
scelte, ma la durata no). Il risultato è un gioco di «raccolta»: ogni mossa vale, ma la partita diventa troppo breve e l'ultimo collegamento perde
senso (il 26% delle volte chi lo chiude perde, con 1 / 1). Non misurato con il Sonno.

### Punti: collegamenti tra teste 1 punto, collegamento con il Fuoco teste − 2 (proposta corretta del 27/11)
Regola misurata: ogni collegamento tra due teste vale 1 punto (N − 1 in tutto); il collegamento con il Fuoco ne vale F (la proposta: F = N − 2, cioè
meno della somma degli altri: chiudere il Fuoco non basta). Vince chi ha più punti quando il totem è completo; a parità (possibile solo se alcuni
collegamenti erano già chiusi alla partenza) chi ha fatto l'ultima mossa. Classico (`puntiUltimoF<F>` in `dynLab.ts`).

6 blocchi:

| F | chi inizia vince | esiti cambiati | perfetto contro orizzonte 12 / 20 | mosse per turno | ≥4 aperti | partita decisa a | mezzi turni giocati | l'ultimo a muovere perde (perfetti) |
|---|---|---|---|---|---|---|---|---|
| Classico | 53% | – | 99 / 95% | 7,4 | 51% | 50% | 12,8 | 0% |
| 1 | 69% | 45% | 55 / 50% | 6,7 | 85% | 28% | – | 26% |
| 2 | 63% | 47% | 52 / 50% | 6,8 | 86% | 26% | – | 24% |
| 3 | 53% | 49% | 57 / 50% | 7,4 | 91% | 27% | – | 22% |
| **4 (teste − 2)** | **49%** | 50% | **65 / 53%** | **7,8** | 87% | 34% | **7,4** | 22% |
| 5 | 45% | 50% | 69 / 58% | 8,0 | 91% | 37% | – | 22% |
| 6 | 42% | 50% | 72 / 65% | 8,0 | 89% | 40% | – | 22% |

4 blocchi (l'esempio della proposta, F = 2): chi inizia vince 53%, mosse per turno 5,3 (Classico 5,8), perfetto contro orizzonte 12 / 20: 50 / 50% (87 / 67%),
mezzi turni giocati 4,6 (Classico 9,4), partita decisa a 26%, l'ultimo a muovere perde il 10% con gioco perfetto, il 23% tra giocatori bravi.

**Variante «regalo»** (i punti di un collegamento chiuso vanno all'avversario), F = N − 2: 51%, mosse per turno 7,6, 99 / 94% contro gli orizzonti (come il
Classico), mezzi turni giocati 13,9, chi fa l'ultima mossa perde il 74%. Diventa una misère del collegamento: cambia gli esiti ma non la
complessità. Scartata.

**Lettura.** La regola proposta fa quello che si voleva: chiudere il Fuoco non basta (chi fa l'ultima mossa perde il 22% delle volte con gioco perfetto,
il 31% tra giocatori bravi), le prime scelte pesano (l'87% degli errori decisivi cade con ≥4 aperti, la partita si decide al 34%), il gioco è più corto e più leggibile
(chi vede 20 mezzi turni avanti perde il 53% contro il perfetto, invece del 95%), non toglie scelte (7,8 contro 7,4) ed è equilibrata con
F = N − 2 (49%) o N − 3 (53%). Il costo è la durata: 7,4 mezzi turni giocati contro 12,8 (4,6 contro 9,4 a 4 blocchi), perché ogni punto si prende chiudendo
un collegamento e nessuno ha motivo di rimandare. Non misurata con il Sonno.

### Correzione sulle durate
Nelle tabelle la colonna «mezzi turni (perfetto)» è la durata con entrambi che giocano alla perfezione e chi perde che resiste il più possibile (Classico
37,6): **non è la durata di una partita vera**. La durata vera, tra giocatori bravi (orizzonte 10), è: Classico 12,8, Il Fuoco per ultimo 12,6,
Vieta 3 18,2, Luna 3 8,9, Sonno 11,7, Sonno + Fuoco per ultimo 11,1, Sonno + Luna 3 9,2, punti (F = N − 2) 7,4. Perciò la Luna accorcia del 30% (Sonno + Luna:
21%), non della metà come scritto sopra, e i punti del 42%.

### Il Fuoco che si spegne e la Luna (proposta del 27/11) — `scripts/lab/fireOutLab.ts`
Regola misurata: si parte come oggi (l'àncora è il Fuoco). Dopo ogni mossa chi ha mosso tira un dado; se il vento spegne il Fuoco, da lì l'àncora è la
Luna in alto (direzione 3) e si porta tutto il totem verso la Luna. Sul tavolo: «dopo ogni mossa tira un d12; il Fuoco si spegne se esce un numero
≤ (mosse giocate − k)», cioè la probabilità sale di una faccia a ogni mossa dopo k mosse senza vento. Due letture della fase con la Luna:
**àncora** (la testa in cima che guarda la Luna resta ferma, le altre la rincorrono) e **Aquila per ultima** (la Luna non ferma nessuno; l'Aquila
può fermarsi sulla Luna solo con la mossa che completa il totem). Entrambe sono finite, senza patte (contrariamente a quanto ci si aspetterebbe
togliendo ogni punto fermo: il limite imposto all'Aquila basta a far finire la partita). Il solutore è un expectimax (probabilità di vittoria con il dado)
per ogni posizione e numero di mosse giocate; 6 blocchi, tutte le partenze valide, partite simulate su 300 partenze × 2 posti.

**Nota di metodo.** Un dado tirato solo a fine giro regalava sempre la fase con la Luna a chi ha iniziato (chi muove all'inizio della fase 2 vince l'86% delle
posizioni): vantaggio nascosto, non del gioco. Il dado va tirato dopo ogni mossa. Nota di design: con questo vantaggio di chi muove, quando soffia il vento
sta meglio chi *non* ha appena mosso: chi tira spera che non si spenga.

Aquila per ultima (la lettura più fedele alla proposta; «àncora» dà valori molto simili):

| calendario del dado | chi inizia vince | il favorito vince | prima mossa buona − media | la mossa ottima di oggi resta ottima | il Fuoco si spegne | mezzi turni | perfetto contro ingenuo | perfetto contro mosse a caso |
|---|---|---|---|---|---|---|---|---|
| Classico (mai) | 53% | 100% | 39 punti | – | 0% | – | – | 100% |
| d12 dalla 1ª mossa | 51% | 61% | 17 | 19% | 93% | 22,5 | 84% | 99% |
| d12 dalla 3ª mossa | 50% | 53% | 7 | 24% | 94% | 19,6 | 85% | 98% |
| d12 dalla 5ª mossa | 50% | 52% | 5 | 26% | 93% | 19,6 | 76% | 99% |
| d12 dalla 7ª mossa | 51% | 52% | 6 | 31% | 90% | 20,8 | 70% | 99% |
| d12 dalla 9ª mossa | 52% | 54% | 8 | 35% | 86% | 22,9 | 66% | 100% |
| d20 dalla 5ª mossa | 50% | 52% | 5 | 35% | 86% | 18,8 | 72% | 99% |

(«ingenuo» = gioca da Classico finché c'è il Fuoco, ignorando il vento, e bene dopo. «il favorito vince» = quanto vince chi parte con la posizione migliore.)

**Lettura.** Equilibrio perfetto (50–52%) senza nuove partenze; il gioco non si risolve a tavolino (la mossa ottima di oggi resta ottima solo nel 19–35% dei casi,
cioè le conoscenze non si trasferiscono); l'abilità conta ancora (chi sa del vento batte chi lo ignora il 66–85% delle volte; chi gioca bene batte il caso il 99%).
Ma **l'effetto sulle prime scelte è l'opposto di quello cercato**: scegliere bene la prima mossa vale 5–17 punti di probabilità invece di 39, e il
favorito di partenza vince solo il 52–61% (nel Classico 100%): il vento rimescola la struttura costruita e una buona parte dell'esito passa al dado.
Meno fortuna più tardi il vento arriva (d12 dalla 9ª mossa: favorito 54%, mossa di oggi ancora ottima il 35%), ma l'80% dei vantaggi
della fase iniziale resta cancellabile: il Fuoco si spegne comunque in 86–94% delle partite. Va giocata a mano per capire se la tensione («il vento arriva?»)
compensa la perdita di controllo. Non misurata con il Sonno.

### Idee di fantasia (27/11): Anello, Due Fuochi, Il Fuoco danza, Chiralità, due sigilli
Obiezione alla Luna che scatta a metà partita: quando arriva il totem è già in gran parte allineato e restano gruppi grandi da girare (le scelte sono poche
proprio quando il traguardo cambia). Riferimento scelto: Il Fuoco per ultimo + Sonno. Regole provate (6 blocchi, Classico salvo dove indicato; `dynLab.ts`):

- **Anello**: l'Aquila (la testa più alta) ha come vicina anche l'Orso (la più bassa): si ferma anche quando si allinea con lui, e se hanno la stessa direzione sono
  incollate (si muovono insieme, con tutto ciò che è incollato a loro). Nessun oggetto nuovo.
- **Due Fuochi**: la base si ferma su due direzioni (0 e K).
- **Il Fuoco danza**: ogni collegamento tra teste chiuso sposta il Fuoco di uno scatto (il bersaglio si muove mentre si costruisce).
- **Chiralità**: chi inizia gira solo in senso orario, l'altro solo antiorario.
- **Due sigilli**: il Fuoco e il collegamento Gufo–Aquila si chiudono solo per ultimi.

| variante | chi inizia vince | patte | esiti cambiati | perfetto contro orizzonte 12 / 20 | mosse per turno | ≥4 aperti | partita decisa a | mezzi turni giocati |
|---|---|---|---|---|---|---|---|---|
| Classico | 53% | 0% | – | 99 / 95% | 7,4 | 51% | 50% | 12,8 |
| Il Fuoco per ultimo | 52% | 0% | 45% | 99 / 90% | 6,6 | 73% | 45% | 12,6 |
| Anello | 55% | 0% | 49% | 93 / 75% | 6,6 | 85% | 44% | 10,6 |
| **Anello + Fuoco per ultimo** | 55% | 0% | 49% | **88 / 69%** | 5,8 | **91%** | 38% | 9,9 |
| Due Fuochi (0 e 3) | 54% | 0% | 30% | 97 / 88% | 6,9 | 68% | 48% | 11,7 |
| Due Fuochi + Fuoco per ultimo | 52% | 0% | 51% | 95 / 83% | 6,3 | 86% | 45% | 11,7 |
| Il Fuoco danza | 53% | 0% | 50% | 99 / 96% | 7,4 | 39% | 52% | 14,1 |
| Chiralità | 0% | **100%** | – | – | – | – | – | – |
| Due sigilli (Fuoco e Gufo–Aquila) | 52% | 0% | 49% | 99 / 94% | **5,3** | 62% | 48% | 16,3 |

Con il Sonno (riferimento: Sonno + Il Fuoco per ultimo; 150 partenze simulate; controllo: senza Sonno la nuova implementazione coincide con quella classica):

| variante | chi inizia vince | mosse per turno | perfetto contro orizzonte 12 / 20 | ≥4 aperti | partita decisa a | mezzi turni giocati | esperto di oggi vince |
|---|---|---|---|---|---|---|---|
| Sonno | 53% | 9,9 | 100 / 99% | 63% | 38% | 11,3 | – |
| Sonno + Il Fuoco per ultimo | 52% | 9,5 | 99 / 95% | 74% | 36% | 10,8 | 0% |
| Sonno + Anello | 55% | 9,7 | 97 / 81% | 77% | 36% | 9,8 | 0% |
| **Sonno + Anello + Fuoco per ultimo** | 54% | 8,9 | **94 / 73%** | **83%** | 33% | 9,9 | 0% |

**Lettura.** *Chiralità* è da scartare: chi gira avanti e chi gira indietro si annullano e ogni partita è patta. *Il Fuoco danza* sposta gli esiti ma non cambia nulla
di ciò che conta (il gioco resta profondo come oggi, 96%, e si decide più tardi). *Due Fuochi* dà un piccolo guadagno. *Due sigilli* costa un quarto delle scelte.
L'**Anello** è l'unica che sposta in modo netto le decisioni verso l'inizio mantenendo la profondità quasi intatta con il Sonno (chi vede 12 mezzi turni avanti perde il 92% contro il perfetto, invece del 99%) e mantenendo
equilibrio (54–55%) e durata, e sposta gli errori decisivi verso l'inizio (83–91% con ≥4 aperti), a costo di circa il 6–12% di scelte in meno rispetto al Fuoco per ultimo.
Costo di semplicità: la regola è breve («l'Aquila ha per vicina l'Orso») ma l'incollaggio tra teste non adiacenti rompe l'immagine della pila (sul tavolo servirebbe un
segno, per esempio un nastro tra Aquila e Orso) e l'Aquila si muove quando si muove l'Orso se sono incollati. Non misurata la variante in cui l'anello ferma soltanto
(senza incollare). Le partenze equilibrate andrebbero rigenerate (54–55% con quelle attuali).

### Correzione sulla colonna «perfetto contro orizzonte»
La colonna è la **percentuale di partite vinte dal giocatore perfetto** contro uno che vede solo k mezzi turni avanti (il resto a caso). **Alta = profondo** (chi vede k
mezzi turni sbaglia spesso); **bassa = corto e leggibile** (chi vede k mezzi turni gioca già come il perfetto; 50% = uguale). In alcuni paragrafi precedenti
l'avevo letta al contrario («meno calcolabile»): era sbagliato. Con orizzonti vicini ai bot (6 blocchi, Classico):

| variante | 2 | 4 | 6 | 8 | partita decisa a | mezzi turni giocati |
|---|---|---|---|---|---|---|
| Classico | 100 | 100 | 100 | 99 | 50% | 12,7 |
| Il Fuoco per ultimo | 100 | 100 | 99 | 99 | 45% | 12,4 |
| Vieta 3 | 100 | 100 | 99 | 99 | 57% | 17,9 |
| Anello | 100 | 100 | 99 | 98 | – | 10,4 |
| Anello + Fuoco per ultimo | 100 | 99 | 98 | 96 | 38% | 10,3 |
| Luna 3 | 100 | 99 | 95 | 91 | 38% | 8,5 |
| Fuoco ovunque | 100 | 98 | 92 | 84 | 27% | 7,3 |
| Zona vietata | 96 | 93 | 83 | 69 | 20% | 7,1 |

Con il Sonno (orizzonte 4 / 8 / 12; 150 partenze): Sonno 100 / 100 / 100 (decisa a 38%, 11,4 mezzi turni), Sonno + Fuoco per ultimo 100 / 100 / 99 (36%, 11,1), Sonno + Anello + Fuoco per ultimo
100 / 100 / 92 (32%, 10,1), **Sonno + Fuoco ovunque 99 / 96 / 78 (31%, 8,6)**, Sonno + Zona vietata 98 / 86 / 58 (22%, 8,4).
Conclusione: nessuna delle regole provate rende il gioco più profondo del Classico per un giocatore che calcola; tutte lo accorciano e quelle più forti (Luna, Fuoco
ovunque, Zona vietata) lo rendono più leggibile. Quello che cambiano è **quando** si decide (da metà partita al 20–38%) e **quali conoscenze servono** (quelle di oggi non
si trasferiscono: 0–10%). Se il traguardo è l'abilità di calcolo, il Classico è il più difficile da padroneggiare; se è la sensazione che le prime mosse contino, le regole sotto sono migliori.

### Fuoco ovunque e Zona vietata: «ad allinearsi con il Fuoco è l'ultima testa rimasta non allineata»
Due letture di una proposta del 27/11 (`fuocoOvunque`, `zonaVietata`). **Fuoco ovunque**: il Fuoco non è legato alla base; qualunque gruppo che arriva a guardare il Fuoco,
in qualsiasi punto della pila, si ferma e resta fermo; un gruppo che gira si ferma anche davanti al Fuoco. Il totem è finito quando tutte le teste guardano il Fuoco, e a farlo
per ultima è l'ultima testa rimasta non allineata (non necessariamente la base). **Zona vietata**: la direzione del Fuoco è vietata a *tutti* i gruppi (non ci si ferma e non
si supera) tranne alla mossa che completa il totem (Il Fuoco per ultimo esteso a tutte le teste). Con il Sonno, il dormiente resta «come se non esistesse».

| variante | chi inizia vince | patte | esiti cambiati | mosse per turno | decisa a | mezzi turni giocati | orizzonte 4 / 8 / 12 | esperto di oggi vince |
|---|---|---|---|---|---|---|---|---|
| Classico | 53% | 0% | – | 7,4 | 50% | 12,8 | 100 / 99 / 99 | – |
| Il Fuoco per ultimo | 52% | 0% | 45% | 6,6 | 45% | 12,6 | 100 / 99 / 99 | 0% |
| Fuoco ovunque | 50% | 0% | 47% | 5,2 | 27% | 7,6 | 98 / 84 / – | 6% |
| Zona vietata | 48% | 0% | 49% | **3,3** | 20% | 7,2 | 93 / 69 / – | 7% |
| Sonno | 53% | 0% | – | 10,2 | 38% | 11,4 | 100 / 100 / 100 | – |
| Sonno + Il Fuoco per ultimo | 52% | 0% | 48% | 9,5 | 36% | 11,1 | 100 / 100 / 99 | 0% |
| **Sonno + Fuoco ovunque** | 52% | 0% | 49% | **9,0** | 31% | 8,6 | 99 / 96 / 78 | 3% |
| Sonno + Zona vietata | 49% | 0% | 49% | 6,5 | 22% | 8,4 | 98 / 86 / 58 | 4% |

**Lettura.** Con il Sonno *Fuoco ovunque* toglie pochissime scelte (9,0 contro 9,5 del riferimento), tiene l'equilibrio (52%), sposta le decisioni all'inizio (la partita
si decide al 31%, con ≥4 aperti nel 94% dei casi) e rende inutili le conoscenze di oggi. Costa il 23% di durata (8,6 mezzi turni contro 11,1) e rende il gioco più leggibile
(chi vede 12 mezzi turni avanti perde il 78% invece del 99%). *Zona vietata* esagera: dimezza le scelte (3,3 nel Classico). Da giocare a mano: ogni testa che si ferma al
Fuoco diventa un punto fermo in mezzo alla pila, quindi il totem si «cristallizza» da più punti e la partita diventa un montaggio di segmenti.

### Un nuovo strato: il percorso del totem sulla base (proposta del 27/11)
Regola misurata: la base è un esagono con il Fuoco al centro; il totem parte da un buco sul bordo e deve arrivare al centro in K passi (da 1 a 6 mancanti: un passo per lato più
l'ultimo verso il centro). Una mossa è girare un gruppo (regole di oggi) **oppure** spostare tutto il totem di un passo. Il totem è finito quando tutte le teste guardano
il Fuoco **e** il totem è al centro. Due letture dello spostamento: **tempo puro** (`percorsoTempoK`: non cambia le teste) e **il Fuoco gira** (`percorsoK`: la direzione verso il Fuoco
dipende da dove sta il totem; ogni passo la ruota di 60°, quindi tutte le teste scalano di uno visto dal Fuoco; dopo 6 passi un giro completo). Classico, 6 blocchi, K = passi che mancano;
`percorsoK+fuoco` aggiunge Il Fuoco per ultimo (né una rotazione né un passo può portare la base sul Fuoco, tranne la mossa che completa le teste).

| variante | chi inizia vince | esiti cambiati | esperto di oggi vince | mosse per turno | turni con ≤2 aperti | ultimo errore decisivo con ≤2 / 3 / ≥4 aperti | decisa a | mezzi turni giocati |
|---|---|---|---|---|---|---|---|---|
| Classico | 53% | – | – | 7,4 | 34% | 7 / 45 / 48% | 52% | 13,0 |
| Tempo, K pari | 58% | **4%** | 44% | 6,4–7,8 | 40–54% | – | 45–51% | 14–18 |
| Tempo, K dispari | 57% | **61%** | 13% | 6,7–7,7 | 38–52% | – | 46–50% | 14–17 |
| Il Fuoco gira, K = 1 | 58% | 48% | 9% | 7,6 | 39% | – | 50% | 13,7 |
| Il Fuoco gira, K = 3 | 58% | 47% | 0% | 6,9 | 49% | – | 52% | 17,1 |
| Il Fuoco gira, K = 6 | 57% | 42% | 0% | 5,5 | 63% | – | 50% | 21,3 |
| Il Fuoco gira + Fuoco per ultimo, K = 2 | 56% | 47% | 0% | 6,4 | 45% | 15 / 41 / 43% | 47% | 15,0 |
| Il Fuoco gira + Fuoco per ultimo, K = 4 | 57% | 44% | 0% | 5,9 | 53% | 44 / 41 / 14% | 51% | 19,1 |
| Il Fuoco gira + Fuoco per ultimo, K = 6 | 56% | 45% | 0% | 5,1 | 61% | **81** / 14 / 4% | 51% | 21,6 |

Profondità invariata (il giocatore perfetto batte il 100% contro orizzonte 4 e 8, come il Classico). Non misurata con il Sonno (stati × 7).

**Lettura.** Come *tempo puro* il percorso è un interruttore di parità (K dispari ribalta il 61% degli esiti, K pari quasi nessuno), come il Totem smontato. Con *il Fuoco che gira*
cambia il 42–48% degli esiti per ogni K, rende inutili le conoscenze di oggi (0–9%) e aggiunge una decisione vera (spendere un passo sposta il bersaglio di tutte le teste). Ma
**peggiora il problema delle prime scelte**: i passi sono una riserva di mosse che si spende alla fine, quindi gli errori decisivi si spostano verso la fine (con K = 6 l'81%
cade con ≤2 aperti, contro 7% oggi), la fase finale occupa il 61% della partita (34% oggi), il totale si allunga fino a 21 mezzi turni e le scelte scendono a 5,1–5,5. È la stessa
dinamica di ogni risorsa «una tantum»: si tiene per ultima. Squilibrio lieve a favore di chi inizia (56–58%).
Usi possibili da misurare: il buco di partenza come **leva di bilanciamento** (K dispari o pari ribalta gli esiti: chi sceglie il buco fa da «torta»), oppure il percorso **obbligatorio**
(il totem avanza da solo ogni tot mosse: è «Il Fuoco danza», già provato senza guadagno).

### Il legame segreto (regola; non ancora misurata)
All'inizio ogni giocatore pesca in segreto una carta con un collegamento del totem (per esempio «Puma–Gufo»). Si gioca come sempre. A totem completo conta **quale collegamento si è
chiuso per ultimo**: se è quello della carta di un giocatore vince quel giocatore, anche se la mossa finale l'ha fatta l'altro; se non è di nessuno dei due, vince chi ha fatto la
mossa finale, come oggi. Fare Makoka non basta più (a volte conviene lasciare la mossa finale all'avversario) e bisogna indovinare il collegamento dell'altro senza svelare il proprio.
Costi: carte sul tavolo, un server che custodisce i segreti online, un bot che ragiona sulle carte possibili dell'avversario (informazione nascosta: il solutore esatto non basta).

### La base che sceglie la testa (proposta del 27/11) — `baseRot`, `baseRot1`, `baseSel`, `baseSel1`
La base ha sei facce verticali, una per testa. Oltre a girare un gruppo, si può **girare la base**: tutto il totem ruota in modo rigido (i legami restano) finché la testa scelta guarda
il Fuoco, e quella testa si blocca lì. Letture: `baseRot` = il Fuoco ferma solo la base come oggi; `baseSel` = il Fuoco ferma qualunque testa (Fuoco ovunque); suffisso `1` = ogni testa
si può scegliere una sola volta per partita (come i sonni). **Senza limite la partita non finisce**: ruotando la base si torna alla stessa posizione (89–97% di patte a 5 blocchi), quindi serve il limite.

6 blocchi, 150 partenze simulate; Classico come riferimento:

| variante | chi inizia vince | esiti cambiati | mosse per turno | turni con ≤2 aperti | ultimo errore decisivo con ≤2 / 3 / ≥4 aperti | decisa a | mezzi turni giocati | orizzonte 4 / 8 / 12 | esperto di oggi vince |
|---|---|---|---|---|---|---|---|---|---|
| Classico | 53% | – | 7,0 | 38% | 9 / 47 / 44% | 48% | 12,3 | 100 / 100 / 98 | – |
| Fuoco ovunque | 50% | 47% | 5,2 | 28% | 0 / 2 / 98% | 26% | 7,4 | 97 / 82 / 62 | 8% |
| Base che gira, una volta per testa (`baseRot1`) | 53% | 48% | 9,5 | 33% | 24 / 55 / 22% | 67% | 19,2 | 100 / 100 / 99 | 1% |
| **Base che sceglie + Fuoco ovunque, una volta per testa (`baseSel1`)** | 52% | 47% | **8,3** | **21%** | 6 / 21 / **73%** | 48% | **12,4** | 100 / 99 / 97 | 2% |

**Lettura.** `baseSel1` è la prima regola provata che **aumenta le scelte** (8,3 contro 7,0), tiene la profondità (100 / 99 / 97 come il Classico), non cambia la durata (12,4 mezzi turni),
tiene l'equilibrio (52%), riduce la fase finale (21% dei turni con ≤2 aperti contro 38%) e sposta gli errori decisivi verso l'inizio (73% con ≥4 aperti contro 44%). Rende inutili le
conoscenze di oggi (2%). `baseRot1` (senza il Fuoco ovunque) aggiunge scelte ma allunga la partita (19,2) e la decide più tardi (67%). Costo: ogni testa che si blocca al Fuoco
diventa un punto fermo in mezzo alla pila (come in Fuoco ovunque) e serve segnare quali facce della base sono già state usate. Non misurata con il Sonno (stati × 64: da valutare se sostituisce
il Sonno o si somma).

### La testa del Fuoco (lettura corretta della proposta «la base che sceglie», 27/11) — `facciaSola<h>`, `faccia<h>`
Le sei facce verticali della base rappresentano le teste. La faccia davanti al Fuoco indica **la sola testa che si allinea al Fuoco** (all'inizio a caso): il Fuoco non è più legato alla base ma a
quella testa, qualunque sia la sua posizione nella pila. Una sola volta per partita, da un solo giocatore e a spese di entrambi, si può girare la base di 1–5 passi per portare un'altra faccia davanti al
Fuoco; il totem ruota con la base in modo rigido (tutte le teste scalano dello stesso numero di passi rispetto al Fuoco). Vince chi allinea tutto il totem al Fuoco. Nel modello: le facce sono
disposte attorno alla base nell'ordine del totem (Orso … Aquila) e girare la base di K passi porta davanti al Fuoco la testa di indice h − K; un gruppo con la testa del Fuoco si ferma davanti al Fuoco e,
a 0, resta fermo; gli altri gruppi non vedono il Fuoco. Controllo: `facciaSola0` (testa del Fuoco = la base, senza azione) coincide con il Classico (53%, 7,0 scelte, 12,5 mezzi turni).

Medie sulle sei facce di partenza (6 blocchi, 150 partenze simulate per faccia; singole facce simili, tra 51% e 53%):

| variante | chi inizia vince | esiti cambiati | esperto di oggi vince | orizzonte 4 / 8 / 12 | mosse per turno | turni con ≤2 aperti | ≥4 aperti | decisa a | mezzi turni giocati |
|---|---|---|---|---|---|---|---|---|---|
| Classico | 53% | – | – | 100 / 100 / 98 | 7,0 | 38% | 44% | 48% | 12,3 |
| Solo la testa del Fuoco a caso (`facciaSola`) | 52% | 38% | 13% | 100 / 98 / 95 | 7,2 | 29% | 57% | 48% | 11,7 |
| **Con l'azione «ruota la base» una volta (`faccia`)** | 52% | 49% | 3% | **100 / 100 / 100** | **8,5** | 30% | 49% | 51% | 13,0 |

**Lettura.** Solo spostare il Fuoco su una testa a caso cambia il 38% degli esiti e accorcia un po' la partita (11,7), ma rende il gioco un po' meno profondo (95 a orizzonte 12). Con l'azione
unica di girare la base il gioco guadagna scelte (+21%: 8,5 contro 7,0), profondità (100 a ogni orizzonte, più del Classico), tiene l'equilibrio (52%) e la durata (13,0), riduce la fase finale
(30% dei turni con ≤2 aperti contro 38%) e rende inutili le conoscenze di oggi (3%): il Fuoco che può cambiare testa obbliga a pensare a due strutture insieme. **Non sposta le decisioni verso
l'inizio** (decisa a 51%, ≥4 aperti 49%: come il Classico). Da definire: ordine delle facce sulla base (cambia quanto ruota il totem per ogni testa), partenze equilibrate nuove (con la testa del Fuoco
già a 0 la partenza è già ancorata in un caso su sei), non misurata con il Sonno.

### Pedana + Fuoco per ultimo + Sonno (simulazione del 27/11) — `sonno+pedana<h>+fuoco`
Regola: la faccia della base davanti al Fuoco indica la testa che si allinea al Fuoco (all'inizio a caso, 6 facce di partenza); una volta per partita, da un solo giocatore, si gira la base (il totem
ruota in modo rigido e la testa del Fuoco diventa quella della nuova faccia); Fuoco per ultimo (il gruppo della testa del Fuoco non può fermarsi sul Fuoco, né la nuova testa del Fuoco trovarcisi,
tranne con la mossa che completa il totem); Sonno come nell'app. Il solutore ha circa 15 milioni di stati (6 volte il Sonno da solo), 2,5 minuti per faccia. 6 blocchi, 400 partenze come
radici, 200 simulate × 2 posti; rumore sulle percentuali di partita circa ±3–4 punti. Medie sulle 6 facce:

| variante | chi inizia vince | mosse per turno | turni con ≤2 aperti | ≥4 aperti | decisa a | mezzi turni giocati | orizzonte 4 / 8 / 12 | esperto di oggi vince |
|---|---|---|---|---|---|---|---|---|
| Sonno | 57% | 10,2 | 39% | 63% | 39% | 11,6 | 100 / 100 / 100 | – |
| Sonno + Fuoco per ultimo | 53% | 9,6 | 37% | 74% | 36% | 11,0 | 100 / 100 / 99 | 0% |
| Sonno + testa del Fuoco fissa + Fuoco per ultimo (senza girare la base) | 51,5% | 9,9 | 36% | 76% | 35% | 10,9 | 100 / 99–100 / 96–99 | 0% |
| **Sonno + pedana + Fuoco per ultimo** | **50,3%** (46–52) | **11,1** | 36% | 72% | 36,5% | 12,2 | **100 / 100 / 100** | 0% |

**Lettura.** La pedana con il Fuoco per ultimo e il Sonno tiene l'equilibrio (50%), **aumenta le scelte** (+16% rispetto a Sonno + Fuoco per ultimo, +9% rispetto al Sonno) e la profondità
(100 a ogni orizzonte), allunga un po' la partita (+11%), rende inutili le conoscenze di oggi e conserva lo spostamento delle decisioni verso l'inizio del Fuoco per ultimo (72% con ≥4 aperti
contro il 63% del Sonno). Come nel Classico, non sposta le decisioni più indietro di così (decisa a 36%). Il costo sono i 15 milioni di stati (6 volte), la grafica della pedana e il segno delle facce già usate.
La faccia 5 (Aquila) è la più sbilanciata (46%); la 0 e la 1 le più equilibrate.

### Il Fuoco per ultimo aumenta variabili e scelte?
No: le riduce un poco. Posizioni: Sonno 2,98 → 2,48 milioni (−17%); scelte per turno: Sonno 10,2 → 9,6 (−6%), Classico 7,4 → 6,6 (−11%). Quello che fa è cambiare quali conoscenze servono e spostare
gli errori decisivi verso l'inizio. Le variabili le aggiungono altre regole (pedana: ×6 stati, +9% scelte rispetto al Sonno).

### Due azioni per turno (27/11) — `due`, `unoDue`, `sonno+due`, `sonno+unoDue` (`twoActionVariant` in `dynLab.ts`)
Una mossa è la coppia di azioni dello stesso giocatore (girare un gruppo o, con il Sonno, addormentare un animale); se la prima completa il totem si vince subito. Il dormiente dorme per tutto
il turno dell'avversario (due azioni) e si sveglia alla fine; se lo si addormenta con la prima azione dorme già durante la propria seconda azione. Mai il sonno al primo turno. `due`: il primo
turno ha due azioni di un solo scatto; `unoDue`: il primo turno ha una sola azione. 6 blocchi, 300 partenze come radici, 150 simulate × 2 posti. Orizzonte espresso in **turni** (2 turni = 4 azioni):

| variante | chi inizia vince | scelte per turno (mosse composte) | turni con ≤2 aperti | ≥4 aperti | decisa a | turni giocati | orizzonte 2 / 4 / 6 turni | esperto di oggi vince |
|---|---|---|---|---|---|---|---|---|
| Classico | 49% | 7,1 | 37% | 47% | 50% | 12,1 | 100 / 100 / 99 | – |
| Classico, due azioni | **45%** | 41,7 | 27% | 99% | 37% | 5,3 (≈10,6 azioni) | 100 / 99 / 93 | 0% |
| Classico, 1 poi 2 | **13%** | 42,6 | 26% | 95% | 42% | 5,5 | 98 / 97 / 91 | 2% |
| Sonno | 52% | 10,2 | 40% | 60% | 41% | 11,4 | 100 / 100 / 100 | – |
| **Sonno, due azioni** | **47%** | **88,7** | **21%** | **99%** | 40% | 8,2 (≈16,4 azioni) | 100 / 97 / 97 | 1% |
| Sonno, 1 poi 2 | **17%** | 91,5 | 20% | 99% | 44% | 8,3 | 98 / 96 / 96 | 2% |

Le posizioni possibili non cambiano (Sonno: 2,97 milioni): crescono le scelte per turno (mosse composte, 8–9 volte), non le variabili. Il primo turno con una sola azione sbilancia fortissimo a favore del
secondo (13–17%): da scartare. A **5 blocchi** invece il secondo giocatore è già favorito anche con due azioni (39% classico, 32% con il Sonno) e la profondità cala di più (83–88% a 6 turni):
**l'effetto dipende dall'altezza**, e le conclusioni vanno tratte a 6 blocchi.

**Lettura.** Con il Sonno a 6 blocchi, due azioni per turno: equilibrio quasi pari (47%), profondità quasi intatta (97 a 4–6 turni, contro 100), conoscenze di oggi inutili (1%), fase finale dimezzata
(21% dei turni con ≤2 aperti contro 40%) e quasi tutti gli errori decisivi cadono con ≥4 aperti (99%): è il risultato più forte sulle prime scelte tra le regole provate che non tolgono scelte. La
partita dura 8,2 turni (16 azioni, +45% rispetto a 11,4 mosse). Costo: il giocatore sceglie due azioni di seguito (≈10 × 10 possibilità, molte equivalenti) e il bot cerca in uno spazio molto più
grande; con il secondo giocatore avvantaggiato a 5 blocchi, vanno rigenerate le partenze equilibrate.

### Limite di scatti per mossa: 2 o 3 (Classico, una azione per turno; 27/11) — `max2`, `max3`
6 blocchi, 300 partite simulate; prima mossa sempre di un solo scatto. Orizzonte 4 / 8 / 12:

| variante | chi inizia vince | esiti cambiati | mosse per turno | ≥4 aperti | decisa a | mezzi turni giocati | orizzonte 4 / 8 / 12 | esperto di oggi vince |
|---|---|---|---|---|---|---|---|---|
| Classico | 53% | – | 7,3 | 47% | 50% | 12,3 | 100 / 100 / 99 | – |
| Massimo 3 scatti | 57% | 49% | 7,0 | 78% | 44% | 12,1 | 100 / 98 / 96 | 0% |
| Massimo 2 scatti | 62% | 48% | 5,7 | 91% | 41% | 12,5 | 100 / 98 / 93 | 0% |

Il limite a 3 toglie quasi nessuna scelta (−4%), sposta gli errori decisivi verso l'inizio e rende inutili le conoscenze di oggi; richiede partenze riequilibrate (57%). Il limite a 2 sposta di più ma
toglie il 22% delle scelte e sbilancia (62%). Non misurato con il Sonno né con le due azioni (misura interrotta).

### Profondità (27/11): quanti mezzi turni bisogna vedere avanti per giocare come il perfetto
Misura: percentuale di partite che il giocatore perfetto vince contro uno che vede solo k mezzi turni avanti (il resto a caso); **50% = chi vede k gioca già come il perfetto**. La profondità del gioco è il
k a cui scende verso 50%. Partite simulate su 120–150 partenze × 2 posti.

| gioco | posizioni | lunghezza con gioco perfetto | contro k = 20 | k = 30 | k = 50 |
|---|---|---|---|---|---|
| Classico, 6 blocchi | 46 mila | 37 | 91% | 74% | 57% |
| Classico, 7 blocchi | 266 mila | 50 | 99% | 91% | 70% |
| **Classico, 8 blocchi** | 1,7 milioni | 66 | 99% | 98% | **88%** |
| Sonno | 3 milioni | 47 | 100% | 91% | 63% |
| Sonno + Il Fuoco per ultimo | 2,5 milioni | 39 | 95% | 80% | 57% |
| Sonno + pedana + Fuoco per ultimo | 15 milioni | 50 | 99% | 91% | 66% |
| Sonno + due azioni (k in azioni) | 3 milioni | 32 azioni | 90% | 68% | 51% |

**Lettura.** La leva che sposta la profondità è il numero di blocchi: +20–30 mezzi turni di previsione necessaria per blocco (a 6 blocchi basta vedere circa 50 mezzi turni, a 8 ne servono circa 100).
Il Sonno aggiunge un po' (da 57% a 63% a k = 50); Il Fuoco per ultimo e le due azioni la riducono (accorciano la partita); la pedana con il Sonno e il Fuoco per ultimo la riporta al livello del Sonno (66%).
Nessuna regola provata a 6 blocchi supera nettamente il Sonno da solo. Un Maestro esatto resta possibile fino a circa 15–20 milioni di stati; oltre servirebbe una ricerca limitata (il Maestro non sarebbe più perfetto).

### Il finale è una tabellina (27/11): perché più blocchi non basta
Osservazione: tutte le partite arrivano a due collegamenti aperti. Misura (`ENDG=1`): posizioni con k collegamenti aperti raggruppate per «forma» (le distanze ordinate degli spazi aperti) e quanto l'esito è deciso dalla sola forma
(purezza). 6 blocchi:

| gioco | 2 aperti: forme / posizioni | l'esito dipende solo dalle distanze? | con le risorse (Sonno) | 3 aperti: forme |
|---|---|---|---|---|
| Classico | **25** / 375 | **sì (100%)** | – | 125 |
| Classico + velocità degli animali (Orso 2 … Aquila 5, il gruppo gira come il più lento) | 25 / 375 | no (84–91%): conta quali collegamenti sono aperti, quindi **375 voci** | – | 125 / 2.500 |
| Sonno | 25 / 24.000 | no (81%) | 1.600 forme, 95,6% | 8.000 forme |
| Sonno + velocità | 25 / 24.000 | no (79%) | 1.600 forme, 90% | 8.000 forme |

Nel Classico un gruppo si muove come un'unità, quindi dei blocchi conta solo la sequenza delle distanze: **il finale con due aperti sono 25 posizioni, con tre 125, con quattro 625**. Più blocchi allungano l'apertura e non
cambiano il finale (le distanze restano 25). Il Sonno moltiplica le variabili ma le risorse una tantum si esauriscono. Per allargare il finale servono dimensioni che restano vive fino alla fine: identità delle teste (×15 con le
velocità), risorse (Sonno ×64, pedana ×12), informazione nascosta (nessuna tabella). Profondità di ricerca con le velocità: Sonno + velocità 99 / 91 / 65 contro Sonno 100 / 91 / 63 (k = 20 / 30 / 50): nessun guadagno, −12% di scelte, 56% a chi inizia.

### Gruppi lenti e staccare una testa, con il Sonno (27/11) — `sonno+lento3`, `sonno+stacca…` (`detachSleepVariant`)
Regole: **lento3**: un gruppo di tre o più teste allineate gira al massimo di 1 scatto. **Stacca**: al posto della mossa si può staccare una testa da un allineamento tra teste (ruota di 1 scatto in senso orario, da sola;
se così si allinea con l'altro vicino passa all'altro gruppo); non vale per l'allineamento della base con il Fuoco. Versioni: illimitato, una volta per partita (per tutti), una volta a testa. 6 blocchi, 120 partenze simulate × 2
posti, 300 come radici. Orizzonte 12 / 20 / 30:

| variante | stati | chi inizia vince | patte | mosse per turno | turni con ≤2 aperti | ≥4 aperti | decisa a | mezzi turni giocati | orizzonte 12 / 20 / 30 |
|---|---|---|---|---|---|---|---|---|---|
| Sonno (oggi) | 3,0 mln | 52% | 0% | 10,1 | 39% | 62% | 40% | 11,7 | 100 / 99 / 90 |
| Sonno + lento3 | 3,0 mln | 55% | 0% | 8,7 | **44%** | 65% | 34% | 12,5 | 99 / 96 / 86 |
| Sonno + stacca illimitato | 3,0 mln | – | **100%** | – | – | – | – | – | – |
| Sonno + stacca una volta per partita | 6,0 mln | 62% | 0% | 11,3 | 33% | 66% | 41% | 13,8 | 100 / 100 / 100 |
| **Sonno + stacca una volta a testa** | 11,9 mln | **49%** | 0% | **12,5** | 33% | 71% | 40% | 13,3 | 100 / 98 / 90 |
| Sonno + lento3 + stacca una volta per partita | 6,0 mln | 64% | 0% | 10,3 | 38% | 77% | 34% | 13,4 | 100 / 99 / 98 |
| Sonno + lento3 + stacca una volta a testa | 11,9 mln | 56% | 0% | 11,5 | 37% | **81%** | 32% | 14,2 | 100 / 95 / 87 |

**Lettura.** Lo stacco illimitato è inservibile: ogni partita finisce in patta (si stacca, si richiude, si stacca di nuovo). Con un limite funziona. *Una volta a testa* tiene l'equilibrio (49%), dà il +24% di scelte (12,5), mantiene
la profondità del Sonno (100 / 98 / 90), riduce la fase finale (33% invece di 39%) e sposta gli errori verso l'inizio (71%); la partita si allunga del 14%. *Una volta per partita* è più profondo (100 a k = 30) ma sbilancia (62%).
**lento3** da solo peggiora: toglie il 14% di scelte, accorcia la profondità (86 a k = 30) e *allunga* il finale (44% dei turni con ≤2 aperti): i gruppi grandi lenti rendono la chiusura una lunga rincorsa. Unito allo stacco sposta le
decisioni più all'inizio (77–81% con ≥4 aperti) ma sbilancia (56–64%). Il finale con ≤2 aperti resta il 33–38% dei turni: lo stacco è una risorsa che si tiene per ultima. Costo: 6–12 milioni di stati (2–4 volte), cioè un Maestro esatto più pesante
nel Web Worker.

### Azioni speciali sugli animali: Sonno, Rabbia, Radice, Paura, Scambio (27/11) — `special-<S|A|R|P|X>` (`specialVariant`)
Ogni azione si usa **una volta per giocatore**, al posto della mossa (mai alla prima); una sola condizione attiva alla volta; la condizione dura la sola mossa dell'avversario. **Modello semplificato** (senza il vincolo «ogni animale una volta per partita»,
per contenere gli stati): il riferimento è il Sonno nello stesso modello, non quello dell'app.
- **S Sonno**: l'animale non esiste (come nell'app).
- **A Rabbia**: l'animale arrabbiato non può chiudere nessun collegamento che lo riguardi; se all'attivazione è allineato con un vicino si stacca di 1 scatto.
- **R Radice**: l'animale è inchiodato: il suo gruppo non può ruotare, ma gli altri possono allinearsi con lui.
- **P Paura**: l'animale ruota subito di 3 scatti, da solo (azione istantanea).
- **X Scambio**: due animali vicini si scambiano la direzione (azione istantanea).

5 blocchi (125 partenze… 300 radici, 150 simulate × 2 posti); orizzonte 12 / 20 / 30; «forme del finale» = posizioni distinte con due aperti includendo le risorse:

| azioni | stati | chi inizia vince | scelte per turno | orizzonte 12 / 20 / 30 | turni con ≤2 aperti | mezzi turni giocati | forme del finale (2 aperti) |
|---|---|---|---|---|---|---|---|
| Sonno | 109 mila | 56% | 9,2 | 97 / 91 / 69 | 49% | 9,3 | 350 |
| Sonno + Rabbia | 679 mila | 50% | 11,5 | 99 / 97 / **87** | 40% | 12,4 | 2.400 |
| Rabbia da sola | 92 mila | 51% | 9,4 | 98 / 90 / 70 | 42% | 9,9 | 350 |
| Sonno + Radice | 746 mila | 56% | 11,6 | 97 / 90 / 71 | 40% | 11,0 | 2.400 |
| Sonno + Paura | 435 mila | 56% | 12,1 | 98 / 93 / 75 | 39% | 11,8 | 1.400 |
| Sonno + Scambio | 435 mila | 56% | 10,9 | 98 / 93 / 76 | 39% | 12,0 | 1.400 |
| Sonno + Rabbia + Radice | 4,0 mln | 51% | 13,5 | 99 / 97 / 85 | **31%** | 13,9 | 13.600 |
| **Sonno + Rabbia + Paura** | 2,7 mln | 50% | **14,0** | 99 / 99 / **90** | 33% | 15,1 | 9.600 |
| **Sonno + Rabbia + Scambio** | 2,7 mln | 50% | 13,0 | 99 / 98 / **90** | 33% | 14,7 | 9.600 |

6 blocchi: Sonno semplificato 0,74 mln di stati, 49% a chi inizia, 10,7 scelte, 99 / 97 / 83, 40% finale, 10,6 mezzi turni; **Sonno + Rabbia** 4,7 mln di stati, 56%, 13,1 scelte (+22%), 100 / 100 / 97, 32% finale, 13,6 mezzi turni.

**Lettura.** La Rabbia è l'azione che alza la profondità (+14–18 punti a k = 30) e le scelte (+22–25%), tiene l'equilibrio a 5 blocchi (56% a 6: da riequilibrare), riduce il finale e allunga la partita di un quarto/un terzo. La Radice (blocca) alza
scelte e stati ma non la profondità. Come terza azione, quelle che **cambiano la struttura dei collegamenti** (Paura, Scambio) alzano la profondità a 90 a k = 30 con meno stati della Radice (2,7 contro 4,0 milioni); con tre azioni il finale con due aperti passa da
350 a 9.600–13.600 posizioni (non memorizzabile). La Paura dà qualche scelta in più dello Scambio (14,0 contro 13,0). Da fare: la versione con il vincolo «ogni animale una volta» e il controllo a 6 blocchi con tre azioni (stati stimati: decine di milioni).

### Paura che toglie l'animale (27/11) — `fear-<S|A|F>` (`fearVariant`)
**F Paura**: al posto della mossa si impaurisce un animale; tutto resta invariato durante la mossa dell'avversario; all'inizio del turno successivo di chi l'ha giocata l'animale viene **tolto dal totem per sempre**: le teste
sopra scendono, i vicini diventano adiacenti (e si incollano se uguali), la base può cambiare. Se togliendolo il totem è tutto allineato vince chi ha giocato la Paura. Una volta per giocatore; una sola condizione attiva
alla volta. Controllo: `fear-S` coincide con `special-S` (108.836 stati, 56%, 97 / 91 / 69). 5 blocchi, modello semplificato (senza «ogni animale una volta»):

| azioni | stati | chi inizia vince | scelte per turno | orizzonte 12 / 20 / 30 | turni con ≤2 aperti | mezzi turni giocati | forme del finale (2 aperti) |
|---|---|---|---|---|---|---|---|
| Sonno | 109 mila | 56% | 9,2 | 97 / 91 / 69 | 49% | 9,3 | 350 |
| Sonno + Rabbia + Paura (ruota di 3) | 2,7 mln | 50% | 14,0 | 99 / 99 / **90** | 33% | 15,1 | 9.600 |
| Paura che toglie, da sola | 88 mila | 50% | 10,3 | 94 / 78 / 65 | 27% | 12,2 | 770 |
| Sonno + Paura che toglie | 545 mila | 46% | 12,0 | 96 / 90 / 71 | 29% | 11,3 | 5.350 |
| **Sonno + Rabbia + Paura che toglie** | 2,8 mln | 47% | 13,3 | 98 / 96 / 83 | **21%** | 12,7 | **29.904** |

**Lettura.** La Paura che toglie è la regola più forte contro il finale meccanico: con Sonno + Rabbia solo il 21% dei turni ha ≤2 aperti (49% con il solo Sonno) e le posizioni distinte del finale con due aperti salgono a quasi 30 mila
(contro 350). Non è però la più profonda in termini di ricerca: togliere un animale accorcia il totem, quindi la profondità (83 a k = 30) resta sotto quella della Paura che ruota di 3 (90). Sbilancia un po' a favore di chi muove per secondo
(46–47%), da compensare con le partenze. Il totem in partita ha lunghezze diverse (5, 4 o 3 teste), e il Maestro esatto cresce (2,8 mln a 5 blocchi; a 6 blocchi decine di milioni).

**A 6 blocchi** (`fear-SF`, 4,3 milioni di stati; 150 radici, 100 simulate × 2; riferimento: Sonno semplificato a 6 blocchi, 0,74 mln, 49%, 10,7 scelte, 99 / 97 / 83, 40% di turni con ≤2 aperti, 10,6 mezzi turni):
**Sonno + Paura che toglie**: 51% a chi inizia, 13,5 scelte (+26%), 100 / 98 / 84, **23% di turni con ≤2 aperti**, 11,6 mezzi turni, 8.620 forme del finale con due aperti, esperto di oggi 0%. Il confronto con Sonno + Rabbia a 6 blocchi (4,7 mln, 56%, 13,1 scelte, 100 / 100 / 97, 32%, 13,6)
dice che la Paura che toglie spezza di più il finale (23% contro 32%) ma è meno profonda (84 contro 97 a k = 30). **Sonno + Rabbia + Paura che toglie a 6 blocchi non è calcolabile con il solutore del laboratorio**: supera i 16,7 milioni di stati (limite della mappa), cioè oltre
quello che un Maestro esatto potrebbe tenere in memoria nel browser; servirebbe una ricerca limitata (Maestro non perfetto).

### 7 blocchi con le azioni speciali (27/11) — Classico, `special-S`, `special-A`, `fear-F`
Orizzonte 20 / 30 / 50, 120 radici, 80 simulate × 2. `special-SA` a 7 blocchi **non si è chiuso in 25 minuti** (decine di milioni di stati): non calcolato.

| gioco, 7 blocchi | stati | chi inizia vince | scelte per turno | orizzonte 20 / 30 / 50 | turni con ≤2 aperti | decisa a | mezzi turni giocati |
|---|---|---|---|---|---|---|---|
| Classico | 277 mila | 55% | 8,2 | 99 / 93 / 69 | 32% | 55% | 14,4 |
| Sonno (semplificato) | 5,0 mln | 55% | 12,0 | 100 / 97 / **77** | 32% | 42% | 13,0 |
| Rabbia da sola | 4,1 mln | 65% | 12,5 | 100 / 97 / 73 | 30% | 38% | 12,5 |
| Paura che toglie, da sola | 5,0 mln | 54% | 13,2 | 98 / 91 / 71 | **22%** | 42% | 12,1 |

A 6 blocchi il Classico dà 91 / 74 / 57 (stessi orizzonti): il settimo blocco porta il Classico a 69 a k = 50 e il Sonno a 77.

### Quanti usi e quanti tipi: la profondità viene dagli usi, non dai tipi (5 blocchi, modello semplificato)
| azioni per giocatore | usi totali | stati | chi inizia vince | scelte | orizzonte 12 / 20 / 30 | turni con ≤2 aperti | forme del finale |
|---|---|---|---|---|---|---|---|
| Sonno (1 uso) | 2 | 109 mila | 56% | 9,2 | 97 / 91 / 69 | 49% | 350 |
| Una sola azione a scelta tra Sonno e Rabbia | 2 | 170 mila | 49% | 12,1 | 96 / 89 / 71 | 44% | 600 |
| Una sola azione a scelta tra Sonno, Rabbia e Paura | 2 | 170 mila | 49% | **15,3** | 97 / 89 / 70 | 43% | 600 |
| Potere fisso per animale (una azione a testa) | 2 | 87 mila | 46% | 9,6 | 97 / 90 / 73 | 43% | 300 |
| Due sonni a testa | 4 | 591 mila | 51% | 11,5 | 99 / 94 / 76 | 43% | 1.900 |
| **Due rabbie a testa** | 4 | 490 mila | 49% | 11,6 | 99 / 96 / 82 | **34%** | 1.900 |
| Sonno + Rabbia | 4 | 679 mila | 50% | 11,5 | 99 / 97 / **87** | 40% | 2.400 |
| Due sonni + una rabbia a testa | 6 | 3,3 mln | 47% | 13,2 | 99 / 99 / 84 | 35% | 11.600 |
| Sonno + Rabbia + Paura | 6 | 2,7 mln | 50% | 14,0 | 99 / 99 / 90 | 33% | 9.600 |

**Lettura.** Con un solo uso a testa la profondità resta quella del Sonno (70–73 contro 69) anche se si scelgono più tipi: le scelte salgono (fino a 15,3) ma il finale resta una tabellina piccola. Servono **due usi a testa**: Sonno + Rabbia dà 87;
due rabbie dal solo concetto dà 82 con il finale più spezzato (34%) e la partita più lunga (13,1); un terzo uso aggiunge solo 3 punti (84–90) e quadruplica gli stati. Sei usi sono troppi (la profondità non cresce in proporzione e la regola diventa confusa).

### Una sola azione per animale, da chiunque (27/11) — `animale-S`, `animale-A`, `animale-SA`, `animale-SAP`
Ogni animale può essere bersaglio di una sola azione speciale per partita, di qualunque tipo e da qualunque giocatore; nessun limite per giocatore. 5 blocchi, modello semplificato:

| azioni | chi inizia vince (chi inizia non può usare azioni al primo turno) | chi inizia vince se può usarle anche alla prima mossa | orizzonte 12 / 20 / 30 | mezzi turni giocati |
|---|---|---|---|---|
| Sonno | **36%** | 84% | 100 / 100 / 100 | 20,9 |
| Rabbia | **19%** | 93% | 100 / 100 / 100 | 26,1 |
| Sonno o Rabbia | **8%** | 99% | 99 / 99 / 99 | 23,2 |
| Sonno, Rabbia o Paura | **0%** | 99% | 99 / 99 / 98 | 21,8 |

6 blocchi (150 radici, 80 simulate × 2): animale-Sonno 11,9 mln di stati, 33% a chi inizia; animale-Rabbia 9,9 mln, 7%; animale-Sonno o Rabbia non calcolabile per memoria.

**Causa dello squilibrio** (verificata): **chi può usare per primo la riserva condivisa vince.** Una prova pulita (azione che consuma un animale e non fa nulla, con 2, 3, 4 o 5 usi) dà 51–54% a chi inizia, come il Classico: la parità delle mosse di tempo non c'entra.
Con gli effetti veri il vantaggio è dell'altro: chi inizia deve fare una rotazione di un solo scatto, quindi il secondo ha la prima occasione di scegliere l'animale e l'effetto; se è il primo a poterlo fare, vince l'84–99%.
Il Sonno dell'app (uno a testa) non ha il problema perché ogni giocatore ha il proprio uso. Per tenere «ogni animale una volta» serve un limite per giocatore (per esempio al massimo 2 usi a testa), oppure nessuna azione speciale finché entrambi non hanno mosso lo stesso numero di volte,
oppure animali assegnati ai giocatori. Profondità e partite lunghe (21–26 mezzi turni) sono la parte buona della regola; l'equilibrio va ricostruito.

### Scegliere l'effetto dopo aver visto il totem (27/11) — `scelta-XY`, `META=1`
Ognuno sceglie uno dei tre effetti (S Sonno, A Rabbia, F Paura che toglie) dopo aver visto il totem, monouso. Per ogni partenza ho calcolato l'esito delle 9 combinazioni (5 blocchi, 300 partenze). Chi inizia vince (riga = scelta di chi inizia, colonna = dell'altro):

| | l'altro S | l'altro A | l'altro F |
|---|---|---|---|
| chi inizia S | 56% | 5% | 0% |
| chi inizia A | 95% | 51% | 2% |
| chi inizia F | 100% | 99% | 50% |

La Paura che toglie domina (batte il Sonno e la Rabbia quasi sempre): scelte segrete, in sequenza o a ruoli invertiti valgono tutte 50% e **in tutte le partenze c'è un equilibrio in strategie pure (F contro F)**: la scelta cambia l'esito (100% delle partenze) ma non richiede di leggere il totem.
Per renderla una scelta vera servono effetti bilanciati tra loro (come sasso-carta-forbici) o una Paura ridimensionata.

### Effetti monouso per giocatore con un solo effetto per animale (5 blocchi) — `mask-SA`, `mask-SAP`, `fearmask-SF`, `fearmask-SAF`
Ogni giocatore ha ogni effetto una volta; ogni animale riceve un solo effetto per partita (da chiunque). Equilibrio 46–55%, profondità più alta che senza il tetto per animale (Sonno + Rabbia: 93 contro 87 a k = 30). Tabelle di confronto in `docs/sintesi-profondita.md`.

### Inseguimento come azione animale (28/11) — `mask-SI`, `mask-AI`, `mask-SAI` (`specialVariant`, tipo `I`)
Regola misurata: monouso per giocatore, al posto della mossa; il primo animale ruota di almeno 1 con le regole normali (si ferma agli allineamenti); poi un altro animale (il suo gruppo) gira in avanti fino ad avere la **stessa direzione del primo, saltando gli allineamenti**.
Il primo animale riceve un effetto (ogni animale un solo effetto per partita). 5 blocchi, modello semplificato, ogni effetto una volta per giocatore:

| azioni | stati | chi inizia vince | scelte per turno | orizzonte 12 / 20 / 30 | turni con ≤2 aperti | mezzi turni giocati | forme del finale |
|---|---|---|---|---|---|---|---|
| Sonno + Rabbia | 3,4 mln | 55% | 10,3 | 100 / 99 / 93 | 40% | 12,9 | 11.900 |
| Sonno + Inseguimento | 2,3 mln | 43% | 23,8 | 96 / 87 / 76 | 26% | 8,5 | 7.525 |
| Rabbia + Inseguimento | 2,0 mln | 46% | 22,5 | 96 / 88 / 70 | 26% | 8,8 | 7.525 |
| **Sonno + Rabbia + Inseguimento** | 12,3 mln | 49% | **16,7** | 97 / 96 / 91 | 34% | 12,7 | **43.050** |

**Lettura.** L'Inseguimento moltiplica le scelte (una azione vale una rotazione più un inseguitore: 17–24 mosse per turno) e accorcia la partita quando sostituisce Sonno o Rabbia (8,5 mezzi turni, profondità più bassa: 76 e 70 a k = 30, equilibrio a favore del secondo). Come terza azione tiene l'equilibrio (49%) e la durata (12,7), porta le forme del finale da 11.900 a 43.050 e
riduce la fase finale (34% invece di 40%), ma **non aggiunge profondità** (91 contro 93): è un'azione di varietà e di tempo, non di profondità.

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

### Inseguimento con la regola dell'autore (29/11/2026) — `mask-SAI`, `mask-SI` con `INSEG2=1` (`scripts/lab/dynLab.ts`)
Regola: effetto monouso per giocatore, al posto della mossa (mai alla prima), un solo effetto alla volta (nessuno dorme o è arrabbiato). Due rotazioni complete con le regole normali su due teste diverse: **prima l'inseguitore** (la testa su cui si accende l'effetto: è l'unica che riceve l'effetto), **poi l'inseguito** (un'altra testa, fuori dal gruppo dell'inseguitore dopo la sua mossa). Nessuna delle due può dormire; ognuna può chiudere il totem. Modello semplificato come le altre righe (ogni effetto una volta per giocatore, ogni animale un solo effetto). **4 teste** (a 5 la versione con tre effetti esaurisce la memoria della macchina, anche con 7 GB), 1000 partenze valide, 334 partite simulate × 2.

| azioni | stati | chi inizia vince | mezzi turni (perfetto) | perfetto contro orizzonte 12 / 20 | mosse per turno | mezzi turni con ≤2 aperti | ultimo errore decisivo con ≤2 / 3 / ≥4 aperti | partita decisa a | mezzi turni giocati |
|---|---|---|---|---|---|---|---|---|---|
| Sonno + Rabbia (il gioco) | 276 mila | 46% | 36,3 | 100 / 97 | 8,6 | 46% | 26% / 51% / 23% | 38% | 12,4 |
| **Sonno + Rabbia + Inseguimento** | 783 mila | 40% | 33,6 | 97 / 92 | 18,2 | 42% | 17% / 57% / 26% | 44% | 11,7 |
| Sonno + Inseguimento (al posto della Rabbia) | 190 mila | 41% | 24,2 | 91 / 77 | 31,8 | 34% | 2% / 58% / 40% | 40% | 7,6 |

Lettura: l'esperto delle regole vecchie vince solo il 3% (la conoscenza non si trasferisce). Come terzo effetto sposta un po' le decisioni dal finale (l'ultimo errore decisivo a ≤2 aperti scende dal 26% al 17%, a 3 aperti sale dal 51% al 57%) e li fa decidere più tardi (44% contro 38%), ma i mezzi turni con ≤2 aperti calano solo da 46% a 42%: un uso a testa non basta a spostare il finale a tre aperti. Costo: scelte per turno più che doppie (18,2), profondità un po' più bassa (97 / 92), secondo giocatore avvantaggiato (40%), partenze da ricalcolare. Al posto della Rabbia sposta molto di più (≤2 aperti 34%, errori decisivi a ≤2 quasi spariti) ma accorcia la partita a 24 mezzi turni perfetti (7,6 giocati), la profondità crolla (91 / 77) e le scelte arrivano a 31,8: troppo.

#### Varianti dell'Inseguimento che aprono collegamenti (29/11/2026, 4 teste, Sonno + Rabbia + Inseguimento; `INSEG2=b|c|d`)
Idea: le mosse normali possono solo chiudere collegamenti, quindi il conto alla rovescia scende sempre verso i due aperti; un effetto che **riapre** collegamenti lo contrasta direttamente. L'inseguitore gira come nella regola dell'autore; l'**inseguito scappa**: ruota da solo (si stacca dal suo gruppo e dal Fuoco) e **non può chiudere nessun collegamento**. **b** = scappa di 1 scatto; **c** = di 1–5 scatti; **d** = come c ma solo se è allineato (con un vicino o con il Fuoco).

| azioni | chi inizia vince | mezzi turni (perfetto) | perfetto contro orizzonte 12 / 20 | mosse per turno | mezzi turni con ≤2 aperti | ultimo errore decisivo a ≤2 / 3 / ≥4 aperti | partita decisa a | mezzi turni giocati |
|---|---|---|---|---|---|---|---|---|
| Sonno + Rabbia (il gioco) | 46% | 36,3 | 100 / 97 | 8,6 | 46% | 26 / 51 / 23% | 38% | 12,4 |
| + Inseguimento (regola base) | 40% | 33,6 | 97 / 92 | 18,2 | 42% | 17 / 57 / 26% | 44% | 11,7 |
| + Inseguimento **b** (scappa 1 scatto) | 46% | **51,6** | 100 / 99 | 11,3 | 41% | 22 / 55 / 22% | 49% | 14,7 |
| + Inseguimento **c** (scappa 1–5) | 46% | 35,4 | 100 / 97 | 19,9 | 40% | 19 / 56 / 26% | 52% | 14,7 |
| + Inseguimento **d** (scappa 1–5, se allineato) | 45% | 35,8 | 100 / 99 | 12,8 | **36%** | **14** / 53 / 33% | 48% | 15,7 |

Lettura: tutte e tre le varianti tengono l'equilibrio (45–46%) e la profondità, cosa che la regola base non faceva, e allungano la partita giocata (14,7–15,7 mezzi turni contro 12,4). **d** è la più vicina all'obiettivo: i mezzi turni con ≤2 aperti scendono da 46% a 36%, l'ultimo errore decisivo a ≤2 aperti si dimezza (26% → 14%) e le decisioni si spostano a ≥4 aperti (23% → 33%), con meno scelte di **c** (12,8 contro 19,9). **b** è la più leggera (11,3 scelte) e allunga di più la partita perfetta (51,6), ma sposta meno il finale. Resta il limite: con un solo uso a testa il finale a due aperti non sparisce (36%).

#### Inseguimento sempre disponibile, senza effetto (29/11/2026, 4 teste, Sonno + Rabbia come ora; `STANDING=K|S5`, `STANDING_MIN`)
Non è più un effetto monouso: è una mossa sempre possibile a condizione. **K** = più gruppi **non allineati con la stessa direzione** (anche più di 2) ruotano insieme dello stesso numero di scatti. **S5** = due rotazioni normali su due gruppi diversi (prima l'inseguitore, poi l'inseguito) purché la **somma degli scatti sia almeno 5** (varianti con soglia 4, 6 e 7).

| azioni | chi inizia vince | mezzi turni (perfetto) | perfetto contro orizzonte 12 / 20 | mosse per turno | mezzi turni con ≤2 aperti | ultimo errore decisivo a ≤2 / 3 / ≥4 aperti | partita decisa a | mezzi turni giocati |
|---|---|---|---|---|---|---|---|---|
| Sonno + Rabbia (il gioco) | 46% | 36,3 | 100 / 97 | 8,6 | 46% | 26 / 51 / 23% | 38% | 12,4 |
| + K (stessa direzione) | 43% | 33,8 | 100 / 97 | 9,0 | 48% | 28 / 48 / 24% | 36% | 12,1 |
| + S, somma ≥ 7 | 37% | 25,3 | 98 / 91 | 10,4 | 43% | 19 / 55 / 25% | 36% | 10,6 |
| + S, somma ≥ 6 | 33% | 24,2 | 97 / 84 | 12,8 | 40% | 13 / 60 / 28% | 35% | 9,5 |
| + S, somma ≥ 5 | 27% | 19,0 | 94 / 66 | 18,0 | 29% | 3 / 70 / 27% | 38% | 9,3 |
| + S, somma ≥ 4 | 22% | 25,7 | 94 / 87 | 24,1 | 24% | 0 / 76 / 24% | 43% | 9,2 |

Lettura: **K non cambia nulla** (anzi il finale a ≤2 aperti sale al 48%): ruotare insieme gruppi separati con la stessa direzione fa le stesse cose delle mosse normali. **S sposta davvero il finale**: più bassa è la soglia, meno tempo a ≤2 aperti (da 46% a 24%) e gli errori decisivi si spostano a 3 aperti (fino al 76%): è l'obiettivo. Il prezzo: partita più corta (24–25 mezzi turni perfetti contro 36), profondità che cala (84–91 a orizzonte 20, 66 con soglia 5), scelte per turno da 10 a 24, e il secondo giocatore avvantaggiato con gioco perfetto (22–37%; le partenze si possono riequilibrare scegliendole dalle tabelle come già si fa).

#### Inseguimento con condizione visiva, sempre disponibile (29/11/2026, 4 teste, Sonno + Rabbia come ora; `STANDING=V|C`, `CHASE_D`, `CHASE_FREE`, `CHASE_NET`)
Condizione visiva = la distanza tra i volti (in rotazioni di 60°) di due teste: 1, 2, 3 oppure 1 o 3. Nessun conto di scatti.

| variante | chi inizia vince | patte | mezzi turni (perfetto) | mezzi turni con ≤2 aperti | ultimo errore decisivo a ≤2 / 3 / ≥4 aperti |
|---|---|---|---|---|---|
| Sonno + Rabbia (il gioco) | 46% | 0% | 36,3 | 46% | 26 / 51 / 23% |
| **C**: A insegue B (volti a distanza 1, 3 o 1–3), B scappa libera di 1–5 scatti | 0% | 96–100% | — | — | — |
| **C2**: come C, ma B si ferma al primo allineamento | 0% | 91–100% | — | — | — |
| **C3**: come C, ma la mossa doppia deve chiudere più collegamenti di prima (distanza 1 / 3 / 1–3 / qualsiasi) | 42 / 42 / 38 / 29% | 0% | 35,1 / 33,7 / 33,3 / 28,0 | **52 / 49 / 52 / 59%** | 34 / 33 / 34 / 41 % a ≤2 |
| **V**: due rotazioni normali se i volti sono a distanza 1 / 2 / 3 / 1–3 | 36 / 32 / 33 / 29% | 0% | 35,9 / 30,3 / 29,3 / 26,6 | 49 / 48 / 46 / 49% | 31 / 31 / 23 / 25 % a ≤2 |

Lettura: con una mossa sempre disponibile e senza costo, **o il gioco non finisce più** (se l'inseguito può riaprire collegamenti: con gioco perfetto nessuno perde, patta) **o la mossa accelera il finale** (se deve far avanzare il totem, il finale a ≤2 aperti sale). Le condizioni sulle facce, con due rotazioni normali, non spostano nulla (46–49% contro 46%) e sbilanciano a favore del secondo. Funzionava solo la soglia sul **numero di scatti** (somma ≥ 5 o 6), che però è un conto.

**Inseguimento `d` come effetto al posto di uno dei due** (INSEG2=d, l'inseguito si stacca e scappa di 1–5 scatti senza chiudere collegamenti, solo se è allineato):

| azioni | chi inizia vince | mezzi turni (perfetto) | perfetto contro orizzonte 12 / 20 | mosse per turno | mezzi turni con ≤2 aperti | ultimo errore decisivo a ≤2 / 3 / ≥4 aperti | partita decisa a | mezzi turni giocati |
|---|---|---|---|---|---|---|---|---|
| Sonno + Rabbia (il gioco) | 46% | 36,3 | 100 / 97 | 8,6 | 46% | 26 / 51 / 23% | 38% | 12,4 |
| **Sonno + Inseguimento d** (al posto della Rabbia) | 44% | 35,1 | 100 / 97 | 13,8 | 41% | 18 / 50 / 32% | 43% | 13,3 |
| Rabbia + Inseguimento d (al posto del Sonno) | 47% | 31,5 | 100 / 96 | 14,3 | 38% | 16 / 46 / 38% | 39% | 12,4 |
| Sonno + Rabbia + Inseguimento d (tre effetti) | 45% | 35,8 | 100 / 99 | 12,8 | 36% | 14 / 53 / 33% | 48% | 15,7 |

Con la regola `d` l'Inseguimento al posto della Rabbia tiene equilibrio, lunghezza e profondità del gioco attuale (a differenza della regola base, che li rovinava), con due soli effetti; sposta il finale meno dei tre effetti (≤2 aperti 41% contro 36%).

#### Budget di scatti per turno (29/11/2026, 4 teste, Sonno + Rabbia come ora; `STANDING=B`, `BUDGET`, `HEADS`, `EXACT`)
Oltre alla mossa normale (un gruppo), si possono muovere due (o tre) gruppi diversi nello stesso turno, ognuno con la sua rotazione normale (senza oltrepassare allineamenti), purché la somma degli scatti sia al più il budget (o esattamente il budget con `EXACT=1`).

| budget | chi inizia vince | mezzi turni (perfetto) | perfetto contro orizzonte 12 / 20 | mosse per turno | mezzi turni con ≤2 aperti | ultimo errore decisivo a ≤2 / 3 / ≥4 aperti | mezzi turni giocati |
|---|---|---|---|---|---|---|---|
| Sonno + Rabbia (il gioco) | 46% | 36,3 | 100 / 97 | 8,6 | 46% | 26 / 51 / 23% | 12,4 |
| ≤ 5 scatti, due teste | 17% | 17,1 | 90 / 56 | 24,9 | 42% | 16 / 58 / 26% | 8,9 |
| ≤ 6 scatti, due teste | 18% | 19,5 | 90 / 67 | 28,5 | 31% | 12 / 65 / 22% | 8,9 |
| esattamente 6, due teste | 36% | 26,1 | 99 / 86 | 10,9 | 46% | 23 / 52 / 25% | 10,5 |
| ≤ 6 scatti, fino a tre teste | 10% | 14,4 | 79 / 55 | 42,5 | 37% | 12 / 55 / 33% | 6,9 |

Lettura: il budget «al più» sposta il finale solo con 6 scatti (31% a ≤2 aperti), ma dimezza la partita (17–19 mezzi turni perfetti, 8,9 giocati), la profondità crolla (90 / 56–67), le scelte per turno sono 25–28 (42 con tre teste) e il secondo giocatore vince con gioco perfetto l'82–90% delle partenze. «Esattamente 6» è più leggero (10,9 scelte) ma non sposta il finale (46%). Non consigliato: ogni regola che dà più azioni per turno accelera il conto alla rovescia.

#### Passi unitari, due direzioni, un solo allineamento (30/11/2026, 4 teste, Sonno + Rabbia come ora; `STANDING=U|D|A1`)
| variante | chi inizia vince | patte | mezzi turni (perfetto) | perfetto contro orizzonte 12 / 20 | mosse per turno | mezzi turni con ≤2 aperti | ultimo errore decisivo a ≤2 / 3 / ≥4 aperti | mezzi turni giocati |
|---|---|---|---|---|---|---|---|---|
| Sonno + Rabbia (il gioco) | 46% | 0% | 36,3 | 100 / 97 | 8,6 | 46% | 26 / 51 / 23% | 12,4 |
| **U1**: un gruppo, un solo scatto | 66% | 0% | 56,7 | 100 / 100 | 3,9 | 45% | 20 / 54 / 27% | 21,1 |
| **U12**: uno o due gruppi, uno scatto ciascuno | 50% | 0% | 34,2 | 100 / 99 | 6,5 | 50% | 33 / 48 / 19% | 18,9 |
| **H12**: una o due teste singole (si staccano), uno scatto | 0% | **100%** | — | — | — | — | — | — |
| **D**: rotazione in entrambe le direzioni | 0% | **100%** | — | — | — | — | — | — |
| **A1 opzionale**: primo turno una testa; dal secondo si possono muovere due gruppi ma al più uno si allinea | 93% | 0% | 19,5 | 97 / 68 | 18,9 | 47% | 22 / 56 / 22% | 9,8 |
| **A1 obbligatoria**: dal secondo turno si devono muovere due gruppi | 76% | 0% | 15,0 | 84 / 51 | 15,8 | 46% | 15 / 59 / 27% | 9,1 |

Lettura: i **passi di uno scatto** allungano molto la partita (19–21 mezzi turni giocati) e riducono le scelte (4–6 per turno) ma non toccano il finale a due aperti (45–50%). Le teste singole e le due direzioni permettono di tornare indietro: con gioco perfetto nessuno perde (**patta nel 100%**). Con **un solo allineamento per turno** il finale non si sposta (46–47%) e la partita si accorcia (9–10 mezzi turni giocati), la profondità crolla (68 / 51) e il primo giocatore domina (93% / 76%; l'asimmetria viene dal fatto che chi inizia arriva per primo ai turni con due teste). Conclusione di questa serie: nessuna regola con più azioni per turno sposta il finale senza accorciare la partita; le regole che permettono di tornare indietro non finiscono.

#### Inseguimento come inteso dall'autore: due teste a scelta, rotazioni libere, inseguito sopra (30/11/2026, 4 teste, Sonno + Rabbia + Inseguimento; `INSEG2=f`)
Regola: l'inseguitore (la testa su cui si accende l'effetto, che è l'unica a riceverlo) e un inseguito **tra le teste che gli stanno sopra** ruotano **da soli** di 1–5 scatti ciascuna, a piacere: possono staccare allineamenti e crearne di nuovi, anche chiudere il totem. Se l'inseguitore è in cima ruota solo lui. Monouso per giocatore, mai alla prima mossa, un effetto alla volta (la rotazione è libera ma l'effetto si usa una volta: la partita finisce).

| azioni | chi inizia vince | mezzi turni (perfetto) | perfetto contro orizzonte 12 / 20 | mosse per turno | mezzi turni con ≤2 aperti | ultimo errore decisivo a ≤2 / 3 / ≥4 aperti | partita decisa a | mezzi turni giocati |
|---|---|---|---|---|---|---|---|---|
| Sonno + Rabbia (il gioco di prima) | 46% | 36,3 | 100 / 97 | 8,6 | 46% | 26 / 51 / 23% | 38% | 12,4 |
| + Inseguimento «doppio allineamento» con gerarchia (prima implementazione) | 39% | 32,7 | 97 / 92 | 10,0 | 40% | 17 / 52 / 31% | 40% | 12,3 |
| **+ Inseguimento come inteso (rotazioni libere)** | **44%** | **33,1** | **100 / 100** | 29,0 | **38%** | 17 / 60 / 23% | **52%** | **14,9** |

Lettura: equilibrio e profondità intatti, partita più lunga (14,9 mezzi turni giocati) e decisa più tardi (52%), tempo a due aperti più basso (38%), con l'ultimo errore decisivo che si sposta a tre aperti (60%). Costo: 29 mosse per turno in media nello spazio di ricerca (molte equivalenti), che per chi gioca si riducono a tre scelte guidate dall'interfaccia (testa che insegue, testa inseguita, scatti di ciascuna). Per i bot il solutore è molto più pesante: tabelle delle partenze e taratura da rifare.
