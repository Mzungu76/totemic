# Tre effetti per tutta la partita, senza ricarica

> Seguito: `07-gettoni-e-spareggio.md` (bot che pianificano, un gettone in più allo spareggio, regola adottata nell'app il 03/12/2026).

Analisi del 3 dicembre 2026. Ripete lo studio del rapporto 05 (bot «umani» neofita, medio ed esperto) sulla variante chiesta: **3 effetti a giocatore per l'intera partita a Tre giri**, senza ricarica a fine giro. La confronta con la regola del rapporto 05 («Tre effetti per giro», con ricarica).

## 1. Regola misurata

| | Con ricarica (rapporto 05) | **Senza ricarica (questo rapporto)** |
|---|---|---|
| Effetti | 3 a giocatore **a ogni giro** | 3 a giocatore **per tutta la partita**: quelli usati non tornano |
| Scelta | Sonno o Rabbia, sull'animale che si vuole | uguale |
| Animali | ognuno riceve al massimo un effetto per giro | uguale: gli animali tornano liberi a ogni giro, non tornano i gettoni |
| Quando | solo dopo l'apertura, uno alla volta, al posto di una mossa | uguale |
| Scintilla | 3 effetti nel solo giro | **identica**: un giro solo, 3 effetti |

La differenza riguarda solo i Tre giri. La Scintilla resta com'è.

## 2. Metodo

- **Bot «umani».** Sono gli stessi tre livelli del rapporto 05, con la stessa taratura. Si aggiunge una sola cosa: medio ed esperto danno un piccolo valore ai gettoni che conservano (peso 4 il medio, 8 l'esperto). È una preferenza che conta quando la loro lettura non vede differenze tra le mosse. Il valore si azzera nel giro decisivo sull'1-1, dove i gettoni non servono più dopo. Il neofita non ci pensa.
- **Partite.** 300 partite complete ai Tre giri per ogni coppia di livelli (stesso livello e livelli diversi), a 4, 5 e 6 teste. Le stesse coppie sono state giocate anche con la ricarica, per confronto. Chi perde un giro inizia il successivo.
- **Solutore esatto dell'intera partita.** Nuovo, a 4 e 5 teste: risolve i Tre giri come un unico gioco, con punti e gettoni che passano da un giro all'altro. Dice cosa farebbe un giocatore perfetto *nella partita*, che non è lo stesso di un giocatore perfetto *nel giro*. A 6 teste servirebbero più di 15 GB di memoria. Lì ho risolto esattamente ogni giro per ogni combinazione di gettoni a inizio giro: sono 16, da 3/3 a 0/0.

Margine statistico: circa ±3 punti percentuali sulle percentuali di vittoria, di più sulle misure del giro 3, che si gioca solo in una parte delle partite.

## 3. Cosa dice il gioco perfetto

### 3.1 Un gettone in più vale un giro

Ogni giro risolto in modo esatto, a 6 teste, secondo i gettoni a inizio giro (chi inizia contro chi risponde):

| Chi inizia ha \ chi risponde ha | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| **0** | vince chi inizia | perde | perde | perde |
| **1** | vince | vince | perde | perde |
| **2** | vince | vince | vince | perde |
| **3** | vince | vince | vince | vince |

**Con il gioco perfetto chi ha più gettoni vince il giro, sempre.** A parità vince chi inizia a 4 e 6 teste; a 5 teste vince chi inizia con 0 o 1 gettone a testa, chi risponde con 2 o 3. Un solo gettone di vantaggio decide il giro.

### 3.2 La partita intera (solutore esatto, 4 e 5 teste)

| | 4 teste, con ricarica | 4 teste, senza ricarica | 5 teste, con ricarica | 5 teste, senza ricarica |
|---|---|---|---|---|
| Posizioni della partita | 0.85 M | **2.85 M** (×3.4) | 12.8 M | **36.2 M** (×2.8) |
| Esito con gioco perfetto | vince chi inizia il 1° giro | vince chi inizia il 1° giro | vince chi risponde | **vince chi inizia il 1° giro** |
| Perfetto nella partita contro perfetto solo nel giro | 50% | **100%** | 50% | **100%** |
| Posizioni del 1° giro vinte in cui una mossa che vince il giro perde la partita | 0% | **15%** | 0% | **20%** |
| Posizioni del 1° giro in cui conviene perdere il giro per vincere la partita | 0% | **7%** | 0% | **3%** |

Gettoni a inizio giro, con entrambi i giocatori perfetti nella partita, a 5 teste:

| | Giro 1 | Giro 2 | Giro 3 |
|---|---|---|---|
| Gettoni di ciascuno | 3 | 2.5 | 0.4 |

Le partite arrivano sempre al terzo giro. Chi gioca bene il giro ma non la partita spende subito e perde sempre. Chi è perfetto nella partita contro di lui lascia andare il primo giro e arriva ai successivi con 3 gettoni contro 1, poi 2 contro 0.

**Senza ricarica nasce quindi un vero livello strategico in più:** quando spendere e quando conservare. La differenza tra gioco perfetto e gioco solo tattico passa dal 50% al 100%, e lo spazio degli stati triplica.

## 4. Cosa fanno gli «umani» (6 teste)

### 4.1 Risultati delle partite

| Partita ai Tre giri | Con ricarica | Senza ricarica |
|---|---|---|
| Medio > neofita | 97% | 97% |
| Esperto > neofita | 100% | 100% |
| Esperto > medio | 88% | 88% |
| Vince la partita chi perde il 1° giro (esperto–esperto) | 23% | 23% |
| Partite finite 2-0 (esperto–esperto) | 49% | 59% |
| Chi inizia il 1° giro vince la partita | 49–51% | 50–54% |

A 6 teste la classifica tra i livelli non cambia. A 4 e 5 teste l'esperto batte il medio un po' meno spesso senza ricarica: 83% invece di 94% a 4 teste, 84% invece di 91% a 5. Il motivo: l'esperto simulato spende presto e arriva al terzo giro con meno gettoni del medio.

### 4.2 I gettoni giro per giro

Gettoni di ciascuno a inizio giro, effetti giocati nel giro (in totale) e quota di finali raggiunti con un effetto ancora disponibile:

| Coppia | Giro 1 | Giro 2 | Giro 3 |
|---|---|---|---|
| Esperto–esperto, con ricarica | 3 · 3.9 effetti · 100% | 3 · 4.0 · 100% | 3 · 4.1 · 100% |
| **Esperto–esperto, senza ricarica** | 3 · 3.8 · 100% | **1.1 · 1.0 · 88%** | **0.7 · 0.5 · 63%** |
| Medio–medio, con ricarica | 3 · 2.2 · 100% | 3 · 2.2 · 100% | 3 · 2.2 · 100% |
| **Medio–medio, senza ricarica** | 3 · 1.9 · 100% | **2.0 · 1.4 · 96%** | **1.4 · 1.1 · 88%** |
| Neofita–neofita, senza ricarica | 3 · 0.7 · 100% | 2.6 · 0.7 · 100% | 2.3 · 0.7 · 99% |

Nel primo giro gli «umani» spendono quasi come con la ricarica: l'esperto usa circa 1.9 gettoni su 3. È l'opposto del giocatore perfetto, che nel primo giro ne usa mezzo.

### 4.3 Il terzo giro: chi ha più gettoni vince

| Coppia | Giri 3 con gettoni diversi | Chi ne ha di più vince il giro 3 |
|---|---|---|
| Esperto–esperto | 63% | **83%** |
| Medio–medio | 61% | 61% |
| Neofita–neofita | 56% | 51% |

A 5 teste gli esperti arrivano all'87%, a 4 teste all'85%.

### 4.4 Giri 2 e 3 tra esperti: più corti e con meno colpi di scena

| Esperto–esperto | Con ricarica (giri 2 / 3) | Senza ricarica (giri 2 / 3) |
|---|---|---|
| Mezzi turni per giro | 38 / 37 | **22 / 21** |
| Ribaltoni nel medio gioco + finale | 5.5 / 4.7 | **0.7 / 1.6** |
| Rimonte dal finale | 38% / 36% | **15% / 18%** |
| Fase decisiva, medio gioco / finale | giro 2: 40% / 55%; giro 3: 44% / 49% | giro 2: 43% / 51%; giro 3: **60% / 37%** |
| Errori dell'esperto nel finale (tutti i giri) | 16% | **6%** |

Con pochi gettoni il gioco torna verso il classico. Il finale si legge meglio, l'esperto sbaglia meno e si ribalta meno. Nel medio–medio l'effetto c'è ma è più debole: le rimonte dal finale restano al 47–49%.

### 4.5 Percezione (tutti i giri, 6 teste)

| Livello e fase | Con ricarica: posta / percepita / errori | Senza ricarica |
|---|---|---|
| Esperto, medio gioco | 43% / 44% / 45% | 40% / 51% / 30% |
| Esperto, finale | 48% / 99% / 16% | 55% / 99% / 6% |
| Medio, medio gioco | 57% / 42% / 47% | 51% / 35% / 39% |
| Medio, finale | 65% / 94% / 29% | 57% / 90% / 25% |

Senza ricarica, nei giri 2 e 3 contano meno decisioni e si sbaglia meno. Il guadagno di leggibilità viene dal fatto che restano pochi effetti, non da scelte più chiare.

## 5. Conclusioni ragionate

**1. Senza ricarica il gioco guadagna profondità strategica vera.** La gestione dei gettoni tra un giro e l'altro è un livello di gioco nuovo, e il solutore lo dimostra:
- chi gioca perfettamente la partita batte sempre chi gioca perfettamente solo il giro;
- nel primo giro una posizione vinta su cinque nasconde una mossa che vince il giro ma perde la partita;
- a volte conviene perdere apposta il primo giro.

È il tipo di schema non banale che allunga la vita del gioco: si impara «il primo giro si può lasciare», poi si impara quando non si può. Si legge anche bene. I gettoni rimasti sono visibili a tutti, e tra esperti chi arriva al terzo giro con più gettoni lo vince l'83% delle volte: è un vantaggio che si costruisce e si difende, cioè controllo.

**2. Ma impoverisce proprio il giro che decide la partita.** Senza ricarica, tra esperti:
- il terzo giro parte con meno di un gettone a testa;
- solo il 63% dei finali ha ancora un effetto disponibile, contro il 100% con la ricarica;
- le rimonte dal finale scendono dal 36% al 18%;
- i ribaltoni crollano, e il giro dura circa la metà.

L'obiettivo 2 (finale aperto, non meccanico) peggiora nel momento più importante. Il gioco perfetto lo conferma: un gettone in più decide il giro, quindi il terzo giro rischia di essere deciso già prima di cominciare.

**3. Gli umani non sono ancora pronti a sfruttarla, e quando lo saranno cambierà il ritmo.** I bot «umani», anche l'esperto, spendono nel primo giro quasi come con la ricarica. Il giocatore perfetto invece conserva: mezzo gettone nel primo giro, quasi tutto il resto nel secondo. Con l'esperienza i giocatori impareranno a risparmiare, e allora:
- il primo giro diventerà povero di effetti;
- i gettoni si concentreranno nel secondo;
- il terzo resterà comunque magro.

Gli effetti non saranno più distribuiti sull'intera partita.

**4. Cosa non cambia.**
- Le gerarchie tra livelli: a 6 teste l'esperto batte il medio l'88% delle volte in entrambe le versioni.
- Le rimonte dopo un primo giro perso: 23–30% in entrambe.
- Il vantaggio di chi inizia, che a livello umano non si sente.
- La Scintilla.

### Confronto sui tre obiettivi

| Obiettivo | Con ricarica | Senza ricarica |
|---|---|---|
| Profondità e longevità | finale ricco in ogni giro | **più profonda**: strategia tra i giri, stati ×3 |
| Finale aperto | **in ogni giro**, decisivo compreso | buono nel giro 1, sempre più povero nei giri 2–3 (63% di finali con effetti tra esperti) |
| Medio gioco leggibile | indulgente, non più leggibile | come con la ricarica nel giro 1; più semplice nei giri 2–3 perché restano pochi effetti |
| Colpi di scena con controllo | rimonte e gestione del vantaggio in ogni giro | più controllo (il vantaggio in gettoni pesa), meno colpi di scena nei giri 2–3 |

**Raccomandazione.** Così com'è, la versione senza ricarica scambia il finale aperto del giro decisivo con uno strato strategico in più. Per i tuoi obiettivi la ricarica resta la base migliore.

Lo strato strategico però vale, e si può prendere senza svuotare il terzo giro con una via di mezzo. Proposte da misurare con questi stessi strumenti:
- **(a) Avanzi che passano:** 3 effetti a ogni giro, e quelli non usati si aggiungono al giro dopo, fino a un massimo di 4 o 5. Conservare conviene, ma nessuno arriva al giro decisivo a secco.
- **(b) Fissi più riserva:** 2 effetti per giro più 2 «di riserva» per tutta la partita, spendibili in qualunque giro.
- **(c) Minimo garantito:** senza ricarica, ma ognuno comincia ogni giro con almeno 1 effetto.

## 6. Limiti

- **Bot, non persone.** Il valore che medio ed esperto danno ai gettoni è una mia scelta semplice. Nessun bot pianifica la partita come il solutore esatto, e i giocatori reali con l'esperienza si avvicinerebbero di più al risparmio del giocatore perfetto.
- **Solutore della partita intera solo a 4 e 5 teste.** A 6 teste ho risolto ogni giro esattamente per ognuna delle 16 combinazioni di gettoni, ma non la partita intera.
- **Gli schemi di finale dell'esperto** a 6 teste sono calcolati giro per giro sulla combinazione di gettoni in corso. A 4 teste questo sposta il risultato esperto–medio di qualche punto (76% contro 83%, al limite del margine).
- **Paura esclusa;** 300 partite per coppia.

## Riprodurre

```bash
cd docs/analisi-indipendente/strumenti/umani
g++ -O2 -std=c++17 -o human human.cpp && g++ -O2 -std=c++17 -o matchsolve matchsolve.cpp
MATCHONLY=1 CARRY=0 MODE=3 K=3 NOOPEN=1 ./human 5 0 300   # Tre giri con ricarica
MATCHONLY=1 CARRY=1 MODE=3 K=3 NOOPEN=1 ./human 5 0 300   # senza ricarica (4-5 teste)
STAGED=1 MODE=3 K=3 NOOPEN=1 ./human 6 0 300              # senza ricarica a 6 teste, un grafo per combinazione di gettoni (~1 ora)
CARRY=1 ./matchsolve 5                                     # solutore esatto della partita intera (~5 GB)
python3 cmp.py ../../dati/umani/logs_c1_n6.txt             # tabelle riassuntive
```
