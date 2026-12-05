# Confronto con i giochi esistenti

Le schede usano solo dati verificati nelle fonti elencate in `sources/fonti.md`. Durate e numero di giocatori vengono da Wikipedia, dagli editori o da
aggregatori che riportano i dati di BoardGameGeek: sono indicativi. I voti BGG non sono usati come misura di qualità.

## 1. Criteri di scelta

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
`sources/fonti.md`). I risultati più vicini (Splay, Tak, Stakko, Quantum, DVONN) usano le pile ma non la rotazione.

## 2. Schede

### Nim (tradizionale; teoria completa: C. L. Bouton, 1901)
- **Giocatori / durata**: 2; pochi minuti.
- **Regole**: si tolgono oggetti da un mucchio a scelta; vince chi prende l'ultimo (versione normale).
- **Esperienza**: puramente matematica. Una volta nota la regola dello XOR, il gioco è finito.
- **Somiglianze**: il primo motore di MAKOKA (ruotare anche le teste sopra) era *esattamente* un Nim: ogni collegamento era un mucchio da 1 a 5
  (`src/domain/rules/kernel.ts`). Il gioco attuale nasce dall'aver rotto questa equivalenza: gira solo il gruppo, e una mossa tocca due
  collegamenti insieme.
- **Differenze**: in MAKOKA la formula dello XOR non vale più. Il valore delle posizioni non ha una regola chiusa nota: serve il calcolo.

### Dots and Boxes («La Pipopipette», Édouard Lucas, 1895; teoria: Berlekamp, *Winning Ways*, 1982)
- **Giocatori / durata**: 2 o più; 5–20 minuti secondo la griglia.
- **Regole**: si traccia un lato; chi chiude una casella la prende e ritraccia.
- **Esperienza**: una prima parte «calma» e una lotta di parità per decidere chi dovrà aprire la prima catena lunga (la *regola delle catene*).
- **Somiglianze**: è il parente strutturale più stretto di MAKOKA. L'apertura di MAKOKA (finché una testa resta sul Fuoco non si vince) è una lotta a
  non dover chiudere: chi la chiude perde la Luna nell'83–86% dei totem possibili (calcolo esatto, § 12 del rapporto). Le Magie di MAKOKA
  fanno da «mosse di tempo», come i sacrifici di controllo nel Dots and Boxes.
- **Differenze**: Dots and Boxes ha una teoria umana insegnabile (regola delle catene, *double-cross*). Per MAKOKA questa teoria non esiste ancora.

### Pentago (Tomas Flodén, 2005)
- **Giocatori / durata**: 2; circa 5 minuti.
- **Regole**: si piazza una biglia e poi si ruota di 90° uno dei quattro quadranti 3×3. Vince chi allinea 5 biglie.
- **Esperienza**: tattica veloce. La rotazione genera sorprese.
- **Somiglianze**: la rotazione è la mossa centrale; è un astratto breve per il grande pubblico. Come MAKOKA, è **risolto**: vince il primo
  giocatore (Irving 2014, 3 × 10^15 stati, «strongly solved» con riserve dell'autore).
- **Differenze**: lo spazio degli stati di Pentago (≈ 3 × 10^15) è milioni di volte più grande di quello di MAKOKA a 6 teste (§ 6 del rapporto). In MAKOKA la rotazione è l'*unica* azione e il suo effetto (fermarsi al primo allineamento) è più
  vincolato. In Pentago la rotazione modifica un'azione di piazzamento.

### Quarto (Blaise Müller; Gigamic)
- **Giocatori / durata**: 2; 10–20 minuti.
- **Regole**: 16 pezzi con quattro attributi binari; ognuno sceglie il pezzo che l'avversario dovrà piazzare. Vince chi allinea quattro pezzi con un
  attributo in comune.
- **Esperienza**: regole in un minuto, partite tese, molto adatto a non giocatori.
- **Somiglianze**: astratto da tavolo breve, regole minime, mercato dei «classici moderni» (stesso editore di Pylos). È **risolto (patta, Goossens 1998)**,
  eppure resta giocato.
- **Differenze**: Quarto ottiene l'interazione con una sola idea (scegli il pezzo per l'altro). MAKOKA ne usa due strati (rotazioni + Magie) e
  ha più eccezioni (muro, risveglio, rabbia che si stacca, salto del turno).

### Pylos (David G. Royffe; Gigamic, 1993–94)
- **Giocatori / durata**: 2; 10–15 minuti.
- **Regole**: si costruisce una piramide di sfere; chi completa quadrati o linee del proprio colore recupera sfere. Vince chi conserva sfere
  per piazzare la cima.
- **Esperienza**: gestione di una riserva; il finale è deciso dal conteggio delle sfere rimaste.
- **Somiglianze**: come le Magie di MAKOKA, la riserva di sfere è un «tempo» che decide il finale. In entrambi i giochi, con gioco corretto,
  chi ha più riserva vince.
- **Differenze**: in Pylos la riserva si guadagna giocando bene. In MAKOKA le Magie si possono solo spendere (salvo la +1 allo spareggio):
  il vantaggio di riserva è soprattutto un vantaggio di *risparmio*.

### Onitama (Shimpei Sato, 2014; Arcane Wonders)
- **Giocatori / durata**: 2; 10–20 minuti.
- **Regole**: scacchi ridotti su 5×5; i movimenti possibili sono dati da 5 carte su 16 che passano da un giocatore all'altro.
- **Esperienza**: duello breve, varietà da carte estratte a ogni partita, profondità «da scacchi» in piccolo.
- **Somiglianze**: astratto breve per due, informazione perfetta (dopo la distribuzione), pubblico di giocatori di astratti moderni.
- **Differenze**: la varietà di Onitama viene dalla configurazione iniziale casuale (5 carte su 16). MAKOKA parte sempre dalla stessa posizione,
  quindi la teoria delle aperture si accumula: a 4 teste c'è una sola prima mossa vincente su 20.

### Santorini (Gordon Hamilton; 2004, edizione Roxley 2016)
- **Giocatori / durata**: 2–4; 20 minuti.
- **Regole**: due costruttori; si muove e si costruisce; vince chi sale al terzo livello. Nella versione Roxley ogni giocatore riceve un potere
  divino che «rompe una regola».
- **Esperienza**: astratto con forte asimmetria e rigiocabilità grazie ai poteri.
- **Somiglianze**: i poteri di Santorini e le Magie di MAKOKA sono eccezioni alle regole base, scelte dal giocatore.
- **Differenze**: in Santorini i poteri sono *permanenti e asimmetrici* (danno identità e varietà). In MAKOKA le Magie sono *uguali per
  tutti e consumabili* (danno gestione delle risorse, non varietà).

### Tiki Topple (Keith Meyers, Gamewright, 2008)
- **Giocatori / durata**: 2–4; circa 20 minuti.
- **Regole**: carte azione che spostano i tiki su e giù nella pila; punti segreti sulle posizioni finali.
- **Esperienza**: familiare, bluff e fortuna.
- **Somiglianze**: solo il **tema** (pila di teste-totem) e la manipolazione di una colonna di pezzi.
- **Differenze**: Tiki Topple è un gioco di carte con informazione nascosta e fortuna. MAKOKA è un astratto deterministico. Il confronto serve
  a una cosa sola: il tema del totem esiste già sul mercato, quindi non è un elemento distintivo.

## 3. Tabella di confronto qualitativo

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

## 4. Posizionamento

- **Cosa fa meglio dei comparabili.** Il nucleo meccanico è originale per quanto si è potuto verificare e genera una lotta di parità vera (simile a
  Dots and Boxes) con un materiale fisico molto semplice (4–6 pezzi). La tensione arriva in poche mosse. Il tema del totem rende leggibile la
  posizione (le teste «guardano» in una direzione), meglio di un astratto geometrico.
- **Cosa fanno meglio i comparabili.** Quarto e Pentago hanno regole senza eccezioni. Onitama e Santorini hanno varietà iniziale. Dots and Boxes ha
  una teoria umana insegnabile che premia lo studio. Pylos ottiene la gestione della riserva senza poteri speciali. Nessuno di questi giochi ha
  un potere a uso singolo che vale da solo una manche (§ 12 del rapporto).
- **Originalità.** Le singole meccaniche secondarie non sono originali (manche al meglio di tre, poteri consumabili, riserva che decide il finale).
  Originale, entro i limiti della ricerca, è il **nucleo rotazionale** e la sua **combinazione** con la lotta di parità dell'apertura.
- **Pubblico potenziale.** Giocatori di astratti brevi (fascia Quarto, Pentago, Onitama), giocatori online di partite rapide classificate, appassionati
  di giochi matematici (fascia Nim, Dots and Boxes). Il pubblico familiare (fascia Tiki Topple) è raggiungibile solo semplificando le Magie.
- **Previsioni commerciali**: nessuna. Mancano dati di mercato e di gradimento umano.
