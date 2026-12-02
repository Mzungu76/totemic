---
title: "VALUTAZIONE INDIPENDENTE DEL GIOCO – RAPPORTO CONCLUSIVO"
subtitle: "Makoka (TOTEM), modalità «Tre giri»: Tre Lune e Scintilla"
date: "2 dicembre 2026"
lang: it
---

# VALUTAZIONE INDIPENDENTE DEL GIOCO – RAPPORTO CONCLUSIVO

**Gioco valutato:** Makoka (nel codice «TOTEM», «Nim a incastro»), modalità «Tre giri» nelle varianti Tre Lune (al meglio di tre giri) e Scintilla (un giro), da 4 a 6 teste.\
**Versione:** repository `mzungu76/totemic`, commit `616d59d` (PR #59, 2 dicembre 2026), `package.json` versione 0.1.0.\
**Data dell'analisi:** 2 dicembre 2026.\
**Materiale di base:** rapporto tecnico `01-analisi-scientifica.html` (stessa cartella), dati grezzi in `dati/`, fonti esterne in `fonti.md`.

## Come leggere questo rapporto

Ogni affermazione importante porta un'etichetta che dice da dove viene:

| Etichetta | Significato |
|---|---|
| **[ESATTO]** | Calcolato con un solutore che esplora tutte le partite possibili. Non è una stima: è vero per quella configurazione. |
| **[SIM]** | Misurato con partite simulate tra programmi; vale con il margine d'errore indicato e per quel tipo di giocatore artificiale. |
| **[CODICE]** | Letto nel codice sorgente del gioco. |
| **[FONTE]** | Informazione esterna, con riferimento in `fonti.md`. |
| **[IPOTESI]** | Ragionamento non ancora verificato; richiede playtest o nuovi calcoli. |

Un glossario minimo. **Gioco perfetto**: la sequenza di mosse che un giocatore infallibile sceglierebbe. **Valore del gioco**: chi vince se entrambi giocano perfettamente. **Gioco risolto**: un gioco di cui si conosce il valore. **Restricted play**: si toglie una possibilità a un giocatore (per esempio un effetto) e si misura quanto perde; più perde, più quella possibilità conta (metodo di Jaffe e coautori, [F2]).

---

## PARTE 1 – SINTESI ESECUTIVA

**1. Il gioco funziona?**
Sì, come sistema di regole. Le regole sono coerenti, ogni partita termina (dimostrato), non esistono pareggi né situazioni in cui il motore si blocca, e il motore del gioco coincide con un motore scritto da zero su 269.210 mosse controllate [ESATTO]. Funziona anche come esperienza competitiva tra giocatori normali: chi inizia vince circa la metà delle partite. C'è però un'eccezione grave: con il timer attivo, lasciar scadere il tempo è una mossa che vince sempre [ESATTO].

**2. È matematicamente equilibrato?**
No, nel senso stretto. Il gioco parte sempre dalla stessa posizione e non ha caso dopo la moneta iniziale, quindi ha un vincitore teorico fisso: **chi inizia il primo giro vince con gioco perfetto in tutte e sei le configurazioni** (Scintilla e Tre Lune, 4, 5 e 6 teste) [ESATTO]. In pratica il vantaggio sparisce appena si sbaglia: con il 5% di mosse sbagliate a caso chi inizia vince il 50% ± 2 [SIM]. È quindi equilibrato per chi gioca male o discretamente, sbilanciato per chi gioca quasi perfettamente, come i bot più forti.

**3. È strategicamente interessante?**
Il nucleo sì. La forza di gioco cresce in modo netto e regolare con la capacità di calcolo: un programma che vede un mezzo turno più avanti batte quello precedente dal 77% al 100% delle volte, e nessun programma a profondità limitata vince mai contro il gioco perfetto [SIM]. Le decisioni sono strette: in circa il 38% delle posizioni vinte esiste **una sola** mossa che non butta via la vittoria [SIM, oracolo esatto]. È però un interesse soprattutto di calcolo (tattico-combinatorio), più che di pianificazione a lungo termine.

**4. Offre scelte realmente significative?**
Sì per l'ampiezza delle rotazioni: se un giocatore può girare solo di 1 scatto, o solo del massimo, il suo risultato crolla dal 50% al 9–22% [SIM]. Gli effetti, presi uno alla volta, contano molto con gioco perfetto (togliere un qualsiasi effetto a chi inizia gli fa perdere la partita [ESATTO]) ma poco con gioco imperfetto in Tre Lune (−1/−2 punti, dentro il margine d'errore [SIM]). Gli effetti usati in apertura non contano quasi mai.

**5. Presenta strategie dominanti o meccaniche problematiche?**
Sì, tre.
- Il passo volontario con il timer vince sempre [ESATTO].
- **Chi ha più effetti a inizio giro vince il giro, sempre**: 22 casi su 22 a ogni altezza; chi ne ha meno perde sempre [ESATTO]. Ne segue che in Tre Lune il giocatore vincente con gioco perfetto **perde apposta il primo giro** nel 77% delle partite per conservare gli effetti [SIM su gioco perfetto].
- La partenza fissa rende il gioco risolto (punto 2).

**6. È sufficientemente originale?**
La regola centrale (girare un gruppo di teste che si ferma al primo allineamento con il vicino sopra o sotto, senza trascinare i blocchi sopra) non compare nei giochi confrontati: Pentago fa ruotare quadranti per formare linee [G1], ToTem fa girare cubi impilati per «sbloccare» movimenti [G9]. Non posso però dichiararla nuova in assoluto: la ricerca è stata limitata. Gli altri ingredienti sono noti: poteri da usare una volta (Quoridor con le barriere [G2], Santorini con i poteri divini [G4]), manche al meglio di tre con risorse che non si rinnovano (Gwent [G8]). È originale la combinazione, non i singoli pezzi.

**7. È competitivo rispetto ai giochi similari?**
Non ancora. Nel nucleo ha una profondità di calcolo paragonabile ai buoni astratti brevi. Ha però un difetto che i concorrenti hanno risolto meglio: Onitama varia la partenza con carte casuali [G5], Hex e TwixT usano la regola della torta [F5]. Inoltre ha uno strato di regole (tre effetti, apertura, giri) più pesante di Pentago o Quoridor, senza che quel peso produca più equilibrio.

**8. Ha caratteristiche che lo rendono riconoscibile?**
Sì: il totem di teste che si girano e si «incollano», con il Fuoco alla base. È un'immagine forte e fisica, e la regola «ti fermi al primo allineamento» ha una lettura intuitiva («le teste si guardano e si attaccano»). La riconoscibilità dell'esperienza (che sensazione dà giocarlo) non è misurata [IPOTESI].

**9. Maggiori punti di forza.**
Nucleo di regole compatto con decisioni strette; catena di abilità lunga (≈2.700 punti Elo tra il programma casuale e quello perfetto [SIM]); partite sempre concluse; equilibrio pratico del ruolo per giocatori non perfetti; motore software pulito e deterministico (riproducibile, verificabile online dal server).

**10. Difetti più importanti.**
Valore teorico fisso a favore di chi inizia; exploit del timer; effetti che decidono il giro per semplice conteggio e trasformano Tre Lune in una guerra di logoramento; effetti in apertura inutili; documentazione che descrive un gioco diverso da quello implementato.

**11. Merita di essere ulteriormente sviluppato?**
Sì, a condizione di rimettere mano alla struttura sopra il nucleo (partenza, effetti, giri). Il nucleo di rotazione è la parte che regge, e regge in tutte le misure.

**12. Qual è il suo potenziale effettivo?**
Come astratto breve per due, digitale o da tavolo, con un pubblico di appassionati di giochi «di calcolo» (la fascia di Onitama, Pentago, Quoridor). Oggi il potenziale è limitato dalla struttura degli effetti; un pubblico competitivo esperto (classifica online) scoprirebbe in fretta il conteggio degli effetti e il sacrificio del primo giro [IPOTESI fondata sui calcoli].

> **Giudizio complessivo:** un nucleo di gioco solido e profondo, appesantito da uno strato di effetti e di giri che ne riduce l'equilibrio invece di migliorarlo: il progetto vale lo sviluppo, ma lo strato sopra il nucleo va riprogettato, non rifinito.

---

## PARTE 2 – IDENTITÀ E QUALITÀ INTRINSECA DEL GIOCO

### 2.1 Valutazione per dimensione

| Dimensione | Valutazione | Base |
|---|---|---|
| Chiarezza del concetto | Buona. «Allinea tutto il totem al Fuoco» è un obiettivo immediato. | [CODICE], regolamento in app |
| Coerenza delle regole | Buona nel nucleo, con due incoerenze: in apertura «non ci sono allineamenti», ma la Rabbia tratta come allineate le teste uguali; il divieto della Rabbia vale anche per teste che non si staccano. | [CODICE] |
| Eleganza | Il nucleo è elegante (una sola regola di arresto). Lo strato completo (apertura, tre effetti con eccezioni, muro del Sonno, vittoria al risveglio, Paura con permutazioni, salto del turno, giri) non lo è: molte eccezioni per pochi effetti misurabili. | [CODICE], [SIM] |
| Originalità delle meccaniche | Regola di rotazione-arresto non trovata nei giochi confrontati; effetti e giri derivati da modelli noti. | [FONTE], ricerca limitata |
| Coerenza obiettivo–azioni | Ambigua. L'obiettivo dice «allinea», ma con gioco perfetto il 75% delle rotazioni è di 1 scatto: mosse d'attesa per non lasciare all'avversario l'ultima mossa. Il gioco è una lotta per la parità, non per l'allineamento. | [SIM su gioco perfetto] |
| Qualità delle decisioni | Alta nel nucleo (poche mosse buone, errori puniti). | [SIM] |
| Tensione competitiva | Probabilmente alta: un solo errore cambia l'esito (38% delle posizioni vinte con una sola mossa buona). Non misurata su persone. | [SIM], [IPOTESI] |
| Recupero da uno svantaggio | Presente in Tre Lune: chi perde un giro inizia il successivo e di solito ha più effetti; con giocatori imperfetti chi inizia un giro lo vince il 60–63% delle volte e si arriva al terzo giro nell'81–96% delle partite. | [SIM] |
| Varietà delle situazioni | Bassa all'inizio (partenza identica ogni volta, 1–5 prime mosse vincenti su 20–30), alta a metà partita (102 sequenze d'uso degli effetti su 2.000 partite perfette; 1,3·10^155 partite possibili in Tre Lune a 4 teste). | [ESATTO], [SIM] |
| Semplicità e profondità | Il nucleo ha un rapporto molto favorevole; gli effetti aggiungono molte regole e poca profondità misurabile per giocatori imperfetti. | [SIM] |
| Facilità di apprendimento | Non misurata. Il nucleo sembra semplice; gli effetti (in particolare Rabbia e Sonno con le loro eccezioni) richiedono spiegazioni lunghe: il «Come si gioca» dedica loro più testo che al nucleo. | [CODICE], [IPOTESI] |
| Difficoltà di diventare esperti | Alta: anche il programma a 5 mezzi turni sbaglia il 21% delle posizioni vinte, e il bot più forte del gioco (Maestro) sbaglia la prima mossa nel 100% delle partite in cui inizia. | [SIM] |

### 2.2 Contraddizioni progettuali

1. **Il gioco promette scelte di effetti e strategie diverse, ma l'esito del giro dipende dal conteggio degli effetti.** Con gioco perfetto, a inizio giro conta *quanti* effetti restano a ciascuno, quasi mai *quali* [ESATTO]. Le scelte su come usare l'effetto restano, ma la domanda strategica dominante diventa «chi ne spende di meno».
2. **«Al meglio di tre» dovrebbe premiare chi vince i giri, ma con gioco perfetto conviene perdere il primo.** Nel 77% delle partite tra perfetti il vincitore finale perde il primo giro [SIM]. Lo stesso fenomeno è noto in Gwent, dove «passare la prima manche» per conservare carte è una tattica discussa [G8]: lì è parte dell'identità del gioco, qui nasce come effetto collaterale.
3. **Il gioco è stato bilanciato (lo dicono i documenti del progetto) per ridurre il vantaggio di chi inizia, ma la versione finale ha una partenza unica e quindi un valore fisso a favore di chi inizia.** Le precedenti versioni con partenze bilanciate (`balancedStart`, ancora nel codice) evitavano proprio questo [CODICE].
4. **L'obiettivo è «allineare», ma la strategia ottima è «aspettare».** Non è un difetto in sé (è la natura dei giochi alla Nim, [F1]), ma è una promessa diversa da quella che il tema comunica. Se ai giocatori risulta frustrante va verificato con playtest [IPOTESI].

### 2.3 Dimostrato e da verificare

Dimostrato: terminazione, assenza di pareggi, valore del gioco, peso esatto delle limitazioni, conteggio degli effetti, exploit del timer, catena di abilità tra programmi. Da verificare con persone: tempo di apprendimento, durata reale in minuti, leggibilità del totem sul telefono, frustrazione per le mosse d'attesa, percezione dell'equilibrio, divertimento.

---

## PARTE 3 – ANALISI DEI PUNTI DI FORZA

### A. Punti di forza dimostrati

**A1. Nucleo di rotazione con decisioni strette e significative.**
- *Descrizione:* si gira un gruppo di teste di 1–5 scatti, fermandosi al primo allineamento con il vicino sopra o sotto. Una mossa cambia due collegamenti insieme.
- *Evidenza:* togliere la scelta dell'ampiezza fa crollare un giocatore al 9–22% [SIM]; nel 38% delle posizioni vinte c'è una sola mossa giusta [SIM].
- *Vantaggio progettuale:* una sola regola produce molte decisioni rilevanti.
- *Valore per il giocatore:* ogni mossa conta; gli errori sono puniti in modo chiaro (utile per l'analisi «Rivedi» già presente).
- *Rispetto ai concorrenti:* paragonabile a Pentago, dove la rotazione è la parte che rende difficile prevedere [G1].
- *Originalità:* la regola di arresto a incastro non compare nei giochi confrontati; non posso escludere precedenti non trovati.

**A2. Catena di abilità lunga e monotona.**
- *Evidenza:* Random < Greedy < Tactical < MCTS < AB3 < Minimax < Perfetto, Elo stimati 0, 114, 1.099, 1.221, 1.445, 1.739, 2.670 [SIM]; ogni livello di profondità batte il precedente (100%, 96%, 96,5%, 77,5%) [SIM]; i bot del gioco hanno la stessa monotonia (Medio > Facile 40/40, Difficile > Medio 35/40, Maestro > Difficile 33/40) [SIM].
- *Vantaggio:* c'è spazio per migliorare a lungo; una classifica online ha senso.
- *Valore:* il giocatore sente che studiare paga.
- *Rispetto ai concorrenti:* è la qualità che distingue gli astratti duraturi; qui è dimostrata solo tra programmi.
- *Originalità:* caratteristica diffusa nei buoni astratti, non distintiva.

**A3. Partite sempre concluse, nessun pareggio, nessuno stallo (senza timer).**
- *Evidenza:* dimostrazione per decrescita della somma delle distanze; nessun ciclo nel grafo degli stati [ESATTO].
- *Vantaggio:* niente regole anti-stallo da aggiungere; ogni partita ha un vincitore.
- *Rispetto ai concorrenti:* Pentago ammette pareggi [G1]; Quoridor e Santorini non hanno pareggi. È un pregio standard.

**A4. Equilibrio pratico del ruolo per giocatori non perfetti.**
- *Evidenza:* con il 5–50% di errori casuali chi inizia vince tra il 48,6% e il 52,8%, margine ±2,2 su 2.000 partite [SIM].
- *Vantaggio:* due giocatori normali non sentono lo svantaggio di partire secondi.
- *Limite:* non vale per i giocatori quasi perfetti (vedi criticità C1).

**A5. Motore deterministico e verificabile.**
- *Evidenza:* 0 discrepanze tra il motore del gioco e un motore indipendente; solutore del repository e solutore indipendente coincidono su 3.000/3.000 posizioni [ESATTO].
- *Valore:* il server online può controllare ogni mossa; le partite si possono rigiocare e analizzare. È un punto di forza dell'implementazione digitale, non del design.

### B. Punti di forza probabili

**B1. Meccanismo di recupero in Tre Lune.** Chi perde un giro inizia il successivo e, con gioco imperfetto, vince il giro successivo il 60–63% delle volte [SIM]. Probabile effetto positivo sulla tensione; resta da verificare che non sia percepito come «punizione per chi vince» [IPOTESI].

**B2. Identità visiva e tattile forte.** Il totem di teste che si «guardano» e si incollano è un oggetto riconoscibile, adatto anche a una versione fisica (il documento interno descrive già un setup con dadi). Non verificato con pubblico [IPOTESI].

**B3. Partite brevi.** Tra programmi forti una Tre Lune a 4 teste dura 48–65 mezzi turni, una Scintilla 25–40 [SIM]. Se una persona impiega 10–20 secondi a mossa, una Tre Lune durerebbe circa 10–20 minuti [IPOTESI].

### C. Potenzialità non ancora dimostrate

- **C1. Gli effetti come strato di «personalità» della partita.** Oggi il loro peso è soprattutto quantitativo (quanti ne restano). Con una revisione potrebbero diventare scelte qualitative (quale effetto e quando).
- **C2. Varianti di altezza** (4, 5, 6 teste) come livelli di difficoltà: la complessità cresce rapidamente (da 1 a 17 milioni di stati tra 4 e 5 teste in Scintilla [ESATTO]), ma la differenza di esperienza non è stata misurata.
- **C3. Enigmi** («Makoka del giorno»): il motore esatto genera enigmi con soluzione unica; non rientrano in questa valutazione.

---

## PARTE 4 – ANALISI DELLE CRITICITÀ

### CRITICHE

**C1. Il gioco è risolto: vince chi inizia il primo giro.**
1. *Problema:* partenza unica (totem tutto allineato) e nessun caso dopo la moneta.
2. *Evidenza:* valore esatto «vince chi inizia» per Scintilla 4/5/6 e Tre Lune 4/5/6 [ESATTO]. Le prime mosse vincenti sono poche: 1 su 20 in Scintilla a 4 teste («gira la base di 5»), 2 su 20 in Tre Lune a 4 teste [ESATTO]. Con il 2% di errori chi inizia vince ancora il 64% in Scintilla e il 55% in Tre Lune [SIM].
3. *Gravità:* massima per il gioco competitivo ad alto livello e per i bot; nulla per i principianti.
4. *Conseguenze:* un bot perfetto vince sempre quando inizia; un giocatore esperto può imparare a memoria le aperture vincenti a 4 teste (sono poche). La classifica online, a livello alto, premierebbe la moneta.
5. *Confronto:* anche Forza 4 [F4] e Pentago [F3] sono vinti dal primo con gioco perfetto, ma non sono considerati difettosi per questo perché la loro risoluzione richiede calcoli enormi (Pentago: 3·10^15 posizioni, un supercomputer). Qui lo spazio è piccolo (1–200 milioni di stati, risolti in secondi o minuti su un computer normale), e il motore del gioco contiene già un solutore. Hex e TwixT usano la regola della torta [F5]; Onitama varia la partenza [G5].
6. *Soluzione:* partenza variabile per il primo giro (le partenze bilanciate già presenti nel codice) o regola della torta. Da ricalcolare (Parte 6, A2).

**C2. Exploit del timer: il passo volontario vince sempre.**
1. *Problema:* con il «Tempo per turno» attivo (partite locali), allo scadere il turno passa all'avversario senza mossa.
2. *Evidenza:* chi può passare vince con gioco perfetto in tutte le configurazioni calcolate, sia che inizi sia che no [ESATTO]; un perfetto che può passare batte il perfetto 400/400 [SIM]; con giocatori imperfetti in Scintilla lo score sale dal 50,8% al 69,0% [SIM].
3. *Gravità:* critica dove il timer è attivo (opzione non predefinita).
4. *Conseguenze:* chi lo scopre batte i bot sistematicamente; in due sullo stesso telefono, se entrambi passano, il turno può rimbalzare senza fine [CODICE, IPOTESI sull'uso reale].
5. *Confronto:* negli scacchi a tempo, di norma, il tempo scaduto è sconfitta, non un passo. Nei giochi alla Nim la possibilità di passare distrugge la struttura di parità: è un fatto noto della teoria [F1].
6. *Soluzione:* allo scadere giocare una mossa casuale legale, oppure sconfitta del giro.

### IMPORTANTI

**C3. Il conteggio degli effetti decide il giro.**
1. *Problema:* gli effetti sono pochi, potenti e non si rinnovano tra i giri.
2. *Evidenza:* risolvendo un giro per ogni combinazione di effetti rimasti: chi ne ha di più vince 22/22, chi ne ha di meno 0/22, a 4, 5 e 6 teste; a parità decide chi inizia (13–15 casi su 20) [ESATTO].
3. *Gravità:* alta in Tre Lune, la modalità classificata.
4. *Conseguenze:* la partita a tre giri diventa una gestione di risorse (quanti effetti spendere per vincere un giro), e il giro vinto «costa»: con gioco perfetto si arriva sempre al terzo giro e nel 77% dei casi il vincitore cede il primo [SIM]. Con gioco imperfetto l'effetto si vede come vantaggio di chi inizia il giro (60–63%) [SIM].
5. *Confronto:* Gwent ha la stessa struttura (manche al meglio di tre, carte che non tornano) e la tattica di cedere una manche è riconosciuta [G8]; in Gwent però le carte sono molte e diverse, quindi il conteggio non decide da solo. Pylos è il caso più vicino: lì la riserva di sfere è il cuore dichiarato del gioco [G3]. In Makoka il conteggio domina senza essere il tema dichiarato.
6. *Soluzione:* effetti rinnovati a ogni giro (con un solo effetto per giro), oppure un effetto restituito a chi perde il giro. Da verificare: con risorse uguali in ogni giro vince chi inizia il giro (diagonale della tabella), quindi la sola rinnovazione può non bastare.

**C4. Gioco perfetto alla portata del software, imperfetto per i bot del gioco.**
1. *Problema:* il gioco è piccolo abbastanza da essere risolto, ma i bot in produzione giocano molto peggio del perfetto.
2. *Evidenza:* il Maestro perde 40/40 contro il perfetto e sbaglia la prima mossa in tutte le 20 partite in cui inizia; impiega circa 15 secondi di calcolo a partita [SIM].
3. *Gravità:* importante per l'esperienza competitiva digitale: il «livello massimo» non insegna il gioco corretto.
4. *Conseguenze:* un giocatore umano forte, o chi usa un solutore esterno, supera il Maestro; l'analisi «Rivedi» usa il solutore esatto solo sul gioco classico.
5. *Confronto:* gli astratti risolti offrono spesso un «oracolo» (Pentago ha un sito con la soluzione completa [F3]).
6. *Soluzione:* tabelle esatte precalcolate a 4 teste (13,6 milioni di stati in Tre Lune) o ricerca più profonda con queste tabelle come base.

**C5. Documentazione che descrive un altro gioco.**
1. *Problema:* il `README` descrive il vecchio regolamento-Nim (blocchi sopra che seguono, 2–6 giocatori, 5 livelli di bot, «chi inizia lo sceglie il secondo»); `docs/game-balance-report.md` e `docs/bot-benchmark.md` misurano regole non più in uso; `docs/classifica-elo.md` parla di regola della torta obbligatoria che online non c'è.
2. *Evidenza:* [CODICE] confrontato con i documenti (elenco nel rapporto tecnico § 2).
3. *Gravità:* importante per chiunque valuti o pubblichi il gioco; nulla per chi gioca in app.
4. *Conseguenze:* chi legge il README crede di trovare il Nim con una formula nota; le misure di equilibrio citate non valgono.
5. *Soluzione:* aggiornare i documenti; archiviare quelli vecchi in una cartella separata.

### SECONDARIE

**C6. Effetti in apertura marginali.**
1. *Problema:* gli effetti si possono usare anche nell'apertura.
2. *Evidenza:* vietarli non cambia il valore esatto per nessuno dei due [ESATTO]; tra perfetti solo il 3% degli effetti si usa in apertura; un giocatore imperfetto che non li usa in apertura guadagna +1,2/+2,6 punti (entro l'errore) [SIM].
3. *Gravità:* bassa, ma aggiunge regole e casi speciali (Rabbia su teste ancora a 0).
4. *Soluzione:* effetti solo dopo l'apertura.

**C7. Ambiguità della Rabbia.**
1. *Problema:* il testo in app dice che in apertura non ci sono allineamenti; il codice stacca di uno scatto una testa a 0 vicina ad altre teste a 0 (una rotazione gratuita) e vieta all'avversario di renderla uguale a un vicino. Il divieto «non si può usare se lo scatto la allineerebbe» vale anche per teste che non si staccano.
2. *Evidenza:* [CODICE] (`canRageAnimal`, `isAlignedAt`, `detachAligns`).
3. *Gravità:* bassa per l'app (il motore applica la regola), alta per una versione da tavolo (le persone non saprebbero applicarla).
4. *Soluzione:* scegliere la regola e scriverla; ricalcolare i valori.

**C8. Regole complesse rispetto al beneficio.**
1. *Problema:* Sonno (muro, vittoria al risveglio, salto del turno), Rabbia (stacco, divieto, sconfitta per blocco), Paura (permutazione), un effetto per testa per giro, nessun effetto alla prima mossa, uno alla volta.
2. *Evidenza:* togliere a un giocatore imperfetto un singolo effetto in Tre Lune costa 1–2 punti, entro l'errore [SIM]; tolti tutti, 1,1 punti in Tre Lune e 14 punti in Scintilla [SIM].
3. *Gravità:* media: molto testo di regole per un peso che, per i giocatori normali, è piccolo in Tre Lune.
4. *Confronto:* Quoridor ha un solo tipo di risorsa (barriere) [G2]; Onitama nessuna [G5].
5. *Soluzione:* ridurre o semplificare (Parte 6).

**C9. Scalabilità.**
Il gioco è solo per due. Il README dichiara 2–6 giocatori: è un'informazione superata [CODICE]. Non è un difetto del gioco, ma della comunicazione.

### OPPORTUNITÀ

- **O1. Il nucleo senza effetti è un gioco a mosse uguali per entrambi** (chi muove ha le stesse possibilità chiunque sia): la teoria dei giochi combinatori [F1] fornisce strumenti per studiarlo e forse per insegnarlo con «regole del pollice» (per esempio sulle ultime 2–3 teste). Il progetto ha già cercato formule XOR senza trovarne; resta aperto [IPOTESI].
- **O2. Un oracolo esatto in app** per l'allenamento («Rivedi» con valori esatti anche nei Tre giri, a 4 teste).
- **O3. La partenza variabile** potrebbe diventare un elemento di identità (per esempio un «totem dello sciamano» estratto con dadi, come nel setup manuale già documentato).

---

## PARTE 5 – CONFRONTO CON I GIOCHI SIMILARI

Le schede sono basate sulle fonti in `fonti.md`. BoardGameGeek non era raggiungibile dagli strumenti usati; dove le fonti divergono lo segnalo.

### 5.0 Schede dei giochi di riferimento

**Nim** [F1, G6]
- *Autore:* gioco tradizionale; teoria completa di Charles L. Bouton (Annals of Mathematics, 1901–1902).
- *Giocatori / durata:* 2; pochi minuti.
- *Meccaniche:* togliere oggetti da un mucchio; vince chi prende l'ultimo.
- *Esperienza:* puzzle matematico; una formula (somma XOR) lo risolve.
- *Somiglianze:* le versioni precedenti di Makoka *erano* il Nim (lo dicono i documenti del progetto); il nucleo attuale ne conserva la natura «vince chi fa l'ultima mossa» e le mosse d'attesa.
- *Differenze:* in Makoka una mossa cambia due collegamenti insieme e non è nota una formula; ci sono effetti e giri.

**Pentago** [G1, F3]
- *Autore / anno:* Tomas Flodén, 2005.
- *Giocatori / durata:* 2 (esiste Pentago XL a 4); circa 5 minuti secondo le schede.
- *Meccaniche:* posare una biglia, poi ruotare di 90° uno dei quattro quadranti; cinque in fila.
- *Esperienza:* astratto rapido, difficile da leggere per l'effetto delle rotazioni.
- *Somiglianze:* la rotazione è la mossa centrale e rende difficile prevedere; risolto, vince il primo (le aperture d'angolo pareggiano) [F3].
- *Differenze:* in Pentago si costruisce una linea e la rotazione disturba; in Makoka si deve chiudere l'ultimo collegamento e la rotazione è tutta la mossa. Pentago ammette il pareggio.

**Quoridor** [G2]
- *Autore / anno:* Mirko Marchesi, Gigamic, 1997.
- *Giocatori / durata:* 2 o 4; partite brevi.
- *Meccaniche:* muovere la pedina verso il lato opposto oppure posare una barriera; 20 barriere in scatola (10 a testa in due, secondo fonti secondarie).
- *Esperienza:* corsa con ostacoli; la gestione delle barriere è la strategia.
- *Somiglianze:* risorsa limitata e non rinnovabile da usare *al posto* della mossa; il Sonno di Makoka è letteralmente un muro temporaneo.
- *Differenze:* in Quoridor la risorsa è una sola e omogenea; in Makoka tre effetti diversi con regole proprie.

**Pylos** [G3]
- *Autore / anno:* David G. Royffe; Gigamic (presentato a Essen nel 1993 o 1994 secondo la fonte).
- *Giocatori / durata:* 2; partite brevi.
- *Meccaniche:* impilare sfere in una piramide 4×4; risparmiare sfere; si vince mettendo l'ultima in cima o se l'avversario resta senza (regola riportata da Wikipedia, non trovata nell'estratto del regolamento).
- *Esperienza:* gioco di risparmio di risorse in forma di costruzione.
- *Somiglianze:* esito deciso dalla risorsa rimasta; anche in Makoka chi ha più effetti vince il giro.
- *Differenze:* in Pylos il risparmio è *il* tema e il giocatore lo capisce subito; in Makoka emerge dall'analisi e non è dichiarato.

**Santorini** [G4]
- *Autore / anno:* Gordon Hamilton (ideato 1985, autoprodotto 2004); edizione Roxley 2016 con poteri divini.
- *Giocatori / durata:* 2–4; partite brevi.
- *Meccaniche:* muovere e costruire; salire al terzo piano; carte potere che rompono una regola.
- *Esperienza:* astratto con asimmetria tematica.
- *Somiglianze:* poteri che piegano le regole su un nucleo astratto semplice.
- *Differenze:* in Santorini il potere è permanente e asimmetrico (uno per giocatore); in Makoka gli effetti sono uguali per tutti e monouso. I recensori divergono sull'equilibrio dei poteri [G4].

**Onitama** [G5]
- *Autore / anno:* Shimpei Sato, 2014 (Arcane Wonders).
- *Giocatori / durata:* 2; 10–20 minuti secondo la fonte.
- *Meccaniche:* 5 carte movimento estratte da 16 per partita; la carta usata passa all'avversario.
- *Esperienza:* astratto breve, informazione perfetta, partenza variabile.
- *Somiglianze:* astratto breve per due, informazione perfetta, risorse condivise (le carte).
- *Differenze:* Onitama risolve la ripetitività con la partenza casuale; Makoka parte sempre uguale.

**Forza 4 (Connect Four)** [F4, G7]
- *Editore / anno:* Milton Bradley, 1974.
- *Giocatori / durata:* 2; pochi minuti.
- *Meccaniche:* far cadere pedine in colonne; quattro in fila.
- *Esperienza:* astratto familiare, risolto (vince il primo, 1988).
- *Somiglianze:* gioco a informazione perfetta con vincitore teorico noto a favore di chi inizia.
- *Differenze:* nessuna risorsa; può finire pari.

**Gwent** (gioco di carte digitale, riferimento strutturale) [G8]
- *Autore / anno:* CD Projekt RED (The Witcher 3, 2015; gioco autonomo successivo).
- *Meccaniche:* tre manche, vince chi ne vince due; le carte giocate non tornano.
- *Somiglianze:* la stessa struttura «al meglio di tre con risorse che non si rinnovano» e la stessa tattica di cedere una manche per conservare risorse.
- *Differenze:* gioco di carte con mazzi personalizzati e informazione nascosta; non è un astratto.

ToTem (2007, cubi girevoli impilati) [G9] è citato solo come riferimento tematico: le informazioni trovate non bastano per un confronto affidabile.

### 5.1 Tabella comparativa

Valutazioni qualitative, motivate; nessun punteggio numerico. «Dimostrato» indica dati di questa analisi; per i concorrenti uso le fonti e la struttura delle regole.

| Dimensione | Makoka (Tre giri) | Concorrenti |
|---|---|---|
| Originalità | Regola di rotazione-arresto non trovata altrove; effetti e giri derivati (Quoridor, Santorini, Gwent). | Pentago e Quoridor originali nel loro nucleo; Santorini originale nella combinazione con i poteri. |
| Semplicità delle regole | Nucleo semplice; regole complete lunghe (tre effetti con eccezioni, apertura, giri). | Pentago, Forza 4, Quoridor: regole in una pagina. Onitama semplice. Santorini semplice nella base, variabile con i poteri. |
| Profondità strategica | Profondità di calcolo alta e dimostrata tra programmi; strategia di lungo periodo concentrata sul conteggio degli effetti. | Pentago profondo nel calcolo (spazio 3·10^15). Quoridor e Santorini con più pianificazione spaziale. Dati comparabili sui programmi non disponibili. |
| Varietà delle strategie | Media: varietà alta a metà partita, nulla all'inizio (partenza unica); con gioco perfetto il 75% delle rotazioni è di 1 scatto. | Onitama e Santorini aumentano la varietà con carte e poteri. |
| Equilibrio competitivo | Pratico tra giocatori normali (≈50%); teorico assente (vince chi inizia); exploit del timer. | Forza 4 e Pentago vinti dal primo in teoria ma non risolvibili a mano; Hex e TwixT con regola della torta [F5]. |
| Durata | Probabilmente 10–20 minuti per Tre Lune [IPOTESI]. | Pentago ≈5 min; Onitama 10–20 min; Quoridor, Pylos, Santorini brevi. |
| Accessibilità | Il nucleo è accessibile; gli effetti richiedono spiegazioni lunghe; il tutorial in app aiuta. Non misurata. | Forza 4 e Pentago più accessibili; Onitama simile. |
| Rigiocabilità | Limitata dalla partenza fissa per chi studia le aperture; alta per i principianti. | Onitama la cura con le carte; Santorini con i poteri. |
| Interazione | Massima e diretta (si gira lo stesso totem). | Uguale negli astratti a due. |
| Importanza della pianificazione | Alta nel calcolo dei finali; la pianificazione tra giri si riduce al risparmio di effetti. | Quoridor e Santorini richiedono più pianificazione spaziale. |
| Complessità decisionale | 10–15 mosse in media per posizione (fino a 51); le poche mosse buone sono difficili da trovare. | Pentago ha molte più mosse per turno (36 caselle × 8 rotazioni all'inizio). |

### 5.2 Vantaggi competitivi

- **Meccanica più efficace:** la rotazione con arresto al primo allineamento. Produce decisioni strette con una regola sola e senza bisogno di un tabellone.
- **Scelta riuscita:** l'oggetto totem rende visibile lo stato del gioco (quali teste sono attaccate) in modo più immediato di un mucchio di Nim.
- **Esperienza più interessante:** la tensione dei finali, dove un errore di uno scatto ribalta la partita [SIM].
- **Eleganza:** il nucleo senza effetti è più compatto di Santorini con i poteri o di Quoridor con le sue regole di posa.
- **Riconoscibilità:** il totem di animali con il Fuoco, più una parola propria («fare Makoka»).

### 5.3 Svantaggi competitivi

- **Problemi già risolti meglio da altri:** la varietà della partenza (Onitama), l'equilibrio del primo giocatore con la regola della torta (Hex, TwixT) [F5], il tempo scaduto come sconfitta (scacchi).
- **Meccaniche più mature:** la risorsa unica e omogenea di Quoridor è più chiara dei tre effetti di Makoka; i poteri di Santorini sono asimmetrici e tematici, quelli di Makoka uguali per tutti e quindi meno caratterizzanti.
- **Meno equilibrato:** in teoria (vince chi inizia, gioco piccolo e risolvibile) e nella struttura a giri (conteggio degli effetti).
- **Meno profondo:** nella pianificazione di lungo periodo rispetto a Quoridor e Santorini [IPOTESI basata sulla struttura]; non nel calcolo.
- **Meno accessibile:** a causa degli effetti, non del nucleo.
- **Elementi derivativi senza miglioramento:** la struttura «al meglio di tre» con risorse non rinnovabili riproduce il problema noto di Gwent (cedere la manche) senza le contromisure di un gioco di carte; il Sonno come muro è una variante temporanea delle barriere di Quoridor.

Distinzione richiesta: **le meccaniche** degli effetti e dei giri non sono originali; **la combinazione** con il nucleo a incastro lo è, ma oggi la combinazione peggiora l'equilibrio invece di migliorarlo.

### 5.4 Posizionamento competitivo

- **Categoria:** astratto breve a due giocatori, informazione perfetta, con poteri monouso; adatto al digitale e realizzabile da tavolo.
- **Concorrenti diretti:** Pentago (rotazione, brevità), Onitama (astratto breve con variabilità), Quoridor (risorse da posare al posto della mossa); Santorini come riferimento per i poteri.
- **Pubblico:** appassionati di astratti e di enigmi di calcolo; famiglie per la versione senza effetti [IPOTESI].
- **Elemento distintivo possibile:** il totem a incastro e il tema dei totem di animali.
- **Cosa lo rende meno competitivo oggi:** partenza fissa e risolta, effetti che pesano per numero, regole lunghe rispetto ai concorrenti diretti, documentazione superata.

Nessuna previsione commerciale: non sono stati raccolti dati di mercato.

---

## PARTE 6 – ANALISI DELLE MODIFICHE POSSIBILI

Ordinate per priorità. Nessuna è stata provata come miglioramento.

### A. Correzioni necessarie

**A1. Eliminare il passo volontario del timer.** *Priorità 1.*
- *Problema:* C2.
- *Modifica:* allo scadere del tempo il motore gioca una rotazione legale casuale; in alternativa, la seconda scadenza nello stesso giro perde il giro.
- *Motivazione:* il passo rompe la struttura del gioco (vince sempre chi può passare).
- *Beneficio atteso:* exploit eliminato senza togliere il timer.
- *Effetti negativi:* una mossa casuale può regalare il giro a chi non ha colpa (per esempio una distrazione).
- *Simulazioni necessarie:* poche: valore esatto con «mossa casuale» al posto del passo (expectimax, perché entra il caso).

**A2. Rompere il valore fisso della partenza.** *Priorità 2.*
- *Problema:* C1.
- *Modifica:* per il primo giro usare una partenza estratta tra quelle bilanciate (`balancedStart`, classi 50/50 già nel codice) oppure, in alternativa, la regola della torta sulla prima mossa.
- *Motivazione:* è il modo in cui il progetto stesso aveva risolto il problema nelle versioni precedenti.
- *Beneficio atteso:* il vincitore teorico non dipende più dalla moneta; più varietà iniziale.
- *Effetti negativi:* si perde la partenza «pulita» dal totem allineato. Con la regola della torta, a gioco perfetto il vantaggio passa al secondo [F5]: la torta funziona bene solo dove le posizioni sono difficili da valutare.
- *Simulazioni necessarie:* valore esatto su tutte le partenze delle classi in Tre Lune a 4–6 teste (fattibile: ogni valore richiede da secondi a minuti).

**A3. Aggiornare la documentazione.** *Priorità 3* (costo minimo).
- *Modifica:* README e regole allineati al codice; documenti sul Nim spostati in un archivio.
- *Effetti negativi:* nessuno.

### B. Miglioramenti consigliati

**B1. Effetti solo dopo l'apertura.** *Priorità 4.*
- *Problema:* C6 e parte di C7.
- *Beneficio atteso:* regole più corte, stesso valore teorico [ESATTO], nessun danno ai giocatori imperfetti [SIM].
- *Effetti negativi:* sparisce l'uso degli effetti per cambiare chi è costretto a chiudere l'apertura.
- *Simulazioni:* già fatte (4–6 teste Scintilla, 4–5 Tre Lune); serve un playtest.

**B2. Chiarire la Rabbia.** *Priorità 5.*
- *Modifica:* decidere se la Rabbia stacca le teste a 0 in apertura e se il divieto vale per le teste non allineate; scriverlo nel regolamento.
- *Simulazioni:* ricalcolo del valore e del restricted play.

**B3. Bot «Maestro» con tabelle esatte a 4 teste.** *Priorità 6.*
- *Problema:* C4.
- *Beneficio atteso:* un avversario massimo che gioca davvero bene; analisi «Rivedi» esatta nei Tre giri.
- *Effetti negativi:* il Maestro perfetto vincerebbe sempre quando inizia (finché C1 non è risolta); va mantenuto il margine d'errore già previsto (4%).

### C. Modifiche sperimentali

**C1. Rinnovo degli effetti per giro.** Un solo effetto a scelta per ogni giro, rinnovato. *Rischio:* con risorse uguali, vince chi inizia il giro (diagonale della tabella dei giri, [ESATTO] a pari inventario 13–15 casi su 20): i giri potrebbero alternarsi meccanicamente. Da risolvere esattamente prima di qualsiasi playtest.

**C2. Effetto restituito a chi perde il giro.** Riduce l'incentivo a cedere il primo giro. *Rischio:* il recupero diventa troppo forte. Esperimento: solutore esatto + auto-gioco con errori.

**C3. Chi perde il giro sceglie chi inizia il successivo.** Proposta già presente nei documenti del progetto. *Rischio:* con gioco perfetto chi sceglie prende il lato vincente (come la regola della torta). Da calcolare.

**C4. Un solo tipo di effetto (per esempio solo il Sonno) per partita.** Semplifica molto. *Rischio:* togliere a entrambi Rabbia o Paura cambia il vincitore teorico solo in un caso (senza Rabbia, Scintilla a 4 teste) [ESATTO]; va misurato l'effetto sulla varietà.

### D. Idee da non implementare

- **Eliminare la regola di arresto al primo allineamento o far ruotare anche i blocchi sopra.** Riporterebbe al Nim, che ha una formula nota [F1] e che il progetto ha già abbandonato per questo.
- **Aggiungere altri effetti per «arricchire» il gioco.** Più effetti accentuano il problema del conteggio (C3) e allungano le regole.
- **Correggere il vantaggio del primo con limiti di scatti sulla prima mossa** (soluzione delle versioni precedenti): nei Tre giri la prima mossa è in apertura e il limite non agisce; servirebbe un'altra regola d'eccezione.
- **Imitare i poteri asimmetrici di Santorini** solo per somiglianza commerciale: non risolve nessuno dei problemi misurati.

---

## PARTE 7 – POTENZIALE DI SVILUPPO

| Aspetto | Dimostrato | Potenziale teorico |
|---|---|---|
| Miglioramento | Il nucleo regge tutte le misure. | Con A1–A3 e B1 il gioco perde i tre problemi critici o importanti più facili. |
| Strategie sofisticate | Catena di abilità lunga tra programmi. | Possibili «regole del pollice» per i finali (O1), non ancora trovate. |
| Espansioni | — | Teste con proprietà diverse (per esempio una testa che non si incolla) sono un'estensione naturale del tema; ognuna va verificata con il solutore. |
| Varianti | 4, 5, 6 teste già presenti. | Partenze variabili, effetti rinnovati, versione senza effetti per famiglie. |
| Livelli di abilità | Funziona per livelli diversi (bot monotoni). | Un tutor basato sull'oracolo esatto. |
| Uso competitivo | Classifica online esistente. | Credibile solo dopo C1 e C3; altrimenti a livello alto vincono la moneta e il conteggio degli effetti. |
| Versione digitale | Motore, server, bot, rigioco: già maturi. | È il terreno dove il gioco è più forte. |
| Interesse nel tempo | Varietà a metà partita alta. | Limitato dalla partenza fissa per i giocatori che studiano. |

**Interventi con il massimo beneficio e il minimo costo:**
1. A1 (timer): poche righe di codice, elimina un exploit critico.
2. A3 (documentazione): nessun rischio.
3. B1 (effetti solo dopo l'apertura): regole più corte, valore invariato.
4. A2 (partenza variabile): il codice esiste già (`balancedStart`); servono i calcoli di verifica per i Tre giri.

---

## PARTE 8 – GIUDIZIO FINALE INDIPENDENTE

**1. Il gioco è effettivamente valido?**
Il nucleo sì: decisioni strette, errori puniti, profondità di calcolo dimostrata. Il gioco completo, così com'è, no: ha un vincitore teorico fisso, un exploit che vince sempre e uno strato di effetti che pesa per quantità.

**2. Ha una propria identità?**
Sì, visiva e tematica (totem, Fuoco, «fare Makoka») e nella regola di rotazione a incastro. Non ancora come esperienza strategica: la strategia di fondo (risparmiare effetti, aspettare con mosse di 1 scatto) è quella di giochi già noti.

**3. È originale oppure è una variazione di meccaniche già note?**
Il nucleo è una variazione originale della famiglia del Nim; gli effetti e i giri sono meccaniche note (Quoridor, Santorini, Gwent). La combinazione è nuova.

**4. Le sue meccaniche funzionano bene insieme?**
Parzialmente. Il nucleo funziona; effetti e giri insieme creano il conteggio dominante e il sacrificio del primo giro. L'apertura funziona come modo per partire da un totem allineato, ma gli effetti al suo interno non servono.

**5. Le decisioni offerte al giocatore sono interessanti?**
Le rotazioni sì. Gli effetti lo sono meno di quanto sembri: con gioco perfetto conta soprattutto quanti ne restano.

**6. La profondità strategica è adeguata?**
La profondità di calcolo è adeguata e anzi elevata. La profondità strategica di lungo periodo è modesta.

**7. L'equilibrio è soddisfacente?**
Per giocatori normali sì (50% ± 2). Per giocatori forti e per i bot no. In Tre Lune l'equilibrio tra giri è distorto dal conteggio degli effetti.

**8. Il gioco è competitivo rispetto ai riferimenti individuati?**
Oggi no: Onitama, Pentago e Quoridor offrono esperienze simili con regole più corte e problemi già risolti (varietà della partenza, equilibrio del primo). Il nucleo di Makoka potrebbe reggere il confronto; lo strato di effetti no.

**9. Quali sono i difetti che un autore potrebbe non voler riconoscere?**
- Che il gioco scelto come «il migliore in assoluto» tra le varianti provate è risolto e lo vince chi inizia.
- Che gli effetti, la parte più curata e più spiegata, in Tre Lune spostano pochissimo per i giocatori normali e diventano un conteggio per quelli forti.
- Che il bot Maestro, presentato come fortissimo, non trova la prima mossa giusta.
- Che i documenti del progetto descrivono un gioco che non c'è più.

**10. Se dovessi pubblicarlo, quali modifiche considereresti indispensabili?**
A1 (timer), A2 (partenza non fissa) e una revisione degli effetti che rompa il conteggio (C1 o C2 della Parte 6, dopo verifica esatta). Più la documentazione allineata.

**11. Continueresti a svilupparlo oppure consiglieresti di riprogettarne alcune parti?**
Continuerei, riprogettando lo strato sopra il nucleo: partenza, effetti e struttura dei giri. Non toccherei la regola di rotazione.

**12. Qual è il suo reale potenziale?**
Un buon astratto breve per due, soprattutto digitale, con un'identità visiva forte. Diventa competitivo con i riferimenti solo se lo strato di effetti smette di decidere per conteggio e la partenza smette di avere un vincitore fisso.

### 8.1 Giudizio conclusivo

**PROGETTO DA RIVEDERE.**

La scelta è tra «promettente» e «da rivedere», e cade sulla seconda per un motivo preciso: i problemi non sono dettagli di bilanciamento ma riguardano la struttura. Il vincitore teorico fisso deriva dalla scelta di partire sempre dal totem allineato; il conteggio degli effetti deriva dalla scelta di effetti monouso non rinnovabili in una partita a tre giri. Nessuno dei due si corregge cambiando un numero: servono decisioni di design. L'exploit del timer, pur grave, si corregge in poche righe e da solo non giustificherebbe questa classificazione.

Non è un progetto debole: il nucleo è profondo, le partite terminano sempre, il bilanciamento pratico tra giocatori normali è buono e l'implementazione è di qualità superiore alla media dei prototipi. Se le modifiche A1–A2 e una revisione degli effetti superano i calcoli esatti e un playtest, il giudizio salirebbe a «promettente».

### 8.2 Il verdetto dell'esperto

All'autore.

Il merito più importante di Makoka è la regola di rotazione a incastro. Una sola regola («giri un gruppo e ti fermi al primo allineamento, sopra o sotto») crea un gioco in cui ogni mossa conta, gli errori si pagano e chi calcola più a fondo vince. Lo dicono i numeri: ogni livello di calcolo batte il precedente, e quasi quattro posizioni vinte su dieci hanno una sola mossa buona. È la parte da preservare a ogni costo.

Il difetto più grave è che il gioco, così com'è, ha un vincitore scritto in partenza. Partendo sempre dal totem allineato, senza caso dopo la moneta, chi inizia il primo giro vince con gioco perfetto in tutte e sei le configurazioni, e il gioco è abbastanza piccolo da essere risolto in pochi minuti da un computer qualsiasi. Ai principianti non importa; a chi sale in classifica sì. Accanto c'è un problema strutturale: gli effetti decidono il giro per numero. Chi ne ha di più vince il giro, sempre. Per questo, con gioco perfetto, conviene perdere il primo giro spendendo poco.

Rispetto ai giochi simili la distanza è nelle cose che loro hanno già risolto. Onitama cambia la partenza a ogni partita, Hex usa la regola della torta, Quoridor ha una sola risorsa chiara. Makoka ha un nucleo che regge il confronto e uno strato di effetti più lungo da spiegare e meno efficace dei loro.

La modifica più urgente è anche la più economica: il timer. Oggi lasciar scadere il tempo è un passo, e chi può passare vince sempre. Subito dopo viene la partenza: le partenze bilanciate che avevi già nel codice risolvevano proprio il problema del primo giocatore. Poi gli effetti: provane una versione che non si risolva contando, e verifica ogni proposta con il solutore prima di metterla in mano alle persone.

Il progetto merita di andare avanti. Non perché sia già un buon gioco completo, ma perché il suo nucleo lo è, ed è raro. Il lavoro da fare non è rifinire: è ridisegnare tutto ciò che sta sopra quella regola, tenendo la regola com'è.

---

## PARTE 9 – REQUISITI DI RIGORE

### 9.1 Verifica delle analisi

Tutte le analisi citate sono state eseguite in questa sessione; i risultati grezzi sono in `dati/`:

| Analisi | Dove sono i dati | Stato |
|---|---|---|
| Validazione motore (269.210 transizioni) | rapporto tecnico § 2 | eseguita |
| Confronto solutori (3.000 posizioni) | rapporto tecnico § 3 | eseguita |
| Valore esatto 6 configurazioni | `dati/wl56.txt`, `dati/restr_out.txt` | eseguita |
| Restricted play esatto (117 calcoli) | `dati/restr_out.txt` | eseguita; Tre Lune 6 teste solo valore base |
| Tabella dei giri 4/5/6 teste | `dati/lap4.txt`, `lap5.txt`, `lap6.txt` | eseguita |
| Prime mosse vincenti | `dati/fm_*.txt`, `dati/pv_*.txt` | eseguita (Tre Lune 6 teste non calcolata) |
| Torneo 7 agenti (2.100 partite) | `dati/tour_n4_t2.txt` | eseguita, solo 4 teste |
| Auto-gioco con errori, profondità, restricted play statistico, timer | `dati/jobs2_out.txt` | eseguita, solo 4 teste |
| Bot del gioco contro oracolo (280 partite) | `dati/repo_*.txt` | eseguita, solo Tre Lune 4 teste |
| Conteggio completo Scintilla 6 teste | — | **non completato** (interrotto): nel rapporto tecnico c'è solo un limite inferiore |

### 9.2 Dati certi e stime

- Certi: valori esatti, conteggi di stati e partite dove la ricerca è completa, tabella dei giri, valori del restricted play esatto.
- Stime con margine: tutte le percentuali [SIM] (margini indicati: ±2,2 punti su 2.000 partite, ±3,1 su 1.000, ±10 per cella del torneo, ±12 per i bot del gioco).
- Stime senza dati su persone: durata in minuti, accessibilità, divertimento, percezione dell'equilibrio.

### 9.3 Contraddizioni apparenti tra i risultati

1. **Effetti indispensabili [ESATTO] ma quasi irrilevanti [SIM] in Tre Lune.** Non è una contraddizione: con gioco perfetto un solo effetto in meno cambia il vincitore; con il 10% di errori casuali le sviste pesano molto più di un effetto. In Scintilla gli effetti pesano anche con errori (−14 punti senza effetti). Il modello d'errore uniforme non rappresenta gli errori umani: il peso reale degli effetti per le persone è da misurare.
2. **I documenti del progetto riportano, per i Tre giri, che chi inizia un giro vince il 64% a 4 teste e il 38% a 5.** Quelle misure usano i bot del gioco su campioni di 60–120 partite; le mie usano agenti diversi. Non sono confrontabili direttamente e non le ho riprodotte.
3. **Chi inizia un giro vince il 49% dei giri tra perfetti e il 60–63% tra imperfetti.** Tra perfetti il vincitore cede apposta il primo giro; tra imperfetti prevale l'effetto «inizia chi ha perso e ha più effetti».

### 9.4 Aspetti non verificati

- Nessun playtest con persone: apprendimento, durata reale, divertimento, frustrazione per le mosse d'attesa.
- Originalità della regola di rotazione: ricerca su un numero limitato di giochi e fonti, senza accesso a BoardGameGeek.
- Assenza di altre strategie dominanti: **non dimostrata**. Ho cercato quelle indicate nel rapporto; non trovarne altre non prova che non esistano. Con gioco perfetto, per definizione, esiste sempre una strategia vincente per chi inizia.
- Modalità a 5 e 6 teste: solo valori esatti, nessuna simulazione statistica.
- Makoka del giorno e gioco classico non valutati.
- Dati di mercato: non raccolti.

### 9.5 Uso degli agenti deboli

Le conclusioni sulla profondità non vengono dai programmi deboli: vengono dal confronto tra programmi forti e il gioco perfetto (ogni profondità batte la precedente, nessuna batte il perfetto) e dai valori esatti. I risultati di Random, Greedy e MCTS servono solo a mostrare la forma della catena di abilità. MCTS con simulazioni casuali è debole in questo gioco; il suo risultato non dice nulla su MCTS in generale.
