# Tre gettoni per la partita e un gettone allo spareggio

Analisi del 3 dicembre 2026, seguito del rapporto 06. Riassume le prove fatte per scegliere quanti effetti dare nei Tre giri e se ricaricarli. Descrive la regola adottata nell'app lo stesso giorno.

## 1. La regola adottata

| | Tre Lune (al meglio di tre giri) | Scintilla (un giro solo) |
|---|---|---|
| Effetti | **3 a testa per tutta la partita**: quelli usati non tornano | 3 a testa per l'unico giro |
| Spareggio | all'inizio del giro 3 (solo sull'1-1) **+1 a testa**, senza superare 3 | – |
| Scelta | ogni gettone è, a scelta, un **Sonno** o una **Rabbia** | uguale |
| Quando | solo **dopo l'apertura**, al posto di una mossa, uno alla volta | uguale |
| Animali | ognuno riceve al massimo un effetto **per giro** (tornano liberi a ogni giro) | uguale |

Sonno e Rabbia funzionano come prima (`docs/effetti-archivio.md`). La Paura resta fuori. Chi ha ancora 3 gettoni allo spareggio non ne riceve altri: il tetto rende la ricarica un aiuto per chi ha speso, non un premio per chi ha risparmiato.

Obiettivo dichiarato: un equilibrio tra strategia, tattica, colpi di scena e merito, senza che i giocatori si appoggino solo agli effetti.

## 2. Da dove si parte (rapporto 06)

Senza ricarica, con 3 effetti per partita:
- **Il giro lo vince chi ha più gettoni.** Con il gioco perfetto è vero sempre, a 4, 5 e 6 teste.
- **Nasce uno strato strategico vero.** Chi gioca perfettamente la partita batte sempre chi gioca perfettamente solo il giro (100%, contro il 50% con la ricarica).
- **Il terzo giro dei bot «umani» restava spesso senza effetti.** Gli esperti ci arrivavano con 0,7 gettoni, e solo il 77% dei finali aveva un effetto giocabile.

## 3. Il terzo giro «a secco» dipendeva dai bot

Il dubbio dell'autore: era il gioco o il modo di giocare dei bot? Per verificarlo, i bot medio ed esperto hanno ricevuto una regola di pianificazione semplice:

> Nel giro spendo al massimo i gettoni che avevo a inizio giro, divisi per i giri che penso di dover ancora giocare, arrotondando per eccesso.

Nel primo giro i giri da giocare sono 3. Nel secondo sono 2 per chi è in vantaggio e 1 per chi deve vincerlo per forza. Allo spareggio è 1. Il neofita non pianifica.

Esperto contro esperto, 5 teste, 3 gettoni, 300 partite:

| | Bot di prima | Bot che pianificano |
|---|---|---|
| Partite che arrivano al giro 3 | 39% | **60%** |
| Gettoni a inizio giro 3 | 0,7 | **1,1** |
| Finali del giro 3 con un effetto giocabile | 77% | **100%** |
| Rimonte nel finale del giro 3 | 16% | **23%** |
| Chi ha più gettoni vince il giro 3 | 87% | 86% |
| Esperto batte medio (partita) | 84% | 85% |

**Il finale senza effetti era soprattutto un effetto dei bot.** Una regola di buon senso basta perché il finale abbia sempre un effetto in gioco.

**Il vantaggio in gettoni che decide il giro è invece una proprietà della regola.** Resta all'86% anche con i bot che pianificano.

Prima della regola di pianificazione era stata provata una via più semplice: dare più valore ai gettoni nella valutazione dei bot (peso 15 e 40 invece di 8). Non è servita. Con peso 15 nulla cambia. Con peso 40 l'esperto spende comunque presto, perché la sua ricerca a 4 mezzi turni trova vantaggi concreti nel giro. Un peso sui gettoni non sostituisce la pianificazione (`logs_tw15_n5.txt`, `logs_tw40_n5.txt`).

## 4. Un gettone in più allo spareggio

### 4.1 Gioco perfetto (solutore esatto della partita intera)

| | 4 teste, 3 gettoni | 4 teste, 4 gettoni | 5 teste, 3 gettoni |
|---|---|---|---|
| Perfetto nella partita contro perfetto solo nel giro | 100% (era 100%) | 100% (era 100%) | 100% (era 100%) |
| Gettoni a inizio giro 3, entrambi perfetti | **1,57** (era 0,76) | **2,75** (era 1,07) | **2,00** (era 0,44) |
| Esito della partita con gioco perfetto | vince chi inizia il 1° giro | vince chi inizia il 1° giro | vince chi inizia il 1° giro |

**Lo strato strategico resta intatto,** e allo spareggio i giocatori perfetti arrivano con 2 effetti invece di mezzo. Le trappole aumentano un po': a 5 teste, sotto 0-1, il 49% delle posizioni vinte ha una mossa che vince il giro ma perde la partita (era il 43%).

### 4.2 Bot «umani» (5 teste, 300 partite per coppia)

Esperto contro esperto, 3 gettoni:

| Giro 3 (spareggio) | Senza ricarica, pianificano | **+1 allo spareggio, pianificano** | +1 allo spareggio, bot di prima | Ricarica a ogni giro |
|---|---|---|---|---|
| Partite che ci arrivano | 60% | **60%** | 39% | 49% |
| Gettoni a inizio giro | 1,1 | **2,1** | 1,6 | 3 |
| Effetti giocati (in due) | 1,4 | **2,7** | 2,1 | 3,7 |
| Finali con un effetto giocabile | 100% | **100%** | 100% | 100% |
| Rimonte nel finale | 23% | **31%** | 25% | 30% |
| Giro deciso nel finale | 62% | **69%** | 59% | 44% |
| Chi ha più gettoni vince il giro | 86% | **69%** | 70% | – |

Merito (partita intera, l'esperto contro il medio):

| | Senza ricarica, pianificano | **+1 allo spareggio** | Ricarica a ogni giro |
|---|---|---|---|
| 3 gettoni | 85% | **86%** | 91% |
| 4 gettoni | 78% | 76% | 97% |

La ricarica allo spareggio ha tre effetti:
- **Colpi di scena.** Le rimonte nel finale dello spareggio tornano al livello della ricarica completa.
- **Strategia.** Risparmiare conta ancora: chi arriva con più gettoni vince il 69%, un vantaggio ma non una condanna.
- **Sicurezza.** Funziona anche con giocatori impulsivi: i bot che non pianificano arrivano allo spareggio con 1,6 gettoni invece di 0,7.

Il merito non cambia.

### 4.3 Tre o quattro gettoni

Con 4 gettoni il medio accumula di più (2,9 contro 2,2 allo spareggio) e il divario con l'esperto si appiattisce: l'esperto vince il 76% contro l'86% con 3 gettoni. Con 3 gettoni gli effetti contano senza sostituire il gioco. **Scelta: 3.**

## 5. Regola scartata: «a parità vince chi ha usato meno effetti»

Proposta dell'autore: dopo il secondo giro, sull'1-1, vince chi ha usato meno effetti; a parità, spareggio (versione A) oppure patta (versione B).

| | Gioco perfetto | Bot (esperto contro esperto, 5 teste) |
|---|---|---|
| Decisa dal conteggio | **mai**: due giocatori perfetti arrivano sempre con lo stesso numero di effetti | 32% delle partite |
| … vinta da chi ha **perso** il 2° giro | – | 29% (9 su 10 di quelle decise dal conteggio) |
| Spareggio (A) | sempre | 29% (60% senza la regola); medio contro medio 49% |
| Patta (B) | **la partita è patta** | 29%; medio contro medio 49% |
| Esperto batte medio | – | 81% (A), 66% + 21% patte (B); con 4 gettoni 68% (A) |

Perché è stata scartata:
- **Anti-climax.** Chi vince il 2° giro sul tavolo perde spesso la partita «a tavolino».
- **Lo spareggio non sparisce,** e tra giocatori bravi non sparisce mai.
- **La versione B produce troppe patte.**
- **Il merito cala.**
- **Nasce una strategia di sacrificio.** Chi conosce la regola perde apposta il 1° giro senza spendere, poi vince il 2° con più gettoni in mano. Contro chi gioca solo per il giro vince il 100% delle partite, in due giri.

Resta un'idea utile fuori dalla partita: il numero di effetti usati come criterio di spareggio nella classifica di un torneo.

## 6. Implementazione nell'app (03/12/2026)

- **Motore** (`src/domain/interlock/sleep.ts`).
  - `withRounds(g, target, tokens = TOKENS)` imposta `tok` e `tokG` nello stato (`model.ts`), con Sonno e Rabbia attivi.
  - `canSleep` e `canRage` controllano i gettoni e la fine dell'apertura; ogni effetto spende un gettone.
  - `afterRound` porta i gettoni al giro successivo e, sull'1-1, aggiunge `TIEBREAK_REFILL` fino a `TOKENS`. Il registro segna `lapRefill`.
  - `withRounds(g, target, 0)` è il gioco base senza effetti, conservato per i test.
- **Bot.**
  - La ricerca conosce i gettoni: `St.tk`, `kM`, `kO`, sia nella chiave della memoria sia nei successori.
  - `fxBudgetSpent` applica la regola di pianificazione del paragrafo 3 dal Medio in su. Quando il bot ha speso la sua parte del giro, considera solo le rotazioni.
  - Maestro e Difficile usano la ricerca con approfondimento del gioco con la Rabbia; Facile e Medio la ricerca a profondità fissa; l'apertura il bot dell'apertura dei Tre giri.
  - Misura in Node, prima di consegnare: a 4 teste il Difficile in media 27 ms a mossa; a 6 teste il Maestro in media 1,1 s, al massimo 5 s.
- **Interfaccia.**
  - Accanto al nome ci sono le icone di Sonno e Rabbia con il numero di gettoni rimasti (`tok-0`, `tok-1`). Toccandole si apre la spiegazione.
  - Il cerchio degli spiriti offre «Zz» e «Grr» dopo l'apertura.
  - Il popup di fine giro mostra gli effetti in mano e annuncia la ricarica dello spareggio.
  - Aggiornati anche «Come si gioca», il tutorial (fumetto sugli effetti dopo l'apertura) e il giudizio delle mosse in «Rivedi» (ricerca limitata, come per il gioco con la Rabbia).
- **Online.** Protocollo 9, stanze con `rules: 'gettoni'`; le stanze salvate con le regole di prima si chiudono.
- **Test.** `src/domain/test/rounds.test.ts` (gettoni, ricarica, budget del bot, partite complete tra bot), `src/online/match.test.ts`, `e2e/rounds.spec.ts`.

## 7. Limiti

- Il solutore esatto della partita intera arriva a 5 teste; a 6 teste servirebbero più di 15 GB di memoria.
- La regola di pianificazione dei bot è una semplificazione. Un umano può pianificare meglio, ma anche peggio. Il caso «bot di prima», che non pianificano, fa da limite inferiore: anche lì lo spareggio ha sempre un effetto in gioco.
- Margine statistico: circa ±3 punti sulle percentuali di vittoria, di più sulle misure del giro 3.

## 8. Riprodurre

```bash
cd docs/analisi-indipendente/strumenti/umani
g++ -O2 -std=c++17 -o human human.cpp && g++ -O2 -std=c++17 -o matchsolve matchsolve.cpp
# bot che pianificano, senza ricarica / con +1 allo spareggio (PLAN=2: il bot conta anche il gettone dello spareggio)
PLAN=1 MATCHONLY=1 CARRY=1 MODE=3 K=3 NOOPEN=1 ./human 5 0 300
REFILL=1 PLAN=1 MATCHONLY=1 CARRY=1 MODE=3 K=3 NOOPEN=1 ./human 5 0 300
# regola «vince chi ha usato meno effetti» (TB=1 poi spareggio, TB=2 patta)
TB=1 PLAN=1 MATCHONLY=1 CARRY=1 MODE=3 K=3 NOOPEN=1 ./human 5 0 300
# solutore esatto della partita intera (REFILL=1 ricarica allo spareggio fino a CAP = K; TB come sopra)
REFILL=1 K=3 ./matchsolve 5
TB=2 K=3 ./matchsolve 4
python3 cmp.py ../../dati/umani/gettoni-e-spareggio/logs_ref_p1_k3_n5.txt
```

Dati grezzi: `dati/umani/gettoni-e-spareggio/`.
- `logs_plan_*`: bot che pianificano, senza ricarica.
- `logs_ref_p{0,1,2}_*`: +1 allo spareggio con i bot di prima, con i bot che pianificano e con i bot che contano il gettone dello spareggio.
- `logs_ref_ms_*`: solutore esatto con la ricarica.
- `logs_tb*`: regola «meno effetti».
- `logs_k4_*`: 4 gettoni.
- `logs_tw*`: peso dei gettoni nei bot.
