---
title: "SPEZZA E SIGILLA – DUE REGOLE PER ALLARGARE IL GIOCO SENZA EFFETTI"
date: "2 dicembre 2026"
lang: it
---

# SPEZZA E SIGILLA – DUE REGOLE PER ALLARGARE IL GIOCO SENZA EFFETTI

**Gioco di partenza:** Makoka senza effetti (apertura a teste singole, classico, Makoka), come nel rapporto 03.\
**Vincoli dati dall'autore:**
- intoccabile solo l'obiettivo Makoka;
- deve funzionare al tavolo e in app;
- niente caso, informazione perfetta;
- al massimo due regole brevi;
- ammessi teste in più, segnalini e Fuoco mobile;
- le ripetizioni si gestiscono con una regola anti-ripetizione.

**Criteri di riuscita:**
- finale non memorizzabile;
- decisioni leggibili (non tutte nell'apertura);
- equilibrio;
- gioco più grande da calcolare.

**Stato:** adottata nel gioco il 2 dicembre 2026 al posto degli effetti nei Tre giri (vedi `docs/versioni.md`). Nel gioco il sigillo è un cartello rotondo di divieto che fluttua accanto al giunto. Aggiunta poi la regola delle «teste in lite» (il giunto appena spezzato non si richiude nella mossa subito dopo; `docs/versioni.md`). Il 2 dicembre 2026, su richiesta dell'utente, è stata **tolta dall'app** (si torna al gioco base classico); motore, bot, grafica e test restano nel repository per riattivarla.\
**Data:** 2 dicembre 2026. **Strumento:** `strumenti/variant.cpp` (solutore esatto per giochi con cicli e agenti). Dati in `dati/regole-nuove/`.

Etichette: **[ESATTO]** calcolo completo; **[SIM]** simulazione; **[IPOTESI]** da verificare.

---

## 1. La proposta

> **1. Spezza.** Puoi girare un gruppo partendo da una sua testa qualsiasi, anche a metà, oppure staccarlo dal Fuoco: le teste sotto restano ferme. Si gira sempre in senso orario e ci si ferma al primo allineamento.
>
> **2. Sigilla.** Dove hai spezzato metti un sigillo. In quel punto non si potrà più spezzare fino alla fine del giro.

Tutto il resto resta com'è: apertura a teste singole, gruppi incollati, stop al primo allineamento, Makoka. Il sigillo è un segnalino da mettere sul giunto tra due teste (un anello, una pietra). Per il giunto con il Fuoco basta una pietra accanto alla base. Ne servono al massimo 6 per un totem da 6 teste. La regola anti-ripetizione non serve: il sigillo garantisce da solo che ogni giro finisca.

**Perché funziona.** Senza effetti un collegamento chiuso resta chiuso per sempre, e l'esito dipende solo dagli scarti tra le teste (rapporto 03). Con *Spezza* i collegamenti si possono riaprire, quindi il finale non è più un imbuto. Con *Sigilla* ogni giunto si può riaprire una volta sola, quindi il giro progredisce sempre. Inoltre il totem si ricorda **dove** è già stato spezzato: un'informazione che il gioco base non ha, e che fa crescere le posizioni possibili.

---

## 2. Risultati

### 2.1 Grandezza del gioco [ESATTO]

Stati raggiungibili in Scintilla (un giro):

| Teste | Gioco base senza effetti | Spezza + Sigilla (senza staccare dal Fuoco) | **Spezza + Sigilla (proposta)** | Crescita |
|---|---|---|---|---|
| 4 | 1.966 | 11.031 | **21.391** | ×11 |
| 5 | 12.426 | 129.051 | **253.451** | ×20 |
| 6 | 77.685 | 1.523.990 | **3.016.950** | ×39 |
| 7 | 481.740 | — | **36.033.479** | ×75 |

La crescita aumenta con l'altezza, all'incirca raddoppia a ogni testa in più. Con 7 teste (una testa aggiunta) il gioco ha 36 milioni di stati, contro mezzo milione del gioco base a 7. Con il gioco perfetto una partita a 6 teste dura 200 mezzi turni invece di 91.

### 2.2 Il finale non si legge più dalla forma [ESATTO]

| | Gioco base | Proposta |
|---|---|---|
| Posizioni con 2 collegamenti aperti (6 teste) | 375 | 24.000 |
| L'esito dipende solo dagli scarti? | sì, 100% (25 forme, regola di una riga) | **no: 83%** |
| Prime mosse vincenti (6 teste) | 1 su 30 | 1 su 30 |

Con due collegamenti aperti contano ancora i giunti non sigillati, cioè dove si può ancora spezzare. Un finale «chiuso» si può riaprire.

### 2.3 Dove si decide la partita [SIM]

Errori decisivi (mosse che trasformano una posizione vinta in persa), divisi per fase; 200–300 partite per riga.

| Giocatori, teste | Sistema | Apertura | 4+ aperti | 3 aperti | 1–2 aperti |
|---|---|---|---|---|---|
| AB5 contro AB5, 6 | base | **64%** | 25% | 8% | 3% |
| AB5 contro AB5, 6 | proposta | **33%** | 41% | 19% | 7% |
| AB5 contro AB5, 4 | base | 66% | 14% | 14% | 6% |
| AB5 contro AB5, 4 | proposta | 35% | 19% | 33% | 13% |
| AB7 contro AB7, 4 | base | 65% | 15% | 17% | 2% |
| AB7 contro AB7, 4 | proposta | 41% | 17% | 30% | 11% |

Con la proposta le decisioni si spostano dall'apertura, dove chi calcola poco gioca quasi a caso, al centro e al finale della partita. Anche i giocatori forti sbagliano di più: AB5 contro AB5 a 6 teste sbaglia il 73% delle posizioni vinte invece del 66%.

### 2.4 Equilibrio [ESATTO, SIM]

| Teste | Gioco base, chi inizia vince (ε = 2% / 10%) | Proposta (ε = 2% / 10%) | Con gioco perfetto |
|---|---|---|---|
| 4 | 76,7% / 53,2% | **61,0% / 50,5%** | vince chi inizia (in entrambi) |
| 6 | 60,5% / 49,9% | **49,9% / 50,2%** | vince chi inizia (in entrambi) |

ε = probabilità di mossa casuale del giocatore perfetto; 2.000 partite per cella, ±2,2 punti.

Il vantaggio pratico di chi inizia si riduce molto: a 6 teste sparisce anche con giocatori quasi perfetti. Con gioco perfetto vince ancora chi inizia. In un gioco senza caso, senza patte e con una partenza fissa è inevitabile (teorema di Zermelo): un lato vince sempre. La proposta lo rende più difficile da sfruttare, non lo elimina. Per eliminarlo serve una partenza non fissa o la regola della torta (rapporto 02).

### 2.5 Profondità [SIM]

| | Gioco base | Proposta |
|---|---|---|
| AB5 contro AB3, 4 / 6 teste | 89% / 85% | 91% / 89% |
| AB5 e AB7 contro il Perfetto | 0% | 0% |
| Durata AB5 contro AB5, 6 teste | 20 mezzi turni | 34 mezzi turni |

La scala di abilità resta netta. La partita tra giocatori forti si allunga del 60–70%.

---

## 3. Le altre regole provate, e perché le scarto [ESATTO]

Ho provato una per una e a coppie sette regole compatibili con i vincoli, a 4 teste, sia dal totem allineato sia con l'apertura classica, con la regola del ko (vietato rifare la posizione di prima della mossa avversaria):
- **spezzare senza sigillo**;
- **girare anche in senso antiorario**;
- **scambiare due teste vicine**;
- **mettere la cima sotto la base**;
- **girare il Fuoco** di uno scatto;
- **girare il Fuoco trascinando il gruppo sulla base**;
- **girare un gruppo trascinando le teste sopra** (la vecchia regola).

| Esito | Regole |
|---|---|
| **Cicli infiniti**: il 69–95% delle posizioni non ha un vincitore forzato, e la partenza stessa è «infinita» | qualsiasi regola che riapra i collegamenti senza consumare nulla: spezzare, antiorario, scambio, cima sotto, Fuoco (anche a coppie) |
| **Partita lampo**: dal totem allineato chi inizia o chi risponde vince in 2–3 mezzi turni | quasi tutte le regole senza apertura |
| **Nessun guadagno sul finale** (25 forme, purezza 100%) | trascinare le teste sopra (gioco 14 volte più grande ma stesso finale) |

Lezione: ogni regola che riapre il totem deve consumare qualcosa che non torna. Se non lo fa, chi sta perdendo può sempre rompere un allineamento e la partita non finisce. Il ko semplice non basta. Il sigillo è il «qualcosa che non torna» più semplice: non è una risorsa di un giocatore (nessuno ne possiede di più, quindi non c'è conteggio, a differenza degli effetti), è un segno sul totem.

Varianti del sigillo:
- **Spezzare di un solo scatto:** finale ancora quasi una tabella (purezza 98–99%). Scartata.
- **Senza staccare dal Fuoco:** metà degli stati ed equilibrio peggiore (68,6% a 4 teste con ε = 2%). Scartata.
- **Partire dal totem allineato senza apertura:** chi risponde rimette a posto il pezzo spezzato e fa Makoka in 2 mezzi turni. Scartata: l'apertura classica resta necessaria.
- **Costruire il totem durante la partita** (infilare una testa dove si vuole, rivolta come si vuole): non fa crescere il gioco (9.330 stati a 5 teste) e lascia il finale uguale. Insieme al sigillo non aggiunge nulla.

---

## 4. Valutazione rispetto ai criteri

| Criterio | Esito | Prova |
|---|---|---|
| Finale non memorizzabile | **sì, in parte** | 24.000 posizioni a 2 aperti invece di 375; esito non determinato dalla forma (83%); errori dei forti con 1–2 aperti da 2–3% a 7–13% |
| Decisioni leggibili | **sì** | errori decisivi in apertura da 64–66% a 33–41% |
| Equilibrio | **sì in pratica, no in teoria** | ε = 2%: 61% a 4 teste, 50% a 6; con gioco perfetto vince chi inizia (inevitabile) |
| Gioco più grande | **sì** | ×11 / ×20 / ×39 / ×75 da 4 a 7 teste |
| Due regole, al tavolo e in app | **sì** | due frasi, un segnalino per giunto, nessun conto da tenere a mente oltre ai sigilli visibili |
| Obiettivo Makoka intatto | **sì** | invariato |

---

## 5. Rischi e verifiche da fare

- **Durata:** le partite si allungano del 60–70% tra giocatori forti. In Tre Lune può pesare. Da misurare in minuti con persone. *Opzione:* usare Spezza e Sigilla solo in Scintilla, oppure a 5 teste [IPOTESI].
- **Sensazione di «disfare»:** spezzare un allineamento appena fatto dall'avversario può essere percepito come distruttivo. Il sigillo limita la cosa a una volta per giunto. Da verificare in playtest [IPOTESI].
- **Leggibilità al tavolo:** bisogna vedere i sigilli e i gruppi insieme. Un sigillo ben visibile (anello colorato) è essenziale.
- **App:** il Maestro perfetto non è più facile da mettere nel telefono a 6 teste (3 milioni di stati in Scintilla, molti di più in Tre Lune). Servirebbe una ricerca limitata come nel gioco con effetti.
- **Valore teorico:** resta «vince chi inizia». Se l'obiettivo è l'equilibrio anche tra esperti, va aggiunta una partenza non fissa (rapporto 02, A2), che è un intervento separato.
- **Interazione con l'Annuncio di Makoka** (rapporto 03): con Spezza e Sigilla un finale a 2 aperti non è più sempre deciso, quindi l'Annuncio va applicato solo quando tutti i giunti chiusi sono sigillati.
- **Tre Lune:** il valore con i giri non è stato calcolato (solo Scintilla). Con i sigilli che si azzerano a ogni giro, ogni giro è una Scintilla, quindi lo schema dei giri resta quello del gioco senza effetti (A–B–A con gioco perfetto) [IPOTESI fondata].

## 6. Limiti

- Tutti i giocatori sono programmi (alpha-beta a profondità 3, 5 e 7, perfetto con errori casuali); nessun playtest.
- Le simulazioni sono a 4 e 6 teste; 7 teste solo per la grandezza.
- Le alternative sono state provate in una sola formulazione ciascuna; altre formulazioni potrebbero comportarsi diversamente.
- La regola anti-ripetizione provata è il ko semplice; un ko più forte (vietato ripetere qualsiasi posizione del giro) non è stato calcolato esattamente, perché lo stato crescerebbe con la storia della partita.
