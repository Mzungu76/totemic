# Makoka giocato da «umani»: fasi, percezione, colpi di scena e controllo

Analisi del 3 dicembre 2026. Fa seguito all'ottimizzazione degli effetti per i Tre giri e la Scintilla: la regola scelta («Tre effetti per giro», sotto) viene messa alla prova con bot che giocano come persone, non come motori perfetti, e confrontata con il gioco classico senza effetti che oggi è nell'app.

Domande:

1. quanto un umano riesce a capire il gioco, perché sia vario e con colpi di scena ma resti strategico e controllabile;
2. quale fase (apertura, medio gioco, finale) pesa di più sul risultato e in quale il giocatore *sente* di poter incidere;
3. come si comportano neofita, giocatore medio ed esperto, tra loro e contro sé stessi.

## 1. Le due regole confrontate

| | Classico (oggi nell'app) | Tre effetti per giro |
|---|---|---|
| Effetti | nessuno | ogni giocatore ha 3 effetti per giro; per ognuno sceglie Sonno o Rabbia e l'animale |
| Limiti | – | ogni animale riceve al massimo un effetto per giro; solo dopo l'apertura; uno alla volta, al posto di una mossa |
| Tre giri / Scintilla | al meglio di tre giri, chi perde inizia il giro dopo / un giro | identico: gli effetti si azzerano a ogni giro, quindi la Scintilla è un giro dei Tre giri |

Sonno e Rabbia funzionano come nel motore del gioco (`src/domain/interlock/sleep.ts`, `docs/effetti-archivio.md`). La Paura non è inclusa.

## 2. Come gioca un «umano» simulato

Ogni bot legge l'albero delle mosse solo fino alla sua **vista** e solo sulle mosse che **nota**, si distrae, a volte dimentica gli effetti, e ha imparato o no gli **schemi del finale**. Gli schemi sono la forma dei collegamenti aperti più gli effetti rimasti, associata all'esito più frequente: è ciò che un giocatore memorizza dopo molte partite.

| | Neofita | Medio | Esperto |
|---|---|---|---|
| Vista (mezzi turni letti in avanti) | 2 | 3 | 4 |
| Mosse che nota (proprie e dell'avversario) | 70% | 90% | 97% |
| Distrazioni (vede solo una vittoria immediata) | 30% dei turni | 10% | 3% |
| Mossa a caso | 5% | 2% | 0 |
| Pensa agli effetti, propri e altrui | metà dei turni | 85% | sempre |
| Schemi di finale imparati | nessuno | 1 collegamento aperto | 2 collegamenti aperti |
| Abitudini quando non vede differenze | chiude collegamenti (70%) | a volte chiude (30%); tiene gli effetti | tiene gli effetti |

C'è anche un **oracolo** (gioco perfetto), usato solo come metro.

**Taratura.** I parametri sono stati regolati sul gioco classico a 6 teste perché ogni livello batta quello sotto circa 3 volte su 4: il medio batte il neofita il 77% delle volte, l'esperto batte il medio l'80%, l'esperto batte il neofita il 93%. Sono circa 210–240 punti Elo per livello, come tra due fasce vicine di un circolo di scacchi. Poi **gli stessi giocatori** sono stati messi a giocare con i Tre effetti: ciò che cambia lo fa la regola, non i bot.

Partite giocate:
- per ogni coppia di livelli, in entrambi i ruoli: 400 giri nel classico e 300 con i Tre effetti;
- 150–200 partite ai Tre giri per coppia;
- a 4, 5 e 6 teste.

Il margine statistico è di circa ±3 punti percentuali. Se non è detto altro, i numeri sono a 6 teste, l'altezza predefinita dell'app.

### Cosa si misura

- **Ribaltone:** una mossa che, da posizione vinta, la consegna all'avversario. Il valore vero di ogni posizione è noto dal solutore esatto.
- **Fase decisiva:** la fase dell'ultimo ribaltone, dopo il quale l'esito non cambia più.
  - Apertura: le teste ancora singole.
  - Medio gioco: dopo l'apertura, con 3 o più collegamenti aperti.
  - Finale: 2 collegamenti aperti o meno.
- **Posta in gioco di una decisione:** esistono sia mosse che vincono sia mosse che perdono. Quindi la scelta conta davvero.
- **Posta percepita:** sulle decisioni con posta, quante volte il giocatore vede una differenza tra le mosse, cioè *sente* che la scelta conta.
- **Errore profondo / visibile:** dopo l'errore, l'avversario ha bisogno di almeno 8 mezzi turni per vincere (profondo) oppure di 3 o meno (visibile).
- **Controllo:**
  - quanti mezzi turni passano dall'ultimo ribaltone alla fine;
  - quante partite sono «decise presto», con 8 o più mezzi turni di gestione del vantaggio;
  - quante sono «in volata», con 2 o meno.
- **Rimonta dal finale:** vince chi, all'ingresso nel finale, era teoricamente perso.

## 3. Risultati

### 3.1 Dislivello tra i livelli (punteggio Elo)

Su un giro, in media sui due ruoli. Ai Tre giri conta la partita intera.

| Teste | Regola | Medio > neofita | Esperto > medio | Esperto > neofita | Tre giri: medio > neofita | Tre giri: esperto > medio |
|---|---|---|---|---|---|---|
| 4 | Classico | 80% (≈245 Elo) | 78% (≈220) | 94% | 91% | 85% |
| 4 | Tre effetti | 89% (≈370) | 85% (≈300) | 99% | 96% | 92% |
| 5 | Classico | 79% (≈235) | 80% (≈240) | 93% | 89% | 91% |
| 5 | Tre effetti | 90% (≈380) | 82% (≈270) | 99% | 100% | 88% |
| 6 | Classico | 77% (≈210) | 80% (≈240) | 93% | 90% | 88% |
| 6 | Tre effetti | **91% (≈400)** | **76% (≈200)** | 99% | 96% | 87% |

- Con i Tre effetti **il salto da neofita a medio quasi raddoppia** (da ≈210 a ≈400 Elo). Il salto da medio a esperto resta simile (≈200–300).
- **Non dipende dal fatto che il neofita dimentica gli effetti.** Con attenzione piena agli effetti il medio lo batte comunque l'87–89% delle volte. Dipende da due cose:
  - i giri durano di più (a 6 teste, tra medi, da 16 a 23 mezzi turni);
  - il finale con gli effetti premia chi legge anche solo un mezzo turno in più.
- I Tre giri amplificano il dislivello, come previsto: è il loro scopo per l'Elo.
- **Chi inizia** vince tra il 46% e il 53% in tutte le coppie e con entrambe le regole. Il vantaggio teorico di chi inizia, visto con i motori perfetti, a livello umano non si sente.

### 3.2 Dove si decide la partita

Fase dell'ultimo ribaltone, a 6 teste:

| Coppia | Classico: apertura / medio / finale | Tre effetti: apertura / medio / finale |
|---|---|---|
| Neofita – neofita | 21% / 8% / **71%** | 18% / 10% / **72%** |
| Medio – medio | 10% / 28% / **61%** | 8% / 19% / **73%** |
| Esperto – medio | 18% / **54%** / 28% | 7% / 31% / **62%** |
| Esperto – esperto | 10% / **69%** / 21% | 5% / 46% / **49%** |

Nel classico il baricentro si sposta con l'abilità.
- I principianti si giocano tutto nel finale.
- Gli esperti nel medio gioco: per loro il finale è risolto, perché conoscono tutte le 30 forme possibili, affidabili al 100%.

Con i Tre effetti **il finale resta decisivo a ogni livello**. Anche tra esperti metà delle partite si decide lì. L'apertura pesa sempre poco (5–20%) e con gli effetti ancora meno.

### 3.3 Quanto il giocatore sente di incidere, fase per fase

6 teste. Per ogni fase: quota di decisioni con posta / posta percepita / errori da posizione vinta.

| Livello | Fase | Classico | Tre effetti |
|---|---|---|---|
| Neofita | Apertura | 91% / 1% / 88% | 89% / 1% / 87% |
| | Medio gioco | 79% / 12% / 81% | 56% / 16% / 66% |
| | Finale | 51% / 62% / 57% | 59% / 58% / 62% |
| Medio | Apertura | 91% / 7% / 88% | 91% / 2% / 88% |
| | Medio gioco | 80% / 53% / 75% | 57% / 44% / 43% |
| | Finale | 52% / 93% / 33% | 66% / 95% / 27% |
| Esperto | Apertura | 73% / 14% / 87% | 73% / 1% / 86% |
| | Medio gioco | 53% / 85% / 56% | 38% / 43% / 46% |
| | Finale | 51% / 98% / **8%** | 44% / **100%** / **17%** |

Come sono fatti gli errori:
- **Esperto, nel finale:** con i Tre effetti l'89% dei suoi errori è profondo, contro il 5% nel classico.
- **Medio, nel finale:** il 73%, contro il 4%.
- **Medio gioco:** in entrambe le regole gli errori di medi ed esperti sono quasi tutti profondi (66–99%).

Uso degli effetti, in percentuale delle decisioni:
- nel medio gioco: 1–2% per medi ed esperti, 10% per i neofiti;
- nel finale: 20–30%.

### 3.4 Varietà, colpi di scena e controllo

6 teste, valori per giro:

| | Classico, medio–medio | Tre effetti, medio–medio | Classico, esperto–esperto | Tre effetti, esperto–esperto |
|---|---|---|---|---|
| Mezzi turni | 15.6 | 22.7 | 19.9 | 36.9 |
| Ribaltoni dopo l'apertura | 2.9 | 3.6 | 3.6 | 5.0 |
| Rimonte dal finale | 38% | 45% | 18% | **33%** |
| Mezzi turni dall'ultimo ribaltone alla fine | 3.1 | 5.0 | 6.0 | **17.5** |
| Partite decise presto (≥8 mezzi turni di gestione) | 2% | 22% | 26% | **75%** |
| Partite in volata (≤2) | 43% | 42% | 10% | 13% |
| Effetti giocati (di cui nel finale) | – | 2.1 (2.1) | – | 3.8 (3.6) |
| Vince chi ha usato effetti mentre era sotto | – | 35% | – | 19% |

Altri dati:
- **Prime 8 mosse:** diverse in praticamente ogni partita, con entrambe le regole. Gli umani simulati non ripetono le stesse aperture, quindi questa misura non distingue le due regole.
- **Apertura:** a ogni livello ci sono circa 6.5 ribaltoni per giro. Le mosse dell'apertura sono quasi tutte «sbagliate» rispetto al gioco perfetto, ma poi la partita le assorbe.

## 4. Conclusioni ragionate

**1. L'apertura è una nebbia innocua.** Nessun livello la percepisce:
- un esperto vede una differenza tra le mosse solo nell'1–14% dei casi;
- tutti «sbagliano» l'85–88% delle volte;
- eppure decide solo il 5–20% delle partite, perché il medio gioco la riassorbe.

Il giocatore ha ragione a sentire che lì conta poco. È una fase di preparazione: va tenuta breve e leggera, e la scelta di non usare effetti in apertura è confermata. Nel classico resta un rischio a lungo termine: c'è una sola prima mossa vincente su 30, che i giocatori più assidui finirebbero per studiare. Con i Tre effetti le prime mosse vincenti sono 4 e l'apertura pesa ancora meno.

**2. Il finale è la fase che i giocatori sentono di più, e con i Tre effetti diventa il cuore della partita.**
- *Nel classico* il finale ha due facce:
  - per i principianti è tutto: vi si decide il 71% delle partite;
  - per l'esperto è meccanico: sbaglia l'8% delle volte e decide solo il 21% delle partite tra esperti, perché bastano 30 forme imparate a memoria.
- *Con i Tre effetti* il finale decide il 49–73% delle partite a tutti i livelli:
  - l'esperto sente sempre la posta (100%) ma non riesce a calcolarla fino in fondo: sbaglia il 17% delle volte, con errori profondi;
  - le forme da imparare diventano 480, affidabili al 98%;
  - si giocano 2–4 effetti per giro, quasi tutti lì.

È la tensione cercata: **so che conta, ho gli strumenti, ma non è risolto**. L'obiettivo «finale aperto, non meccanico» è raggiunto pienamente.

**3. Il medio gioco diventa più indulgente, ma non più leggibile.** Con i Tre effetti contano meno decisioni (per l'esperto dal 53% al 38%) e i medi sbagliano molto meno (dal 75% al 43%): ci sono meno trappole e si viene puniti meno. Però la percezione cala: l'esperto vede la differenza tra le mosse solo nel 43% dei casi, contro l'85% del classico, perché gli effetti dell'avversario rendono più incerto ciò che si legge.

Gli effetti nel medio gioco quasi non si usano: i giocatori bravi li tengono per il finale. Il terzo obiettivo («scelte meno opache nel medio gioco») è quindi raggiunto **solo a metà**: è più difficile perdere lì, ma non è più facile capire perché una mossa sia migliore di un'altra. L'aumento di precisione misurato nell'ottimizzazione precedente va letto così: meno mosse perdenti, non più chiarezza.

**4. Colpi di scena e controllo convivono.** Con i Tre effetti ci sono più ribaltoni e più rimonte dal finale (tra esperti dal 18% al 33%). Gli effetti funzionano da strumento di rimonta: nel 19–41% delle partite, secondo la coppia di livelli, vince chi li ha usati mentre era sotto.

Allo stesso tempo, tra esperti tre partite su quattro si decidono presto e poi vanno gestite a lungo (17 mezzi turni in media). Chi passa in vantaggio deve mantenerlo con abilità, mentre chi è sotto ha ancora mezzi per rientrare. È l'equilibrio tra varietà e controllo che cercavi.

**5. Elo: il gioco con gli effetti misura meglio l'abilità, ma è duro per chi inizia.**
- Il dislivello neofita→medio passa da ≈210 a ≈400 Elo. Per un punteggio Elo è un buon segno: il risultato dipende dall'abilità e il punteggio si muove in modo affidabile.
- Per l'ingresso dei nuovi giocatori, però, un neofita contro un medio vince il 9% dei giri e il 4% delle partite ai Tre giri.
- Il salto medio→esperto cresce poco (a 6 teste addirittura cala): il gioco non diventa un dominio esclusivo dei migliori.

Contromisure possibili:
- abbinare gli avversari per Elo;
- consigliare la Scintilla a chi comincia (un giro solo lascia più spazio alla sorpresa);
- aiuti visivi nel finale, per esempio mostrare quali collegamenti un Sonno o una Rabbia bloccherebbero.

**6. Equilibrio.** A livello umano chi inizia vince il 46–53% dei giri con entrambe le regole e a ogni altezza.

### In sintesi

| Obiettivo | Classico | Tre effetti |
|---|---|---|
| Profondità e longevità | finale imparabile in fretta (30 forme), apertura studiabile | finale ricco (480 forme), più partite giocate a lungo, abilità molto premiata |
| Finale aperto | meccanico per chi è esperto | **raggiunto**: decisivo e sentito a ogni livello |
| Medio gioco meno opaco | opaco ma decisivo tra esperti | **a metà**: più indulgente, non più leggibile |
| Colpi di scena con controllo | volate e finali secchi | **raggiunto**: rimonte e gestione del vantaggio |
| Ingresso dei nuovi giocatori | dislivelli moderati | dislivello neofita→medio forte: servono abbinamento e aiuti |

**Raccomandazione.** Adottare i Tre effetti per i Tre giri (Elo) e la Scintilla. Il punto da migliorare è il medio gioco: serve qualcosa che spinga a usare un effetto prima del finale. Tre idee, ancora da misurare:
- uno dei tre effetti scade quando si entra nel finale («usalo o perdilo»);
- un effetto riservato al medio gioco;
- un'interfaccia che mostri le minacce a una mossa.

Posso provarle con questi stessi bot.

## 5. Limiti

- **Bot, non persone.** I parametri dei livelli li ho scelti io e li ho tarati sul classico a 6 teste. Un'altra taratura sposterebbe i numeri, ma difficilmente il confronto tra le regole: il risultato principale (finale decisivo, salto neofita→medio) resta anche cambiando l'attenzione agli effetti.
- **Niente apprendimento nel tempo.** L'«esperto» conosce già gli schemi del finale; nessun livello impara partita dopo partita.
- **Paura esclusa.** Gli effetti simulati sono solo Sonno e Rabbia.
- **Campione.** 300–400 giri per coppia di livelli: margine di circa ±3 punti percentuali.

## Riprodurre

```bash
cd docs/analisi-indipendente/strumenti/umani
g++ -O2 -std=c++17 -o human human.cpp
MODE=0 ./human 6 400 200                       # classico, 6 teste: 400 giri per coppia, 200 partite ai Tre giri
MODE=3 K=3 NOOPEN=1 ./human 6 300 150          # Tre effetti (circa 10 minuti e 8 GB di memoria a 6 teste)
python3 summ.py ../../dati/umani/logs_h_k3_n6.txt   # tabelle riassuntive
# livelli diversi: LV0 / LV1 / LV2 = vista,distrazioni,attenzione effetti,schemi,progresso,risparmio,mossa a caso,mosse notate
LV0=2,0.3,1.0,0,0.7,0,0.05,0.7 MODE=3 K=3 NOOPEN=1 ./human 5 300 150
```

`fx_eval2.cpp` è il laboratorio dell'ottimizzazione degli effetti: varianti, equilibrio e Tre giri con motori forti. I suoi risultati sono in `dati/umani/ottimizzazione-effetti/`.
